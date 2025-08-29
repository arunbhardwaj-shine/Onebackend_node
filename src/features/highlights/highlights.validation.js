import { body } from "express-validator";

export const highlightValidator = [
  body("image")
    .notEmpty().withMessage("Image is required")
    .isURL().withMessage("Image must be a valid URL"),

  body("highlight_type")
    .optional()
    .isString().withMessage("Highlight type must be a string"),

  body("heading")
    .notEmpty().withMessage("Heading is required")
    .isString().withMessage("Heading must be a string")
    .isLength({ max: 512 }).withMessage("Heading can be at most 512 characters"),

  body("sub_heading")
    .optional()
    .isString().withMessage("Sub heading must be a string")
    .isLength({ max: 256 }).withMessage("Sub heading can be at most 256 characters"),

  body("content")
    .optional()
    .isString().withMessage("Content must be a string"),

  body("attach_content")
    .optional(),

  body("content_id")
    .optional() 
];
