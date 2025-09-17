import express from "express";
import * as yourOpinionController from "./your.controller.js";
import {validateQuestion} from "./your.validation.js";
const router = express.Router();

router.get("/get-your-opinions{/:id}",yourOpinionController.getYourOpinions);
router.post("/create-update-your-opinion{/:id}",validateQuestion, yourOpinionController.createOrUpdateYourOpinion).put("/create-update-your-opinion{/:id}",validateQuestion, yourOpinionController.createOrUpdateYourOpinion);;
router.delete("/delete-your-opinion{/:id}", yourOpinionController.deleteYourOpinion);
router.get("/filters", yourOpinionController.filters);

export default router;
