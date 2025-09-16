// src/routes/index.js
import express from "express";
import multer from "multer";

// Core utilities
import { imageUploadAws, updateTemplate } from "../core/utils/shared.js";
import { informedAuthMiddleware } from "../core/middlewares/auth.js";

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
import cronsRouter from "../features/crons/router.js";

const router = express.Router();
const upload = multer();

// Image-related endpoints
router.post("/update-template", upload.single("image_url"), updateTemplate);
router.post("/upload-image", upload.single("image"), imageUploadAws);

// Routes requiring informedAuthMiddleware
const protectedRoutes = [
  ["/highlights", highlightsRouter],
  ["/expert-opinions", expertOpinionsRouter],
  ["/your-opinions", yourOpinionsRouter],
  ["/events", eventsRouter],
  ["/symposium", symposiumRouter],
  ["/rnd", rndRouter],
  ["/root", rootRouter],
  ["/podcast", podcastRouter],
];

protectedRoutes.forEach(([path, route]) =>
  router.use(path, informedAuthMiddleware, route)
);

// Public routes
router.use("/promotions", promotionsRouter);
router.use("/auth", authRouter);
router.use("/tracking", trackingRouter);
router.use("/crons", cronsRouter);

export default router;
