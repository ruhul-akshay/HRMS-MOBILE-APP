import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';

async function updatePasswords() {
  await connectDB();
  console.log('Connecting to database...');

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash('123456', salt);

  const result = await User.updateMany(
    {},
    { $set: { password: hashedPassword } }
  );

  console.log(`✅ Successfully updated password to "123456" for ${result.modifiedCount} users!`);

  const users = await User.find({}, 'firstName lastName email role employeeId');
  console.log('\n--- Active Users with Password: 123456 ---');
  users.forEach((u) => {
    console.log(`• [${u.role.toUpperCase()}] ${u.firstName} ${u.lastName} (${u.email} / ${u.employeeId}) -> Password: 123456`);
  });

  await mongoose.disconnect();
  process.exit(0);
}

updatePasswords().catch((err) => {
  console.error('Error updating passwords:', err);
  process.exit(1);
});
