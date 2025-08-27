import express from "express";
import * as yourOpinionController from "./your.controller.js";
import { validateQuestion } from "./your.validation.js";
import { asyncHandler } from "../../../core/utils/shared.js";
const router = express.Router();

router.get("/get-your-opinions{/:id}", asyncHandler(yourOpinionController.getYourOpinions));
router.post("/create-update-your-opinion{/:id}",validateQuestion, asyncHandler(yourOpinionController.createUpdateYourOpinion)).put("/create-update-your-opinion{/:id}",validateQuestion, asyncHandler(yourOpinionController.createUpdateYourOpinion));;
router.delete("/delete-your-opinion{/:id}", asyncHandler(yourOpinionController.deleteYourOpinion));
router.get("/filters", asyncHandler(yourOpinionController.filters));
router.post("/total-hcp", asyncHandler(yourOpinionController.totalHcp));
export default router;
