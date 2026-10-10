import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';

/**
 * Configure Helmet with secure HTTP headers
 */
export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'blob:', 'https:', 'http:'],
      connectSrc: ["'self'", 'https:', 'http:', 'ws:', 'wss:']
    }
  },
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  dnsPrefetchControl: { allow: false },
  frameguard: { action: 'deny' },
  hidePoweredBy: true,
  hsts: { maxAge: 31536000, includeSubDomains: true, preload: true },
  ieNoOpen: true,
  noSniff: true,
  xssFilter: true
});

/**
 * Clean user-supplied data to prevent MongoDB Operator Injection
 * Replaces prohibited characters (e.g. '$' and '.') with '_'
 */
export const mongoSanitizeMiddleware = mongoSanitize({
  replaceWith: '_',
  onSanitize: ({ req, key }) => {
    console.warn(`[Security Alert] Sanitized suspicious NoSQL injection key in request: "${key}" from IP ${req.ip}`);
  }
});

/**
 * Global API rate limiter (generous in dev, protective in production)
 */
export const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: process.env.NODE_ENV === 'production' ? 5000 : 50000,
  skip: () => process.env.NODE_ENV !== 'production',
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    code: 'RATE_LIMIT_EXCEEDED',
    message: 'Too many requests from this IP. Please slow down and try again in a few minutes.'
  }
});

/**
 * Whitelist CORS configuration for Express & Socket.IO
 * Reads FRONTEND_URL from environment (supports comma-separated list of origins)
 */
export const getCorsOrigins = () => {
  const envOrigins = process.env.FRONTEND_URL || 'http://localhost:5173';
  return envOrigins.split(',').map((o) => o.trim()).filter(Boolean);
};

export const corsOptions = {
  origin: (origin, callback) => {
    // Allow non-browser requests (e.g., Postman, mobile apps, server-to-server) without origin
    if (!origin) return callback(null, true);

    const allowed = getCorsOrigins();
    const isLocalNetwork = /^(http:\/\/|https:\/\/)(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin);

    if (allowed.includes(origin) || allowed.includes('*') || isLocalNetwork) {
      return callback(null, true);
    }

    console.warn(`[CORS Blocked] Unauthorized origin attempted connection: ${origin}`);
    return callback(new Error(`CORS error: Origin ${origin} not allowed by Access-Control-Allow-Origin policy.`));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
};
