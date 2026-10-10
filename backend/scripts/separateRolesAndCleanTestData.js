import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { Order } from '../models/Order.js';
import { Approval } from '../models/Approval.js';

dotenv.config();

async function run() {
  const mongoURI = process.env.MONGODB_URI;
  if (!mongoURI) {
    console.error('MONGODB_URI is not defined in environment variables.');
    process.exit(1);
  }

  await mongoose.connect(mongoURI);
  console.log('✅ Connected to MongoDB.');

  const db = mongoose.connection.db;

  // 1. PURGE TEST DATA
  console.log('\n--- 1. Purging Test Data ---');
  
  // A. Purge orders
  const ordersDeleted = await Order.deleteMany({});
  console.log(`🧹 Deleted orders: ${ordersDeleted.deletedCount}`);

  // B. Purge recently accessed
  try {
    const raDeleted = await db.collection('recentlyaccesseds').deleteMany({});
    console.log(`🧹 Deleted recentlyaccesseds: ${raDeleted.deletedCount}`);
  } catch (err) {
    console.log('recentlyaccesseds collection skipped:', err.message);
  }

  // C. Drop legacy students test collection
  try {
    await db.collection('students').drop();
    console.log('🧹 Dropped legacy students test collection.');
  } catch (err) {
    console.log('students collection already removed or empty.');
  }

  // D. Purge delivery locations
  try {
    const locDeleted = await db.collection('deliverylocations').deleteMany({});
    console.log(`🧹 Deleted deliverylocations: ${locDeleted.deletedCount}`);
  } catch (err) {
    console.log('deliverylocations collection skipped:', err.message);
  }

  // E. Purge chat messages
  try {
    const chatsDeleted = await db.collection('chatmessages').deleteMany({});
    console.log(`🧹 Deleted chatmessages: ${chatsDeleted.deletedCount}`);
  } catch (err) {
    console.log('chatmessages collection skipped:', err.message);
  }

  // F. Purge item substitutions
  try {
    const subsDeleted = await db.collection('itemsubstitutions').deleteMany({});
    console.log(`🧹 Deleted itemsubstitutions: ${subsDeleted.deletedCount}`);
  } catch (err) {
    console.log('itemsubstitutions collection skipped:', err.message);
  }

  // G. Purge khata accounts
  try {
    const khataDeleted = await db.collection('khataaccounts').deleteMany({});
    console.log(`🧹 Deleted khataaccounts: ${khataDeleted.deletedCount}`);
  } catch (err) {
    console.log('khataaccounts collection skipped:', err.message);
  }

  // 2. PURGE CORRUPT / GHOST / TEST USERS
  console.log('\n--- 2. Purging Corrupt / Orphan Users ---');
  const corruptDeleted = await db.collection('users').deleteMany({
    $or: [
      { username: 'renu' },
      { email: { $exists: false } },
      { email: null },
      { id: { $exists: false } },
      { id: null }
    ]
  });
  console.log(`🧹 Deleted corrupt/orphan users: ${corruptDeleted.deletedCount}`);

  // 3. CLEAN ROLE SEPARATION FOR CUSTOMER AND DELIVERY PERSON
  console.log('\n--- 3. Configuring Clean Role Separation ---');

  // A. Customer: sreesubha113@gmail.com -> Strictly Customer
  const customerUpdate = await db.collection('users').updateOne(
    { email: 'sreesubha113@gmail.com' },
    {
      $set: {
        role: 'customer',
        roles: ['customer'],
        agentStatus: 'NOT_APPLIED',
        isVerified: true,
        verificationStatus: 'APPROVED',
        isActive: true
      },
      $unset: {
        vehicleNo: '',
        vehicleModel: '',
        dlNumber: '',
        dlDocument: '',
        idDocument: '',
        emergencyContact: '',
        insuranceNo: '',
        completedTrips: '',
        totalEarnings: '',
        cashInHand: '',
        codCashInHand: '',
        currentAssignment: ''
      }
    }
  );
  console.log(`👤 Customer (sreesubha113@gmail.com) role set strictly to CUSTOMER: matched=${customerUpdate.matchedCount}, modified=${customerUpdate.modifiedCount}`);

  // B. Delivery Agent: 24104003@nec.edu.in -> Strictly Delivery Person (Agent)
  const agentUpdate = await db.collection('users').updateOne(
    { email: '24104003@nec.edu.in' },
    {
      $set: {
        role: 'agent',
        roles: ['agent'],
        agentStatus: 'APPROVED',
        isVerified: true,
        verificationStatus: 'APPROVED',
        isActive: true,
        isOnline: true,
        vehicleNo: 'TN 28 DS 2829',
        vehicleModel: 'Two Wheeler',
        dlNumber: 'POL-38272-28',
        emergencyContact: '7812803273'
      }
    }
  );
  console.log(`🛵 Delivery Partner (24104003@nec.edu.in) role set strictly to AGENT: matched=${agentUpdate.matchedCount}, modified=${agentUpdate.modifiedCount}`);

  // C. Platform Admin: admin@nearby.in -> Strictly Admin
  const adminUpdate = await db.collection('users').updateOne(
    { $or: [{ email: 'admin@nearby.in' }, { username: 'admin' }] },
    {
      $set: {
        role: 'admin',
        roles: ['admin'],
        isVerified: true,
        verificationStatus: 'APPROVED',
        isActive: true
      }
    }
  );
  console.log(`👑 Platform Admin (admin@nearby.in) verified: matched=${adminUpdate.matchedCount}, modified=${adminUpdate.modifiedCount}`);

  // 4. CLEAN APPROVALS COLLECTION
  console.log('\n--- 4. Cleaning Approvals Collection ---');
  // Remove customer's leftover agent approval
  const delCustApproval = await db.collection('approvals').deleteMany({
    $or: [
      { email: 'sreesubha113@gmail.com' },
      { entityId: 'USR-CUST-459414' }
    ]
  });
  console.log(`🧹 Removed customer agent approval ticket(s): ${delCustApproval.deletedCount}`);

  // Ensure delivery agent approval is approved
  const ensureAgentApproval = await db.collection('approvals').updateOne(
    { entityId: 'USR-AGEN-271527' },
    {
      $set: {
        status: 'APPROVED',
        type: 'AGENT',
        email: '24104003@nec.edu.in',
        name: 'SUBHASREE G B CSE-2024'
      }
    }
  );
  console.log(`✅ Delivery agent approval verified: matched=${ensureAgentApproval.matchedCount}, modified=${ensureAgentApproval.modifiedCount}`);

  // 5. FINAL VERIFICATION REPORT
  console.log('\n================ FINAL DATABASE STATE ================');
  const allUsers = await db.collection('users').find({}).toArray();
  console.log(`Total Users (${allUsers.length}):`);
  allUsers.forEach(u => {
    console.log(`  - [${u.id}] ${u.email || u.username} (${u.fullName}) => role: "${u.role}", roles: ${JSON.stringify(u.roles)}, verified: ${u.isVerified}`);
  });

  const allOrders = await db.collection('orders').countDocuments();
  console.log(`Total Orders: ${allOrders}`);

  const allApprovals = await db.collection('approvals').find({}).toArray();
  console.log(`Total Approvals (${allApprovals.length}):`);
  allApprovals.forEach(a => {
    console.log(`  - [${a.id}] ${a.email} (${a.name}) type: ${a.type}, status: ${a.status}`);
  });

  console.log('======================================================');
  process.exit(0);
}

run().catch(err => {
  console.error('❌ Error during script execution:', err);
  process.exit(1);
});
