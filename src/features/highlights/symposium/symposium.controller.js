import { asyncHandler, sendResponse } from "../../../core/utils/shared.js";
import * as symposiumService from "./symposium.service.js";
import { validationResult } from "express-validator";
export const getLinkedVideos = asyncHandler(async (req, res) => {
  const linkedVideos = await symposiumService.getLinkedVideosService();
  return sendResponse(res, 200, "Success", linkedVideos);
});

export const getSymposiumHighlight = asyncHandler(async (req, res) => {
  const id = req.params.id ? Number(req.params.id) : null;
  const data = await symposiumService.getAllSymposiumHighlights(req, id);

  return sendResponse(res, 200, "Symposium Highlights fetched successfully.", data);
  // } catch (error) {
  //   return res.status(500).json({
  //     success: false,
  //     message: "An unexpected error occurred: " + error.message,
  //   });
  // }
});


export const getSymposiumMaterialsController = asyncHandler(async (req, res) => {
    
    const id = Number(req.params.id);
    const data = await symposiumService.getSymposiumMaterials(req, id);
    return sendResponse(res, 200, "Symposium Materials fetched successfully.", data);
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
    return sendResponse(res, 422, "Validation errors", errors.mapped());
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
