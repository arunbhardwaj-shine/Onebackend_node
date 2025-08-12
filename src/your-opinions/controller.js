// highlights/controller.js
import { asyncHandler, validateFields, sendResponse } from "../utils/shared.js";
import * as   yourOpinionService from "./service.js";

export const getYourOpinions = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id) {
    const post = await yourOpinionService.getYourOpinionById(id);
    if (!post) return sendResponse(res, 404, "Post not found");
    return sendResponse(res, 200, "Post retrieved", post);
  }

  const { posts, pagination } = await yourOpinionService.getAllYourOpinions(req);
  return sendResponse(res, 200, "Your opinions retrieved", { posts, pagination });  
});