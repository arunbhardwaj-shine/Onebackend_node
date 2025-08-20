import { Router } from "express";
import {
  insertData,
  updateData,
  insertVideoData,
  updateVideoData,
  checkUserActivity,
} from "../tracking/controller.js";

const router = Router();

router.post("/tracking",insertData);
router.post("/update-tracking",updateData);
router.post("/video-tracking",insertVideoData);
router.post("/update-video-tracking",updateVideoData);
router.post("/check-user-activity",checkUserActivity);



export default router;
