import dotenv from 'dotenv';
dotenv.config();
import { initDB } from '../config/db.js';
import { User } from '../models/User.js';
import bcrypt from 'bcryptjs';

async function resetAdmin() {
  console.log('Connecting to database...');
  await initDB();

  let admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    admin = await User.findOne({ email: 'admin@nearby.in' });
  }

  console.log('Found admin:', admin ? { id: admin.id, email: admin.email, username: admin.username, role: admin.role } : 'None');

  const newPassword = 'NearbyAdmin2026!';
  const salt = await bcrypt.genSalt(12);
  const hashedPassword = await bcrypt.hash(newPassword, salt);

  if (!admin) {
    console.log('Creating new Admin account...');
    admin = new User({
      id: 'USR-ADMIN-001',
      username: 'admin',
      email: 'admin@nearby.in',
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
    console.log('✅ Admin user created with password:', newPassword);
  } else {
    admin.password = hashedPassword;
    admin.role = 'admin';
    if (!admin.roles) admin.roles = ['admin'];
    if (!admin.roles.includes('admin')) admin.roles.push('admin');
    admin.isActive = true;
    admin.isVerified = true;
    admin.username = 'admin';
    admin.email = 'admin@nearby.in';
    await admin.save();
    console.log('✅ Admin password updated to:', newPassword);
  }

  // Now verify with bcrypt
  const check = await bcrypt.compare(newPassword, admin.password);
  console.log('✅ Bcrypt verification check:', check ? 'MATCHED ✓' : 'FAILED ✗');

  // Test API login
  try {
    const res = await fetch('http://localhost:5000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'admin@nearby.in',
        password: newPassword,
        role: 'admin'
      })
    });
    const data = await res.json();
    console.log('API Login Test Result:', data.success ? 'SUCCESS 200 OK ✓' : data);
  } catch (err) {
    console.log('API test note:', err.message);
  }

  process.exit(0);
}

resetAdmin().catch(err => {
  console.error('Reset error:', err);
  process.exit(1);
});
