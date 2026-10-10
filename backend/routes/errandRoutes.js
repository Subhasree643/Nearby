import express from 'express';
import {
  createErrandChain,
  suggestSubstitute,
  getSubstitutions,
  approveSubstitution
} from '../controllers/errandController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(authMiddleware);

// Multi-Stop Errand Chaining
router.post('/chain', createErrandChain);

// AI Smart Substitute Negotiator
router.post('/substitute/suggest', suggestSubstitute);
router.get('/substitute/:orderId', getSubstitutions);
router.put('/substitute/:id/approve', approveSubstitution);

export default router;
