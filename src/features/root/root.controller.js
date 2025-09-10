
import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as globalApiService from "./root.service.js";
import { validationResult } from "express-validator";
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

export const getAnalytics = 
// asyncHandler(
  async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      status: "400",
      message: "error",
      error: errors.array(),
    });
  }

  const allUsers = await globalApiService.processAnalytics(req, res);

  return res.json({
    status: 200,
    message: "All Data",
    data: allUsers ?? [],
  });
}
// );