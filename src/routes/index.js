// src/routes/index.js
import express from "express";
import multer from "multer";

// Core utilities
import { imageuploadaws, updateTemplate } from "../core/utils/shared.js";

// Feature routers
import highlightsRouter from "../features/highlights/highlights.router.js";
import authRouter from "../features/auth/auth.router.js";
import expertOpinionsRouter from "../features/opinions/expert/expert.router.js";
import yourOpinionsRouter from "../features/opinions/your/your.router.js";
import eventsRouter from "../features/events/events.router.js";
import promotionsRouter from "../features/tracking/promotion/promotion.router.js";
import rndRouter from "../features/rnd/rnd.router.js";
import trackingRouter from "../features/tracking/tracking.router.js";
import symposiumRouter from "../features/highlights/symposium/symposium.router.js";
import rootRouter from "../features/root/root.router.js";
import podcastRouter from "../features/podcast/podcast.router.js";
import { informedAuthMiddleware } from "../core/middlewares/auth.js";
import cronsRouter from "../features/crons/router.js";

const router = express.Router();
const uploadMiddleware = multer().single("image");

// Image-related endpoints
router.post("/update-template", multer().single("image_url"), updateTemplate);
router.post("/upload-image", uploadMiddleware, imageuploadaws);
// Feature routes
// Informed apis 
router.use("/highlights", informedAuthMiddleware, highlightsRouter);
router.use("/expert-opinions", informedAuthMiddleware, expertOpinionsRouter);
router.use("/your-opinions", informedAuthMiddleware, yourOpinionsRouter);
router.use("/events", informedAuthMiddleware, eventsRouter);
router.use("/symposium", informedAuthMiddleware, symposiumRouter);
router.use("/rnd", informedAuthMiddleware, rndRouter);
router.use("/root", informedAuthMiddleware, rootRouter);
router.use("/podcast", informedAuthMiddleware, podcastRouter);
// /Onesource frontend apis
router.use("/promotions",  promotionsRouter);
router.use("/auth",  authRouter);
router.use("/tracking", trackingRouter);
router.use('/crons', cronsRouter);

export default router;
