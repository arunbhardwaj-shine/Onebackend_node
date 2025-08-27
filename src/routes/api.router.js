import express from "express";
import { imageuploadaws, updateTemplate} from "../utils/shared.js";
import highlightRouter from "../highlights/router.js";
import authRouter from "../auth/router.js";
import expertOpinionRouter from "../expert-opinions/router.js";
import yourOpinionRouter from "../your-opinions/router.js";
import eventRouter from "../events/router.js";
import promotionRouter from "../promotion-page-tracking/router.js";
import rndRouter from "../rnd/router.js";
import trackRouter from "../tracking/router.js";
import symposiumRouter from "../symposium-highlights/router.js";
import multer from "multer";

const router = express.Router();
const uploadMiddleware = multer().single('image');
router.post("/update-template",multer().single('image_url'),updateTemplate)
router.post("/upload-image",uploadMiddleware,imageuploadaws)
router.use("/highlights", highlightRouter);
router.use("/expert-opinions", expertOpinionRouter);
router.use("/rnd", rndRouter);
router.use("/your-opinions", yourOpinionRouter);
router.use("/events", eventRouter);
router.use("/promotions", promotionRouter);
router.use("/auth", authRouter);
router.use("/tracking", trackRouter);
router.use("/symposium", symposiumRouter);


export default router;
