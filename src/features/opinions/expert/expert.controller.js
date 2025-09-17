import * as expertService from "./expert.service.js";
import { asyncHandler, sendResponse } from "../../../core/utils/shared.js";
import { validationResult } from "express-validator";

export const listVideos = asyncHandler(async (req, res) => {
  const createdById = req.createdBy.id;
  const videos = await expertService.getVideosWithRatings(createdById);

  return sendResponse(
    res,
    200,
    videos.length ? "Listing of all videos" : "No videos found",
    videos
  );
});

export const getExpertOpinions = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const createdById = req.createdBy.id;

  if (id) {
    const video = await expertService.getVideoById(id, createdById);
    return video
      ? sendResponse(res, 200, "Video retrieved successfully", video)
      : sendResponse(res, 404, "Video not found");
  }

  const { videos, pagination } = await expertService.getExpertOpinions(
    req,
    createdById
  );

  return sendResponse(res, 200, "Expert opinions retrieved successfully", {
    videos,
    pagination,
  });
});

export const createOrUpdateExpertOpinion = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendResponse(res, 422, "Validation errors", errors.array());
  }

  const { body, params } = req;
  const id = params.id || null;
  const createdById = req.createdBy.id;

  try {
    const video = await expertService.createOrUpdateExpertOpinion(
      body,
      id,
      createdById
    );

    return sendResponse(
      res,
      id ? 200 : 201,
      `Video ${id ? "updated" : "created"} successfully`,
      video
    );
  } catch (error) {
    const isNotFound = error.message === "Video not found";
    return sendResponse(res, isNotFound ? 404 : 500, error.message, {
      error: error.message,
    });
  }
});

export const deleteExpertOpinion = asyncHandler(async (req, res) => {
  const createdById = req.createdBy.id;
  await expertService.deleteExpertOpinion(req.params.id, createdById);

  return sendResponse(res, 200, "Video deleted successfully");
});
