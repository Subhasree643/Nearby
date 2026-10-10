/**
 * JWT Authentication Utility for Nearby Hyperlocal Platform (Client-Side)
 * Standard RFC 7519 JSON Web Token Decoder, Expiry Validator & Storage Manager
 * NOTE: Client never signs tokens or holds JWT_SECRET. All cryptographic operations
 * occur exclusively on the backend server.
 */

const JWT_ACCESS_TOKEN_KEY = 'nearby_jwt_token';
const JWT_REFRESH_TOKEN_KEY = 'nearby_jwt_refresh_token';

/**
 * Base64 URL decode helper (RFC 7519 standard)
 */
function base64UrlDecode(str) {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/');
  while (base64.length % 4) {
    base64 += '=';
  }
  try {
    return decodeURIComponent(escape(atob(base64)));
  } catch {
    return atob(base64);
  }
}

/**
 * Decode JWT token payload without signature verification (read-only)
 */
export function decodeJWT(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const jsonStr = base64UrlDecode(parts[1]);
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

/**
 * Inspect JWT Header (read-only, for Dev inspector)
 */
export function decodeJWTHeader(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const jsonStr = base64UrlDecode(parts[0]);
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

/**
 * Check if a JWT token has expired or is expiring within bufferSeconds
 */
export function isTokenExpired(token, bufferSeconds = 0) {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) return true;
  const now = Math.floor(Date.now() / 1000);
  return decoded.exp <= (now + bufferSeconds);
}

/**
 * Get remaining validity time in seconds (for Dev inspector display)
 */
export function getTokenExpirationRemaining(token) {
  const decoded = decodeJWT(token);
  if (!decoded || !decoded.exp) return 0;
  const now = Math.floor(Date.now() / 1000);
  return Math.max(0, decoded.exp - now);
}

/**
 * Storage Helpers
 */
export function storeTokens(accessToken, refreshToken) {
  if (accessToken) {
    localStorage.setItem(JWT_ACCESS_TOKEN_KEY, accessToken);
  }
  if (refreshToken) {
    localStorage.setItem(JWT_REFRESH_TOKEN_KEY, refreshToken);
  }
}

export function getStoredAccessToken() {
  return localStorage.getItem(JWT_ACCESS_TOKEN_KEY);
}

export function getStoredRefreshToken() {
  return localStorage.getItem(JWT_REFRESH_TOKEN_KEY);
}

export function clearStoredTokens() {
  localStorage.removeItem(JWT_ACCESS_TOKEN_KEY);
  localStorage.removeItem(JWT_REFRESH_TOKEN_KEY);
  localStorage.removeItem('nearby_jwt_access');
  localStorage.removeItem('nearby_jwt_refresh');
}
