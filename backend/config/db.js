import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from '../models/User.js';

dotenv.config();

/**
 * Seed the platform operations admin user if none exists.
 * Reads credentials strictly from ADMIN_EMAIL and ADMIN_PASSWORD in environment.
 * Zero hardcoded passwords in code.
 */
export const seedAdminUser = async () => {
  try {
    const adminEmail = process.env.ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD;

    if (!adminEmail || !adminPassword) {
      console.log('ℹ️ ADMIN_EMAIL or ADMIN_PASSWORD not configured in .env. Skipping admin auto-seed.');
      return;
    }

    const existingAdmin = await User.findOne({ role: 'admin' });
    if (existingAdmin) {
      console.log(`ℹ️ Admin user already exists (${existingAdmin.email || existingAdmin.username}). Skipping seed.`);
      return;
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(adminPassword, salt);
    const adminUsername = (adminEmail.split('@')[0] || 'admin').toLowerCase();

    const admin = new User({
      id: 'USR-ADMIN-001',
      username: adminUsername,
      email: adminEmail.trim().toLowerCase(),
      password: hashedPassword,
      fullName: 'Platform Operations Admin',
      phone: '9999999999',
      role: 'admin',
      roles: ['admin'],
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=admin',
      isVerified: true,
      verificationStatus: 'APPROVED',
      trustScore: 5.0,
      isOnline: true,
      isActive: true
    });

    await admin.save();
    console.log(`👑 Platform Admin account seeded successfully from .env: ${adminEmail}`);
  } catch (error) {
    console.error('Admin seeding notice:', error.message);
  }
};

/**
 * Seed initial development role accounts for 1-click testing
 */
export const seedDemoUsers = async () => {
  if (process.env.NODE_ENV === 'production') return;
  try {
    const demoAccounts = [
      {
        id: 'USR-CUST-DEMO-01',
        username: 'customer',
        email: 'customer@nearby.in',
        password: 'NearbyCustomer2026!',
        fullName: 'Subhasree Customer',
        phone: '9876543210',
        role: 'customer',
        emailVerified: true,
        isVerified: true,
        verificationStatus: 'APPROVED'
      },
      {
        id: 'USR-AGENT-DEMO-01',
        username: 'agent',
        email: 'agent@nearby.in',
        password: 'NearbyAgent2026!',
        fullName: 'Karthik Delivery Partner',
        phone: '9876543211',
        role: 'agent',
        emailVerified: true,
        isVerified: true,
        verificationStatus: 'APPROVED',
        isOnline: true
      },
      {
        id: 'USR-SHOP-DEMO-01',
        username: 'shop',
        email: 'shop@nearby.in',
        password: 'NearbyShop2026!',
        fullName: 'Green Fresh Mart Owner',
        shopName: 'Green Fresh Mart',
        phone: '9876543212',
        role: 'shop',
        emailVerified: true,
        isVerified: true,
        verificationStatus: 'APPROVED',
        isOnline: true,
        isOpen: true
      }
    ];

    for (const acct of demoAccounts) {
      const exists = await User.findOne({ username: acct.username });
      if (!exists) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(acct.password, salt);
        await User.create({
          ...acct,
          password: hashedPassword,
          avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${acct.username}`,
          trustScore: 5.0,
          isActive: true
        });
        console.log(`👤 Demo ${acct.role.toUpperCase()} account created: ${acct.username}`);
      }
    }
  } catch (err) {
    console.error('Demo seeding notice:', err.message);
  }
};

/**
 * Initialize MongoDB connection via Mongoose
 */
export const initDB = async (retries = 3) => {
  const mongoURI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nearby_delivery';

  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      mongoose.set('strictQuery', false);
      await mongoose.connect(mongoURI, {
        serverSelectionTimeoutMS: 10000
      });
      console.log('✅ Connected to MongoDB database successfully.');

      // Seed admin role if necessary (no demo users auto-seeded)
      await seedAdminUser();
      return mongoose.connection;
    } catch (err) {
      console.warn(`⚠️ MongoDB connection attempt ${attempt}/${retries} failed: ${err.message}`);
      if (attempt < retries) {
        console.log('🔄 Retrying MongoDB connection in 2 seconds...');
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }

  console.info('💡 Note: Ensure your MongoDB Atlas cluster has your current IP address whitelisted (Network Access -> 0.0.0.0/0).');
  return null;
};


export const getDB = () => mongoose.connection;
export default initDB;
