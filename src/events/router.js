import express from "express";
import * as yourOpinionController from "./controller.js";
const router = express.Router();

router.get("/get-events{/:id}", yourOpinionController.getEvents);


export default router;