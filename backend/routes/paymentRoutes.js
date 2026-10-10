import express from 'express';
import { z } from 'zod';
import { Order } from '../models/Order.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  processOrderRefund
} from '../services/paymentService.js';

const router = express.Router();

/**
 * 1. Initialize Razorpay Online Order
 */
router.post('/create-order', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required.' });
    }

    const order = await Order.findOne({ id: orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: `Order #${orderId} not found.` });
    }

    if (order.paymentStatus === 'PAID') {
      return res.status(400).json({ success: false, message: 'Order is already marked as paid.' });
    }

    try {
      const razorpayOrder = await createRazorpayOrder(order.id, order.totalFare, {
        customerId: req.user.id,
        customerPhone: req.user.phone
      });

      order.razorpayOrderId = razorpayOrder.orderId;
      order.paymentStatus = 'UNPAID';
      await order.save();

      return res.status(200).json({
        success: true,
        data: razorpayOrder
      });
    } catch (err) {
      order.paymentStatus = 'UNPAID';
      await order.save();
      return res.status(502).json({
        success: false,
        code: 'PAYMENT_GATEWAY_ERROR',
        message: err.message || 'Payment gateway initialization failed. Order remains unpaid.'
      });
    }
  } catch (error) {
    console.error('Error creating Razorpay order:', error);
    return res.status(500).json({ success: false, message: 'Payment gateway initialization failed.' });
  }
});

/**
 * 2. Verify Razorpay Payment Signature
 * Server-authoritative: client cannot set paymentStatus directly.
 */
router.post('/verify', authMiddleware, async (req, res) => {
  try {
    const schema = z.object({
      orderId: z.string().min(1),
      razorpayOrderId: z.string().min(1),
      razorpayPaymentId: z.string().min(1),
      razorpaySignature: z.string().min(1)
    });

    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid payment verification payload.' });
    }

    const { orderId, razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;

    let isValid = false;
    try {
      isValid = verifyRazorpaySignature(razorpayOrderId, razorpayPaymentId, razorpaySignature);
    } catch (err) {
      return res.status(500).json({
        success: false,
        code: 'SIGNATURE_VERIFICATION_ERROR',
        message: err.message
      });
    }

    if (!isValid) {
      return res.status(400).json({
        success: false,
        code: 'PAYMENT_VERIFICATION_FAILED',
        message: 'Invalid digital payment signature. Transaction could not be verified.'
      });
    }

    const order = await Order.findOne({ id: orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Idempotent check
    if (order.paymentStatus === 'PAID' && order.razorpayPaymentId === razorpayPaymentId) {
      return res.status(200).json({
        success: true,
        idempotent: true,
        message: 'Payment already verified and recorded.',
        data: {
          orderId: order.id,
          paymentStatus: 'PAID',
          paymentId: razorpayPaymentId
        }
      });
    }

    order.paymentStatus = 'PAID';
    order.paymentMethod = 'ONLINE';
    order.razorpayPaymentId = razorpayPaymentId;
    order.razorpaySignature = razorpaySignature;
    order.statusHistory.push({
      status: order.status,
      at: new Date(),
      by: req.user?.id || 'ONLINE_PAYMENT',
      reason: `Online payment verified successfully: ${razorpayPaymentId}`
    });
    await order.save();

    const io = req.app?.get('io');
    if (io) {
      io.to(`order_${order.id}`).emit('payment_updated', {
        orderId: order.id,
        paymentStatus: 'PAID',
        paymentMethod: 'ONLINE',
        paymentId: razorpayPaymentId
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Payment verified and captured successfully!',
      data: {
        orderId: order.id,
        paymentStatus: 'PAID',
        paymentId: razorpayPaymentId
      }
    });
  } catch (error) {
    console.error('Error verifying payment:', error);
    return res.status(500).json({ success: false, message: 'Server error during payment verification.' });
  }
});

/**
 * 3. Server Webhook Endpoint for Razorpay Events
 * Verifies X-Razorpay-Signature using raw request body and RAZORPAY_WEBHOOK_SECRET.
 * Handles payment.captured and payment.failed idempotently.
 */
router.post('/webhook', async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature'];
    if (!signature) {
      return res.status(400).json({
        success: false,
        code: 'MISSING_SIGNATURE',
        message: 'X-Razorpay-Signature header is missing.'
      });
    }

    // Extract raw body for HMAC cryptographic verification
    const rawBody = req.rawBody
      ? req.rawBody
      : Buffer.isBuffer(req.body)
      ? req.body
      : typeof req.body === 'string'
      ? req.body
      : JSON.stringify(req.body);

    let isSignatureValid = false;
    try {
      isSignatureValid = verifyWebhookSignature(rawBody, signature);
    } catch (err) {
      return res.status(500).json({
        success: false,
        code: 'WEBHOOK_CONFIG_ERROR',
        message: err.message
      });
    }

    if (!isSignatureValid) {
      return res.status(400).json({
        success: false,
        code: 'INVALID_WEBHOOK_SIGNATURE',
        message: 'Invalid webhook signature.'
      });
    }

    let event = req.body;
    if (Buffer.isBuffer(event) || typeof event === 'string') {
      try {
        event = JSON.parse(event.toString('utf8'));
      } catch {
        return res.status(400).json({ success: false, message: 'Invalid JSON webhook payload.' });
      }
    }

    const eventType = event.event;
    console.log(`[Payment Webhook] Authenticated event: ${eventType}`);

    if (eventType === 'payment.captured') {
      const paymentEntity = event.payload?.payment?.entity;
      if (!paymentEntity) {
        return res.status(400).json({ success: false, message: 'Missing payment entity in payload.' });
      }

      const paymentId = paymentEntity.id;
      const razorpayOrderId = paymentEntity.order_id;
      const orderReceipt = paymentEntity.notes?.nearbyOrderId || paymentEntity.notes?.orderId || paymentEntity.receipt;

      const order = await Order.findOne({
        $or: [
          ...(orderReceipt ? [{ id: orderReceipt }] : []),
          ...(razorpayOrderId ? [{ razorpayOrderId }] : []),
          ...(paymentId ? [{ razorpayPaymentId: paymentId }] : [])
        ]
      });

      if (!order) {
        return res.status(200).json({ status: 'ok', message: 'Order not found for payment entity.' });
      }

      // Idempotency: Ignore repeated events for the same payment id
      if (order.paymentStatus === 'PAID' && order.razorpayPaymentId === paymentId) {
        return res.status(200).json({
          status: 'ok',
          idempotent: true,
          message: `Payment ${paymentId} already processed for order ${order.id}.`
        });
      }

      order.paymentStatus = 'PAID';
      order.paymentMethod = 'ONLINE';
      order.razorpayPaymentId = paymentId;
      if (razorpayOrderId && !order.razorpayOrderId) {
        order.razorpayOrderId = razorpayOrderId;
      }
      order.statusHistory.push({
        status: order.status,
        at: new Date(),
        by: 'RAZORPAY_WEBHOOK',
        reason: `Payment captured via webhook: ${paymentId}`
      });
      await order.save();

      const io = req.app?.get('io');
      if (io) {
        io.to(`order_${order.id}`).emit('payment_updated', {
          orderId: order.id,
          paymentStatus: 'PAID',
          paymentMethod: 'ONLINE',
          paymentId
        });
      }

      return res.status(200).json({
        status: 'ok',
        orderId: order.id,
        paymentStatus: 'PAID',
        paymentId
      });
    }

    if (eventType === 'payment.failed') {
      const paymentEntity = event.payload?.payment?.entity;
      if (!paymentEntity) {
        return res.status(400).json({ success: false, message: 'Missing payment entity in payload.' });
      }

      const paymentId = paymentEntity.id;
      const razorpayOrderId = paymentEntity.order_id;
      const orderReceipt = paymentEntity.notes?.nearbyOrderId || paymentEntity.notes?.orderId || paymentEntity.receipt;

      const order = await Order.findOne({
        $or: [
          ...(orderReceipt ? [{ id: orderReceipt }] : []),
          ...(razorpayOrderId ? [{ razorpayOrderId }] : []),
          ...(paymentId ? [{ lastFailedPaymentId: paymentId }] : [])
        ]
      });

      if (!order) {
        return res.status(200).json({ status: 'ok', message: 'Order not found for payment entity.' });
      }

      // If already paid, do not overwrite with failed
      if (order.paymentStatus === 'PAID') {
        return res.status(200).json({
          status: 'ok',
          idempotent: true,
          message: `Order ${order.id} is already marked PAID. Ignoring stale payment.failed event.`
        });
      }

      // Idempotency: Ignore repeated failure events for the same payment id
      if (order.paymentStatus === 'FAILED' && order.lastFailedPaymentId === paymentId) {
        return res.status(200).json({
          status: 'ok',
          idempotent: true,
          message: `Payment failure for ${paymentId} already recorded for order ${order.id}.`
        });
      }

      order.paymentStatus = 'FAILED';
      order.lastFailedPaymentId = paymentId;
      order.statusHistory.push({
        status: order.status,
        at: new Date(),
        by: 'RAZORPAY_WEBHOOK',
        reason: `Payment failed via webhook: ${paymentId} (${paymentEntity?.error_description || paymentEntity?.error_code || 'Declined'})`
      });
      await order.save();

      const io = req.app?.get('io');
      if (io) {
        io.to(`order_${order.id}`).emit('payment_updated', {
          orderId: order.id,
          paymentStatus: 'FAILED',
          paymentId,
          reason: paymentEntity?.error_description || 'Payment failed'
        });
      }

      return res.status(200).json({
        status: 'ok',
        orderId: order.id,
        paymentStatus: 'FAILED',
        paymentId
      });
    }

    return res.status(200).json({ status: 'ok', unhandled: true, event: eventType });
  } catch (error) {
    console.error('Webhook error:', error);
    return res.status(500).json({ success: false, message: 'Server error processing webhook.' });
  }
});

/**
 * 4. Process Refund on Cancellation
 */
router.post('/refund/:orderId', authMiddleware, async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await Order.findOne({ id: orderId });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Only customer or admin can request refund
    if (req.user.role !== 'admin' && order.customerId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const refundResult = await processOrderRefund(order, req.body.reason || 'Customer cancellation');
    if (!refundResult.success) {
      return res.status(400).json(refundResult);
    }

    return res.status(200).json(refundResult);
  } catch (error) {
    return res.status(500).json({ success: false, message: error.message || 'Failed to process refund.' });
  }
});

export default router;
