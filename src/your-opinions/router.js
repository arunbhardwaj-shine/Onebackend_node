import express from "express";
import * as yourOpinionController from "./controller.js";
import { asyncHandler } from "../utils/shared.js";
import { validateQuestion } from "./validation.js";
const router = express.Router();

router.get("/get-your-opinions{/:id}", asyncHandler(yourOpinionController.getYourOpinions));
router.post("/create-update-your-opinion{/:id}",validateQuestion, asyncHandler(yourOpinionController.createUpdateYourOpinion)).put("/create-update-your-opinion{/:id}",validateQuestion, asyncHandler(yourOpinionController.createUpdateYourOpinion));;
router.delete("/delete-your-opinion{/:id}", asyncHandler(yourOpinionController.deleteYourOpinion));
router.get("/filters", asyncHandler(yourOpinionController.filters));
router.post("/total-hcp", asyncHandler(yourOpinionController.totalHcp));
export default router;
