import * as videoService from "./expert.service.js";
import { asyncHandler, sendResponse } from "../../../core/utils/shared.js";
import { validationResult } from "express-validator";

// List videos for authenticated user
export const videoIndex = asyncHandler(async (req, res) => {
  const videos = await videoService.getVideosWithRatings(req.user.id);
  return sendResponse(res, 200, videos.length ? "Listing of all videos" : "No videos found", videos);
});

// Get Expert Opinions
export const getExpertOpinions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id) {
    const post = await videoService.getVideoById(id);
    return post ? sendResponse(res, 200, "Post retrieved", post) : sendResponse(res, 404, "Post not found");
  }
  const { videos, pagination } = await videoService.getExpertOpinionsList(req);
  return sendResponse(res, 200, "Expert opinions retrieved", { videos, pagination });
});

// Create or Update Expert Opinion
export const createUpdateExpertOpinion = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendResponse(res, 422, "Validation errors", errors.array());

  const { body, params, user } = req;
  const id = params.id || null;
  const userId = 18207;

  try {
    const video = await videoService.createOrUpdateExpertOpinion(body, id, userId);
    return sendResponse(res, id ? 200 : 201, `Video ${id ? "updated" : "created"} successfully`, video);
  } catch (error) {
    const status = error.message === "Video not found" ? 404 : 500;
    return sendResponse(res, status, error.message === "Video not found" ? "Video not found" : "Server Error", { error: error.message });
  }
});

// Delete Expert Opinion
export const destroyExpertOpinion = asyncHandler(async (req, res) => {
  await videoService.deleteExpertOpinion(req.params.id);
  return sendResponse(res, 200, "Video deleted successfully");
});
