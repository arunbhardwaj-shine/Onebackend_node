
import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as globalApiService from "./root.service.js";

export const totalHcp = asyncHandler(async (req, res) => {
  const allHcpResult = await globalApiService.totalHcpNew(req,res);
  return sendResponse(res, allHcpResult.status, allHcpResult.message,allHcpResult.data);
});

export const countryRegistartion = asyncHandler(async (req, res) => {
  const allHcpResult = await globalApiService.countryRegistrationV2(req,res);
  return sendResponse(res, allHcpResult.status, allHcpResult.message,allHcpResult.data);
});

export const calculateUserRegionStats = asyncHandler(async (req, res) => {
  const result = await globalApiService.calculateUserRegionStatsService();
  return sendResponse(res, 200, "data inserted", result);
});

export const getDashboardData = asyncHandler(async (req, res) => {
  const createdBy = req.body.user_id; 
  const data = await globalApiService.getDashboardDataService(createdBy);

  return sendResponse(res, 200, "Dashboard analytics fetched successfully.", data);
});