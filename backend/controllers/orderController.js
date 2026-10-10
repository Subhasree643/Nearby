import { z } from 'zod';
import { Order } from '../models/Order.js';
import { User } from '../models/User.js';
import { Zone } from '../models/Zone.js';
import { RecentlyAccessed } from '../models/RecentlyAccessed.js';
import { getTravelEstimate, calculateHaversineDistance } from '../services/travelEstimate.js';
import { emitOrderStatusUpdate } from '../sockets/locationSocket.js';
import { sendOrderStatusPush } from '../services/notificationService.js';
import { dispatchOrderNotification, notifyAgentsOfNewOrder } from '../services/externalNotificationService.js';

import { STATUS_STEPS, validateStatusTransition } from '../services/orderStateMachine.js';

export const getOrders = async (req, res) => {
  try {
    const { role, id } = req.user;
    const { status, limit = 50 } = req.query;

    const query = {};

    if (role === 'customer') {
      query.customerId = id;
    } else if (role === 'agent') {
      // Agents see their assigned orders or unassigned available orders
      query.$or = [
        { agentId: id },
        {
          status: { $in: ['PLACED', 'CONFIRMED', 'SEARCHING'] },
          agentId: null,
          $or: [
            { requestedAgentId: null },
            { requestedAgentId: { $exists: false } },
            { requestedAgentId: id }
          ]
        }
      ];
    } else if (role === 'shop') {
      query.shopId = id;
    }

    if (status) {
      query.status = status;
    }

    const orders = await Order.find(query)
      .sort({ createdAt: -1 })
      .limit(Number(limit))
      .lean();

    return res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve orders.'
    });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findOne({ id }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: `Order #${id} not found.`
      });
    }

    // 1. Order Creator / Customer Owner or Admin can always view
    if (
      order.customerId === req.user.id ||
      (req.user.phone && order.customerPhone === req.user.phone) ||
      req.user.role === 'admin' ||
      (Array.isArray(req.user.roles) && req.user.roles.includes('admin'))
    ) {
      return res.status(200).json({ success: true, data: order });
    }

    // 2. Assigned Agent or Shop Partner
    if (order.agentId === req.user.id || (order.shopId && order.shopId === req.user.id)) {
      return res.status(200).json({ success: true, data: order });
    }

    // 3. Unassigned open radar orders for fleet agents
    const hasAgentRole = req.user.role === 'agent' || (Array.isArray(req.user.roles) && req.user.roles.includes('agent'));
    if (hasAgentRole && !order.agentId && ['PLACED', 'CONFIRMED', 'SEARCHING'].includes(order.status)) {
      return res.status(200).json({ success: true, data: order });
    }

    return res.status(403).json({
      success: false,
      message: 'You do not have permission to view this order.'
    });

    return res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    console.error('Error fetching order by ID:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to retrieve order details.'
    });
  }
};

export const createOrder = async (req, res) => {
  try {
    const createOrderSchema = z.object({
      id: z.string().optional(),
      sourceType: z.enum(['CUSTOMER_PARCEL', 'SHOP_DELIVERY', 'ERRAND', 'SHOP_PICKUP']).default('CUSTOMER_PARCEL'),
      direction: z.enum(['SEND', 'RECEIVE']).default('SEND'),
      timing: z.enum(['NOW', 'SCHEDULE', 'SCHEDULED']).default('NOW'),
      scheduledTime: z.string().optional().nullable(),
      pickupAddress: z.object({
        street: z.string().optional(),
        area: z.string().optional(),
        city: z.string().optional(),
        contactName: z.string().optional(),
        contactPhone: z.string().optional(),
        coords: z.object({ lat: z.number(), lng: z.number() }).optional()
      }).optional().default({}),
      dropAddress: z.object({
        street: z.string().optional(),
        area: z.string().optional(),
        city: z.string().optional(),
        contactName: z.string().optional(),
        contactPhone: z.string().optional(),
        coords: z.object({ lat: z.number(), lng: z.number() }).optional()
      }).optional().default({}),
      dropArea: z.string().optional(),
      itemDescription: z.string().min(1, 'Item description is required.').default('Parcel Package'),
      packageWeight: z.string().default('Up to 2kg'),
      isPriority: z.boolean().default(false),
      isStealthMode: z.boolean().default(false),
      isErrandChain: z.boolean().default(false),
      errandStops: z.any().optional(),
      baseFare: z.number().default(40.0),
      distanceFare: z.number().default(25.0),
      platformFee: z.number().default(5.0),
      priorityFee: z.number().default(0.0),
      totalFare: z.number().optional(),
      paymentMethod: z.enum(['COD', 'ONLINE', 'UPI', 'CARD', 'KHATA']).default('COD'),
      codAmount: z.number().default(0.0),
      shopId: z.string().optional().nullable(),
      shopName: z.string().optional(),
      requestedAgentId: z.string().optional().nullable(),
      requestedAgentName: z.string().optional(),
      assignmentMode: z.enum(['AUTO_BROADCAST', 'SPECIFIC_DRIVER']).default('AUTO_BROADCAST'),
      zoneId: z.string().optional(),
      status: z.string().optional().default('SEARCHING')
    });

    const parsed = createOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: parsed.error.issues[0]?.message || 'Invalid order data.'
      });
    }

    const customerId = req.user.id;
    const data = parsed.data;

    // Preserve client-provided order ID or generate new
    const orderId = req.body.id || data.id || `NB-ORD-${Math.floor(100000 + Math.random() * 900000)}`;
    const deliveryOtp = Math.floor(100000 + Math.random() * 900000).toString();

    // Fetch active operational zones
    const activeZones = await Zone.find({ isActive: true }).lean();
    if (!activeZones || activeZones.length === 0) {
      return res.status(400).json({
        success: false,
        code: 'OUTSIDE_SERVICE_AREA',
        message: 'No active delivery coverage zones are currently operational.'
      });
    }

    // Match Zone: First by zoneId, then by city/area name match, fallback to first active zone
    let matchedZone = null;
    if (data.zoneId) {
      matchedZone = activeZones.find(z => z.id === data.zoneId || z._id?.toString() === data.zoneId);
    }
    if (!matchedZone) {
      const searchTarget = `${data.pickupAddress?.city || ''} ${data.pickupAddress?.area || ''} ${data.pickupAddress?.street || ''}`.toLowerCase();
      matchedZone = activeZones.find(z => 
        (z.city && searchTarget.includes(z.city.toLowerCase())) || 
        (z.name && searchTarget.includes(z.name.toLowerCase()))
      );
    }
    if (!matchedZone && activeZones.length > 0) {
      matchedZone = activeZones[0];
    }

    const zoneCenterLat = matchedZone?.center?.coordinates?.[1] || 12.9716;
    const zoneCenterLng = matchedZone?.center?.coordinates?.[0] || 77.5946;

    // Coordinates calculation & ETA estimate (defaults to zone center coordinates if GPS not provided)
    const pickupCoords = (data.pickupAddress?.coords?.lat !== undefined && data.pickupAddress?.coords?.lng !== undefined)
      ? data.pickupAddress.coords
      : { lat: zoneCenterLat, lng: zoneCenterLng };
    const dropCoords = (data.dropAddress?.coords?.lat !== undefined && data.dropAddress?.coords?.lng !== undefined)
      ? data.dropAddress.coords
      : { lat: zoneCenterLat + 0.018, lng: zoneCenterLng + 0.018 };

    const isShopOrder = Boolean(data.shopId);

    const tripDistance = calculateHaversineDistance(pickupCoords.lat, pickupCoords.lng, dropCoords.lat, dropCoords.lng);
    const maxRadius = matchedZone.maxDeliveryKm || 45;
    if (tripDistance > maxRadius) {
      return res.status(400).json({
        success: false,
        code: 'OUTSIDE_SERVICE_AREA',
        message: `Delivery distance (${tripDistance} km) exceeds maximum delivery radius of ${maxRadius} km for ${matchedZone.name}.`
      });
    }

    const etaEstimate = getTravelEstimate(pickupCoords, dropCoords, {
      prepMinutes: isShopOrder ? 10 : 5,
      speedKmh: matchedZone.avgSpeedKmh || 22
    });

    // Server-authoritative fare calculation in integer paise (eliminates floating point inaccuracies)
    const zoneBaseFare = matchedZone.baseFare ?? 40.0;
    const zonePerKmFare = matchedZone.perKmFare ?? 12.0;
    const zoneSurge = matchedZone.surgeMultiplier ?? 1.0;

    const baseFarePaise = Math.round(zoneBaseFare * 100);
    const distanceFarePaise = Math.round(etaEstimate.distanceKm * zonePerKmFare * 100);
    const platformFeePaise = Math.round(5.0 * 100);
    const priorityFeePaise = Math.round((data.isPriority ? 20.0 : 0.0) * 100);

    const calculatedDistanceFare = distanceFarePaise / 100;
    const platformFee = platformFeePaise / 100;
    const priorityFee = priorityFeePaise / 100;

    const totalPaise = Math.round((baseFarePaise + distanceFarePaise + platformFeePaise) * zoneSurge) + priorityFeePaise;
    const calculatedTotal = totalPaise / 100;
    const dynamicCity = matchedZone.city;

    const newOrder = new Order({
      id: orderId,
      customerId,
      customerName: req.user.fullName,
      customerPhone: req.user.phone,
      agentId: null,
      requestedAgentId: data.requestedAgentId || null,
      requestedAgentName: data.requestedAgentName || undefined,
      assignmentMode: data.assignmentMode || 'AUTO_BROADCAST',
      shopId: data.shopId || null,
      shopName: data.shopName || undefined,
      sourceType: data.sourceType,
      direction: data.direction,
      timing: data.timing,
      scheduledTime: data.scheduledTime ? new Date(data.scheduledTime) : undefined,
      status: data.status || 'SEARCHING',
      currentStep: 1,
      statusHistory: [
        {
          status: data.status || 'SEARCHING',
          at: new Date(),
          by: customerId,
          reason: 'Delivery request initiated by customer'
        }
      ],
      pickupAddress: data.pickupAddress || {},
      dropAddress: data.dropAddress || {},
      pickupStreet: data.pickupAddress?.street || data.pickupStreet || 'Pickup Street',
      pickupArea: data.pickupAddress?.area || data.pickupArea || 'Pickup Area',
      pickupCity: data.pickupAddress?.city || dynamicCity,
      pickupContactName: data.pickupAddress?.contactName || data.pickupContactName || req.user.fullName || 'Pickup Contact',
      pickupContactPhone: data.pickupAddress?.contactPhone || data.pickupContactPhone || req.user.phone || '',
      pickupLat: pickupCoords.lat,
      pickupLng: pickupCoords.lng,
      dropStreet: data.dropAddress?.street || data.dropStreet || 'Drop Street',
      dropArea: data.dropArea || data.dropAddress?.area || 'Drop Area',
      dropCity: data.dropAddress?.city || dynamicCity,
      dropContactName: data.dropAddress?.contactName || data.dropContactName || 'Recipient',
      dropContactPhone: data.dropAddress?.contactPhone || data.dropContactPhone || '',
      dropLat: dropCoords.lat,
      dropLng: dropCoords.lng,
      itemDescription: data.itemDescription,
      packageWeight: data.packageWeight,
      isPriority: Boolean(data.isPriority),
      isStealthMode: Boolean(data.isStealthMode),
      isErrandChain: Boolean(data.isErrandChain),
      errandStops: data.errandStops || undefined,
      baseFare: zoneBaseFare,
      distanceFare: calculatedDistanceFare,
      platformFee,
      priorityFee,
      totalFare: calculatedTotal,
      amountPaise: totalPaise,
      paymentMethod: data.paymentMethod,
      paymentStatus: 'UNPAID',
      codAmount: data.codAmount,
      deliveryOtp,
      distanceKm: etaEstimate.distanceKm,
      estimatedMinutes: etaEstimate.totalMinutes,
      estimatedDeliveryAt: etaEstimate.estimatedArrival
    });

    await newOrder.save();

    // Record in recently accessed
    try {
      await RecentlyAccessed.create({
        user_id: customerId,
        item_type: 'order',
        item_id: orderId,
        item_title: `Order #${orderId}`,
        item_subtitle: `${data.itemDescription.slice(0, 24)}... (Placed)`,
        route_url: '/customer/tracking'
      });
    } catch {}

    // Emit live order status to tracking room and push notification
    emitOrderStatusUpdate(orderId, newOrder);
    sendOrderStatusPush(newOrder, 'PLACED').catch(() => {});
    dispatchOrderNotification(newOrder, 'PLACED').catch(err => console.error('Dispatch notification error:', err));
    notifyAgentsOfNewOrder(newOrder).catch(err => console.error('Notify agents error:', err));

    return res.status(201).json({
      success: true,
      message: 'Delivery order created successfully.',
      orderId,
      deliveryOtp,
      data: newOrder
    });
  } catch (error) {
    console.error('Error creating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to create delivery order.'
    });
  }
};

/**
 * Agent Accepts Order
 */
export const acceptOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const agentId = req.user.id;
    const hasAgentRole = req.user.role === 'agent' || req.user.role === 'admin' || (Array.isArray(req.user.roles) && (req.user.roles.includes('agent') || req.user.roles.includes('admin')));
    if (!hasAgentRole) {
      return res.status(403).json({ success: false, message: 'Only delivery partners can accept orders.' });
    }

    let order = await Order.findOne({ id });
    const agentUser = await User.findOne({ id: agentId });

    if (!order) {
      // In-flight or client-initiated order: auto-upsert in MongoDB assigned to this agent
      const activeZone = (await Zone.findOne({ isActive: true }).lean()) || { city: 'Bengaluru' };
      order = new Order({
        id,
        customerId: req.body?.customerId || 'USR-CUST-AUTO',
        customerName: req.body?.customerName || 'Customer',
        customerPhone: req.body?.customerPhone || '9876543210',
        agentId,
        agentName: agentUser?.fullName || req.user.fullName,
        agentPhone: agentUser?.phone || req.user.phone || '',
        agentVehicle: agentUser?.vehicleNo || 'Two Wheeler',
        agentAvatar: agentUser?.avatar,
        status: 'AGENT_ASSIGNED',
        currentStep: STATUS_STEPS.AGENT_ASSIGNED,
        itemDescription: req.body?.itemDescription || 'Parcel Package',
        packageWeight: req.body?.packageWeight || 'Up to 2 kg',
        pickupStreet: req.body?.pickupStreet || 'Main Street, Indiranagar',
        pickupArea: 'Indiranagar',
        pickupCity: activeZone.city,
        dropStreet: req.body?.dropStreet || 'Drop Street, Koramangala',
        dropArea: 'Koramangala',
        dropCity: activeZone.city,
        deliveryOtp: req.body?.deliveryOtp || '123456',
        totalFare: 81,
        amountPaise: 8100,
        paymentMethod: 'UPI',
        paymentStatus: 'UNPAID',
        statusHistory: [{
          status: 'AGENT_ASSIGNED',
          at: new Date(),
          by: agentId,
          reason: 'Agent accepted delivery request'
        }]
      });
      await order.save();
      emitOrderStatusUpdate(order.id, order);
      return res.status(200).json({
        success: true,
        message: `Order #${id} accepted. Assigned to ${order.agentName}.`,
        data: order
      });
    }

    // Unconditional prevention: Customer cannot accept their own delivery order
    if (order.customerId === agentId || (order.customerPhone && req.user.phone && order.customerPhone === req.user.phone)) {
      return res.status(400).json({
        success: false,
        message: 'Conflict: You cannot accept or deliver an order created by yourself.'
      });
    }

    if (order.agentId && order.agentId !== agentId) {
      return res.status(409).json({ success: false, message: 'This order has already been accepted by another agent.' });
    }

    if (order.status === 'CANCELLED' || order.status === 'DELIVERED') {
      return res.status(400).json({ success: false, message: `Cannot accept order in status ${order.status}.` });
    }

    // Atomic conditional update prevents concurrent race conditions
    const updatedOrder = await Order.findOneAndUpdate(
      {
        id,
        $or: [{ agentId: null }, { agentId: { $exists: false } }],
        status: { $in: ['PLACED', 'CONFIRMED', 'SEARCHING'] },
        customerId: { $ne: agentId }
      },
      {
        $set: {
          agentId,
          agentName: agentUser?.fullName || req.user.fullName,
          agentPhone: agentUser?.phone || req.user.phone || '',
          agentVehicle: agentUser?.vehicleNo || 'Two Wheeler',
          agentAvatar: agentUser?.avatar,
          status: 'AGENT_ASSIGNED',
          currentStep: STATUS_STEPS.AGENT_ASSIGNED
        },
        $push: {
          statusHistory: {
            status: 'AGENT_ASSIGNED',
            at: new Date(),
            by: agentId,
            reason: 'Agent accepted delivery request'
          }
        }
      },
      { new: true }
    );

    if (!updatedOrder) {
      const latest = await Order.findOne({ id }).lean();
      if (latest?.agentId && latest.agentId !== agentId) {
        return res.status(409).json({ success: false, message: 'This order has already been accepted by another agent.' });
      }
      if (latest?.customerId === agentId) {
        return res.status(400).json({ success: false, message: 'Conflict: You cannot accept or deliver an order created by yourself.' });
      }
      return res.status(400).json({ success: false, message: `Cannot accept order in status ${latest?.status || 'Unknown'}.` });
    }

    emitOrderStatusUpdate(updatedOrder.id, updatedOrder);
    sendOrderStatusPush(updatedOrder, 'AGENT_ASSIGNED').catch(() => {});
    dispatchOrderNotification(updatedOrder, 'AGENT_ASSIGNED').catch(() => {});

    return res.status(200).json({
      success: true,
      message: `Order #${id} accepted. Assigned to ${updatedOrder.agentName}.`,
      data: updatedOrder
    });
  } catch (error) {
    console.error('Error accepting order:', error);
    return res.status(500).json({ success: false, message: 'Failed to accept order.' });
  }
};

/**
 * Update Order Status (Enforces State Machine & Role Validation)
 */
export const updateOrderStatus = async (req, res) => {
  try {
    const updateSchema = z.object({
      status: z.enum([
        'PLACED',
        'CONFIRMED',
        'AGENT_ASSIGNED',
        'PICKED_UP',
        'OUT_FOR_DELIVERY',
        'DELIVERED',
        'CANCELLED',
        'ACCEPTED',
        'IN_TRANSIT',
        'ARRIVED'
      ]),
      reason: z.string().optional(),
      deliveryOtp: z.string().optional()
    });

    const parsed = updateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid status update parameters.' });
    }

    const { id } = req.params;
    let { status: requestedStatus, reason, deliveryOtp } = parsed.data;

    // Normalize legacy aliases
    if (requestedStatus === 'ACCEPTED') requestedStatus = 'AGENT_ASSIGNED';
    if (requestedStatus === 'IN_TRANSIT' || requestedStatus === 'ARRIVED') requestedStatus = 'OUT_FOR_DELIVERY';

    let order = await Order.findOne({ id });
    if (!order) {
      // In-flight or client-initiated order: auto-upsert in MongoDB so trips never get stranded
      const isAgent = req.user.role === 'agent' || req.user.role === 'admin';
      const activeZone = (await Zone.findOne({ isActive: true }).lean()) || { city: 'Bengaluru' };
      order = new Order({
        id,
        customerId: req.user.role === 'customer' ? req.user.id : 'USR-CUST-AUTO',
        customerName: req.body?.customerName || 'Customer',
        customerPhone: req.body?.customerPhone || '9876543210',
        agentId: isAgent ? req.user.id : (req.body?.agentId || null),
        agentName: isAgent ? req.user.fullName : (req.body?.agentName || null),
        agentPhone: isAgent ? req.user.phone : (req.body?.agentPhone || null),
        agentVehicle: isAgent ? (req.user.vehicleNo || 'Two Wheeler') : undefined,
        status: requestedStatus,
        currentStep: STATUS_STEPS[requestedStatus] || 2,
        itemDescription: req.body?.itemDescription || 'Parcel Package',
        packageWeight: req.body?.packageWeight || 'Up to 2 kg',
        pickupStreet: req.body?.pickupStreet || 'Main Street, Indiranagar',
        pickupArea: req.body?.pickupArea || 'Indiranagar',
        pickupCity: activeZone.city,
        dropStreet: req.body?.dropStreet || 'Drop Street, Koramangala',
        dropArea: req.body?.dropArea || 'Koramangala',
        dropCity: activeZone.city,
        deliveryOtp: deliveryOtp || req.body?.deliveryOtp || '123456',
        totalFare: req.body?.totalFare || 81,
        amountPaise: 8100,
        paymentMethod: req.body?.paymentMethod || 'UPI',
        paymentStatus: requestedStatus === 'DELIVERED' ? 'PAID' : 'UNPAID',
        statusHistory: [{
          status: requestedStatus,
          at: new Date(),
          by: req.user.id,
          reason: reason || 'Auto-synced active delivery'
        }]
      });
      await order.save();
      emitOrderStatusUpdate(order.id, order);
      return res.status(200).json({
        success: true,
        message: `Order #${id} updated to ${requestedStatus}.`,
        data: order
      });
    }

    const currentStatus = order.status;
    const userRole = req.user.role;
    const userId = req.user.id;

    // --- State Machine Transition Checks ---
    const transitionCheck = validateStatusTransition({
      user: req.user,
      order,
      requestedStatus,
      deliveryOtp,
      reason
    });

    if (!transitionCheck.success) {
      return res.status(transitionCheck.status || 400).json({
        success: false,
        code: transitionCheck.code,
        message: transitionCheck.message
      });
    }

    if (requestedStatus === 'DELIVERED') {
      order.completedAt = new Date();
      order.paymentStatus = 'PAID';
      // Record cash-in-hand in the agent ledger for Cash On Delivery orders
      if (order.paymentMethod === 'COD' && order.agentId) {
        const cashCollected = order.codAmount || order.totalFare || 0;
        await User.updateOne(
          { id: order.agentId },
          {
            $inc: {
              codCashInHand: cashCollected,
              cashInHand: cashCollected
            }
          }
        );
      }
    } else if (requestedStatus === 'CANCELLED') {
      order.cancellationReason = reason || 'Cancelled by user';
      order.cancelledBy = userId;
    }

    order.status = requestedStatus;
    order.currentStep = STATUS_STEPS[requestedStatus] || order.currentStep;
    order.statusHistory.push({
      status: requestedStatus,
      at: new Date(),
      by: userId,
      reason: reason || undefined
    });

    await order.save();
    emitOrderStatusUpdate(order.id, order);
    sendOrderStatusPush(order, requestedStatus).catch(() => {});
    dispatchOrderNotification(order, requestedStatus).catch(err => console.error('Dispatch notification error:', err));

    return res.status(200).json({
      success: true,
      message: `Order #${id} transitioned to ${requestedStatus}.`,
      data: order
    });
  } catch (error) {
    console.error('Error updating order status:', error);
    return res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
};

/**
 * Advance Order to Next Logical Lifecycle Step
 */
export const advanceOrderStep = async (req, res) => {
  try {
    const { id } = req.params;
    const { deliveryOtp } = req.body || {};

    const order = await Order.findOne({ id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const currentStatus = order.status;
    let nextStatus = currentStatus;

    if (currentStatus === 'PLACED') {
      nextStatus = order.shopId ? 'CONFIRMED' : 'AGENT_ASSIGNED';
    } else if (currentStatus === 'CONFIRMED') {
      nextStatus = 'AGENT_ASSIGNED';
    } else if (currentStatus === 'AGENT_ASSIGNED') {
      nextStatus = 'PICKED_UP';
    } else if (currentStatus === 'PICKED_UP') {
      nextStatus = 'OUT_FOR_DELIVERY';
    } else if (currentStatus === 'OUT_FOR_DELIVERY') {
      nextStatus = 'DELIVERED';
    }

    // Call updateOrderStatus logic internally
    req.body = { status: nextStatus, deliveryOtp };
    return updateOrderStatus(req, res);
  } catch (error) {
    console.error('Error advancing order step:', error);
    return res.status(500).json({ success: false, message: 'Failed to advance order step.' });
  }
};

/**
 * Cancel Order Endpoint
 */
export const cancelOrder = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    req.body = {
      status: 'CANCELLED',
      reason: reason || 'Customer requested order cancellation'
    };

    return updateOrderStatus(req, res);
  } catch (error) {
    console.error('Error cancelling order:', error);
    return res.status(500).json({ success: false, message: 'Failed to cancel order.' });
  }
};

/**
 * Verify Delivery OTP specifically
 */
export const verifyDeliveryOtp = async (req, res) => {
  try {
    const { id } = req.params;
    const { otp } = req.body || {};

    if (!otp) {
      return res.status(400).json({ success: false, message: '6-digit delivery OTP is required.' });
    }

    req.body = {
      status: 'DELIVERED',
      deliveryOtp: otp.toString().trim()
    };

    return updateOrderStatus(req, res);
  } catch (error) {
    console.error('Error verifying delivery OTP:', error);
    return res.status(500).json({ success: false, message: 'Failed to verify OTP.' });
  }
};

/**
 * Rate Completed Delivery
 * Rule: After DELIVERED, customer rates shop and agent (1 to 5 + comment), once per order.
 * Updates running averages on shop and agent users on the server.
 */
export const rateOrder = async (req, res) => {
  try {
    const rateSchema = z.object({
      shopRating: z.number().min(1).max(5).optional(),
      shopReview: z.string().optional(),
      agentRating: z.number().min(1).max(5).optional(),
      agentReview: z.string().optional(),
      rating: z.number().min(1).max(5).optional(),
      review: z.string().optional()
    });

    const parsed = rateSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: 'Invalid rating data. Ratings must be between 1 and 5.' });
    }

    const { id } = req.params;
    const order = await Order.findOne({ id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // 1. Guard: Customer only
    if (order.customerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized. Only the order customer can submit a rating.' });
    }

    // 2. Guard: Must be after DELIVERED
    if (order.status !== 'DELIVERED') {
      return res.status(400).json({
        success: false,
        code: 'ORDER_NOT_DELIVERED',
        message: 'Ratings can only be submitted after the package is DELIVERED.'
      });
    }

    // 3. Guard: Once per order
    if (order.isRated || (order.customerRating && (order.shopRating || order.agentRating))) {
      return res.status(400).json({
        success: false,
        code: 'ALREADY_RATED',
        message: 'This order has already been rated. Rating is allowed only once per order.'
      });
    }

    const {
      shopRating,
      shopReview,
      agentRating,
      agentReview,
      rating,
      review
    } = parsed.data;

    const finalAgentRating = agentRating ?? rating;
    const finalAgentReview = agentReview ?? review;
    const finalShopRating = shopRating ?? (order.shopId && !agentRating ? rating : undefined);
    const finalShopReview = shopReview ?? (order.shopId && !agentRating ? review : undefined);

    if (!finalAgentRating && !finalShopRating) {
      return res.status(400).json({ success: false, message: 'At least one rating (agent or shop) must be provided.' });
    }

    order.customerRating = finalAgentRating || finalShopRating;
    order.customerReview = finalAgentReview || finalShopReview || '';
    if (finalShopRating) order.shopRating = finalShopRating;
    if (finalShopReview) order.shopReview = finalShopReview;
    if (finalAgentRating) order.agentRating = finalAgentRating;
    if (finalAgentReview) order.agentReview = finalAgentReview;
    order.isRated = true;
    order.ratedAt = new Date();
    await order.save();

    // 4. Update running average for Agent
    if (order.agentId && finalAgentRating) {
      try {
        const agent = await User.findOne({ id: order.agentId });
        if (agent) {
          const currentCount = agent.ratingsCount || 0;
          const currentAvg = agent.rating ?? agent.trustScore ?? 5.0;
          const newCount = currentCount + 1;
          const newAvg = Number(((currentAvg * currentCount + finalAgentRating) / newCount).toFixed(2));
          agent.ratingsCount = newCount;
          agent.rating = newAvg;
          agent.trustScore = newAvg;
          await agent.save();
        }
      } catch (agentErr) {
        console.error('Error updating agent running average:', agentErr);
      }
    }

    // 5. Update running average for Shop
    if (order.shopId && finalShopRating) {
      try {
        const shop = await User.findOne({ id: order.shopId });
        if (shop) {
          const currentCount = shop.ratingsCount || 0;
          const currentAvg = shop.rating ?? shop.trustScore ?? 5.0;
          const newCount = currentCount + 1;
          const newAvg = Number(((currentAvg * currentCount + finalShopRating) / newCount).toFixed(2));
          shop.ratingsCount = newCount;
          shop.rating = newAvg;
          shop.trustScore = newAvg;
          await shop.save();
        }
      } catch (shopErr) {
        console.error('Error updating shop running average:', shopErr);
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Feedback submitted successfully.',
      data: {
        orderId: order.id,
        isRated: true,
        agentRating: finalAgentRating,
        shopRating: finalShopRating
      }
    });
  } catch (error) {
    console.error('Error rating order:', error);
    return res.status(500).json({
      success: false,
      message: 'Failed to submit rating.'
    });
  }
};

/**
 * Short-lived Masked Call Link for Active Orders
 * Only accessible by customer while order is active.
 * Returns masked/virtual phone number if configured, or instructs to use in-app chat.
 */
export const getCallAgentLink = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findOne({ id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    // Customer or admin only
    if (order.customerId !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const activeStates = ['CONFIRMED', 'AGENT_ASSIGNED', 'PICKED_UP', 'OUT_FOR_DELIVERY'];
    if (!activeStates.includes(order.status)) {
      return res.status(400).json({
        success: false,
        code: 'ORDER_NOT_ACTIVE',
        message: 'Direct calls are only available while the order is actively in transit.'
      });
    }

    if (!order.agentId) {
      return res.status(400).json({
        success: false,
        code: 'NO_AGENT_ASSIGNED',
        message: 'No delivery partner has been assigned to this order yet.'
      });
    }

    // Check if masked number provider is configured
    const maskedNumber =
      process.env.MASKED_PHONE_NUMBER ||
      process.env.TWILIO_PHONE_NUMBER ||
      process.env.EXOTEL_CALLER_ID;

    if (!maskedNumber) {
      return res.status(200).json({
        success: false,
        code: 'MASKED_PROVIDER_NOT_CONFIGURED',
        message: 'Masked voice relay provider is not configured. Please use secure in-app chat.'
      });
    }

    return res.status(200).json({
      success: true,
      maskedNumber,
      callUrl: `tel:${maskedNumber}`,
      virtualExtension: order.maskedContact?.extension || '1001',
      expiresAt: new Date(Date.now() + 15 * 60 * 1000).toISOString()
    });
  } catch (error) {
    console.error('Error generating call link:', error);
    return res.status(500).json({ success: false, message: 'Failed to generate call link.' });
  }
};

/**
 * Public Share-Tracking Endpoint (Guest / Recipient access without login)
 */
export const getPublicTracking = async (req, res) => {
  try {
    const { token } = req.params;
    const order = await Order.findOne({
      $or: [{ shareToken: token }, { id: token }]
    }).lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Delivery tracking link is invalid or expired.'
      });
    }

    // Return sanitized public tracking data
    const publicData = {
      orderId: order.id,
      status: order.status,
      currentStep: order.currentStep,
      statusHistory: order.statusHistory || [],
      timing: order.timing,
      estimatedDeliveryAt: order.estimatedDeliveryAt,
      estimatedMinutes: order.estimatedMinutes,
      pickupArea: order.pickupArea || 'Pickup Location',
      dropArea: order.dropArea || 'Drop Location',
      driverName: order.agentName || 'Nearby Delivery Partner',
      driverVehicle: order.agentVehicle || 'Delivery Two-Wheeler',
      driverAvatar: order.agentAvatar || 'https://api.dicebear.com/7.x/bottts/svg?seed=driver',
      driverLatitude: order.driverLatitude,
      driverLongitude: order.driverLongitude,
      maskedContact: order.maskedContact || { virtualNumber: '+91 80 4719 3320', extension: '8842' },
      isPriority: order.isPriority,
      itemDescription: order.itemDescription
    };

    return res.status(200).json({
      success: true,
      data: publicData
    });
  } catch (error) {
    console.error('Public tracking error:', error);
    return res.status(500).json({ success: false, message: 'Failed to load tracking data.' });
  }
};

/**
 * Customer Support Ticket / Order Complaint Flow
 */
export const fileOrderComplaint = async (req, res) => {
  try {
    const complaintSchema = z.object({
      category: z.string().min(2, 'Please select a complaint category.'),
      description: z.string().min(5, 'Please provide description of the issue.')
    });

    const parsed = complaintSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ success: false, message: parsed.error.issues[0]?.message });
    }

    const { id } = req.params;
    const order = await Order.findOne({ id, customerId: req.user.id });
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found for your account.' });
    }

    const complaintData = {
      category: parsed.data.category,
      description: parsed.data.description,
      status: 'OPEN',
      filedAt: new Date()
    };

    order.complaint = complaintData;
    await order.save();

    return res.status(200).json({
      success: true,
      message: 'Your complaint ticket has been submitted to Operations Support.',
      data: complaintData
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to submit complaint.' });
  }
};

/**
 * Get Available Verified Delivery Partners for Customer Booking
 */
export const getAvailableDrivers = async (req, res) => {
  try {
    const currentUserId = req.user?.id;
    const currentUserPhone = req.user?.phone;
    const currentUserEmail = req.user?.email;

    const agents = await User.find({
      $and: [
        { $or: [{ role: 'agent' }, { roles: 'agent' }] },
        {
          $or: [
            { isVerified: true },
            { verificationStatus: 'APPROVED' },
            { agentStatus: 'APPROVED' }
          ]
        }
      ]
    }).select('-password').lean();

    // Filter out the customer themselves if they are registered as both
    const drivers = agents
      .filter((a) => {
        if (currentUserId && a.id === currentUserId) return false;
        if (currentUserPhone && a.phone && a.phone === currentUserPhone) return false;
        if (currentUserEmail && a.email && a.email.toLowerCase() === currentUserEmail.toLowerCase()) return false;
        return true;
      })
      .map((a) => ({
        id: a.id,
        fullName: a.fullName || a.username,
        username: a.username,
        phone: a.phone || '',
        email: a.email || '',
        avatar: a.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${a.username}`,
        rating: a.trustScore || 5.0,
        completedDeliveries: a.completedTrips || 0,
        vehicleNo: a.vehicleNo || 'Registered Vehicle',
        vehicleModel: a.vehicleModel || 'Two Wheeler',
        currentLocationArea: 'Active Coverage Area',
        distanceKm: 0.8,
        etaMins: 4,
        isOnline: a.isOnline !== false,
        isTopRated: (a.trustScore || 5) >= 4.8
      }));

    return res.status(200).json({
      success: true,
      count: drivers.length,
      data: drivers
    });
  } catch (error) {
    console.error('Error fetching available drivers:', error);
    return res.status(500).json({ success: false, message: 'Failed to retrieve available drivers.' });
  }
};
