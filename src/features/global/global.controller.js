import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as globalApiService from "./global.service.js";
import { validationResult } from "express-validator";

export const totalHcp = asyncHandler(async (req, res) => {
  const allHcpResult = await globalApiService.totalHcpNew(req, res);
  return sendResponse(
    res,
    allHcpResult.status,
    allHcpResult.message,
    allHcpResult.data
  );
});

export const countryRegistrations = asyncHandler(async (req, res) => {
  const allHcpResult = await globalApiService.countryRegistrationV2(req, res);
  return sendResponse(
    res,
    allHcpResult.status,
    allHcpResult.message,
    allHcpResult.data
  );
});

export const calculateUserRegionStats = asyncHandler(async (req, res) => {
  const result = await globalApiService.calculateUserRegionStatsService();
  return sendResponse(res, 200, "data inserted", result);
});

export const getDashboardData = asyncHandler(async (req, res) => {
  const createdBy = req.createdBy.id;
  const data = await globalApiService.getDashboardDataService(createdBy);
  return sendResponse(
    res,
    200,
    "Dashboard analytics fetched successfully.",
    data
  );
});

export const dashboardCron = asyncHandler(async (req, res) => {
  const data = await globalApiService.dashboardCronService(req);
  return sendResponse(
    res,
    200,
    "Dashboard analytics fetched successfully.",
    data
  );
});

export const getAnalytics = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendResponse(res, 400, "Validation error", errors.array());
  }

  const allUsers = await globalApiService.processAnalytics(req, res);
  return sendResponse(res, 200, "All Data", allUsers ?? []);
});
