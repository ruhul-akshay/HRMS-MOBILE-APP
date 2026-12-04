import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';
import { ROLES } from '../src/config/constants.js';

const TARGET_EMAIL = 'superadmin@akshay.test';
const TARGET_PASSWORD = '123456';

async function seedSuperAdmin() {
  await connectDB();

  let user = await User.findOne({ email: TARGET_EMAIL }).select('+password');

  if (user) {
    user.role = ROLES.SUPER_ADMIN;
    user.password = TARGET_PASSWORD;
    user.isActive = true;
    user.employeeStatus = 'Active';
    user.companyId = null;
    await user.save();
    console.log(`Updated existing Super Admin: ${TARGET_EMAIL} (${user.employeeId})`);
  } else {
    let employeeId = 'SA-0002';
    const existingWithId = await User.findOne({ employeeId });
    if (existingWithId) {
      employeeId = `SA-${Date.now().toString().slice(-4)}`;
    }

    user = await User.create({
      employeeId,
      firstName: 'Akshay',
      lastName: 'SuperAdmin',
      email: TARGET_EMAIL,
      password: TARGET_PASSWORD,
      role: ROLES.SUPER_ADMIN,
      companyId: null,
      designation: 'Platform Super Administrator',
      phone: '+91 99999 00002',
      isActive: true,
      employeeStatus: 'Active',
    });
    console.log(`Created Super Admin: ${TARGET_EMAIL} (${user.employeeId})`);
  }

  await mongoose.disconnect();
  process.exit(0);
}

seedSuperAdmin().catch(async (err) => {
  console.error('Failed to seed super admin:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
