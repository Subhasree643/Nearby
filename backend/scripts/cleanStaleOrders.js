import dotenv from 'dotenv';
dotenv.config();
import initDB from '../config/db.js';
import { Order } from '../models/Order.js';

async function run() {
  await initDB();
  const res = await Order.deleteMany({ id: { $in: ['NB-ORD-151408', 'NB-ORD-978343'] } });
  console.log('Successfully cleaned stale orders:', res.deletedCount);
  process.exit(0);
}
run();
