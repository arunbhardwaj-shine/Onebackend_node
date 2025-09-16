import { Router } from "express";
import {
  index,
  getHighlights,
  createUpdateHighlights,
  destroyHighlight,
} from "./highlights.controller.js";
import { highlightValidator } from "./highlights.validation.js";

const router = Router();

router.get("/posts", index);

router.get("/get-highlights{/:id}", getHighlights);
router.post("/get-highlights", getHighlights);

router.post("/create-update-highlight", highlightValidator, createUpdateHighlights);
router.put("/create-update-highlight{/:id}", highlightValidator, createUpdateHighlights);

router.delete("/delete-highlight{/:id}", destroyHighlight);

export default router;
