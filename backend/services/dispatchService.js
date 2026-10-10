import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { calculateHaversineDistance } from './travelEstimate.js';
import { emitOrderStatusUpdate } from '../sockets/locationSocket.js';

/**
 * Find nearest online approved delivery agents for an order
 * @param {number} pickupLat
 * @param {number} pickupLng
 * @param {number} maxRadiusKm
 */
export const findNearestAgents = async (pickupLat, pickupLng, maxRadiusKm = 7.0) => {
  const onlineAgents = await User.find({
    role: 'agent',
    isVerified: true,
    isOnline: true,
    isActive: true
  }).lean();

  const candidates = [];

  for (const agent of onlineAgents) {
    const lat = agent.currentLatitude || agent.agentLocation?.coordinates?.[1] || 12.9784;
    const lng = agent.currentLongitude || agent.agentLocation?.coordinates?.[0] || 77.6408;

    const distanceKm = calculateHaversineDistance(pickupLat, pickupLng, lat, lng);
    if (distanceKm <= maxRadiusKm) {
      candidates.push({
        ...agent,
        distanceKm,
        etaMinutes: Math.round((distanceKm / 22) * 60) + 3
      });
    }
  }

  // Sort by closest proximity
  candidates.sort((a, b) => a.distanceKm - b.distanceKm);
  return candidates;
};

/**
 * Offer an order to the nearest available agent with a 30-second accept window
 */
export const autoAssignNextAgent = async (orderId, io) => {
  try {
    const order = await Order.findOne({ id: orderId });
    if (!order || order.status !== 'PLACED') {
      return null;
    }

    const pickupLat = order.pickupLat || 12.9784;
    const pickupLng = order.pickupLng || 77.6408;

    const agents = await findNearestAgents(pickupLat, pickupLng, 10.0);
    if (agents.length === 0) {
      console.log(`ℹ️ No online agents within radar for order #${orderId}`);
      return null;
    }

    const chosen = agents[0];
    const offeredAt = new Date();
    const expiresAt = new Date(Date.now() + 30 * 1000); // 30 second timeout

    await User.updateOne(
      { id: chosen.id },
      {
        currentAssignment: {
          orderId: order.id,
          offeredAt,
          expiresAt
        }
      }
    );

    // Notify agent via WebSockets if io available
    if (io) {
      io.to(`agent_${chosen.id}`).emit('delivery_offer', {
        orderId: order.id,
        pickupArea: order.pickupArea || order.pickupStreet,
        dropArea: order.dropArea || order.dropStreet,
        earningsEstimate: Math.round(order.totalFare * 0.75),
        distanceKm: order.distanceKm,
        expiresInSeconds: 30
      });
    }

    return {
      agentId: chosen.id,
      agentName: chosen.fullName,
      distanceKm: chosen.distanceKm,
      expiresAt
    };
  } catch (err) {
    console.error('Auto-assignment error:', err);
    return null;
  }
};

export default {
  findNearestAgents,
  autoAssignNextAgent
};
