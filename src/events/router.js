import express from "express";
import * as eventController from "./controller.js";
const router = express.Router();

router.delete("/delete-event/:id", eventController.deleteEvent);
router.route("/get-events{/:id}").get(eventController.getEvents).post(eventController.getEvents);


// router.post(
//   "/create-update-event/:id?",
//   eventController.createUpdateEvent
// );
router.get("/check-live-event", eventController.checkLiveEvent);
router.get("/check-live-event-rd{/:eventCode}", eventController.checkLiveEventRd);
// router.get("/events/filters", eventController.getFilters);

export default router;
