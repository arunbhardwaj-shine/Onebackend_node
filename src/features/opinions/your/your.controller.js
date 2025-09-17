// highlights/controller.js
import { asyncHandler, validateFields, sendResponse,sendPromotionalResponse } from "../../../core/utils/shared.js";
import * as   yourOpinionService from "./your.service.js";

export const getYourOpinions = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id) {
    const question = await yourOpinionService.getYourOpinionById(id);
    if (!question) return sendResponse(res, 404, "Your opinions not found");
    return sendResponse(res, 200, "Your opinions retrieved", question);
  }
  const data = await yourOpinionService.getAllYourOpinions(req);
  return sendResponse(res, 200, "Your opinions retrieved", data);
});

export const createOrUpdateYourOpinion = asyncHandler(async (req, res) => {
  const questionResult = await yourOpinionService.createOrUpdateYourOpinion(req);
  return sendPromotionalResponse(res, questionResult.status, questionResult.data);
});

export const deleteYourOpinion = asyncHandler(async (req, res) => {
  const questionResult = await yourOpinionService.deleteQuestion(req);
  return sendPromotionalResponse(res, questionResult.status, questionResult.data);
});

export const filters = asyncHandler(async (req, res) => {
  const filterResult = await yourOpinionService.getFilters(req);
  return sendPromotionalResponse(res, filterResult.status, filterResult.data);
});

