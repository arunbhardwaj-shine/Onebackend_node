// cron/controller.js
import { asyncHandler ,validateFields, sendResponse, getClientMeta,} from "../../core/utils/shared.js";
import * as cronService from './service.js';


export const country_quantity_views_readers = asyncHandler(async (req, res) => {
    const result = await cronService.processCountryQuantityViewsReaders();
    sendResponse(res, 200, 'Data get successfully',result);
});
export const reseller_quantity_views_readers = asyncHandler(async (req, res) => {
    const result = await cronService.processResellerQuantityViewReaders();
    sendResponse(res, 200, 'Data get successfully',result);
});
export const clients_quantity_views_readers = asyncHandler(async (req, res) => {
    const result = await cronService.processClientQuantityViewReaders();
    sendResponse(res, 200, 'Data get successfully',result);
});
export const cron_for_country_stats = asyncHandler(async (req, res) => {
    const result = await cronService.processCountryStats();
    sendResponse(res, 200, 'Data get successfully',result);
});
export const sales_quantity_views_readers = asyncHandler(async (req, res) => {
    const result = await cronService.processSalesQuantity();
    sendResponse(res, 200, 'Data get successfully',result);
});
export const get_readers_precent_limit_data = asyncHandler(async (req, res) => {
    const result = await cronService.processReadersPrecent();
    sendResponse(res, 200, 'Data get successfully',result);
});
export const get_views_precent_limit_data = asyncHandler(async (req, res) => {
    const result = await cronService.processViewsPrecent();
    sendResponse(res, 200, 'Data get successfully',result);
});