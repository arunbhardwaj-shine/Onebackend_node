import { body ,check} from 'express-validator';
export const validateQuestion = [
  body("question_title")
    .notEmpty()
    .withMessage("Question title is required")
    .isString()
    .isLength({ max: 512 }),

  body("question_type")
    .notEmpty()
    .withMessage("Question type is required")
    .isString()
    .isLength({ min: 3, max: 255 }),

  check("option").custom((value, { req }) => {
    if (req.body.question_type !== "input" && (!value || value.length === 0)) {
      throw new Error("Options are required for non-input type questions");
    }
    return true;
  }),

  check("option.*.id")
    .optional()
    .isInt()
    .withMessage("Option id must be integer"),

  check("option.*.question_option").custom((value, { req }) => {
    if (req.body.question_type !== "input" && !value) {
      throw new Error("Option text is required for each option");
    }
    return true;
  }),
];


