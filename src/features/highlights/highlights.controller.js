// highlights/controller.js
import { getSelectedCountriesFilters } from "../../core/utils/helper.js";
import {
  asyncHandler,
  validateFields,
  sendResponse,
} from "../../core/utils/shared.js";
import * as highlightsService from "./highlights.service.js";

export const index = asyncHandler(async (req, res) => {
  const posts = await highlightsService.getLatestPosts();
  return sendResponse(res, 200, "Listing of all posts", posts);
});

export const getHighlights = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.owner?.authId;

  if (id) {
    const post = await highlightsService.getPostById(id, userId);
    return post
      ? sendResponse(res, 200, "Post retrieved", post)
      : sendResponse(res, 404, "Post not found");
  }

  const { posts, pagination } = await highlightsService.getAllHighlights(req, userId);
  return sendResponse(res, 200, "Highlights retrieved", { posts, pagination });
});

export const createUpdateHighlights = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.owner?.authId;
  const { image, heading, sub_heading, ...rest } = req.body;

  if (!validateFields({ image, heading, sub_heading }, res)) return;

  const post = await highlightsService.createOrUpdateHighlight(
    { image, heading, sub_heading, ...rest },
    id,
    userId
  );

  const isUpdate = Boolean(id);
  return sendResponse(
    res,
    isUpdate ? 200 : 201,
    `Post ${isUpdate ? "updated" : "created"} successfully`,
    post
  );
});

export const destroyHighlight = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.owner?.authId;

  const deleted = await highlightsService.deleteHighlight(id, userId);
  return deleted
    ? sendResponse(res, 200, "Post deleted successfully")
    : sendResponse(res, 404, "Post not found");
});
