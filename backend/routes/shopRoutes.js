import express from 'express';
import {
  getShops,
  getShopById,
  createShopOrder,
  updateShopStatus,
  addProduct,
  updateProduct,
  deleteProduct,
  acceptShopOrder,
  rejectShopOrder
} from '../controllers/shopController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware, requireApproved } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Customer / Public Shop Discovery
router.get('/', getShops);
router.get('/:id', getShopById);

// Customer Shop Order Creation
router.post('/order', authMiddleware, createShopOrder);

// Merchant Catalog & Inventory Management (Shop Owner Only)
router.put('/status', authMiddleware, roleMiddleware(['shop']), requireApproved, updateShopStatus);
router.post('/products', authMiddleware, roleMiddleware(['shop']), requireApproved, addProduct);
router.put('/products/:productId', authMiddleware, roleMiddleware(['shop']), requireApproved, updateProduct);
router.delete('/products/:productId', authMiddleware, roleMiddleware(['shop']), requireApproved, deleteProduct);

// Merchant Order Acceptance / Rejection
router.post('/orders/:id/accept', authMiddleware, roleMiddleware(['shop']), requireApproved, acceptShopOrder);
router.post('/orders/:id/reject', authMiddleware, roleMiddleware(['shop']), requireApproved, rejectShopOrder);

export default router;
