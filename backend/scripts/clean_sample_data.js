import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log('Connected to MongoDB for clean-up.');

  // 1. Clean Users: Keep ONLY the user-created account (sreesubha113@gmail.com) and the platform admin (admin@nearby.in)
  const usersBefore = await mongoose.connection.db.collection('users').find({}).toArray();
  console.log('Users before cleanup:', usersBefore.length);
  usersBefore.forEach(u => console.log(`  - [${u.id || 'NO-ID'}] ${u.email || u.username} (${u.fullName || 'No Name'}) role: ${u.role}`));

  const deleteUsersResult = await mongoose.connection.db.collection('users').deleteMany({
    $and: [
      { email: { $ne: 'sreesubha113@gmail.com' } },
      { email: { $ne: 'admin@nearby.in' } },
      { username: { $ne: 'admin' } }
    ]
  });
  console.log('Deleted non-manual/sample users count:', deleteUsersResult.deletedCount);

  // 2. Also ensure any document missing email/id or corrupt (like sree123 with no id/fullName/email) is deleted
  const deleteCorruptResult = await mongoose.connection.db.collection('users').deleteMany({
    $or: [
      { email: { $exists: false } },
      { id: { $exists: false } },
      { username: 'sree123' },
      { id: { $in: ['USR-CUST-DEMO-01', 'USR-AGENT-DEMO-01', 'USR-SHOP-DEMO-01'] } }
    ]
  });
  console.log('Deleted corrupt/sample user ids count:', deleteCorruptResult.deletedCount);

  // Verify remaining users
  const usersAfter = await mongoose.connection.db.collection('users').find({}).toArray();
  console.log('Remaining users after cleanup:', usersAfter.length);
  usersAfter.forEach(u => console.log(`  ✓ KEPT: [${u.id}] ${u.email} (${u.fullName}) role: ${u.role} roles: ${JSON.stringify(u.roles)}`));

  // 3. Clean Approvals: Keep ONLY approvals belonging to USR-CUST-459414 (sreesubha113@gmail.com)
  const approvalsBefore = await mongoose.connection.db.collection('approvals').find({}).toArray();
  console.log('Approvals before cleanup:', approvalsBefore.length);
  const deleteApprovalsResult = await mongoose.connection.db.collection('approvals').deleteMany({
    entityId: { $ne: 'USR-CUST-459414' },
    email: { $ne: 'sreesubha113@gmail.com' }
  });
  console.log('Deleted non-user approvals count:', deleteApprovalsResult.deletedCount);

  const approvalsAfter = await mongoose.connection.db.collection('approvals').find({}).toArray();
  console.log('Remaining approvals count:', approvalsAfter.length);
  approvalsAfter.forEach(a => console.log(`  ✓ KEPT APPROVAL: [${a.id}] ${a.email} (${a.name}) status: ${a.status}`));

  // 4. Drop or clean legacy dummy collections if present
  try {
    await mongoose.connection.db.collection('students').drop();
    console.log('Dropped legacy students test collection.');
  } catch (err) {
    console.log('Students collection already dropped or not present.');
  }

  // 5. Clean any demo orders if any exist
  const deleteOrdersResult = await mongoose.connection.db.collection('orders').deleteMany({
    $or: [
      { id: { $regex: /demo|test/i } },
      { customerId: { $nin: ['USR-CUST-459414'] } }
    ]
  });
  console.log('Deleted demo orders count:', deleteOrdersResult.deletedCount);

  console.log('Cleanup finished successfully.');
  process.exit(0);
}

run().catch(err => {
  console.error('Error during cleanup:', err);
  process.exit(1);
});
