import {storeWFHDataService,storeEheadDataService,storeUserPromotionalPageActivity } from "./promotion.service.js";
import { asyncHandler,sendPromotionalResponse } from "../../../core/utils/shared.js";

export const storeEahadData = asyncHandler(async (req, res) => {
    const result = await storeEheadDataService(req);
      return sendPromotionalResponse(res, result.status,result.data);
});

export const storeWFHData = asyncHandler (async (req, res) => {
    const result = await storeWFHDataService(req);
    return sendPromotionalResponse(res, result.status,result.data);
})

export const storeUserProPageActivity = asyncHandler (async (req, res) => {
    const result = await storeUserPromotionalPageActivity(req);
    return sendPromotionalResponse(res, result.status,result.data);
})




