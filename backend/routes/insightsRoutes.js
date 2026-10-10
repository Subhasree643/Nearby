import express from 'express';
import { getDeliveryInsights } from '../controllers/insightsController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/delivery-metrics', getDeliveryInsights);

export default router;
