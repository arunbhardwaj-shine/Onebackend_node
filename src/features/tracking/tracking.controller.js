import {
  asyncHandler,
  validateFields,
  sendResponse,
  sendPromotionalResponse,
  validatePreviewFields,
} from "../../core/utils/shared.js";
import * as TrackingService from "./tracking.service.js";
import { getIp } from "../../core/utils/shared.js";
import {
  checkIgnoreCondition,
  getTimeNow,
  getIgnoreCondition,
  getPdfIds,
} from "../../core/utils/helper.js";
import { validationResult } from "express-validator";

export const insertData = asyncHandler(async (req, res) => {
  const userId = 2147501106;
  const ipAddress = getIp(req);

  if (checkIgnoreCondition(userId, ipAddress)) {
    return sendResponse(res, 201, "Local IP");
  }

  const data = prepareTrackingData(req, userId, ipAddress);

  const insertedData = await TrackingService.insertTracking(data);

  const timelineData = await TrackingService.createTimelineData(
    userId,
    req.body.article_id,
    req.body.timeline_action,
    insertedData.id
  );

  sendResponse(res, 200, "tracking inserted successfully");
});

export const updateData = asyncHandler(async (req, res) => {
  const id = req.body.id;
  const ipAddress = getIp(req);
  if (checkIgnoreCondition(id, ipAddress)) {
    return sendResponse(res, 201, "Local IP");
  }

  const record = await TrackingService.fetchTrackingDetails(id);
  await TrackingService.updateTrackingEndTime(record);
  sendResponse(res, 200, "Data updated successfully", record.id);
});

export const insertVideoData = asyncHandler(async (req, res) => {
  const user = 2147501106;
  const ipAddress = getIp(req);
  if (checkIgnoreCondition(user, ipAddress)) {
    return sendResponse(res, 201, "Local IP");
  }
  const videoStartTimeInput = req.body.video_start_time;
  const date = new Date(`1970-01-01T${videoStartTimeInput}Z`);
  const pad = (num) => (num < 10 ? "0" + num : num);
  const videoStartTime = `${pad(date.getUTCHours())}:${pad(
    date.getUTCMinutes()
  )}:${pad(date.getUTCSeconds())}`;

  const data = prepareTrackingData(req, user, ipAddress);

  data.video_start_time = videoStartTime;
  data.video_end_time = null;

  if (req.body.symposium_id) {
    data.symposium_id = req?.body?.symposium_id;
  }

  const insertedData = await TrackingService.insertVideoTracking(data);

  await TrackingService.createTimelineData(
    user,
    req?.body?.article_id,
    req?.body?.timeline_action + " played",
    insertedData.id
  );

  sendResponse(res, 201, "Data inserted successfully", insertedData.id);
});

export const updateVideoData = asyncHandler(async (req, res) => {
  const id = req.body.id;
  const ipAddress = getIp(req);
  if (checkIgnoreCondition(req?.body?.id, ipAddress)) {
    return sendResponse(res, 201, "Local IP");
  }
  const record = await TrackingService.getVideoTrackingById(id);

  await TrackingService.updateVideoEndTime(record, req.body.video_end_time);

  sendResponse(res, 200, "Data updated successfully", record.id);
});

export const checkUserActivity = asyncHandler(async (req, res) => {
  let { start_date, end_date } = req.body;

  let trackingRecords, videoTrackingRecords;
  //   $userId =
  // ($request->input("user_id")
  //     ? $request->input("user_id")
  //     : Auth::user()->id) + 0;

  const userId = (req.body.user_id ? req.body.user_id : 2147501106) + 0;
  if (start_date && end_date) {
    const startDate = new Date(start_date);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date(end_date);
    endDate.setHours(23, 59, 59, 999);

    trackingRecords = await TrackingService.getTrackingRecords(
      userId,
      startDate,
      endDate
    );
    videoTrackingRecords = await TrackingService.getVideoTrackingRecords(
      userId,
      startDate,
      endDate
    );
  } else {
    trackingRecords = await TrackingService.trackingRecords(userId);
    videoTrackingRecords = await TrackingService.videoTrackingRecords(userId);
  }

  sendResponse(res, 200, "User activity retrieved successfully", {
    tracking_records: trackingRecords,
    video_tracking_records: videoTrackingRecords,
  });
});

export const storeSymposiumTrackingData = asyncHandler(async (req, res) => {
  const result = await TrackingService.storeSymposiumTrackingService(req);
  return sendResponse(res, result.status, result.message, result.data);
});

export const storeOrUpdatePreviewVideoTracking = asyncHandler(
  async (req, res) => {
    const fieldsToValidate = {
      id: req.body.id,
      event_id: req.body.event_id,
      video_start_time: req.body.video_start_time,
      video_end_time: req.body.video_end_time,
      action: req.body.action,
      timeline_action: req.body.timeline_action,
      device_type: req.body.device_type,
    };

    if (!validatePreviewFields(fieldsToValidate, res)) return;

    const tracking =
      await TrackingService.storeOrUpdatePreviewVideoTrackingService(req);

    sendResponse(res, req.body.id ? 200 : 201, "Data inserted successfully", {
      id: tracking._id,
    });
  }
);

export const makeLive = asyncHandler(async (req, res) => {
  const { type, id } = req.params;
  const result = await TrackingService.makeLiveService(type, id);
  return res.json(result);
});

export const swapPositions = asyncHandler(async (req, res) => {
  const { type } = req.params;
  const { drag_item, drop_item } = req.body;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendResponse(res, 422, "Validation errors", errors.mapped());
  }
  const result = await TrackingService.swapPositionsService(
    type,
    drag_item,
    drop_item
  );

  return sendResponse(res, result.status, result.message, result.data);
});


function prepareTrackingData(req, userId, ipAddress) {
  const now = new Date();
  return {
    user_id: userId,
    article_id: req.body.article_id,
    flag: req.body.flag ?? 0,
    action: req.body.action,
    start_time: getTimeNow(),
    end_time: null,
    ipAddress: ipAddress,
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  };
}

//Shivam api's
export const storeVistersDetails = asyncHandler(async (req, res) => {
  const result = await TrackingService.storeVisters(req);
  return sendPromotionalResponse(res, result.status, result.data);
});

export const storeTimelineActivity = asyncHandler(async (req, res) => {
  const result = await TrackingService.storeTimelineTracking(req);
  return sendPromotionalResponse(res, result.status, result.data);
});

export const registartionPageVisitersTracking = asyncHandler(
  async (req, res) => {
    const result = await TrackingService.storeEventRegistrationPageVisitorsData(
      req
    );
    return sendPromotionalResponse(res, result.status, result.data);
  }
);

export const linkTracking = asyncHandler(async (req, res) => {
  const result = await TrackingService.storeLinkTraking(req);
  return sendPromotionalResponse(res, result.status, result.data);
});

export const deleteLinkTracking = asyncHandler(async (req, res) => {
  const result = await TrackingService.deleteTracking(req);
  return sendPromotionalResponse(res, result.status, result.data);
});
