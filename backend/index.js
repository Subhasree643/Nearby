import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { initDB } from './config/db.js';
import { getJwtSecret } from './config/jwt.js';

// Model imports
import {
  User,
  Order,
  Approval,
  Zone,
  DeliveryLocation,
  ChatMessage,
  KhataAccount,
  RecentlyAccessed,
  ItemSubstitution
} from './models/index.js';

// Route imports
import authRoutes from './routes/authRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import locationRoutes from './routes/locationRoutes.js';
import recentRoutes from './routes/recentRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import insightsRoutes from './routes/insightsRoutes.js';
import morgan from 'morgan';
import errandRoutes from './routes/errandRoutes.js';
import zoneRoutes from './routes/zoneRoutes.js';
import uploadRoutes from './routes/uploadRoutes.js';
import shopRoutes from './routes/shopRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import agentRoutes from './routes/agentRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import { setupSocketIO } from './sockets/locationSocket.js';
import {
  helmetMiddleware,
  mongoSanitizeMiddleware,
  globalApiLimiter,
  corsOptions,
  getCorsOrigins
} from './middleware/security.js';
import { errorHandler } from './middleware/errorHandler.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// 1. HTTP Security Headers with Helmet
app.use(helmetMiddleware);

// 2. Strict CORS Configuration for Express
app.use(cors(corsOptions));

// 3. Structured Request Logging
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// 4. Body Parsers with Reasonable Payload Limits (1 MB max for standard JSON)
app.use(cookieParser());
app.use(
  express.json({
    limit: '1mb',
    verify: (req, res, buf) => {
      // Preserve raw body buffer for cryptographic webhook HMAC verification
      req.rawBody = buf;
    }
  })
);
app.use(express.urlencoded({ limit: '1mb', extended: true }));

// 5. NoSQL Injection Sanitization
app.use(mongoSanitizeMiddleware);

// 6. Global Rate Limiter for API Routes
app.use('/api', globalApiLimiter);

// Socket.IO Setup with origin validation (supports local network LAN testing)
const io = new Server(server, {
  cors: {
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const allowed = getCorsOrigins();
      const isLocalNetwork = /^(http:\/\/|https:\/\/)(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin);
      if (allowed.includes(origin) || allowed.includes('*') || isLocalNetwork) {
        return callback(null, true);
      }
      callback(new Error('Origin not allowed by Socket.IO CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST']
  }
});

setupSocketIO(io);
app.set('io', io);

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'online',
    platform: 'Nearby Hyperlocal Delivery API',
    version: '2.0.0',
    database: mongoose.connection.readyState === 1 ? 'CONNECTED' : 'DISCONNECTED',
    timestamp: new Date().toISOString()
  });
});

// Database Inspector Endpoint (Real MongoDB Collections in real-time)
app.get('/api/database', async (req, res) => {
  try {
    const isConnected = mongoose.connection.readyState === 1;

    const [
      usersCount,
      ordersCount,
      approvalsCount,
      zonesCount,
      locationsCount,
      chatsCount,
      khataCount,
      substitutionsCount,
      recentsCount
    ] = isConnected
      ? await Promise.all([
          User.countDocuments(),
          Order.countDocuments(),
          Approval.countDocuments(),
          Zone.countDocuments(),
          DeliveryLocation.countDocuments(),
          ChatMessage.countDocuments(),
          KhataAccount.countDocuments(),
          ItemSubstitution.countDocuments(),
          RecentlyAccessed.countDocuments()
        ])
      : [0, 0, 0, 0, 0, 0, 0, 0, 0];

    const sampleUsers = isConnected ? await User.find().select('-password').limit(10).lean() : [];
    const sampleOrders = isConnected ? await Order.find().limit(10).lean() : [];

    res.json({
      status: isConnected ? 'CONNECTED' : 'DISCONNECTED',
      engine: 'MongoDB Atlas / Mongoose ODM',
      database: mongoose.connection.name || 'nearby_delivery',
      counts: {
        users: usersCount,
        orders: ordersCount,
        approvals: approvalsCount,
        zones: zonesCount,
        deliveryLocations: locationsCount,
        chatMessages: chatsCount,
        khataAccounts: khataCount,
        itemSubstitutions: substitutionsCount,
        recentlyAccessed: recentsCount
      },
      sampleRecords: {
        users: sampleUsers,
        orders: sampleOrders
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api', locationRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/recently-accessed', recentRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/insights', insightsRoutes);
app.use('/api/errands', errandRoutes);
app.use('/api/zones', zoneRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/agent', agentRoutes);
app.use('/api/reports', reportRoutes);

// Centralized Error Handler (Zero stack trace leakage in production)
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

// Startup Environment Security Verification
const validateEnvironment = () => {
  if (process.env.NODE_ENV === 'production') {
    const requiredEnv = ['JWT_SECRET', 'MONGODB_URI', 'GOOGLE_CLIENT_ID', 'FRONTEND_URL'];
    const missing = requiredEnv.filter((v) => !process.env[v] || !process.env[v].trim());
    if (missing.length > 0) {
      console.error(`❌ FATAL: Missing mandatory production environment variables: ${missing.join(', ')}. Server refusing to start.`);
      process.exit(1);
    }

    if (process.env.JWT_SECRET.length < 32) {
      console.error('❌ FATAL: In production, JWT_SECRET must be at least 32 characters long for cryptographic security. Server refusing to start.');
      process.exit(1);
    }

    const hasCloudinary = Boolean(
      process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
    );
    const hasS3 = Boolean(
      process.env.AWS_ACCESS_KEY_ID &&
      process.env.AWS_SECRET_ACCESS_KEY &&
      process.env.AWS_S3_BUCKET
    );
    if (!hasCloudinary && !hasS3) {
      console.error('❌ FATAL: In production, Cloudinary or AWS S3 configuration is required because Render disks are ephemeral. Server refusing to start.');
      process.exit(1);
    }
  } else {
    try {
      getJwtSecret();
    } catch (err) {
      console.error(`❌ FATAL: ${err.message} Server refusing to start.`);
      process.exit(1);
    }
  }
};

// Initialize Database and Start Server
const startServer = async () => {
  try {
    validateEnvironment();

    await initDB();
    server.listen(PORT, '0.0.0.0', () => {
      console.log(`🚀 Nearby Delivery Express Server running on http://localhost:${PORT}`);
      console.log(`⚡ WebSocket / Socket.IO Live Tracking ready on ws://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
  }
};

startServer();
