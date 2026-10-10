import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { User } from '../models/User.js';
import { Approval } from '../models/Approval.js';
dotenv.config();

async function approveSubha() {
  await mongoose.connect(process.env.MONGODB_URI);
  await User.updateOne(
    { id: 'USR-CUST-459414' },
    {
      $set: {
        isVerified: true,
        verificationStatus: 'APPROVED',
        agentStatus: 'APPROVED'
      },
      $addToSet: { roles: 'agent' }
    }
  );

  await Approval.updateOne(
    { entityId: 'USR-CUST-459414' },
    { $set: { status: 'APPROVED', reviewedAt: new Date() } }
  );

  const u = await User.findOne({ id: 'USR-CUST-459414' });
  console.log('Updated Subha Sree in MongoDB:');
  console.log({
    id: u.id,
    fullName: u.fullName,
    isVerified: u.isVerified,
    verificationStatus: u.verificationStatus,
    agentStatus: u.agentStatus,
    roles: u.roles
  });

  const a = await Approval.findOne({ entityId: 'USR-CUST-459414' });
  console.log('Approval Ticket:', { id: a?.id, status: a?.status });

  process.exit(0);
}

approveSubha().catch(err => {
  console.error(err);
  process.exit(1);
});
