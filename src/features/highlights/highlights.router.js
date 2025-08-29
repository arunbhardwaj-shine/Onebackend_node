// src/features/highlights/highlights.router.js
import { Router } from "express";
import {
  index,
  getHighlights,
  createUpdateHighlights,
  destroyHighlight,
} from "./highlights.controller.js";
import { highlightValidator } from "./highlights.validation.js";

const router = Router();

// Fetch all posts (if needed)
router.get("/posts", index);

// Get highlights (id optional)
router.get("/get-highlights{/:id}", getHighlights);

// Create or update highlight (id optional for update)
router.post("/create-update-highlight", highlightValidator, createUpdateHighlights);
router.put("/create-update-highlight{/:id}", highlightValidator, createUpdateHighlights);

// Delete highlight
router.delete("/delete-highlight{/:id}", destroyHighlight);

export default router;
