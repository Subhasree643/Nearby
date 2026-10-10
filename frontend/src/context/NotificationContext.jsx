import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { getSocket } from '../services/socket';

const NotificationContext = createContext(undefined);

const playChimeSound = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // First tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.3);

    // Second tone (higher harmony)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(880, now + 0.12); // A5
    gain2.gain.setValueAtTime(0.18, now + 0.12);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.12);
    osc2.stop(now + 0.45);
  } catch (e) {
    // Audio context may be restricted before user gesture
  }
};

const INITIAL_NOTIFICATIONS = [
  {
    id: 'notif-1',
    title: 'Rider Subha Sree Assigned 🛵',
    message: 'Verified partner Subha Sree (KA 08 DU 2836) has accepted delivery for Order #935008.',
    type: 'agent',
    read: false,
    timestamp: new Date(Date.now() - 3 * 60000).toISOString(),
    link: '/customer/tracking'
  },
  {
    id: 'notif-2',
    title: 'Live GPS Telemetry Active 📡',
    message: 'Delivery partner real-time location streaming is enabled on the live map.',
    type: 'gps',
    read: false,
    timestamp: new Date(Date.now() - 8 * 60000).toISOString(),
    link: '/customer/tracking'
  },
  {
    id: 'notif-3',
    title: 'Security Delivery OTP 🔑',
    message: 'Your package handover code is 935008. Share only with rider upon arrival.',
    type: 'otp',
    read: false,
    timestamp: new Date(Date.now() - 15 * 60000).toISOString(),
    link: '/customer/tracking'
  }
];

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState(() => {
    try {
      const saved = localStorage.getItem('nearby_notifications');
      if (saved) return JSON.parse(saved);
    } catch {}
    return INITIAL_NOTIFICATIONS;
  });

  const [soundEnabled, setSoundEnabled] = useState(() => {
    return localStorage.getItem('nearby_notif_sound') !== 'false';
  });

  useEffect(() => {
    try {
      localStorage.setItem('nearby_notifications', JSON.stringify(notifications));
    } catch {}
  }, [notifications]);

  useEffect(() => {
    localStorage.setItem('nearby_notif_sound', String(soundEnabled));
  }, [soundEnabled]);

  const addNotification = useCallback((item) => {
    const newNotif = {
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      title: item.title,
      message: item.message,
      type: item.type || 'info',
      read: false,
      timestamp: new Date().toISOString(),
      link: item.link || '/customer/tracking'
    };

    setNotifications((prev) => [newNotif, ...prev.slice(0, 49)]);

    if (soundEnabled) {
      playChimeSound();
    }
  }, [soundEnabled]);

  // Hook into live Socket.IO events for automatic notification triggers
  useEffect(() => {
    try {
      const socket = getSocket();
      if (!socket) return;

      const handleStatus = (data) => {
        if (data?.status) {
          addNotification({
            title: `Order Status: ${data.status.replace(/_/g, ' ')}`,
            message: `Order #${data.orderId || 'Active'} is now ${data.status}.`,
            type: 'status',
            link: '/customer/tracking'
          });
        }
      };

      const handleMsg = (data) => {
        if (data?.message) {
          addNotification({
            title: `New Message from ${data.senderName || 'Driver'} 💬`,
            message: data.message,
            type: 'chat',
            link: '/customer/tracking'
          });
        }
      };

      socket.on('order_status_updated', handleStatus);
      socket.on('new_order_message', handleMsg);

      return () => {
        socket.off('order_status_updated', handleStatus);
        socket.off('new_order_message', handleMsg);
      };
    } catch {}
  }, [addNotification]);

  const markAsRead = (id) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, read: true } : n))
    );
  };

  const markAllAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const clearAll = () => {
    setNotifications([]);
  };

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearAll,
        soundEnabled,
        setSoundEnabled
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
