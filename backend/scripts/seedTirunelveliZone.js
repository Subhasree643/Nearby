import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { initDB } from '../config/db.js';
import { Zone } from '../models/Zone.js';

dotenv.config();

const seedTirunelveliZones = async () => {
  try {
    await initDB();
    console.log('Connected to MongoDB.');

    const tirunelveliZones = [
      {
        name: 'Tirunelveli Central Hub',
        city: 'Tirunelveli',
        code: 'TNV-CENTRAL',
        center: {
          type: 'Point',
          coordinates: [77.7274, 8.7286] // [lng, lat] Junction & Town
        },
        radiusKm: 12.0,
        baseFare: 35.0,
        perKmFare: 10.0,
        maxDeliveryKm: 20.0,
        avgSpeedKmh: 24.0,
        surgeMultiplier: 1.0,
        surgeReason: 'Standard Operation',
        isActive: true
      },
      {
        name: 'Palayamkottai Delivery Hub',
        city: 'Tirunelveli',
        code: 'TNV-PALAYAM',
        center: {
          type: 'Point',
          coordinates: [77.7567, 8.7139] // [lng, lat] Palayamkottai Oxford Zone
        },
        radiusKm: 10.0,
        baseFare: 35.0,
        perKmFare: 10.0,
        maxDeliveryKm: 18.0,
        avgSpeedKmh: 25.0,
        surgeMultiplier: 1.0,
        surgeReason: 'Standard Operation',
        isActive: true
      }
    ];

    for (const zData of tirunelveliZones) {
      const existing = await Zone.findOne({ name: zData.name });
      if (existing) {
        console.log(`ℹ️ Zone "${zData.name}" already exists (ID: ${existing._id}).`);
      } else {
        const created = await Zone.create(zData);
        console.log(`✅ Created Service Zone: "${created.name}" (Code: ${created.code}, City: ${created.city}, ID: ${created._id}).`);
      }
    }

    const allZones = await Zone.find({ city: /tirunelveli/i }).lean();
    console.log(`\n🎉 Total Tirunelveli zones currently active: ${allZones.length}`);
    allZones.forEach(z => {
      console.log(` - ${z.name} [${z.code}] - Center: [${z.center.coordinates}] - Active: ${z.isActive}`);
    });

    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding Tirunelveli zone:', err);
    process.exit(1);
  }
};

seedTirunelveliZones();
