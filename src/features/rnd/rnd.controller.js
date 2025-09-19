import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as analyticsService from "./rnd.service.js";
import prisma from "../../database/prisma/client.js";
import dayjs from "dayjs";
import utc from "dayjs/plugin/utc.js";

dayjs.extend(utc);

const formatDate = (date) =>
  date ? dayjs(date).format("DD-MMM-YYYY | hh:mm A [UTC]") : null;

// ---------------- IRT Count ----------------
export const getIrtCount = asyncHandler(async (req, res) => {
  const { user_id } = req.body;
  const categoryCounts = await analyticsService.calculateIrtCounts(user_id, true);
  return sendResponse(res, 200, "IRT Count", categoryCounts);
});

export const getAllIrtCount = asyncHandler(async (req, res) => {
  const { user_id } = req.body;
  const categoryCounts = await analyticsService.calculateIrtCounts(user_id, false);
  return sendResponse(res, 200, "IRT Count", categoryCounts);
});

// ---------------- Training Completion ----------------
export const trainingCompletion = asyncHandler(async (req, res) => {
  const { user_id, sync = 0, initial = 0 } = req.body;
  const syncFlag = parseInt(sync);
  const initialFlag = parseInt(initial);

  if (syncFlag === 1) {
    const data = await analyticsService.trainingCompletionCron(user_id);

    const query = await prisma.cis_graph_data.findFirst({
      where: { graph_name: "training_completion_v2", send_by: user_id },
      select: { updated: true },
      orderBy: { updated: "desc" },
    });

    return sendResponse(
      res,
      200,
      "Training completion list retrieved successfully.",
      data,
      { updated: formatDate(query?.updated) }
    );
  }

  const record = await prisma.cis_graph_data.findFirst({
    where: { graph_name: "training_completion_v2", send_by: user_id },
    orderBy: { updated: "desc" },
  });

  if (initialFlag === 1) {
    return sendResponse(
      res,
      200,
      "Training completion list retrieved successfully.",
      [],
      { updated: formatDate(record?.updated) }
    );
  }

  if (!record) {
    return sendResponse(res, 404, "Training completion data not found.", null);
  }

  let data;
  try {
    data = JSON.parse(record.graph_data);
  } catch {
    return sendResponse(res, 500, "Error decoding JSON data.", [], {
      updated: formatDate(record.updated),
    });
  }

  return sendResponse(
    res,
    200,
    "Training completion list retrieved successfully.",
    data,
    { updated: formatDate(record.updated) }
  );
});

export const trainingCompletionCronController = asyncHandler(async (req, res) => {
  const { user_id } = req.body;
  const data = await analyticsService.trainingCompletionCron(user_id);
  return sendResponse(
    res,
    200,
    "Training completion cron executed successfully.",
    data
  );
});

export const trainingCompletionDown = asyncHandler(async (req, res) => {
  const { user_id, training_status_code = 1, created_by } = req.body;

  if (parseInt(training_status_code) === 2 && !created_by) {
    return sendResponse(res, 400, "created_by is required", null);
  }

  const result = await analyticsService.getTrainingCompletion(
    user_id,
    created_by,
    training_status_code
  );

  return sendResponse(
    res,
    200,
    "Training completion list retrieved successfully.",
    result
  );
});

// ---------------- Site Registration ----------------
export const siteRegistration = asyncHandler(async (req, res) => {
  const { user_id, sort } = req.body;
  const finalSort = sort === undefined || sort == 0 ? 0 : sort;

  const { formattedData, totalSites } =
    await analyticsService.getSiteRegistrationData(user_id, finalSort);

  return sendResponse(
    res,
    200,
    "Graph Of All Registration By IRTs",
    { data: formattedData },
    { total_sites: totalSites }
  );
});

export const siteRegistrationList = asyncHandler(async (req, res) => {
  const { user_id } = req.body;

  const { formattedData, totalSites } =
    await analyticsService.getSiteRegistrationList(user_id);

  return sendResponse(
    res,
    200,
    "Listing Of All Registration By IRTs",
    formattedData,
    { total_sites: totalSites }
  );
});
