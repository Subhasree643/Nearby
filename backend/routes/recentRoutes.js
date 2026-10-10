import express from 'express';
import { getRecentlyAccessed, addRecentlyAccessed } from '../controllers/recentController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/', getRecentlyAccessed);
router.post('/', addRecentlyAccessed);

export default router;
