/**
 * Firebase Cloud Messaging (FCM) Web Push Notification Service
 * Sends automated push alerts on order lifecycle changes.
 * Automatically evicts invalid or expired tokens from user profiles.
 */

import { User } from '../models/User.js';

const STATUS_NOTIFICATIONS = {
  PLACED: {
    title: 'Order Placed Successfully 📦',
    body: (o) => `Your order #${o.id} has been placed and is being matched with a nearby merchant/rider.`
  },
  CONFIRMED: {
    title: 'Order Confirmed by Merchant 🏪',
    body: (o) => `Store has confirmed order #${o.id} and is preparing your items.`
  },
  AGENT_ASSIGNED: {
    title: 'Rider Assigned 🛵',
    body: (o) => `${o.agentName || 'A delivery partner'} is heading to pick up order #${o.id}.`
  },
  PICKED_UP: {
    title: 'Package Picked Up 🎒',
    body: (o) => `Your package for order #${o.id} has been picked up from the pickup point.`
  },
  OUT_FOR_DELIVERY: {
    title: 'Out for Delivery 🚀',
    body: (o) => `Rider is on the way to your location for order #${o.id}!`
  },
  DELIVERED: {
    title: 'Order Delivered ✓',
    body: (o) => `Order #${o.id} delivered safely. Tap to rate your experience!`
  },
  CANCELLED: {
    title: 'Order Cancelled ❌',
    body: (o) => `Order #${o.id} was cancelled. ${o.cancellationReason || ''}`
  }
};

/**
 * Register FCM Web Push Token on user profile
 */
export const saveUserFcmToken = async (userId, token) => {
  if (!userId || !token) return false;
  try {
    await User.updateOne(
      { id: userId },
      { $addToSet: { fcmTokens: token.trim() } }
    );
    return true;
  } catch (err) {
    console.error('Error saving FCM token:', err);
    return false;
  }
};

/**
 * Evict FCM Web Push Token from user profile
 */
export const removeUserFcmToken = async (userId, token) => {
  if (!userId || !token) return false;
  try {
    await User.updateOne(
      { id: userId },
      { $pull: { fcmTokens: token.trim() } }
    );
    return true;
  } catch (err) {
    console.error('Error removing FCM token:', err);
    return false;
  }
};

/**
 * Dispatch Push Notification on Order Status Transition
 */
export const sendOrderStatusPush = async (order, newStatus) => {
  if (!order || !order.customerId) return { success: false, reason: 'NO_CUSTOMER' };

  try {
    const customer = await User.findOne({ id: order.customerId }).select('id fullName fcmTokens').lean();
    if (!customer || !Array.isArray(customer.fcmTokens) || customer.fcmTokens.length === 0) {
      return { success: false, reason: 'NO_FCM_TOKENS' };
    }

    const template = STATUS_NOTIFICATIONS[newStatus] || {
      title: 'Order Status Updated',
      body: (o) => `Order #${o.id} status changed to ${newStatus}.`
    };

    const title = template.title;
    const body = template.body(order);
    const validTokens = [...customer.fcmTokens];
    const invalidTokens = [];

    const fcmServerKey = process.env.FCM_SERVER_KEY || process.env.FIREBASE_MESSAGING_SERVER_KEY;

    if (fcmServerKey) {
      // Send via FCM HTTP Endpoint
      for (const token of validTokens) {
        try {
          const res = await fetch('https://fcm.googleapis.com/fcm/send', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `key=${fcmServerKey}`
            },
            body: JSON.stringify({
              to: token,
              notification: {
                title,
                body,
                icon: '/favicon.svg'
              },
              data: {
                orderId: order.id,
                status: newStatus,
                url: '/customer/orders'
              }
            })
          });

          if (!res.ok) {
            const errBody = await res.json().catch(() => ({}));
            // Identify unregistered/expired tokens
            if (
              res.status === 400 ||
              res.status === 404 ||
              errBody.results?.[0]?.error === 'NotRegistered' ||
              errBody.results?.[0]?.error === 'InvalidRegistration'
            ) {
              invalidTokens.push(token);
            }
          }
        } catch (fetchErr) {
          console.warn('FCM dispatch notice:', fetchErr.message);
        }
      }
    } else {
      console.log(`[Push Notification Simulated] Order #${order.id} -> ${newStatus} | Recipients: ${validTokens.length}`);
    }

    // Automatically remove any invalid tokens from the user profile
    if (invalidTokens.length > 0) {
      await User.updateOne(
        { id: customer.id },
        { $pull: { fcmTokens: { $in: invalidTokens } } }
      );
      console.log(`[FCM] Evicted ${invalidTokens.length} expired FCM token(s) from user ${customer.id}`);
    }

    return {
      success: true,
      dispatched: validTokens.length - invalidTokens.length,
      evicted: invalidTokens.length
    };
  } catch (err) {
    console.error('Error dispatching order push notification:', err);
    return { success: false, error: err.message };
  }
};

export default {
  saveUserFcmToken,
  removeUserFcmToken,
  sendOrderStatusPush
};
