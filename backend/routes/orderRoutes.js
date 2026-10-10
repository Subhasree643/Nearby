import express from 'express';
import {
  getOrders,
  getOrderById,
  createOrder,
  acceptOrder,
  updateOrderStatus,
  advanceOrderStep,
  cancelOrder,
  verifyDeliveryOtp,
  rateOrder,
  getPublicTracking,
  fileOrderComplaint,
  getCallAgentLink,
  getAvailableDrivers
} from '../controllers/orderController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { requireApproved } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Public Share-Tracking Route (No login required - verified by cryptographic shareToken or ID)
router.get('/public/track/:token', getPublicTracking);

// Optional Auth Middleware for driver discovery
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authMiddleware(req, res, next);
  }
  next();
};

// Available drivers query (works for both authenticated and guest customers)
router.get('/drivers/available', optionalAuth, getAvailableDrivers);

// Protected Routes (Authentication Required)
router.use(authMiddleware);
router.get('/', getOrders);
router.get('/agent/radar', (req, res, next) => {
  req.query.status = 'SEARCHING';
  return getOrders(req, res, next);
});
router.get('/:id', getOrderById);
router.post('/', createOrder);
router.post('/:id/accept', requireApproved, acceptOrder);
router.put('/:id', updateOrderStatus);
router.patch('/:id', updateOrderStatus);
router.patch('/:id/status', updateOrderStatus);
router.post('/:id/advance', advanceOrderStep);
router.post('/:id/cancel', cancelOrder);
router.post('/:id/verify-otp', requireApproved, verifyDeliveryOtp);
router.post('/:id/rate', rateOrder);
router.post('/:id/complaint', fileOrderComplaint);
router.get('/:id/call-agent', getCallAgentLink);
router.post('/:id/call-agent', getCallAgentLink);

export default router;
