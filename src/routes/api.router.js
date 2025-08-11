//api.router.js
import express from 'express';
import highlightRouter from '../highlights/router.js';
import authRoutes from '../auth/router.js';
const router = express.Router();
router.use('/highlights', highlightRouter);
router.use('/auth', authRoutes);

export default router;
