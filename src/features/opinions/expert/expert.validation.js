import { body } from "express-validator";

export const expertOpinionValidation = [
  body("video_url").notEmpty().isURL(),
  body("poster_url").notEmpty().isURL(),
  body("heading").notEmpty().isString().isLength({ max: 512 }),
  body("sub_heading").notEmpty().isString().isLength({ max: 256 }),
  body("video_duration").optional().isString()
];