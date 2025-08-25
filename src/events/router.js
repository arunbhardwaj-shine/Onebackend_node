import express from "express";
import * as eventController from "./controller.js";
import { eventValidationRules } from "./validation.js";
const router = express.Router();

router.route("/get-events{/:id}").get(eventController.getEvents).post(eventController.getEvents);   
router.post('/create-update-event', eventValidationRules, eventController.createUpdateEvent);
router.put('/create-update-event{/:id}', eventValidationRules, eventController.createUpdateEvent); 
router.delete("/delete-event{/:id}", eventController.deleteEvent);
export default router;
