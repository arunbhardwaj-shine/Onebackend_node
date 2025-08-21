import Tracking from "../models/mongodb/Tracking.js";
import VideoTracking from "../models/mongodb/VideoTracking.js";
import SymposiumTracking from "../models/mongodb/SymposiumTracking.js";
import prisma from "../prisma/client.js";

export const insertTracking = async (data) => {
  return await Tracking.create(data);
};

export async function createTimelineData(
  userId,
  articleId,
  action,
  mongoTrackingId
) {
  return await prisma.timeline_reader.create({
    data: {
      user_id: userId,
      pdf_id: 0,
      article_id: articleId ?? 0,
      article_heading: action ?? "",
      distribute_id: 0,
      Created: new Date(),
      send_by: 22899,
      poll_query: "",
      mongo_tracking_id: mongoTrackingId,
      action: action,
    },
  });
}

export const insertVideoTracking = async (data) => {
  return await VideoTracking.create(
    data,
  );
};

export const getTrackingRecords = async (userId, startDate, endDate) => {
  return await Tracking.find({
    user_id: userId,
    created_at: { $gte: startDate, $lte: endDate },
  });
};

export const getVideoTrackingRecords = async (userId, startDate, endDate) => {
  return await VideoTracking.find({
    user_id: userId,
    created_at: { $gte: startDate, $lte: endDate },
  });
};

export const trackingRecords = async (userId) => {
  return await Tracking.find({ user_id: userId });
};

export const fetchTrackingDetails = async (id) => {
  console.log("tracking",id)
  return await Tracking.findById(id);
};

export const updateTrackingEndTime = async (record) => {
  if (!record) return null;
  const formattedTime = new Date().toISOString().slice(0, 19).replace('T', ' ');
  await record.updateOne({ end_time: formattedTime,  timestamps: true  });
  return record;
};

export const videoTrackingRecords = async (userId) => {
  return await VideoTracking.find({ user_id: userId });
};

export const getVideoTrackingById = async (id) => {
  console.log("tracking",id)
  return await VideoTracking.findById(id);
};

export const updateVideoEndTime = async (record, videoEndTimeInput) => {
  if (!record) throw new Error("Record not found");

  const date = new Date(`1970-01-01T${videoEndTimeInput}Z`);
  const pad = (num) => (num < 10 ? '0' + num : num);
  const videoEndTime = `${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;

  await record.updateOne({ video_end_time: videoEndTime , timestamps: true });
  return record;
};


export const fetchSymposiumTracking = async (id) => {
  return await SymposiumTracking.findById(id);
};



