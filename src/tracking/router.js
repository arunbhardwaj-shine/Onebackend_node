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
  deleteLinkTracking
} from "../tracking/controller.js";

const router = Router();

router.post("/tracking",insertData);
router.post("/update-tracking",updateData);
router.post("/video-tracking",insertVideoData);
router.post("/update-video-tracking",updateVideoData);
router.post("/check-user-activity",checkUserActivity);


//Api's build by shivam
router.post("/visiters",storeVistersDetails);
router.post("/store-timeline-tracking",storeTimelineActivity);
router.post("/event-registration-page-visiters",registartionPageVisitersTracking);
router.post("/track-links",linkTracking);
router.post("/delete-track-links",deleteLinkTracking);



export default router;
