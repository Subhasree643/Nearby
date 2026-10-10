/**
 * Firebase Cloud Messaging Service Worker
 * Handles background push notifications for Nearby delivery events
 */

importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSy_demo_api_key",
  authDomain: "nearby-delivery-demo.firebaseapp.com",
  projectId: "nearby-delivery-demo",
  storageBucket: "nearby-delivery-demo.appspot.com",
  messagingSenderId: "1090432824174",
  appId: "1:1090432824174:web:demo"
};

try {
  firebase.initializeApp(firebaseConfig);
  const messaging = firebase.messaging();

  messaging.onBackgroundMessage((payload) => {
    console.log('[firebase-messaging-sw.js] Background push received:', payload);
    const title = payload.notification?.title || payload.data?.title || 'Nearby Delivery Update';
    const options = {
      body: payload.notification?.body || payload.data?.body || 'Order status has been updated.',
      icon: '/favicon.svg',
      badge: '/favicon.svg',
      data: payload.data || {}
    };

    self.registration.showNotification(title, options);
  });
} catch (err) {
  console.log('[firebase-messaging-sw.js] Background init notice:', err.message);
}

// Fallback native push listener
self.addEventListener('push', (event) => {
  if (event.data) {
    try {
      const data = event.data.json();
      const title = data.notification?.title || data.title || 'Nearby Delivery Update';
      const options = {
        body: data.notification?.body || data.body || 'Order status changed',
        icon: '/favicon.svg',
        badge: '/favicon.svg',
        data: data.data || {}
      };
      event.waitUntil(self.registration.showNotification(title, options));
    } catch {
      event.waitUntil(
        self.registration.showNotification('Nearby Delivery', {
          body: event.data.text(),
          icon: '/favicon.svg'
        })
      );
    }
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || '/customer/orders';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (let client of windowClients) {
        if (client.url.includes('/customer') && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
