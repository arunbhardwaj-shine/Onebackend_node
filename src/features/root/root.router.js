import express from "express";
import * as globalApiController from "./root.controller.js";
const router = express.Router();

router.post("/total-hcp",globalApiController.totalHcp);
router.post("/get-country-registration-analytics", globalApiController.countryRegistartion);

export default router;