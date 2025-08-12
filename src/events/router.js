import express from "express";
import * as yourOpinionController from "./controller.js";
const router = express.Router();

router.get("/get-events{/:id}", yourOpinionController.getEvents);
router.delete('/delete-event/:id', yourOpinionController.deleteEvent);


export default router;