import express from "express";
import * as yourOpinionController from "./your.controller.js";
import {validateQuestion} from "./your.validation.js";
import { asyncHandler } from "../../../core/utils/shared.js";
const router = express.Router();

router.get("/get-your-opinions{/:id}", asyncHandler(yourOpinionController.getYourOpinions));
router.post("/create-update-your-opinion{/:id}",validateQuestion, yourOpinionController.createUpdateYourOpinion).put("/create-update-your-opinion{/:id}",validateQuestion, yourOpinionController.createUpdateYourOpinion);;
router.delete("/delete-your-opinion{/:id}", yourOpinionController.deleteYourOpinion);
router.get("/filters", yourOpinionController.filters);

export default router;
