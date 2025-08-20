//api.router.js
import express from "express";
import highlightRouter from "../highlights/router.js";
import authRoutes from "../auth/router.js";
import expertOpinionRouter from "../expert-opinions/router.js";
import yourOpinionRouter from "../your-opinions/router.js";
import eventRouter from "../events/router.js";
import rndRouter from "../rnd/router.js";
const router = express.Router({ mergeParams: false });
router.use("/highlights", highlightRouter);
router.use("/expert-opinions", expertOpinionRouter);
router.use("/rnd", rndRouter);
// router.use("/your-opinions", yourOpinionRouter);
router.use('/events', eventRouter);


router.use("/auth", authRoutes);

export default router;

