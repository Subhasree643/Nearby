import express from 'express';
import {
  handleChatMessage,
  getChatHistory,
  getOrderChatHistory,
  sendOrderChatMessage
} from '../controllers/chatController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = express.Router();

// Optional auth: populate req.user if token provided, otherwise continue as guest
const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = { id: 'guest_visitor', fullName: 'Guest Visitor' };
    return next();
  }
  return authMiddleware(req, res, next);
};

router.post('/', optionalAuth, handleChatMessage);
router.get('/history', optionalAuth, getChatHistory);

// Order in-app chat (Customer <-> Assigned Agent)
router.get('/order/:orderId', authMiddleware, getOrderChatHistory);
router.post('/order/:orderId', authMiddleware, sendOrderChatMessage);

export default router;
