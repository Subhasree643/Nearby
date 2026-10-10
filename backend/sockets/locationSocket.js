import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Zone } from '../models/Zone.js';
import { DeliveryLocation } from '../models/DeliveryLocation.js';
import { ChatMessage } from '../models/ChatMessage.js';
import { getTravelEstimate, calculateHaversineDistance } from '../services/travelEstimate.js';
import { getJwtSecret } from '../config/jwt.js';

let ioInstance = null;

// Throttling map: socketId -> lastUpdateTime (ms)
const locationUpdateTimers = new Map();

// ETA update throttle: orderId -> lastEtaCalcTime (ms)
const etaUpdateTimers = new Map();

/**
 * Checks whether user has permission to join tracking room for an order
 */
export const isAuthorizedForOrderRoom = (user, order) => {
  if (!user || !order) return false;
  const userRole = user.role;
  const userId = user.id || user.userId;
  return (
    userRole === 'admin' ||
    order.customerId === userId ||
    order.agentId === userId ||
    order.shopId === userId
  );
};

/**
 * Checks whether a user role is permitted to broadcast GPS location
 */
export const canStreamLocation = (userRole) => {
  return userRole === 'agent';
};

/**
 * Rate limit / throttle location updates to 1 per 3 seconds per socket
 */
export const checkLocationThrottle = (lastTimestamp, currentTimestamp, throttleMs = 3000) => {
  if (!lastTimestamp) return { allowed: true, newTimestamp: currentTimestamp };
  if (currentTimestamp - lastTimestamp < throttleMs) {
    return { allowed: false, remainingMs: throttleMs - (currentTimestamp - lastTimestamp) };
  }
  return { allowed: true, newTimestamp: currentTimestamp };
};

/**
 * Sanitize telemetry data: Store null when device did not send the value (no fake defaults)
 */
export const sanitizeTelemetry = ({ speed, heading, batteryLevel, ...rest } = {}) => ({
  ...rest,
  speed: typeof speed === 'number' && !isNaN(speed) ? speed : null,
  heading: typeof heading === 'number' && !isNaN(heading) ? heading : null,
  batteryLevel: typeof batteryLevel === 'number' && !isNaN(batteryLevel) ? batteryLevel : null
});

/**
 * Resolves ETA calculation speed:
 * Uses device speed if >= 3 km/h; falls back to matched zone's avgSpeedKmh if missing or < 3 km/h.
 */
export const resolveEtaSpeed = (deviceSpeed, zoneAvgSpeed, fallbackSpeed = 20) => {
  if (typeof deviceSpeed === 'number' && !isNaN(deviceSpeed) && deviceSpeed >= 3) {
    return deviceSpeed;
  }
  if (typeof zoneAvgSpeed === 'number' && !isNaN(zoneAvgSpeed) && zoneAvgSpeed > 0) {
    return zoneAvgSpeed;
  }
  return fallbackSpeed;
};

export const setupSocketIO = (io) => {
  ioInstance = io;

  // 1. JWT Authentication Middleware for WebSockets
  io.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace(/^Bearer\s+/i, '');

      if (!rawToken) {
        return next(new Error('Authentication token required'));
      }

      const secret = getJwtSecret();
      const decoded = jwt.verify(rawToken, secret);

      const targetId = decoded.id || decoded.userId;
      const user = await User.findOne({
        $or: [{ id: targetId }, { _id: targetId?.length === 24 ? targetId : undefined }].filter(Boolean)
      }).lean();
      if (!user) {
        return next(new Error('User account not found'));
      }

      if (!user.isActive) {
        return next(new Error('Account is deactivated'));
      }

      // Attach sanitized user to socket
      socket.user = {
        id: user.id || user._id.toString(),
        userId: user._id.toString(),
        username: user.username,
        fullName: user.fullName,
        role: user.role,
        verificationStatus: user.verificationStatus
      };

      next();
    } catch (err) {
      console.warn(`🔒 Socket connection rejected for socket ${socket.id}: ${err.message}`);
      return next(new Error('Authentication failed: ' + err.message));
    }
  });

  io.on('connection', (socket) => {
    console.log(`🔌 Authenticated socket connected: ${socket.id} (${socket.user.username} as ${socket.user.role})`);

    // 2. Secure join_order: Verify DB ownership
    socket.on('join_order', async (orderId) => {
      try {
        if (!orderId) return;

        const order = await Order.findOne({ id: orderId }).lean();
        if (!order) {
          socket.emit('error', { message: `Order #${orderId} not found.` });
          return;
        }

        const isAuthorized = isAuthorizedForOrderRoom(socket.user, order);
        if (!isAuthorized) {
          console.warn(`⛔ Unauthorized room join attempt on order_${orderId} by ${socket.user.username}`);
          socket.emit('error', { message: 'You are not authorized to view live updates for this order.' });
          return;
        }

        const roomName = `order_${orderId}`;
        socket.join(roomName);
        console.log(`📍 Socket ${socket.id} (${socket.user.username}) joined room: ${roomName}`);

        // Send current tracking snapshot
        socket.emit('tracking_joined', {
          orderId,
          status: order.status,
          driverLatitude: order.driverLatitude,
          driverLongitude: order.driverLongitude,
          estimatedMinutes: order.estimatedMinutes,
          estimatedDeliveryAt: order.estimatedDeliveryAt
        });
      } catch (err) {
        console.error('Error in join_order handler:', err.message);
        socket.emit('error', { message: 'Failed to join tracking room.' });
      }
    });

    // 3. Leave order room
    socket.on('leave_order', (orderId) => {
      if (!orderId) return;
      socket.leave(`order_${orderId}`);
      console.log(`📍 Socket ${socket.id} left room: order_${orderId}`);
    });

    // 3.5. Real-time In-App Order Room Chat between Customer and Assigned Agent
    socket.on('send_order_message', async (payload) => {
      try {
        const { orderId, text } = payload || {};
        if (!orderId || !text || !text.trim()) return;

        const order = await Order.findOne({ id: orderId });
        if (!order) {
          socket.emit('error', { message: 'Order not found.' });
          return;
        }

        if (!isAuthorizedForOrderRoom(socket.user, order)) {
          socket.emit('error', { message: 'Unauthorized to post messages in this order room.' });
          return;
        }

        const senderRole = socket.user.id === order.agentId ? 'agent' : (socket.user.id === order.customerId ? 'customer' : socket.user.role);

        const chatMsg = await ChatMessage.create({
          user_id: socket.user.id,
          sender: senderRole,
          message: text.trim(),
          order_id: orderId
        });

        const msgPayload = {
          _id: chatMsg._id,
          id: chatMsg._id,
          user_id: socket.user.id,
          order_id: orderId,
          sender: senderRole,
          senderName: socket.user.fullName || socket.user.username,
          message: text.trim(),
          created_at: chatMsg.created_at
        };

        io.to(`order_${orderId}`).emit('new_order_message', msgPayload);
      } catch (err) {
        console.error('Socket chat error:', err);
      }
    });

    // 4. Secure update_location: Agent only, assigned order only, in-transit states only, throttled
    socket.on('update_location', async (payload) => {
      try {
        const { orderId, latitude, longitude, speed, heading, batteryLevel } = payload || {};

        if (!orderId) return;

        // Security Check 1: Agent role only
        if (!canStreamLocation(socket.user.role)) {
          socket.emit('error', { message: 'Only active delivery partners can stream location.' });
          return;
        }

        // Security Check 2: Rate limit / throttle to 1 update per 3 seconds per socket
        const now = Date.now();
        const lastUpdate = locationUpdateTimers.get(socket.id) || 0;
        const throttleCheck = checkLocationThrottle(lastUpdate, now, 3000);
        if (!throttleCheck.allowed) {
          return; // Dropped to enforce 3-second throttle per socket
        }
        locationUpdateTimers.set(socket.id, now);

        // Security Check 3: Coordinate bounds check
        const lat = Number(latitude);
        const lng = Number(longitude);
        if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          socket.emit('error', { message: 'Invalid GPS coordinates provided.' });
          return;
        }

        // Security Check 4: Must be assigned agent for this order, and order must be in active delivery status
        const order = await Order.findOne({ id: orderId });
        if (!order) {
          socket.emit('error', { message: 'Order not found.' });
          return;
        }

        if (order.agentId !== socket.user.id) {
          socket.emit('error', { message: 'You are not the assigned delivery partner for this order.' });
          return;
        }

        const activeStatuses = ['PICKED_UP', 'OUT_FOR_DELIVERY', 'IN_TRANSIT'];
        if (!activeStatuses.includes(order.status)) {
          // No tracking needed before pickup or after delivery
          return;
        }

        // Clean telemetry payload: Store null when device did not send the value (no fake defaults)
        const cleanLocData = sanitizeTelemetry({
          orderId,
          partnerId: socket.user.id,
          latitude: lat,
          longitude: lng,
          speed,
          heading,
          batteryLevel,
          timestamp: new Date().toISOString()
        });

        // 5. Emit ONLY to the specific order room (No global broadcasts!)
        io.to(`order_${orderId}`).emit('location_changed', cleanLocData);

        // 6. Update order with driver's current position
        order.driverLatitude = lat;
        order.driverLongitude = lng;

        // 7. Dynamic ETA Recalculation while OUT_FOR_DELIVERY (throttled to every 30s)
        const lastEtaCalc = etaUpdateTimers.get(orderId) || 0;
        if (order.status === 'OUT_FOR_DELIVERY' && now - lastEtaCalc > 30000) {
          etaUpdateTimers.set(orderId, now);

          const dropLat = order.dropLat ?? order.dropLocation?.coordinates?.[1];
          const dropLng = order.dropLng ?? order.dropLocation?.coordinates?.[0];

          if (dropLat != null && dropLng != null) {
            let zoneAvgSpeed = null;
            if (order.zoneId) {
              const matchedZone = await Zone.findById(order.zoneId).lean();
              if (matchedZone && typeof matchedZone.avgSpeedKmh === 'number') {
                zoneAvgSpeed = matchedZone.avgSpeedKmh;
              }
            }
            if (!zoneAvgSpeed && order.zoneName) {
              const matchedZone = await Zone.findOne({ name: order.zoneName }).lean();
              if (matchedZone && typeof matchedZone.avgSpeedKmh === 'number') {
                zoneAvgSpeed = matchedZone.avgSpeedKmh;
              }
            }
            if (!zoneAvgSpeed) {
              const activeZones = await Zone.find({ isActive: true }).lean();
              for (const z of activeZones) {
                const cLng = z.center?.coordinates?.[0];
                const cLat = z.center?.coordinates?.[1];
                if (cLat !== undefined && cLng !== undefined) {
                  const dist = calculateHaversineDistance(cLat, cLng, lat, lng);
                  if (dist <= (z.radiusKm || 15)) {
                    zoneAvgSpeed = z.avgSpeedKmh;
                    break;
                  }
                }
              }
            }

            // ETA speed comes from matched zone avgSpeedKmh when device speed is missing or below 3 km/h
            const effectiveSpeed = resolveEtaSpeed(cleanLocData.speed, zoneAvgSpeed);
            const estimate = getTravelEstimate({ lat, lng }, { lat: dropLat, lng: dropLng }, { speedKmh: effectiveSpeed });
            order.estimatedMinutes = estimate.totalMinutes;
            order.estimatedDeliveryAt = estimate.estimatedArrival;

            io.to(`order_${orderId}`).emit('eta_updated', {
              orderId,
              distanceKm: estimate.distanceKm,
              remainingMinutes: estimate.totalMinutes,
              estimatedDeliveryAt: estimate.estimatedArrival
            });
          }
        }

        await order.save();

        // 8. Persist capped location history (TTL index cleans up after 24h, null when device did not send)
        await DeliveryLocation.create({
          order_id: orderId,
          delivery_partner_id: socket.user.id,
          latitude: lat,
          longitude: lng,
          speed: cleanLocData.speed,
          heading: cleanLocData.heading,
          battery_level: cleanLocData.batteryLevel
        });
      } catch (err) {
        console.error('Error processing location update:', err.message);
      }
    });

    socket.on('disconnect', () => {
      locationUpdateTimers.delete(socket.id);
      console.log(`🔌 Socket disconnected: ${socket.id}`);
    });
  });
};

/**
 * Emit order status updates to the authorized room only
 * Called exclusively by REST orderController when state machine transitions succeed
 */
export const emitOrderStatusUpdate = (orderId, orderData) => {
  if (!ioInstance) return;

  const payload = {
    orderId,
    status: orderData.status,
    currentStep: orderData.currentStep,
    agentId: orderData.agentId,
    agentName: orderData.agentName,
    agentPhone: orderData.agentPhone,
    agentVehicle: orderData.agentVehicle,
    estimatedMinutes: orderData.estimatedMinutes,
    estimatedDeliveryAt: orderData.estimatedDeliveryAt,
    statusHistory: orderData.statusHistory,
    completedAt: orderData.completedAt,
    cancellationReason: orderData.cancellationReason,
    timestamp: new Date().toISOString()
  };

  ioInstance.to(`order_${orderId}`).emit('order_status_updated', payload);
};

export const getIO = () => ioInstance;

export default setupSocketIO;
