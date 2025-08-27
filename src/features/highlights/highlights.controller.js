// highlights/controller.js
import { asyncHandler, validateFields, sendResponse } from "../../core/utils/shared.js";
import * as highlightsService from "./highlights.service.js";

export const index = asyncHandler(async (req, res) => {
  const posts = await highlightsService.getLatestPosts();
  sendResponse(res, 200, "Listing of all posts", posts);
});

export const getHighlights = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id) {
    const post = await highlightsService.getPostById(id);
    if (!post) return sendResponse(res, 404, "Post not found");
    return sendResponse(res, 200, "Post retrieved", post);
  }

  const { posts, pagination } = await highlightsService.getAllHighlights(req);
  return sendResponse(res, 200, "Highlights retrieved", { posts, pagination });
});

export const createUpdateHighlights = asyncHandler(async (req, res) => {
  const required = {
    image: req.body.image,
    heading: req.body.heading,
    sub_heading: req.body.sub_heading,
  };
  if (!validateFields(required, res)) return;

  const post = await highlightsService.createOrUpdateHighlight(
    req.body,
    req.params.id,
    req.user?.id
  );
  sendResponse(
    res,
    req.params.id ? 200 : 201,
    req.params.id ? "Post updated successfully" : "Post created successfully",
    post
  );
});

export const destroyHighlight = asyncHandler(async (req, res) => {
  const deleted = await highlightsService.deleteHighlight(req.params.id);
  if (!deleted) return sendResponse(res, 404, "Post not found");
  sendResponse(res, 200, "Post deleted successfully");
});
