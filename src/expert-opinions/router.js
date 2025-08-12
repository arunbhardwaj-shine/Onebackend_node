import { Router } from 'express';
import * as expertOpinionController from '../expert-opinions/controller.js';
import { asyncHandler } from '../utils/shared.js';

const router = Router();
router
  .route("/create-update-expert-opinion{/:id}")
  .post(expertOpinionController.createUpdateExpertOpinion)
  .put(expertOpinionController.createUpdateExpertOpinion);
router.delete('/delete-expert-opinion/:id', asyncHandler(expertOpinionController.destroyExpertOpinion));

router.get('/get-expert-opinions{/:id}', asyncHandler(expertOpinionController.getExpertOpinions));

export default router;
