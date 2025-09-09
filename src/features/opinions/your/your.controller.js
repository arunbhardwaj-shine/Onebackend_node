// highlights/controller.js
import { asyncHandler, validateFields, sendResponse,sendPermotionResponse } from "../../../core/utils/shared.js";
import * as   yourOpinionService from "./your.service.js";

export const getYourOpinions = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id) {
    const question = await yourOpinionService.getYourOpinionById(id);
    if (!question) return sendResponse(res, 404, "Your opinions not found");
    return sendResponse(res, 200, "Your opinions retrieved", question);
  }
  const { questions, pagination ,filter } = await yourOpinionService.getAllYourOpinions(req);
  return sendResponse(res, 200, "Your opinions retrieved", { questions, pagination });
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

