import express from 'express';
import { z } from 'zod';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { authMiddleware } from '../middleware/authMiddleware.js';
import { roleMiddleware, requireApproved } from '../middleware/roleMiddleware.js';
import { calculateHaversineDistance } from '../services/travelEstimate.js';

const router = express.Router();

router.use(authMiddleware);
router.use(roleMiddleware(['agent', 'admin']));
router.use(requireApproved);

/**
 * Toggle Driver Online / Offline Status
 */
router.post('/toggle-online', async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });
    if (!user) {
      return res.status(404).json({ success: false, message: 'Agent not found.' });
    }

    user.isOnline = !user.isOnline;
    await user.save();

    return res.status(200).json({
      success: true,
      isOnline: user.isOnline,
      message: `You are now ${user.isOnline ? 'ONLINE and ready for delivery requests' : 'OFFLINE'}.`
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to toggle online status.' });
  }
});

/**
 * COD Cash-in-Hand Ledger & Remittance Status
 */
router.get('/cod-ledger', async (req, res) => {
  try {
    const agent = await User.findOne({ id: req.user.id });
    if (!agent) {
      return res.status(404).json({ success: false, message: 'Agent not found.' });
    }

    // Find delivered COD orders completed by this agent
    const codOrders = await Order.find({
      agentId: agent.id,
      paymentMethod: 'COD',
      status: 'DELIVERED'
    })
      .sort({ completedAt: -1 })
      .limit(30)
      .lean();

    const totalCashCollected = codOrders.reduce((sum, o) => sum + (o.codAmount || o.totalFare || 0), 0);
    const maxCodLimit = agent.codMaxLimit || 10000;
    const remainingLimit = Math.max(0, maxCodLimit - totalCashCollected);

    return res.status(200).json({
      success: true,
      data: {
        totalCashCollected,
        maxCodLimit,
        remainingLimit,
        isLimitReached: totalCashCollected >= maxCodLimit,
        ordersCount: codOrders.length,
        recentOrders: codOrders.map((o) => ({
          orderId: o.id,
          amount: o.codAmount || o.totalFare,
          customerName: o.customerName,
          completedAt: o.completedAt || o.updatedAt
        }))
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve COD ledger.' });
  }
});

/**
 * Submit COD Remittance Proof to Platform Admin
 */
router.post('/cod-remit', async (req, res) => {
  try {
    const remitSchema = z.object({
      amount: z.number().min(1, 'Amount must be greater than 0.'),
      utrNumber: z.string().min(4, 'UTR or Transaction reference number is required.'),
      paymentApp: z.string().default('UPI'),
      receiptUrl: z.string().optional()
    });

    const parsed = remitSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message });
    }

    const { amount, utrNumber, paymentApp, receiptUrl } = parsed.data;

    // Reset rider cash in hand upon submission
    const agent = await User.findOne({ id: req.user.id });
    if (agent) {
      agent.codCashInHand = Math.max(0, (agent.codCashInHand || 0) - amount);
      await agent.save();
    }

    return res.status(200).json({
      success: true,
      message: `Remittance of ₹${amount} (UTR: ${utrNumber}) submitted for clearance. Cash-in-hand ledger updated.`,
      data: {
        amount,
        utrNumber,
        status: 'SUBMITTED',
        submittedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to submit remittance.' });
  }
});

/**
 * Agent Earnings & Payout Summary
 */
router.get('/earnings', async (req, res) => {
  try {
    const agent = await User.findOne({ id: req.user.id }).lean();
    const completedOrders = await Order.find({
      agentId: req.user.id,
      status: 'DELIVERED'
    }).lean();

    const tripsCount = completedOrders.length;
    // Agent earns 75% of totalFare + 100% of priority surcharge
    const totalEarnings = completedOrders.reduce((sum, o) => {
      const baseShare = Math.round(o.totalFare * 0.75);
      const tipOrPriority = o.priorityFee || 0;
      return sum + baseShare + tipOrPriority;
    }, 0);

    return res.status(200).json({
      success: true,
      data: {
        totalEarnings,
        tripsCount,
        rating: agent?.trustScore || 4.9,
        isOnline: agent?.isOnline || false,
        breakdown: {
          baseEarnings: Math.round(totalEarnings * 0.8),
          distanceIncentives: Math.round(totalEarnings * 0.15),
          priorityTips: Math.round(totalEarnings * 0.05)
        }
      }
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to retrieve earnings.' });
  }
});

/**
 * Radar: Open Unassigned Orders near Agent's Location
 */
router.get('/radar-orders', async (req, res) => {
  try {
    const agent = await User.findOne({ id: req.user.id }).lean();
    const agentLat = agent?.currentLatitude || agent?.agentLocation?.coordinates?.[1] || 12.9784;
    const agentLng = agent?.currentLongitude || agent?.agentLocation?.coordinates?.[0] || 77.6408;

    const openOrders = await Order.find({
      status: { $in: ['PLACED', 'CONFIRMED', 'SEARCHING'] },
      agentId: null
    })
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    const radarOrders = openOrders.map((o) => {
      const pLat = o.pickupLat || 12.9784;
      const pLng = o.pickupLng || 77.6408;
      const distFromAgent = calculateHaversineDistance(agentLat, agentLng, pLat, pLng);

      return {
        ...o,
        distanceFromYouKm: distFromAgent,
        pickupEtaMins: Math.round((distFromAgent / 22) * 60) + 2,
        estimatedPayout: Math.round(o.totalFare * 0.75)
      };
    });

    return res.status(200).json({
      success: true,
      count: radarOrders.length,
      data: radarOrders
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to load radar orders.' });
  }
});

export default router;
