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
import globalRouter from "../globalApi/globalApi.router.js";
const router = express.Router();
const uploadMiddleware = multer().single("image");

// Image-related endpoints
router.post("/update-template", multer().single("image_url"), updateTemplate);
router.post("/upload-image", uploadMiddleware, imageuploadaws);

//global routes
router.use("/global", globalRouter);

// Feature routes
router.use("/highlights", highlightsRouter);
router.use("/expert-opinions", expertOpinionsRouter);
router.use("/your-opinions", yourOpinionsRouter);
router.use("/events", eventsRouter);
router.use("/promotions", promotionsRouter);
router.use("/auth", authRouter);
router.use("/tracking", trackingRouter);
router.use("/rnd", rndRouter);
router.use("/symposium", symposiumRouter);


export default router;
