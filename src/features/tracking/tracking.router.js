import { Router } from "express";
import {
  insertData,
  updateData,
  insertVideoData,
  updateVideoData,
  checkUserActivity,
  storeVistersDetails,
  storeTimelineActivity,
  registartionPageVisitersTracking,
  linkTracking,
  deleteLinkTracking,
  storeSymposiumTrackingData,
  storeOrUpdatePreviewVideoTracking,
  makeLive,
  swapPositions,
} from "../tracking/tracking.controller.js";
import { swapValidation } from "../tracking/tracking.validation.js";

const router = Router();

router.post("/tracking", insertData);
router.post("/update-tracking", updateData);
router.post("/video-tracking", insertVideoData);
router.post("/update-video-tracking", updateVideoData);
router.post("/check-user-activity", checkUserActivity);
router.post("/symposium-tracking", storeSymposiumTrackingData);
router.post("/preview-video-tracking", storeOrUpdatePreviewVideoTracking);

//move these api's to different controller
router.get("/make-live/:type/:id", makeLive);
router.post("/swap/:type", swapValidation, swapPositions);


//Api's build by shivam
router.post("/visiters", storeVistersDetails);
router.post("/store-timeline-tracking", storeTimelineActivity);
router.post(
  "/event-registration-page-visiters",
  registartionPageVisitersTracking
);
router.post("/track-links", linkTracking);
router.post("/delete-track-links", deleteLinkTracking);

export default router;
