import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

async function run() {
  await mongoose.connect(process.env.MONGODB_URI);
  const result = await mongoose.connection.db.collection('users').deleteMany({
    $or: [
      { username: '24104003@nec.edu.in' },
      { username: 'student1' },
      { id: { $exists: false } },
      { fullName: { $exists: false } }
    ]
  });
  console.log('Deleted legacy corrupt users:', result.deletedCount);
  const remaining = await mongoose.connection.db.collection('users').find({}).toArray();
  console.log('Remaining users count:', remaining.length);
  console.log(remaining.map(u => ({ id: u.id, username: u.username, email: u.email, fullName: u.fullName, role: u.role, googleId: u.googleId })));
  process.exit(0);
}

run().catch(err => {
  console.error(err);
  process.exit(1);
});
