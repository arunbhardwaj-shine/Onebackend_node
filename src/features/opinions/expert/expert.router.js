import { Router } from "express";
import * as expertOpinionController from "./expert.controller.js";
import { expertOpinionValidation } from "./expert.validation.js";
const router = Router();
router.post(
  "/create-update-expert-opinion{/:id}",
  expertOpinionValidation,
  expertOpinionController.createOrUpdateExpertOpinion
);
router.put(
  "/create-update-expert-opinion{/:id}",
  expertOpinionValidation,
  expertOpinionController.createOrUpdateExpertOpinion
);
router.delete(
  "/delete-expert-opinion/:id",
  expertOpinionController.deleteExpertOpinion
);

router.get(
  "/get-expert-opinions{/:id}",
  expertOpinionController.getExpertOpinions
);

export default router;
