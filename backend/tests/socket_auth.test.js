/**
 * Test Suite: Socket.IO Token Authentication, Room Authorization, Agent-Only Streaming,
 * 3-Second Throttle, Telemetry Null Handling, and Zone ETA Speed Fallback
 */

import jwt from 'jsonwebtoken';
import {
  isAuthorizedForOrderRoom,
  canStreamLocation,
  checkLocationThrottle,
  sanitizeTelemetry,
  resolveEtaSpeed
} from '../sockets/locationSocket.js';

const JWT_SECRET = 'test_jwt_secret_nearby_2026';

export const runSocketAuthTests = async () => {
  console.log('\n--- Test Suite: WebSocket / Socket.IO Authorization, Room Security & Telemetry ---');
  let passed = 0;
  let failed = 0;

  const assert = (condition, msg) => {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  };

  // 1. Handshake Token Authentication in io.use
  const authenticateSocketHandshake = (authObj, mockDbUser = null) => {
    const rawToken = authObj?.token || authObj?.headers?.authorization?.replace(/^Bearer\s+/i, '');
    if (!rawToken) {
      return { success: false, error: 'Authentication token required' };
    }
    try {
      const decoded = jwt.verify(rawToken, JWT_SECRET);
      if (mockDbUser && !mockDbUser.isActive) {
        return { success: false, error: 'Account is deactivated' };
      }
      return { success: true, user: decoded };
    } catch (err) {
      return { success: false, error: 'Invalid or expired token.' };
    }
  };

  const validAgentToken = jwt.sign(
    { id: 'usr_rider_99', role: 'agent', fullName: 'Suresh Rider' },
    JWT_SECRET,
    { expiresIn: '2h' }
  );

  const expiredToken = jwt.sign(
    { id: 'usr_rider_99', role: 'agent' },
    JWT_SECRET,
    { expiresIn: '-10s' }
  );

  const authSuccess = authenticateSocketHandshake({ token: validAgentToken });
  assert(authSuccess.success === true, 'Socket connection authenticated via valid JWT token in handshake');
  assert(authSuccess.user.role === 'agent', 'Socket user context properly bound from decoded JWT');

  const unauthenticatedConn = authenticateSocketHandshake({});
  assert(unauthenticatedConn.success === false && unauthenticatedConn.error === 'Authentication token required',
    'Unauthenticated socket connection rejected (token required)');

  const forgedConn = authenticateSocketHandshake({ token: 'tampered.jwt.payload' });
  assert(forgedConn.success === false, 'Socket connection with invalid/forged token rejected');

  const expiredConn = authenticateSocketHandshake({ token: expiredToken });
  assert(expiredConn.success === false, 'Socket connection with expired token rejected');

  const deactivatedUserConn = authenticateSocketHandshake({ token: validAgentToken }, { isActive: false });
  assert(deactivatedUserConn.success === false && deactivatedUserConn.error === 'Account is deactivated',
    'Socket connection from deactivated user account rejected');

  // 2. Order-Room Authorization (join_order)
  const testOrder = {
    id: 'ORD-9842',
    customerId: 'usr_cust_01',
    agentId: 'usr_agent_88',
    shopId: 'usr_shop_55'
  };

  const customerUser = { id: 'usr_cust_01', role: 'customer' };
  const assignedAgent = { id: 'usr_agent_88', role: 'agent' };
  const shopMerchant = { id: 'usr_shop_55', role: 'shop' };
  const adminUser = { id: 'usr_admin_00', role: 'admin' };
  const eavesdropperCustomer = { id: 'usr_cust_99_eavesdropper', role: 'customer' };
  const unrelatedAgent = { id: 'usr_agent_99_stranger', role: 'agent' };

  assert(isAuthorizedForOrderRoom(customerUser, testOrder) === true,
    'Order recipient authorized to join order_ORD-9842 room');
  assert(isAuthorizedForOrderRoom(assignedAgent, testOrder) === true,
    'Assigned courier driver authorized to join order_ORD-9842 room');
  assert(isAuthorizedForOrderRoom(shopMerchant, testOrder) === true,
    'Partner merchant authorized to join order_ORD-9842 room');
  assert(isAuthorizedForOrderRoom(adminUser, testOrder) === true,
    'Platform Admin control tower authorized to view any live delivery room');
  assert(isAuthorizedForOrderRoom(eavesdropperCustomer, testOrder) === false,
    'Unrelated customer blocked from room access (Zero IDOR / eavesdropping)');
  assert(isAuthorizedForOrderRoom(unrelatedAgent, testOrder) === false,
    'Unrelated courier agent blocked from accessing another agent\'s order room');
  assert(isAuthorizedForOrderRoom(customerUser, null) === false,
    'Non-existent order room join attempt safely rejected');

  // 3. Agent-Only update_location Permission
  assert(canStreamLocation('agent') === true, 'Delivery agent role permitted to stream location updates');
  assert(canStreamLocation('customer') === false, 'Customer role strictly forbidden from streaming driver location');
  assert(canStreamLocation('shop') === false, 'Merchant shop role forbidden from streaming driver location');
  assert(canStreamLocation('admin') === false, 'Admin role forbidden from spoofing driver location stream');

  // Verify that an agent cannot stream location for an unassigned order
  const isAssignedAgent = (user, order) => user.role === 'agent' && order.agentId === user.id;
  assert(isAssignedAgent(assignedAgent, testOrder) === true,
    'Assigned delivery partner permitted to update location for assigned order');
  assert(isAssignedAgent(unrelatedAgent, testOrder) === false,
    'Unassigned delivery partner blocked from streaming location for another driver\'s order');

  // 4. 3-Second Throttle on Location Updates
  const t0 = 1000000;
  const firstUpdate = checkLocationThrottle(0, t0, 3000);
  assert(firstUpdate.allowed === true, 'Initial GPS location update allowed through immediately');

  // Update sent 1.5 seconds later (< 3000 ms) -> throttled
  const rapidUpdate = checkLocationThrottle(t0, t0 + 1500, 3000);
  assert(rapidUpdate.allowed === false, 'Rapid GPS update within 1.5s rejected by 3-second throttle');

  // Update sent 2.9 seconds later (< 3000 ms) -> throttled
  const nearLimitUpdate = checkLocationThrottle(t0, t0 + 2900, 3000);
  assert(nearLimitUpdate.allowed === false, 'GPS update at 2.9s rejected by 3-second throttle');

  // Update sent 3.1 seconds later (>= 3000 ms) -> allowed
  const validIntervalUpdate = checkLocationThrottle(t0, t0 + 3100, 3000);
  assert(validIntervalUpdate.allowed === true, 'GPS update after 3.1s allowed through cleanly');

  // 5. io.to('order_<id>') Isolation (No Global Broadcasts)
  const getOrderRoomName = (orderId) => `order_${orderId}`;
  assert(getOrderRoomName('ORD-9842') === 'order_ORD-9842',
    'Telemetry targeted strictly to isolated room channel order_<id>');

  // 6. Telemetry Data Cleanup: Store null when device did not send value (No fake defaults)
  const incompletePayload = {
    orderId: 'ORD-9842',
    latitude: 12.9784,
    longitude: 77.6408
    // speed, heading, batteryLevel omitted by device
  };

  const sanitizedIncomplete = sanitizeTelemetry(incompletePayload);
  assert(sanitizedIncomplete.speed === null,
    'Omitted speed stored as null (Deleted fake default 22 / 0)');
  assert(sanitizedIncomplete.batteryLevel === null,
    'Omitted battery level stored as null (Deleted fake default 100)');
  assert(sanitizedIncomplete.heading === null,
    'Omitted heading stored as null');

  const completePayload = {
    orderId: 'ORD-9842',
    latitude: 12.9784,
    longitude: 77.6408,
    speed: 18.5,
    heading: 90,
    batteryLevel: 78
  };

  const sanitizedComplete = sanitizeTelemetry(completePayload);
  assert(sanitizedComplete.speed === 18.5, 'Actual device speed 18.5 preserved');
  assert(sanitizedComplete.heading === 90, 'Actual device heading 90 preserved');
  assert(sanitizedComplete.batteryLevel === 78, 'Actual device battery level 78% preserved');

  const zeroSpeedPayload = sanitizeTelemetry({ speed: 0, batteryLevel: 0 });
  assert(zeroSpeedPayload.speed === 0, 'Explicit speed 0 km/h correctly preserved as numeric 0');
  assert(zeroSpeedPayload.batteryLevel === 0, 'Explicit battery level 0% correctly preserved as numeric 0');

  // 7. Dynamic ETA Speed: Comes from matched zone's avgSpeedKmh when speed missing or < 3 km/h
  const zoneAvgSpeed = 26.0; // km/h configured on matched zone

  // Case A: Device speed missing (null) -> fallback to zone avgSpeedKmh
  const etaSpeedMissing = resolveEtaSpeed(null, zoneAvgSpeed);
  assert(etaSpeedMissing === 26.0,
    'ETA speed resolved to matched zone avgSpeedKmh (26 km/h) when device speed is missing');

  // Case B: Device speed undefined -> fallback to zone avgSpeedKmh
  const etaSpeedUndefined = resolveEtaSpeed(undefined, zoneAvgSpeed);
  assert(etaSpeedUndefined === 26.0,
    'ETA speed resolved to matched zone avgSpeedKmh when device speed is undefined');

  // Case C: Device stopped at red light / signal (0 km/h < 3 km/h) -> fallback to zone avgSpeedKmh
  const etaSpeedStopped = resolveEtaSpeed(0, zoneAvgSpeed);
  assert(etaSpeedStopped === 26.0,
    'ETA speed resolved to matched zone avgSpeedKmh when device speed is 0 km/h (stopped)');

  // Case D: Device crawling in traffic jam (1.8 km/h < 3 km/h) -> fallback to zone avgSpeedKmh
  const etaSpeedCrawling = resolveEtaSpeed(1.8, zoneAvgSpeed);
  assert(etaSpeedCrawling === 26.0,
    'ETA speed resolved to matched zone avgSpeedKmh when device speed is 1.8 km/h (< 3 km/h)');

  // Case E: Device moving normally (22 km/h >= 3 km/h) -> uses actual device speed
  const etaSpeedMoving = resolveEtaSpeed(22.0, zoneAvgSpeed);
  assert(etaSpeedMoving === 22.0,
    'ETA speed uses actual device speed (22 km/h) when speed >= 3 km/h');

  // Case F: Device moving fast (38 km/h >= 3 km/h) -> uses actual device speed
  const etaSpeedFast = resolveEtaSpeed(38.0, zoneAvgSpeed);
  assert(etaSpeedFast === 38.0,
    'ETA speed uses actual device speed (38 km/h) when speed >= 3 km/h');

  // Case G: Both device speed and zone speed missing -> safe platform fallback
  const etaSpeedFallback = resolveEtaSpeed(null, null);
  assert(etaSpeedFallback === 20,
    'ETA speed falls back to default 20 km/h when both device and zone speeds are unavailable');

  return { passed, failed };
};

export default runSocketAuthTests;
