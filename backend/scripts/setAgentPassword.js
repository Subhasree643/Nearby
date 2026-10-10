import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { User } from '../models/User.js';

dotenv.config();

async function setPassword() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB.');

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash('Password@123', salt);

    const updated = await User.findOneAndUpdate(
      { email: '24104003@nec.edu.in' },
      {
        $set: {
          password: hashedPassword,
          role: 'agent',
          roles: ['agent'],
          isVerified: true,
          verificationStatus: 'APPROVED',
          agentStatus: 'APPROVED',
          isActive: true
        }
      },
      { new: true }
    );

    console.log('Agent user updated:', updated ? {
      email: updated.email,
      fullName: updated.fullName,
      role: updated.role,
      roles: updated.roles,
      isVerified: updated.isVerified,
      verificationStatus: updated.verificationStatus
    } : 'NOT FOUND');

    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
}

setPassword();
