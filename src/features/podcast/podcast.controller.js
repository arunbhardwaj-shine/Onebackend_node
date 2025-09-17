import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as podcastService from "./podcast.service.js";
import { validationResult } from "express-validator";

export const createOrUpdatePodcast = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendResponse(res, 422, "Validation errors", errors.array());
  }

  const result = await podcastService.createOrUpdatePodcastService(req);
  return sendResponse(res, result.status, result.message, result.data);
});

export const deletePodcast = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await podcastService.softDeletePodcast(id);
  if (!deleted) {
    return sendResponse(res, 404, "podcast not found.", null);
  }
  return sendResponse(res, 200, "podcast deleted successfully", null);
});


