import { validationResult } from "express-validator";
import { asyncHandler, sendResponse } from "../../core/utils/shared.js";
import * as eventService from "./events.service.js";

export const getEvents = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const userId = req.createdBy.id;

  if (id) {
    const event = await eventService.getEventById(id, userId);
    if (!event) return sendResponse(res, 404, "Event not found");
    return sendResponse(res, 200, "Event retrieved successfully", event);
  }

  const data = await eventService.getAllEvents(req, userId);
  return sendResponse(res, 200, "Events retrieved successfully", data);
});

export const createOrUpdateEvent = asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return sendResponse(res, 422, "Validation errors", errors.array());
  }

  const data = req.body;
  const id = req.params.id || null;
  const userId = req.createdBy.id;

  try {
    const event = await eventService.createOrUpdateEvent(data, id, userId);
    const message = id
      ? "Event updated successfully"
      : "Event created successfully";
    return sendResponse(res, id ? 200 : 201, message, event);
  } catch (error) {
    const statusCode = error.message === "Event not found" ? 404 : 500;
    const message = statusCode === 404 ? "Event not found" : "Server error";
    return sendResponse(res, statusCode, message, { error: error.message });
  }
});

export const deleteEvent = asyncHandler(async (req, res) => {
  const userId = req.createdBy.id;
  const deleted = await eventService.deleteEvent(req.params.id, userId);
  if (!deleted) return sendResponse(res, 404, "Event not found");
  return sendResponse(res, 200, "Event deleted successfully");
});
