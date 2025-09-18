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
  const createdById = req.createdBy.id;

  if (id) {
    const post = await highlightsService.getPostById(id,createdById );
    return post
      ? sendResponse(res, 200, "Post retrieved", post)
      : sendResponse(res, 404, "Post not found");
  }


  const { posts, pagination } = await highlightsService.getAllHighlights(req,createdById );
  return sendResponse(
    res,
    200,
    "Highlights retrieved",
    { posts, pagination },
    { success: true }
  );
});

export const createOrUpdateHighlights = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.createdBy.id;
  const { image, heading, sub_heading, ...rest } = req.body;
  const sectionType = req.header("type") === "library" ? 1 : 0;
  
  const post = await highlightsService.createOrUpdateHighlight(
    { image, heading, sub_heading, sectionType, ...rest },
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

export const deleteHighlight = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.createdBy.id;

  const deleted = await highlightsService.deleteHighlight(id, userId, req);
  return deleted
    ? sendResponse(res, 200, "Post deleted successfully")
    : sendResponse(res, 404, "Post not found");
});
