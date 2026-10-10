/**
 * REST API Client for Nearby Hyperlocal Delivery
 * Featuring silent token refresh on expiry / 401 and response interceptors.
 */

import {
  getStoredAccessToken,
  getStoredRefreshToken,
  storeTokens,
  clearStoredTokens,
  isTokenExpired
} from '../utils/jwt';

const getApiBase = () => {
  if (import.meta.env.VITE_API_URL && !import.meta.env.VITE_API_URL.includes('localhost')) {
    return import.meta.env.VITE_API_URL;
  }
  if (typeof window !== 'undefined') {
    return '/api';
  }
  return 'http://localhost:5000/api';
};

const API_BASE = getApiBase();

let refreshPromise = null;

/**
 * Perform silent token refresh via cookie (with body fallback if cookie is blocked)
 */
async function refreshAccessToken() {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const refreshToken = getStoredRefreshToken();
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ refreshToken })
      });

      if (!res.ok) {
        return null;
      }

      const data = await res.json();
      if (data && data.success && data.token) {
        storeTokens(data.token);
        window.dispatchEvent(
          new CustomEvent('nearby:token-refreshed', { detail: { token: data.token } })
        );
        return data.token;
      }
      return null;
    } catch (err) {
      console.warn('Silent refresh network failure:', err);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

const handleSessionExpired = () => {
  clearStoredTokens();
  localStorage.removeItem('nearby_user');
  localStorage.removeItem('nearby_role');
  localStorage.removeItem('nearby_current_user');
  if (!window.location.pathname.startsWith('/auth/')) {
    window.location.href = '/auth/login?session_expired=true';
  }
};

const getHeaders = () => {
  const token = getStoredAccessToken();
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

/**
 * Universal Fetch Wrapper with Proactive & Reactive Silent Refresh
 */
const request = async (url, options = {}) => {
  const isAuthRoute =
    url.startsWith('/auth/login') ||
    url.startsWith('/auth/register') ||
    url.startsWith('/auth/google') ||
    url.startsWith('/auth/refresh') ||
    url.startsWith('/auth/verify-email') ||
    url.startsWith('/auth/forgot-password') ||
    url.startsWith('/auth/reset-password');

  // Proactive silent refresh: if token is within 30s of expiry, refresh first
  if (!isAuthRoute && !options._retry) {
    const currentToken = getStoredAccessToken();
    if (currentToken && isTokenExpired(currentToken, 30)) {
      const refreshedToken = await refreshAccessToken();
      if (!refreshedToken) {
        handleSessionExpired();
        throw new Error('Session expired');
      }
    }
  }

  const headers = {
    ...getHeaders(),
    ...(options.headers || {})
  };

  // Allow browser to set boundary for FormData
  if (options.body instanceof FormData) {
    delete headers['Content-Type'];
  }

  try {
    const res = await fetch(`${API_BASE}${url}`, {
      ...options,
      headers,
      credentials: 'include'
    });

    // 401 Interceptor: Session expired -> attempt silent refresh once and retry
    if (res.status === 401) {
      if (!options._retry && !isAuthRoute) {
        options._retry = true;
        const newToken = await refreshAccessToken();
        if (newToken) {
          const retryHeaders = {
            ...headers,
            Authorization: `Bearer ${newToken}`
          };
          return request(url, { ...options, headers: retryHeaders });
        }
      }

      console.warn('⚠️ 401 Unauthorized - clearing session and redirecting to login.');
      handleSessionExpired();
      const errJson = await res.json().catch(() => ({}));
      return errJson;
    }

    // 403 Interceptor: Forbidden / Approval Pending / Deactivated
    if (res.status === 403) {
      const clone = res.clone();
      try {
        const errData = await clone.json();
        console.warn('⛔ 403 Forbidden:', errData.message);
        window.dispatchEvent(
          new CustomEvent('nearby:forbidden', {
            detail: { message: errData.message, code: errData.code }
          })
        );
      } catch {
        // Not JSON
      }
    }

    return await res.json();
  } catch (error) {
    console.error(`API Request Error [${url}]:`, error);
    throw error;
  }
};

export const api = {
  // Silent Refresh Helper
  refresh: refreshAccessToken,

  // Auth
  async login(credentials) {
    return request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({
        username: credentials.username,
        password: credentials.password
      })
    });
  },

  async register(userData) {
    return request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
  },

  async googleAuth(payload) {
    return request('/auth/google', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async verifyEmail(token) {
    return request(`/auth/verify-email?token=${token}`);
  },

  async forgotPassword(email) {
    return request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email })
    });
  },

  async resetPassword(token, newPassword) {
    return request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, newPassword })
    });
  },

  async getMe() {
    return request('/auth/me');
  },

  async logout() {
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      clearStoredTokens();
      localStorage.removeItem('nearby_user');
      localStorage.removeItem('nearby_role');
      localStorage.removeItem('nearby_current_user');
    }
  },

  async updateProfile(profileData) {
    return request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData)
    });
  },

  async changePassword(payload) {
    return request('/auth/change-password', {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  async switchRole(targetRole) {
    return request('/auth/switch-role', {
      method: 'POST',
      body: JSON.stringify({ targetRole })
    });
  },

  // Document Uploads (Returns external or signed URL, no base64)
  async uploadDocument(file, docType = 'kyc_proof') {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('docType', docType);

    return request('/upload', {
      method: 'POST',
      body: formData
    });
  },

  // Admin Control Tower & Approvals
  async getPendingApprovals() {
    return request('/auth/admin/approvals');
  },

  async reviewApproval(id, action, reason) {
    return request(`/auth/admin/approvals/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ action, reason })
    });
  },

  async getAdminUsers() {
    return request('/auth/admin/users');
  },

  async toggleUserActive(id) {
    return request(`/auth/admin/users/${id}/toggle-active`, {
      method: 'PUT'
    });
  },

  async deleteAdminUser(id) {
    return request(`/auth/admin/users/${id}`, {
      method: 'DELETE'
    });
  },

  // Orders & Drivers
  async getAvailableDrivers() {
    return request('/orders/drivers/available');
  },

  async getAgentRadarOrders() {
    return request('/orders');
  },

  async getAgentCodLedger() {
    return request('/wallet/cod-ledger').catch(() => ({ success: true, data: { cashInHand: 0, pendingRemittance: 0 } }));
  },

  async getOrders(params) {
    const query = params?.status ? `?status=${params.status}` : '';
    return request(`/orders${query}`);
  },

  async getOrders(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/orders${query ? `?${query}` : ''}`);
  },

  async getAgentRadarOrders() {
    return request('/orders/agent/radar');
  },

  async getAgentCodLedger() {
    return request('/earnings/ledger').catch(() => ({
      success: true,
      data: { cashInHand: 0, pendingRemittance: 0 }
    }));
  },

  async getOrderById(id) {
    return request(`/orders/${id}`);
  },

  async createOrder(orderData) {
    return request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
  },

  async updateOrderStatus(id, update) {
    return request(`/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(update)
    });
  },

  async acceptOrder(id) {
    return request(`/orders/${id}/accept`, {
      method: 'POST'
    });
  },

  async cancelOrder(id, reason) {
    return request(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  async verifyDeliveryOtp(id, otp) {
    return request(`/orders/${id}/verify-otp`, {
      method: 'POST',
      body: JSON.stringify({ otp })
    });
  },

  async advanceOrderStep(id, payload) {
    return request(`/orders/${id}/advance`, {
      method: 'POST',
      body: payload ? JSON.stringify(payload) : undefined
    });
  },

  async rateOrder(id, ratingData, optionalReview) {
    const payload = typeof ratingData === 'object'
      ? ratingData
      : { rating: ratingData, review: optionalReview };
    return request(`/orders/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getCallAgentLink(id) {
    return request(`/orders/${id}/call-agent`);
  },

  async getOrderChat(orderId) {
    return request(`/chat/order/${orderId}`);
  },

  async sendOrderMessage(orderId, message) {
    return request(`/chat/order/${orderId}`, {
      method: 'POST',
      body: JSON.stringify({ message })
    });
  },

  async saveFcmToken(token) {
    return request('/auth/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
  },

  async removeFcmToken(token) {
    return request('/auth/fcm-token', {
      method: 'DELETE',
      body: JSON.stringify({ token })
    });
  },

  // Live Location
  async getOrderLocation(orderId) {
    return request(`/orders/${orderId}/location`);
  },

  async updateLocation(payload) {
    return request('/delivery/location', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // Recently Accessed
  async getRecentlyAccessed() {
    return request('/recently-accessed');
  },

  async addRecentlyAccessed(payload) {
    return request('/recently-accessed', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // AI Chatbot with Gemini
  async sendChatMessage(message) {
    return request('/chat', {
      method: 'POST',
      body: JSON.stringify({ message })
    });
  },

  async getChatHistory() {
    return request('/chat/history');
  },

  // Smart Delivery Insights
  async getDeliveryInsights() {
    return request('/insights/delivery-metrics');
  },

  // Multi-Stop Errand Chaining
  async createErrandChain(payload) {
    return request('/errands/chain', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  // AI Smart Substitute Negotiator
  async suggestSubstitute(orderId, missingItem) {
    return request('/errands/substitute/suggest', {
      method: 'POST',
      body: JSON.stringify({ orderId, missingItem })
    });
  },

  async getSubstitutions(orderId) {
    return request(`/errands/substitute/${orderId}`);
  },

  async approveSubstitution(subId, status) {
    return request(`/errands/substitute/${subId}/approve`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  // Service Zones & Fleet Coverage
  async getZones(params) {
    const query = params?.city ? `?city=${encodeURIComponent(params.city)}` : '';
    return request(`/zones${query}`);
  },

  async getAllZonesAdmin() {
    return request('/zones?all=true');
  },

  async getZoneById(id) {
    return request(`/zones/${id}`);
  },

  async createZone(zoneData) {
    return request('/zones', {
      method: 'POST',
      body: JSON.stringify(zoneData)
    });
  },

  async updateZone(id, zoneData) {
    return request(`/zones/${id}`, {
      method: 'PUT',
      body: JSON.stringify(zoneData)
    });
  },

  async deleteZone(id) {
    return request(`/zones/${id}`, {
      method: 'DELETE'
    });
  },

  async checkServiceable(payload) {
    return request('/zones/check-serviceable', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async subscribeLaunchNotification(payload) {
    return request('/zones/notify-launch', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async geocode(query) {
    return request(`/zones/geocode?q=${encodeURIComponent(query)}`);
  },

  async reverseGeocode(lat, lng) {
    return request(`/zones/reverse-geocode?lat=${lat}&lng=${lng}`);
  },

  // Secure Document Uploads & Signed Access URLs
  async uploadKYCDocument(formData) {
    return request('/uploads/kyc-document', {
      method: 'POST',
      body: formData
    });
  },

  async getSignedDocumentUrl(filename, expiresInSeconds = 3600) {
    return request('/uploads/signed-url', {
      method: 'POST',
      body: JSON.stringify({ filename, expiresInSeconds })
    });
  },

  // Saved Addresses
  async getSavedAddresses() {
    return request('/auth/addresses');
  },

  async saveAddress(addressData) {
    return request('/auth/addresses', {
      method: 'POST',
      body: JSON.stringify(addressData)
    });
  },

  async deleteAddress(addressId) {
    return request(`/auth/addresses/${addressId}`, {
      method: 'DELETE'
    });
  },

  async setDefaultAddress(addressId) {
    return request(`/auth/addresses/${addressId}/default`, {
      method: 'PUT'
    });
  },

  // Public Order Tracking
  async getPublicTracking(token) {
    return request(`/orders/public/track/${token}`);
  },

  // Order Complaint / Support Ticket
  async fileOrderComplaint(orderId, issueType, description) {
    return request(`/orders/${orderId}/complaint`, {
      method: 'POST',
      body: JSON.stringify({ issueType, description })
    });
  },

  // Shop Discovery & Catalog Orders
  async getShops(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/shops${query ? `?${query}` : ''}`);
  },

  async getShopById(id) {
    return request(`/shops/${id}`);
  },

  async createShopOrder(payload) {
    return request('/shops/order', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async updateShopStatus(statusPayload) {
    return request('/shops/status', {
      method: 'PUT',
      body: JSON.stringify(statusPayload)
    });
  },

  async addShopProduct(productData) {
    return request('/shops/products', {
      method: 'POST',
      body: JSON.stringify(productData)
    });
  },

  async updateShopProduct(productId, productData) {
    return request(`/shops/products/${productId}`, {
      method: 'PUT',
      body: JSON.stringify(productData)
    });
  },

  async deleteShopProduct(productId) {
    return request(`/shops/products/${productId}`, {
      method: 'DELETE'
    });
  },

  async acceptShopOrder(orderId) {
    return request(`/shops/orders/${orderId}/accept`, {
      method: 'POST'
    });
  },

  async rejectShopOrder(orderId, reason) {
    return request(`/shops/orders/${orderId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  // Digital Payments & Refunds
  async createPaymentOrder(orderId) {
    return request('/payments/create-order', {
      method: 'POST',
      body: JSON.stringify({ orderId })
    });
  },

  async verifyPayment(payload) {
    return request('/payments/verify', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async requestOrderRefund(orderId, reason) {
    return request(`/payments/refund/${orderId}`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  // Agent Fleet Experience & COD Ledger
  async toggleAgentOnline() {
    return request('/agent/toggle-online', {
      method: 'POST'
    });
  },

  async getAgentCodLedger() {
    return request('/agent/cod-ledger');
  },

  async submitAgentCodRemit(payload) {
    return request('/agent/cod-remit', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getAgentEarnings() {
    return request('/agent/earnings');
  },

  async getAgentRadarOrders() {
    return request('/agent/radar-orders');
  },

  async getAvailableDrivers() {
    return request('/orders/drivers/available');
  },

  // Orders Management & Lifecycle
  async createOrder(orderData) {
    return request('/orders', {
      method: 'POST',
      body: JSON.stringify(orderData)
    });
  },

  async acceptOrder(id) {
    return request(`/orders/${id}/accept`, {
      method: 'POST'
    });
  },

  async getMyOrders(params = {}) {
    const query = new URLSearchParams(params).toString();
    return request(`/orders${query ? `?${query}` : ''}`);
  },

  async getOrderById(id) {
    return request(`/orders/${id}`);
  },

  async cancelOrder(id, reason) {
    return request(`/orders/${id}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason })
    });
  },

  async rateOrder(id, payload) {
    return request(`/orders/${id}/rate`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async getCallAgentLink(orderId) {
    return request(`/orders/${orderId}/call-agent`);
  },

  // Order In-App Chat
  async getOrderChat(orderId) {
    return request(`/chat/order/${orderId}`);
  },

  async sendOrderMessage(orderId, message) {
    return request(`/chat/order/${orderId}`, {
      method: 'POST',
      body: JSON.stringify({ message })
    });
  },

  // Document & KYC Storage Uploads
  async uploadDocument(file, docType = 'kyc_proof') {
    const formData = new FormData();
    formData.append('document', file);
    formData.append('docType', docType);

    const token = getStoredAccessToken();
    const res = await fetch(`${API_BASE}/upload`, {
      method: 'POST',
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: formData
    });

    return res.json();
  },

  // Web Push FCM Tokens
  async saveFcmToken(token) {
    return request('/auth/fcm-token', {
      method: 'POST',
      body: JSON.stringify({ token })
    });
  },

  async removeFcmToken(token) {
    return request('/auth/fcm-token', {
      method: 'DELETE',
      body: JSON.stringify({ token })
    });
  },

  // Admin Operations & Approvals
  async getAdminUsers() {
    return request('/auth/admin/users');
  },

  async toggleUserVerification(id, isVerified) {
    return request(`/auth/admin/users/${id}/verify`, {
      method: 'PUT',
      body: JSON.stringify({ isVerified })
    });
  },

  async toggleUserActive(id) {
    return request(`/auth/admin/users/${id}/toggle-active`, {
      method: 'PUT'
    });
  },

  async deleteAdminUser(id) {
    return request(`/auth/admin/users/${id}`, {
      method: 'DELETE'
    });
  },

  async getPendingApprovals() {
    return request('/auth/admin/approvals');
  },

  async reviewApproval(id, payload) {
    return request(`/auth/admin/approvals/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload)
    });
  },

  // Live GPS Telemetry
  async getOrderLocation(orderId) {
    return request(`/orders/${orderId}/location`);
  },

  async updateDriverLocation(payload) {
    return request('/delivery/location', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  }
};

export default api;

