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