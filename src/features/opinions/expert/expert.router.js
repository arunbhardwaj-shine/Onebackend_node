import { Router } from 'express';
import * as expertOpinionController from './expert.controller.js';

import { expertOpinionValidation } from './expert.validation.js';
import { asyncHandler } from '../../../core/utils/shared.js';

const router = Router();
router.post("/create-update-expert-opinion{/:id}", expertOpinionValidation, asyncHandler(expertOpinionController.createUpdateExpertOpinion));
router.put("/create-update-expert-opinion{/:id}", expertOpinionValidation, asyncHandler(expertOpinionController.createUpdateExpertOpinion));
router.delete('/delete-expert-opinion/:id', asyncHandler(expertOpinionController.destroyExpertOpinion));

router.get('/get-expert-opinions{/:id}', asyncHandler(expertOpinionController.getExpertOpinions));

export default router;
