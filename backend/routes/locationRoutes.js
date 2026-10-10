import express from 'express';
import { getOrderLocation, updateLocation } from '../controllers/locationController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireApproved } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Live GPS location endpoints for customer tracking & driver telemetry
router.get('/orders/:id/location', authMiddleware, getOrderLocation);
router.post('/delivery/location', authMiddleware, requireApproved, updateLocation);

export default router;
