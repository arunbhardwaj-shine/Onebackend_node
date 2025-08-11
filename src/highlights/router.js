// routes/post.router.js
import { Router } from 'express';
import {
    index,
    getHighlights,
    createUpdateHighlights,
    destroyHighlight
} from '../highlights/controller.js';

const router = Router();

router.get('/posts', index);

router.route('/get-highlights/{:id}')
    .get(getHighlights)
    .post(getHighlights);

router.route('/create-update-highlight/{:id}')
    .post(createUpdateHighlights)
    .put(createUpdateHighlights);

router.delete('/delete-highlight/:id', destroyHighlight);

export default router;
