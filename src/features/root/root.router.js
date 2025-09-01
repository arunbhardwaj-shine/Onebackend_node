import express from "express";
import * as globalApiController from "./root.controller.js";
const router = express.Router();

router.post("/total-hcp",globalApiController.totalHcp);
router.post("/get-country-registration-analytics", globalApiController.countryRegistartion);
router.get("/total-hcp-cron",globalApiController.calculateUserRegionStats);

export default router;