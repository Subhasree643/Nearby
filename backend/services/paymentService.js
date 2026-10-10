import crypto from 'crypto';
import { Order } from '../models/Order.js';

/**
 * Create a Razorpay Order
 * If in production (NODE_ENV === 'production'):
 * Strictly requires RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET, and never falls back to sandbox.
 * If in development/test (NODE_ENV !== 'production'):
 * Allows sandbox mock mode, clearly labelled in the response.
 */
export const createRazorpayOrder = async (orderId, amountRupees, notes = {}) => {
  // 4. Money amounts: stored as integer paise; confirm there is no floating point arithmetic in fare or payment code.
  const amountPaise = Math.round(Number(amountRupees) * 100);
  const currency = 'INR';

  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const isProduction = process.env.NODE_ENV === 'production';

  if (isProduction && (!keyId || !keySecret)) {
    throw new Error('Razorpay credentials (RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET) are missing. Sandbox fallback is strictly disabled in production.');
  }

  if (keyId && keySecret) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency,
          receipt: orderId,
          notes: {
            nearbyOrderId: orderId,
            ...notes
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        return {
          success: true,
          provider: 'razorpay_live',
          isSandbox: false,
          orderId: data.id,
          amount: data.amount,
          currency: data.currency,
          keyId
        };
      }

      const errData = await response.json().catch(() => ({}));
      const errMsg = errData.error?.description || `Razorpay API order creation failed with HTTP ${response.status}`;
      if (isProduction) {
        throw new Error(errMsg);
      }
      console.warn(`Razorpay API notice in non-production mode: ${errMsg}. Falling back to sandbox mode.`);
    } catch (err) {
      if (isProduction) {
        throw err;
      }
      console.warn('Razorpay API request notice, falling back to sandbox mode:', err.message);
    }
  }

  // Sandbox / Local Development Mode (strictly when NODE_ENV !== 'production')
  const mockRazorpayOrderId = `order_mock_${crypto.randomBytes(8).toString('hex')}`;
  return {
    success: true,
    provider: 'razorpay_sandbox',
    isSandbox: true,
    sandboxNotice: 'Running in sandbox/mock development mode. Online payments are simulated.',
    orderId: mockRazorpayOrderId,
    amount: amountPaise,
    currency,
    keyId: keyId || 'rzp_test_nearby_sandbox'
  };
};

/**
 * Verify Razorpay Payment Signature
 * Computes HMAC SHA256 of `razorpay_order_id + "|" + razorpay_payment_id`
 */
export const verifyRazorpaySignature = (razorpayOrderId, razorpayPaymentId, razorpaySignature) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || (!isProduction ? 'nearby_razorpay_secret_test' : null);

  if (!keySecret) {
    throw new Error('RAZORPAY_KEY_SECRET is required to verify payment signatures in production.');
  }

  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    return false;
  }

  const generatedSignature = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const genBuf = Buffer.from(generatedSignature, 'utf8');
  const sigBuf = Buffer.from(razorpaySignature, 'utf8');

  if (genBuf.length !== sigBuf.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(genBuf, sigBuf);
  } catch {
    return false;
  }
};

/**
 * Verify Razorpay Webhook Signature using HMAC SHA-256
 * @param {Buffer|string} rawBody - Raw unparsed webhook request body
 * @param {string} signature - Value from 'X-Razorpay-Signature' header
 * @param {string} [secret] - Secret override or RAZORPAY_WEBHOOK_SECRET
 */
export const verifyWebhookSignature = (rawBody, signature, secret) => {
  const isProduction = process.env.NODE_ENV === 'production';
  const webhookSecret = secret || process.env.RAZORPAY_WEBHOOK_SECRET || (!isProduction ? 'nearby_webhook_secret_test' : null);

  if (!webhookSecret) {
    if (isProduction) {
      throw new Error('RAZORPAY_WEBHOOK_SECRET is required to verify webhook signatures in production.');
    }
    return false;
  }

  if (!rawBody || !signature) {
    return false;
  }

  const payload = Buffer.isBuffer(rawBody) ? rawBody : Buffer.from(rawBody, 'utf8');

  const expectedSignature = crypto
    .createHmac('sha256', webhookSecret)
    .update(payload)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedSignature, 'utf8');
  const sigBuf = Buffer.from(signature, 'utf8');

  if (expectedBuf.length !== sigBuf.length) {
    return false;
  }

  try {
    return crypto.timingSafeEqual(expectedBuf, sigBuf);
  } catch {
    return false;
  }
};

/**
 * Process Refund for Cancelled Order
 * Rule: Full refund if cancelled before PICKED_UP; non-refundable once driver picked up.
 */
export const processOrderRefund = async (order, cancellationReason) => {
  if (order.paymentStatus !== 'PAID') {
    return {
      success: false,
      code: 'ORDER_NOT_PAID',
      reason: 'NOT_PAID',
      message: 'Order was not paid online. No refund necessary.'
    };
  }

  const nonRefundableStates = ['PICKED_UP', 'OUT_FOR_DELIVERY', 'DELIVERED'];
  if (nonRefundableStates.includes(order.status)) {
    return {
      success: false,
      code: 'REFUND_INELIGIBLE_STAGE',
      reason: 'POLICY_NON_REFUNDABLE',
      message: 'Orders cancelled after pickup are non-refundable per platform terms.'
    };
  }

  const refundId = `ref_${crypto.randomBytes(8).toString('hex')}`;
  const refundAmountPaise = Math.round(Number(order.totalFare || 0) * 100);

  // If Razorpay live credentials exist, trigger refund API
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  const isProduction = process.env.NODE_ENV === 'production';

  if (keyId && keySecret && order.razorpayPaymentId && !order.razorpayPaymentId.startsWith('pay_mock_')) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const response = await fetch(`https://api.razorpay.com/v1/payments/${order.razorpayPaymentId}/refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: authHeader
        },
        body: JSON.stringify({
          amount: refundAmountPaise,
          notes: {
            orderId: order.id,
            reason: cancellationReason
          }
        })
      });

      if (!response.ok && isProduction) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(`Razorpay refund failed: ${errData.error?.description || response.statusText}`);
      }
    } catch (err) {
      if (isProduction) {
        throw err;
      }
      console.warn('Razorpay live refund notice:', err.message);
    }
  }

  order.paymentStatus = 'REFUNDED';
  order.refundId = refundId;
  order.refundStatus = 'PROCESSED';
  order.refundAmount = order.totalFare;
  await order.save();

  return {
    success: true,
    refundId,
    refundAmount: order.totalFare,
    refundAmountPaise,
    amount: order.totalFare,
    message: `₹${order.totalFare} refunded successfully to original payment method.`
  };
};

export default {
  createRazorpayOrder,
  verifyRazorpaySignature,
  verifyWebhookSignature,
  processOrderRefund
};
