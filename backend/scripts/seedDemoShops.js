/**
 * Manual Demo Shop Seeding Script
 * Run manually in development or staging only.
 * Usage: node scripts/seedDemoShops.js
 */
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { Zone } from '../models/Zone.js';
import { initDB } from '../config/db.js';

if (process.env.NODE_ENV === 'production') {
  console.error('❌ Error: Demo shop seeding cannot be executed in production environment.');
  process.exit(1);
}

const runSeeder = async () => {
  try {
    await initDB();
    console.log('📦 Connected to MongoDB for demo shop seeding.');

    // Look for any active zone to place demo shops within
    let zone = await Zone.findOne({ isActive: true });
    if (!zone) {
      console.log('Creating a pilot service zone for demo shops...');
      zone = await Zone.create({
        name: 'Metro Central Corridor',
        city: 'Metro City',
        code: 'METRO-CENTRAL',
        center: {
          type: 'Point',
          coordinates: [80.2707, 13.0827]
        },
        radiusKm: 12.0,
        isActive: true,
        baseFare: 40.0,
        perKmFare: 12.0,
        maxDeliveryKm: 18.0,
        avgSpeedKmh: 22.0,
        surgeMultiplier: 1.0
      });
      console.log(`✅ Created pilot zone: ${zone.name} in ${zone.city}`);
    }

    const centerLng = zone.center.coordinates[0];
    const centerLat = zone.center.coordinates[1];

    const demoShops = [
      {
        id: 'SHOP-DEMO-001',
        username: 'metro_daily_grocers',
        fullName: 'Metro Daily Supermarket',
        shopName: 'Metro Daily Supermarket',
        shopCategory: 'Daily Groceries & Essentials',
        email: 'daily.grocers@nearby.demo',
        phone: '9845011223',
        role: 'shop',
        isVerified: true,
        verificationStatus: 'APPROVED',
        trustScore: 4.9,
        isOpen: true,
        minimumOrder: 100,
        prepTimeMins: 15,
        shopAddress: '12th Main Road, Market Sector',
        avatar: 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=400&q=80',
        location: {
          type: 'Point',
          coordinates: [+(centerLng + 0.005).toFixed(6), +(centerLat + 0.005).toFixed(6)]
        },
        zoneId: zone._id,
        products: [
          { id: 'PRD-DEMO-01', name: 'Farm Fresh Milk (500ml)', price: 32, category: 'Dairy', stock: 100, isAvailable: true },
          { id: 'PRD-DEMO-02', name: 'Stoneground Whole Wheat Atta (5kg)', price: 295, category: 'Staples', stock: 45, isAvailable: true },
          { id: 'PRD-DEMO-03', name: 'Refined Sunflower Oil (1L)', price: 145, category: 'Oils', stock: 30, isAvailable: true }
        ]
      },
      {
        id: 'SHOP-DEMO-002',
        username: 'heritage_sweets_snacks',
        fullName: 'Heritage Sweets & Snacks',
        shopName: 'Heritage Sweets & Snacks',
        shopCategory: 'Sweets & Hot Snacks',
        email: 'heritage.sweets@nearby.demo',
        phone: '9845022334',
        role: 'shop',
        isVerified: true,
        verificationStatus: 'APPROVED',
        trustScore: 4.8,
        isOpen: true,
        minimumOrder: 150,
        prepTimeMins: 20,
        shopAddress: '100 Feet Commercial Avenue',
        avatar: 'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=400&q=80',
        location: {
          type: 'Point',
          coordinates: [+(centerLng - 0.004).toFixed(6), +(centerLat - 0.004).toFixed(6)]
        },
        zoneId: zone._id,
        products: [
          { id: 'PRD-DEMO-04', name: 'Traditional Ghee Sweets Box (250g)', price: 210, category: 'Sweets', stock: 25, isAvailable: true },
          { id: 'PRD-DEMO-05', name: 'Crispy Snack Mix (200g)', price: 95, category: 'Snacks', stock: 50, isAvailable: true }
        ]
      }
    ];

    for (const shop of demoShops) {
      await User.findOneAndUpdate(
        { id: shop.id },
        { $set: shop },
        { upsert: true, new: true }
      );
      console.log(`🏪 Seeded merchant: ${shop.shopName}`);
    }

    console.log('🎉 Demo shops seeded successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seeding error:', err);
    process.exit(1);
  }
};

runSeeder();
