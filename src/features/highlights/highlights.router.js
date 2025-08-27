// src/features/highlights/highlights.router.js
import { Router } from "express";
import {
  index,
  getHighlights,
  createUpdateHighlights,
  destroyHighlight,
} from "./highlights.controller.js";

const router = Router();

// Fetch all posts (if needed)
router.get("/posts", index);

// Get highlights (id optional)
router.get("/get-highlights{/:id}", getHighlights);

// Create or update highlight (id optional for update)
router.post("/create-highlight", createUpdateHighlights);
router.put("/update-highlight{/:id}", createUpdateHighlights);

// Delete highlight
router.delete("/delete-highlight{/:id}", destroyHighlight);

export default router;
