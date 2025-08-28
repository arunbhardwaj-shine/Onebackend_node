
import { asyncHandler, sendResponse } from "../core/utils/shared.js";
import * as globalApiService from "./globalApi.service.js";

export const totalHcp = asyncHandler(async (req, res) => {
  const allHcpResult = await globalApiService.totalHcpNew(req,res);
  return sendResponse(res, allHcpResult.status, allHcpResult.message,allHcpResult.data);
});

export const countryRegistartion = asyncHandler(async (req, res) => {
  const allHcpResult = await globalApiService.countryRegistrationV2(req,res);
  return sendResponse(res, allHcpResult.status, allHcpResult.message,allHcpResult.data);
});