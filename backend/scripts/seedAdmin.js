import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { initDB, seedAdminUser } from '../config/db.js';

dotenv.config();

const run = async () => {
  try {
    await initDB();
    await seedAdminUser();
    console.log('Admin seed check completed.');
    process.exit(0);
  } catch (err) {
    console.error('Seed script error:', err);
    process.exit(1);
  }
};

run();
