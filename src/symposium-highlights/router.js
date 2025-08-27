import { Router } from "express";

import * as symposiumController from "../symposium-highlights/controller.js";
import { validateSymposiumHighlight } from "./validation.js";
const router = Router();

router.get("/get-linked-videos", symposiumController.getLinkedVideos);
router.post(
  "/delete-symposium-highlight/:id",
  symposiumController.destroySymposiumHighlight
);
router
  .post(
    "/create-update-symposium-highlight/:id",
    validateSymposiumHighlight,
    symposiumController.createUpdateSymposiumHighlight
  )
  .put(
    "/create-update-symposium-highlight/:id",
    validateSymposiumHighlight,
    symposiumController.createUpdateSymposiumHighlight
  );

export default router;
