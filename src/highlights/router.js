import express from 'express';

// const { getHighlights } = require('./controller');
import { getAllPosts, getHighlights } from './controller.js';
const router = express.Router({strict: false});
router.get('/posts', getAllPosts);
router.get('/get-highlights/{:id}', getHighlights);

export default router;
