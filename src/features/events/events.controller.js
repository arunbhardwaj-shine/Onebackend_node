import { validationResult } from "express-validator";
import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as eventService from "./events.service.js";

export const getEvents = asyncHandler(async (req, res) => {
  const { id } = req.params;

  if (id) {
    const event = await eventService.getEventById(id);
    if (!event) return sendResponse(res, 404, "Event not found");
    return sendResponse(res, 200, "Event retrieved successfully", event);
  }

  const { events, pagination } = await eventService.getAllEvents(req);
  return sendResponse(res, 200, "Events retrieved successfully", { events, pagination });
});

export const createUpdateEvent = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  const authId = req.owner.authId
  
  if (!errors.isEmpty()) {
    return sendResponse(res, 422, "Validation errors", errors.array());
  }

  const data = req.body;
  const id = req.params.id || null;
//   const userId = req.body.frontendId || req.user?.id || 0;

  try {
    const event = await eventService.createOrUpdateEvent(data, id, authId);
    const message = id ? "Event updated successfully" : "Event created successfully";
    return sendResponse(res, id ? 200 : 201, message, event);
  } catch (error) {
    const statusCode = error.message === "Event not found" ? 404 : 500;
    const message = statusCode === 404 ? "Event not found" : "Server error";
    return sendResponse(res, statusCode, message, { error: error.message });
  }
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const deleted = await eventService.deleteEvent(req.params.id);
  if (!deleted) return sendResponse(res, 404, "Event not found");
  return sendResponse(res, 200, "Event deleted successfully");
});
