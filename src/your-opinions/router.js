import express from "express";
import * as yourOpinionController from "./controller.js";
import { asyncHandler } from "../utils/shared.js";
const router = express.Router();

router.get("/get-your-opinions{/:id}", asyncHandler(yourOpinionController.getYourOpinions));

export default router;
