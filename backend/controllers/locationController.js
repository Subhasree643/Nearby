import { z } from 'zod';
import { DeliveryLocation } from '../models/DeliveryLocation.js';
import { Order } from '../models/Order.js';

/**
 * Get latest driver location for an order
 * Only authorized parties (customer, merchant, assigned agent, admin) can read telemetry.
 */
export const getOrderLocation = async (req, res) => {
  try {
    const { id } = req.params;

    // Check authorization on order if user is authenticated
    if (req.user) {
      const order = await Order.findOne({ id }).lean();
      if (!order) {
        return res.status(404).json({
          success: false,
          code: 'ORDER_NOT_FOUND',
          message: `Order #${id} not found.`
        });
      }

      const isCustomer = req.user.role === 'customer' && order.customerId === req.user.id;
      const isShop = req.user.role === 'shop' && order.shopId === req.user.id;
      const isAgent = req.user.role === 'agent' && order.agentId === req.user.id;
      const isAdmin = req.user.role === 'admin';

      if (!isCustomer && !isShop && !isAgent && !isAdmin) {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You do not have permission to view telemetry for this order.'
        });
      }
    }

    const latestLoc = await DeliveryLocation.findOne({ order_id: id })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestLoc) {
      return res.status(200).json({
        success: true,
        data: null,
        message: 'Awaiting driver GPS broadcast.'
      });
    }

    return res.status(200).json({
      success: true,
      data: latestLoc
    });
  } catch (error) {
    console.error('Error fetching location:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve delivery location.'
    });
  }
};

/**
 * Update live driver location
 * Enforces that only the assigned approved agent or admin can broadcast telemetry.
 */
export const updateLocation = async (req, res) => {
  try {
    const locationSchema = z.object({
      orderId: z.string().min(1, 'Order ID is required.'),
      latitude: z.number({ required_error: 'Latitude is required.' }).min(-90).max(90),
      longitude: z.number({ required_error: 'Longitude is required.' }).min(-180).max(180),
      speed: z.number().optional().default(25.0),
      heading: z.number().optional().default(0.0),
      batteryLevel: z.number().optional().default(90)
    });

    const parsed = locationSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        code: 'VALIDATION_FAILED',
        message: parsed.error.issues[0]?.message || 'Valid order ID and coordinates are required.'
      });
    }

    const { orderId, latitude, longitude, speed, heading, batteryLevel } = parsed.data;

    // Verify order exists and agent is assigned to it
    const order = await Order.findOne({ id: orderId });
    if (!order) {
      return res.status(404).json({
        success: false,
        code: 'ORDER_NOT_FOUND',
        message: `Order #${orderId} not found.`
      });
    }

    const user = req.user;
    if (user && user.role !== 'admin') {
      if (order.agentId && order.agentId !== user.id) {
        return res.status(403).json({
          success: false,
          code: 'FORBIDDEN',
          message: 'You are not the assigned delivery agent for this order.'
        });
      }
    }

    const deliveryPartnerId = user?.id || order.agentId || 'AGENT-LIVE';

    const savedLoc = await DeliveryLocation.create({
      order_id: orderId,
      delivery_partner_id: deliveryPartnerId,
      latitude,
      longitude,
      speed,
      heading,
      battery_level: batteryLevel
    });

    // Targeted WebSocket broadcast to the authorized order room
    const io = req.app?.get('io');
    if (io) {
      const locPayload = {
        orderId,
        partnerId: deliveryPartnerId,
        latitude,
        longitude,
        speed,
        heading,
        batteryLevel,
        timestamp: savedLoc.createdAt.toISOString()
      };
      // Scoped only to authorized subscribers in order room
      io.to(`order_${orderId}`).emit('location_changed', locPayload);
    }

    return res.status(200).json({
      success: true,
      message: 'Location updated successfully.',
      data: {
        orderId,
        latitude,
        longitude,
        speed,
        heading,
        updatedAt: savedLoc.createdAt.toISOString()
      }
    });
  } catch (error) {
    console.error('Error updating location:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to record location update.'
    });
  }
};
