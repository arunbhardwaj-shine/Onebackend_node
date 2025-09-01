import { body } from "express-validator";

export const podcastValidation = [
  body("heading")
    .notEmpty()
    .withMessage("Heading is required")
    .isLength({ min: 5, max: 512 })
    .withMessage("Heading must be between 5 and 512 characters"),

  body("sub_heading")
    .notEmpty()
    .withMessage("Sub heading is required")
    .isLength({ min: 5, max: 255 })
    .withMessage("Sub heading must be between 5 and 255 characters"),

  body("podcast_url").notEmpty().withMessage("podcast_url is required"),
];
