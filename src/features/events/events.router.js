// src/features/events/events.router.js
import { Router } from "express";
import * as EventsController from "./events.controller.js";
import { eventValidationRules } from "./events.validation.js";
const router = Router();

router.route("/get-events{/:id}").get(EventsController.getEvents).post(EventsController.getEvents);   
router.post('/create-update-event', eventValidationRules, EventsController.createOrUpdateEvent);
router.put('/create-update-event{/:id}', eventValidationRules, EventsController.createOrUpdateEvent); 
router.delete("/delete-event{/:id}", EventsController.deleteEvent);
export default router;
