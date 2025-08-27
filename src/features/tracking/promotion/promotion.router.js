import { Router } from "express";
import { storeEahadData,storeWFHData,storeUserProPageActivity } from "./promotion.controller.js";
const router = Router();


//permotional pages tracking
router.post("/eahad-tracking", storeEahadData);
router.post("/wfh-tracking", storeWFHData);
router.post("/track-user-activity", storeUserProPageActivity);

export default router;