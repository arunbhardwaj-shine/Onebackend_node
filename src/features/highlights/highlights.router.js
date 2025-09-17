import { Router } from "express";
import {
  index,
  getHighlights,
  createOrUpdateHighlights,
  deleteHighlight,
} from "./highlights.controller.js";
import { highlightValidator } from "./highlights.validation.js";

const router = Router();

router.get("/posts", index);

router.get("/get-highlights{/:id}", getHighlights);
router.post("/get-highlights", getHighlights);

router.post("/create-update-highlight", highlightValidator, createOrUpdateHighlights);
router.put("/create-update-highlight{/:id}", highlightValidator, createOrUpdateHighlights);

router.delete("/delete-highlight{/:id}", deleteHighlight);

export default router;
