//api.router.js
import express from 'express';
import highlightRouter from '../highlights/router.js';
import authRoutes from '../auth/router.js';
import  getExpertOpinions  from '../expert-opinions/router.js';
const router = express.Router({mergeParams: false});
router.use('/highlights', highlightRouter);
router.use('/expert-opinions', getExpertOpinions);
router.use('/auth', authRoutes);

export default router;
