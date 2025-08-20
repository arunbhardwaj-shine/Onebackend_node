import {storeWFHDataService,storeEheadDataService,storeUserPromotionalPageActivity } from "./service.js";
import { asyncHandler,sendPermotionResponse } from "../utils/shared.js";

export const storeEahadData = asyncHandler(async (req, res) => {
    const result = await storeEheadDataService(req);
      return sendPermotionResponse(res, result.status,result.data);
});

export const storeWFHData = asyncHandler (async (req, res) => {
    const result = await storeWFHDataService(req);
    return sendPermotionResponse(res, result.status,result.data);
})

export const storeUserProPageActivity = asyncHandler (async (req, res) => {
    const result = await storeUserPromotionalPageActivity(req);
    return sendPermotionResponse(res, result.status,result.data);
})




