//api.router.js
import express from 'express';
import highlightRouter from '../highlights/router.js';
const router = express.Router();
router.use('/highlights', highlightRouter);

export default router;
