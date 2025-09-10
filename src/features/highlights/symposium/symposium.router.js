import { Router } from "express";

import * as symposiumController from "./symposium.controller.js";
import { validateSymposiumHighlight } from "./symposium.validation.js";
const router = Router();

router.get("/get-linked-videos", symposiumController.getLinkedVideos);
router.route("/get-symposium-highlights{/:id}").get(symposiumController.getSymposiumHighlight).post(symposiumController.getSymposiumHighlight);
router.route("/get-symposium-materials{/:id}").get(symposiumController.getSymposiumMaterialsController).post(symposiumController.getSymposiumMaterialsController);
router.delete(
  "/delete-symposium-highlight/:id",
  symposiumController.destroySymposiumHighlight
);
router
  .post(
    "/create-update-symposium-highlight",
    validateSymposiumHighlight,
    symposiumController.createUpdateSymposiumHighlight
  )
  .put(
    "/create-update-symposium-highlight/:id",
    validateSymposiumHighlight,
    symposiumController.createUpdateSymposiumHighlight
  );

export default router;
