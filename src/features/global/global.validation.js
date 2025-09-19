import { body, validationResult } from "express-validator";

export const validateGetAnalytics = [
  body("sectionName").notEmpty().withMessage("sectionName is required"),
];
