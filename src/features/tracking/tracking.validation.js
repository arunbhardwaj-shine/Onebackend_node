import { body } from "express-validator";

export const swapValidation = [
  body("drag_item")
    .notEmpty()
    .withMessage("drag_item is required")
    .isInt()
    .withMessage("drag_item must be an integer"),

  body("drop_item")
    .notEmpty()
    .withMessage("drop_item is required")
    .isInt()
    .withMessage("drop_item must be an integer")
    .custom((value, { req }) => {
      if (parseInt(value) === parseInt(req.body.drag_item)) {
        throw new Error("drop_item must be different from drag_item");
      }
      return true;
    }),
];
