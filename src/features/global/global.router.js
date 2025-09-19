import express from "express";
import * as globalApiController from "./global.controller.js";
const router = express.Router();

router.post("/total-hcp",globalApiController.totalHcp);
router.post("/get-country-registration-analytics", globalApiController.countryRegistrations);
router.get("/total-hcp-cron",globalApiController.calculateUserRegionStats);


router.post("/get-analytics",globalApiController.getAnalytics);

// Dashboard API's And Cron
router.get("/get-dashboard-data",globalApiController.getDashboardData);
router.get("/dashboard-cron",globalApiController.dashboardCron);

export default router;