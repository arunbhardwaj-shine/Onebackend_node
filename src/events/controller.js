import { asyncHandler, validateFields, sendResponse } from "../utils/shared.js";
import * as eventService from "./service.js";

export const getEvents = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (id) {
        const event = await eventService.getEventById(id);
        if (!event) return sendResponse(res, 404, "Event not found");
        return sendResponse(res, 200, "Event retrieved", event);
    }

    const { events, pagination } = await eventService.getAllEvents(req);
    return sendResponse(res, 200, "Events retrieved", { events, pagination });  
});

export const deleteEvent = asyncHandler(async (req, res) => {
    const deleted = await eventService.deleteEvent(req.params.id);
    if (!deleted) return sendResponse(res, 404, "Event not found");
    sendResponse(res, 200, "Event deleted successfully");
});

export const checkLiveEvent = asyncHandler(async (req, res) => {
    const event = await eventService.checkLiveEvent(req.query.status);
    sendResponse(res, event.status, event.message, event.data , {code: event.code});
});
export const checkLiveEventRd = asyncHandler(async (req, res) => {
    const { eventCode } = req.params;
    const event = await eventService.checkLiveEventRD(req,eventCode);
    sendResponse(res, event.status, event.message, event.data , {code: event.code});
});
