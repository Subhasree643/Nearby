import { io } from 'socket.io-client';
import { getStoredAccessToken } from '../utils/jwt';

const getSocketUrl = () => {
  if (import.meta.env.VITE_SOCKET_URL) return import.meta.env.VITE_SOCKET_URL;
  if (typeof window !== 'undefined' && window.location.origin) {
    return window.location.origin;
  }
  return 'http://localhost:5000';
};

const SOCKET_URL = getSocketUrl();
let socket = null;

export const getSocket = () => {
  const token = getStoredAccessToken();

  if (!socket) {
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      auth: {
        token: token || ''
      }
    });

    socket.on('connect', () => {
      console.log('⚡ Authenticated live tracking socket connected:', socket.id);
    });

    socket.on('connect_error', (err) => {
      console.warn('⚠️ Socket connection error:', err.message);
    });

    socket.on('error', (err) => {
      console.warn('⚠️ Socket error event:', err.message || err);
    });

    socket.on('disconnect', () => {
      console.log('🔌 Disconnected from Live Tracking Socket');
    });
  } else if (token && socket.auth?.token !== token) {
    // Update auth token if refreshed
    socket.auth = { token };
    if (socket.connected) {
      socket.disconnect().connect();
    }
  }

  return socket;
};

/**
 * Join room for specific order
 */
export const joinOrderTracking = (orderId) => {
  if (!orderId) return;
  const s = getSocket();
  s.emit('join_order', orderId);
};

/**
 * Leave room for specific order
 */
export const leaveOrderTracking = (orderId) => {
  if (!orderId) return;
  const s = getSocket();
  s.emit('leave_order', orderId);
};

/**
 * Emit driver GPS location update (strictly scoped to order room)
 */
export const emitLocationUpdate = (payload) => {
  const s = getSocket();
  s.emit('update_location', payload);
};

/**
 * Listen for live driver location changes
 */
export const onLocationChanged = (callback) => {
  const s = getSocket();
  s.on('location_changed', callback);
  return () => s.off('location_changed', callback);
};

/**
 * Listen for server-authoritative order status transitions
 */
export const onStatusUpdated = (callback) => {
  const s = getSocket();
  s.on('order_status_updated', callback);
  return () => s.off('order_status_updated', callback);
};

/**
 * Listen for live ETA recalculations
 */
export const onEtaUpdated = (callback) => {
  const s = getSocket();
  s.on('eta_updated', callback);
  return () => s.off('eta_updated', callback);
};

export default {
  getSocket,
  joinOrderTracking,
  leaveOrderTracking,
  emitLocationUpdate,
  onLocationChanged,
  onStatusUpdated,
  onEtaUpdated
};
