// highlights/controller.js
import { asyncHandler, validateFields, sendResponse,sendPermotionResponse } from "../../../core/utils/shared.js";
import * as   yourOpinionService from "./your.service.js";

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

export const createUpdateYourOpinion = asyncHandler(async (req, res) => {
  const questionResult = await yourOpinionService.createOrUpdateYourOpinion(req);
  return sendPermotionResponse(res, questionResult.status, questionResult.data);
});

export const deleteYourOpinion = asyncHandler(async (req, res) => {
  const questionResult = await yourOpinionService.destroyQuestion(req);
  return sendPermotionResponse(res, questionResult.status, questionResult.data);
});

export const filters = asyncHandler(async (req, res) => {
  const fillterResult = await yourOpinionService.getFilters(req);
  return sendPermotionResponse(res, fillterResult.status, fillterResult.data);
});

export const totalHcp = asyncHandler(async (req, res) => {
  const allHcpResult = await yourOpinionService.totalHcpNew(req,res);
  return sendResponse(res, allHcpResult.status, allHcpResult.message,allHcpResult.data);
});