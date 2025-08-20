import { Router } from "express";
import {
  insertData,
  updateData,
  insertVideoData,
  updateVideoData,
  checkUserActivity,
} from "../tracking/controller.js";

const router = Router();

router.route("/tracking").post(insertData);
router.route("/update-tracking").post(updateData);
router.route("/video-tracking").post(insertVideoData);
router.route("/update-video-tracking").post(updateVideoData);
router.route("/check-user-activity").post(checkUserActivity);

export default router;
