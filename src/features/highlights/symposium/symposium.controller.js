import { asyncHandler, sendResponse } from "../../../core/utils/shared.js";
import * as symposiumService from "./symposium.service.js";
import { validationResult } from "express-validator";
export const getLinkedVideos = asyncHandler(async (req, res) => {
  const linkedVideos = await symposiumService.getLinkedVideosService();
  return sendResponse(res, 200, "Success", linkedVideos);
});

export const destroySymposiumHighlight = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const deleted = await symposiumService.softDeleteSymposiumHighlight(id);

  if (!deleted) {
    return sendResponse(res, 404, "Symposium Highlight not found.", null);
  }
  return sendResponse(
    res,
    200,
    "Symposium Highlight deleted successfully",
    null
  );
});

export const createUpdateSymposiumHighlight = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const value = req.body;
  const created_by = req.owner.authId;
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(422).json({
      success: false,
      message: "Validation errors.",
      errors: errors.array(),
    });
  }

  const data = await symposiumService.createOrUpdateSymposiumHighlight(
    id,
    value,
    created_by
  );

  return res.status(id ? 200 : 201).json({
    success: true,
    message: id
      ? "Symposium highlight updated successfully."
      : "Symposium highlight created successfully.",
    data: data,
  });
});
