import { Router } from 'express';
import * as expertOpinionController from '../expert-opinions/controller.js';
import { asyncHandler } from '../utils/shared.js';
import { expertOpinionValidation } from './validation.js';

const router = Router();
router.post("/create-update-expert-opinion{/:id}", expertOpinionValidation, expertOpinionController.createUpdateExpertOpinion);
router.put("/create-update-expert-opinion{/:id}", expertOpinionValidation, expertOpinionController.createUpdateExpertOpinion);
router.delete('/delete-expert-opinion/:id', asyncHandler(expertOpinionController.destroyExpertOpinion));

router.get('/get-expert-opinions{/:id}', asyncHandler(expertOpinionController.getExpertOpinions));

export default router;
