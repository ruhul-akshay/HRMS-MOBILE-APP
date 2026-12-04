import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../src/config/db.js';
import User from '../src/models/User.js';
import Company from '../src/models/Company.js';
import Department from '../src/models/Department.js';
import Attendance from '../src/models/Attendance.js';
import Leave from '../src/models/Leave.js';
import Holiday from '../src/models/Holiday.js';
import Announcement from '../src/models/Announcement.js';
import Notification from '../src/models/Notification.js';
import Payroll from '../src/models/Payroll.js';
import Plan from '../src/models/Plan.js';
import Document from '../src/models/Document.js';
import HelpdeskTicket from '../src/models/HelpdeskTicket.js';
import Loan from '../src/models/Loan.js';
import Allowance from '../src/models/Allowance.js';
import OutDuty from '../src/models/OutDuty.js';
import { ROLES, BILLING_MODELS, TICKET_STATUS, TICKET_PRIORITY, TICKET_CATEGORIES } from '../src/config/constants.js';

async function seed() {
  await connectDB();
  console.log('🌱 Clearing entire database and re-seeding with requested users & 2-tier approval workflow...');

  // 1. Wipe all collections cleanly
  await Promise.all([
    User.deleteMany({}),
    Company.deleteMany({}),
    Department.deleteMany({}),
    Attendance.deleteMany({}),
    Leave.deleteMany({}),
    Holiday.deleteMany({}),
    Announcement.deleteMany({}),
    Notification.deleteMany({}),
    Payroll.deleteMany({}),
    Plan.deleteMany({}),
    Document.deleteMany({}),
    HelpdeskTicket.deleteMany({}),
    Loan.deleteMany({}),
    Allowance.deleteMany({}),
    OutDuty.deleteMany({})
  ]);
  console.log('💥 Successfully purged entire database');

  // 2. Super Admin: superadmin@akshay.com / 123456
  const superAdmin = await User.create({
    employeeId: 'SA-0001',
    firstName: 'Akshay',
    lastName: 'SuperAdmin',
    email: 'superadmin@akshay.com',
    password: '123456',
    role: ROLES.SUPER_ADMIN,
    companyId: null,
    designation: 'Master Platform Super Administrator',
    phone: '+91 99999 00001',
    isActive: true,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'
  });
  console.log('✅ Super Admin created → superadmin@akshay.com / 123456');

  // 2b. Test Super Admin: superadmin@akshay.test / 123456
  await User.create({
    employeeId: 'SA-0002',
    firstName: 'Akshay',
    lastName: 'SuperAdmin Test',
    email: 'superadmin@akshay.test',
    password: '123456',
    role: ROLES.SUPER_ADMIN,
    companyId: null,
    designation: 'Platform Super Administrator',
    phone: '+91 99999 00002',
    isActive: true,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=300'
  });
  console.log('✅ Super Admin created → superadmin@akshay.test / 123456');

  // 3. Subscription Plan
  const planEnterprise = await Plan.create({
    name: 'Enterprise Growth Tier',
    code: 'enterprise-growth',
    billingModel: BILLING_MODELS.YEARLY,
    billingCycle: 'yearly',
    price: 49999,
    currency: 'INR',
    maxEmployees: 250,
    badge: 'Enterprise Active',
    description: 'Full-featured enterprise HRMS with 2-tier managerial and HR approval workflows.',
    features: {
      payroll: true,
      documents: true,
      recruitment: true,
      performance: true,
      training: true,
      expenseManagement: true,
      geoFencing: true,
      biometricSync: true,
      customReports: true,
      apiAccess: true
    },
    sortOrder: 1,
    isActive: true,
    createdBy: superAdmin._id
  });

  // 4. Primary Company
  const company = await Company.create({
    name: 'Akshay Enterprises Pvt. Ltd.',
    slug: 'akshay-enterprises',
    email: 'admin@akshay.com',
    phone: '+91 98765 43210',
    website: 'https://akshay.com',
    industry: 'Software & Technology',
    size: '51-200',
    plan: planEnterprise.name,
    planId: planEnterprise._id,
    billingModel: planEnterprise.billingModel,
    status: 'active',
    features: planEnterprise.features,
    settings: {
      workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      workingHours: { start: '09:30', end: '18:30' },
      timezone: 'Asia/Kolkata',
      currency: 'INR'
    },
    subscription: {
      planName: planEnterprise.name,
      billingModel: planEnterprise.billingModel,
      billingCycle: 'yearly',
      price: planEnterprise.price,
      pricePerUser: 0,
      maxEmployees: 250,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2026-12-31'),
      amountPaid: 49999,
      billingStatus: 'active',
      autoRenew: true,
      paymentMethod: 'Corporate Card ending 4242'
    },
    createdBy: superAdmin._id
  });

  // 5. Departments
  const depts = await Department.insertMany([
    { name: 'Engineering', companyId: company._id, description: 'Software Development & Architecture', headName: 'Akshay Manager' },
    { name: 'Human Resources', companyId: company._id, description: 'People Ops, Compliance & Payroll', headName: 'Akshay HR' },
    { name: 'Product & Design', companyId: company._id, description: 'Product Management & UI/UX Design', headName: 'Akshay Admin' },
    { name: 'Finance & Accounts', companyId: company._id, description: 'Finance, Tax & Audit', headName: 'Akshay Admin' }
  ]);
  const [deptEngineering, deptHR, deptDesign, deptFinance] = depts;

  // 6. Admin: admin@akshay.com / 123456
  const adminUser = await User.create({
    employeeId: 'ADM-0001',
    firstName: 'Akshay',
    lastName: 'Admin',
    email: 'admin@akshay.com',
    password: '123456',
    role: ROLES.ADMIN,
    companyId: company._id,
    designation: 'Executive Director & Chief Admin',
    department: deptEngineering._id,
    reportingManagerName: 'Super Admin',
    employmentType: 'Full Time',
    workLocation: 'Bangalore, India',
    grade: 'G7',
    experience: '10 Years',
    annualSalary: 3000000,
    employeeStatus: 'Active',
    dateOfJoining: new Date('2022-01-01'),
    gender: 'male',
    isActive: true,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300',
    phone: '+91 98765 00001',
    salary: { basic: 100000, hra: 40000, transport: 15000, medical: 10000, special: 35000 },
    address: { street: 'Indiranagar 100ft Rd', city: 'Bengaluru', state: 'Karnataka', country: 'India', zipCode: '560038' }
  });
  console.log('✅ Admin created → admin@akshay.com / 123456');

  // 7. HR: hr@akshay.com / 123456
  const hrUser = await User.create({
    employeeId: 'HR-0001',
    firstName: 'Akshay',
    lastName: 'HR',
    email: 'hr@akshay.com',
    password: '123456',
    role: ROLES.HR,
    companyId: company._id,
    designation: 'HR Operations Lead & Final Approver',
    department: deptHR._id,
    reportingManager: adminUser._id,
    reportingManagerName: 'Akshay Admin',
    employmentType: 'Full Time',
    workLocation: 'Bangalore, India',
    grade: 'G6',
    experience: '6 Years',
    annualSalary: 1500000,
    employeeStatus: 'Active',
    dateOfJoining: new Date('2022-06-01'),
    gender: 'female',
    isActive: true,
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=300',
    phone: '+91 98765 00002',
    salary: { basic: 60000, hra: 24000, transport: 8000, medical: 6000, special: 17000 },
    address: { street: 'Koramangala 4th Block', city: 'Bengaluru', state: 'Karnataka', country: 'India', zipCode: '560034' }
  });
  console.log('✅ HR created → hr@akshay.com / 123456');

  // 8. User Manager: user.manager@akshay.com / 123456
  const userManager = await User.create({
    employeeId: 'MGR-0001',
    firstName: 'Akshay',
    lastName: 'Manager',
    email: 'user.manager@akshay.com',
    password: '123456',
    role: ROLES.MANAGER,
    companyId: company._id,
    designation: 'Engineering & Delivery Manager',
    department: deptEngineering._id,
    reportingManager: adminUser._id,
    reportingManagerName: 'Akshay Admin',
    employmentType: 'Full Time',
    workLocation: 'Bangalore, India',
    grade: 'G6',
    experience: '8 Years',
    annualSalary: 2200000,
    employeeStatus: 'Active',
    dateOfJoining: new Date('2023-01-15'),
    gender: 'male',
    isActive: true,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=300',
    phone: '+91 98765 00003',
    salary: { basic: 85000, hra: 34000, transport: 12000, medical: 8000, special: 21000 },
    address: { street: 'HSR Layout Sector 2', city: 'Bengaluru', state: 'Karnataka', country: 'India', zipCode: '560102' }
  });
  console.log('✅ User Manager created → user.manager@akshay.com / 123456');

  // 9. User (Employee): user@akshay.com / 123456
  const regularUser = await User.create({
    employeeId: 'EMP-0001',
    firstName: 'Akshay',
    lastName: 'User',
    email: 'user@akshay.com',
    password: '123456',
    role: ROLES.MANAGER,
    companyId: company._id,
    designation: 'Senior Software Engineer',
    department: deptEngineering._id,
    reportingManager: userManager._id,
    reportingManagerName: 'Akshay Manager',
    employmentType: 'Full Time',
    workLocation: 'Bangalore, India',
    grade: 'G5',
    experience: '4 Years',
    annualSalary: 1200000,
    employeeStatus: 'Active',
    dateOfJoining: new Date('2023-05-10'),
    gender: 'male',
    isActive: true,
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=300',
    phone: '+91 98765 00004',
    salary: { basic: 50000, hra: 20000, transport: 5000, medical: 4000, special: 11000 },
    bankDetails: { bankName: 'HDFC Bank', accountNumber: '50100492817281', ifscCode: 'HDFC0001234' },
    emergencyContact: { name: 'Emergency Contact', relationship: 'Family', phone: '+91 98765 99999' },
    address: { street: 'Bellandur Outer Ring Rd', city: 'Bengaluru', state: 'Karnataka', country: 'India', zipCode: '560103' }
  });
  console.log('✅ User (Employee) created → user@akshay.com / 123456 (Reports to: user.manager@akshay.com)');

  // 10. Seed Leave Requests demonstrating the 2-Tier Approval Workflow
  const now = new Date();
  await Leave.insertMany([
    // Request 1: Stage 1 - Awaiting Manager Approval
    {
      user: regularUser._id,
      companyId: company._id,
      leaveType: 'casual',
      startDate: new Date(now.getTime() + 86400000 * 2),
      endDate: new Date(now.getTime() + 86400000 * 3),
      totalDays: 2,
      reason: 'Family urgent personal commitment',
      status: 'pending_manager',
      approvalStage: 'manager',
      managerApproval: { status: 'pending' },
      hrApproval: { status: 'pending' }
    },
    // Request 2: Stage 2 - Manager Approved -> Awaiting HR Approval
    {
      user: regularUser._id,
      companyId: company._id,
      leaveType: 'sick',
      startDate: new Date(now.getTime() + 86400000 * 5),
      endDate: new Date(now.getTime() + 86400000 * 5),
      totalDays: 1,
      reason: 'Medical checkup and dental recovery',
      status: 'pending_hr',
      approvalStage: 'hr',
      managerApproval: {
        status: 'approved',
        approvedBy: userManager._id,
        approvedByName: 'Akshay Manager',
        approvedAt: new Date(now.getTime() - 3600000 * 4),
        remarks: 'Sprint tasks reassigned and handover verified. Approved by Manager.'
      },
      hrApproval: { status: 'pending' }
    },
    // Request 3: Stage Completed - Both Manager & HR Approved
    {
      user: regularUser._id,
      companyId: company._id,
      leaveType: 'earned',
      startDate: new Date(now.getTime() - 86400000 * 10),
      endDate: new Date(now.getTime() - 86400000 * 8),
      totalDays: 3,
      reason: 'Annual personal rejuvenation vacation',
      status: 'approved',
      approvalStage: 'completed',
      managerApproval: {
        status: 'approved',
        approvedBy: userManager._id,
        approvedByName: 'Akshay Manager',
        approvedAt: new Date(now.getTime() - 86400000 * 14),
        remarks: 'Sprint milestone completed ahead of time. Recommended.'
      },
      hrApproval: {
        status: 'approved',
        approvedBy: hrUser._id,
        approvedByName: 'Akshay HR',
        approvedAt: new Date(now.getTime() - 86400000 * 12),
        remarks: 'Paid earned leave balance verified. Approved.'
      },
      approvedBy: hrUser._id,
      adminRemarks: 'Full 2-Tier Approval Granted'
    }
  ]);
  console.log('✅ Seeded 2-Tier Approval Leaves (1 at Manager review, 1 at HR review, 1 Fully Approved)');

  // 11. Seed Loan Applications with 2-Tier Approval
  await Loan.insertMany([
    {
      user: regularUser._id,
      companyId: company._id,
      loanType: 'personal',
      amount: 50000,
      tenureMonths: 10,
      interestRate: 6.5,
      monthlyEmi: 5200,
      totalRepayment: 52000,
      reason: 'Home renovation and electronics purchase',
      disbursementAccount: 'HDFC Bank ending 7281',
      status: 'pending_manager',
      approvalStage: 'manager',
      managerApproval: { status: 'pending' },
      hrApproval: { status: 'pending' }
    },
    {
      user: regularUser._id,
      companyId: company._id,
      loanType: 'emergency',
      amount: 25000,
      tenureMonths: 6,
      interestRate: 6.5,
      monthlyEmi: 4250,
      totalRepayment: 25500,
      reason: 'Emergency medical hospitalization advance',
      disbursementAccount: 'HDFC Bank ending 7281',
      status: 'pending_hr',
      approvalStage: 'hr',
      managerApproval: {
        status: 'approved',
        approvedBy: userManager._id,
        approvedByName: 'Akshay Manager',
        approvedAt: new Date(now.getTime() - 3600000 * 8),
        remarks: 'Emergency loan verified. Recommended for immediate HR clearance.'
      },
      hrApproval: { status: 'pending' }
    }
  ]);
  console.log('✅ Seeded Loans with 2-Tier Approval');

  // 12. Seed Allowances with 2-Tier Approval
  await Allowance.insertMany([
    {
      user: regularUser._id,
      companyId: company._id,
      category: 'internet_mobile',
      amount: 1499,
      expenseDate: new Date(),
      merchantName: 'Airtel Broadband Fiber',
      invoiceNumber: 'INV-2026-AIR-091',
      description: 'Monthly high-speed fiber internet for remote engineering work',
      payoutMode: 'Monthly Payroll Reimbursement',
      status: 'pending_manager',
      approvalStage: 'manager',
      managerApproval: { status: 'pending' },
      hrApproval: { status: 'pending' }
    },
    {
      user: regularUser._id,
      companyId: company._id,
      category: 'travel_conveyance',
      amount: 2850,
      expenseDate: new Date(now.getTime() - 86400000 * 2),
      merchantName: 'Uber Corporate Taxi',
      invoiceNumber: 'UBER-IND-88219',
      description: 'Travel conveyance to client campus for architecture demonstration',
      payoutMode: 'Monthly Payroll Reimbursement',
      status: 'pending_hr',
      approvalStage: 'hr',
      managerApproval: {
        status: 'approved',
        approvedBy: userManager._id,
        approvedByName: 'Akshay Manager',
        approvedAt: new Date(now.getTime() - 3600000 * 12),
        remarks: 'Client visit verified. Approved for HR reimbursement.'
      },
      hrApproval: { status: 'pending' }
    }
  ]);
  console.log('✅ Seeded Allowances with 2-Tier Approval');

  // 13. Seed Out-Duty Requests
  await OutDuty.insertMany([
    {
      user: regularUser._id,
      companyId: company._id,
      dutyType: 'client_visit',
      clientName: 'Google Bengaluru Tech Campus',
      location: 'Old Madras Rd, Bengaluru',
      startDate: new Date(now.getTime() + 86400000),
      endDate: new Date(now.getTime() + 86400000),
      purpose: 'Technical architecture integration and cloud deployment sign-off',
      status: 'pending_manager',
      approvalStage: 'manager',
      managerApproval: { status: 'pending' },
      hrApproval: { status: 'pending' }
    }
  ]);
  console.log('✅ Seeded OutDuty request');

  // 14. Seed Attendance Records for Akshay User
  const attendanceDates = [-4, -3, -2, -1, 0];
  for (const dayOffset of attendanceDates) {
    const d = new Date(now.getTime() + 86400000 * dayOffset);
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      const checkInDate = new Date(d);
      checkInDate.setHours(9, 28, 0, 0);
      const checkOutDate = dayOffset === 0 ? null : new Date(d);
      if (checkOutDate) checkOutDate.setHours(18, 34, 0, 0);

      const recordDate = new Date(d);
      recordDate.setHours(0, 0, 0, 0);

      await Attendance.create({
        user: regularUser._id,
        companyId: company._id,
        date: recordDate,
        checkIn: checkInDate,
        checkOut: checkOutDate,
        status: 'present',
        workMode: 'office',
        workHours: dayOffset === 0 ? 3.5 : 8.6,
        location: {
          latitude: 12.9279,
          longitude: 77.6271,
          address: 'Akshay Tech Park, Outer Ring Rd, Bengaluru',
          distanceMeters: 42,
          isWithinRadius: true
        }
      });
    }
  }
  console.log('✅ Seeded Attendance logs for Akshay User');

  // 15. Seed Payroll
  await Payroll.create({
    userId: regularUser._id,
    companyId: company._id,
    month: 9,
    year: 2026,
    salary: {
      basic: 50000,
      hra: 20000,
      transport: 5000,
      medical: 4000,
      special: 11000,
      otherAllowances: 2500
    },
    deductions: {
      pf: 3600,
      esi: 750,
      tax: 4500,
      loanEmi: 0,
      otherDeductions: 0
    },
    attendance: {
      workingDays: 22,
      presentDays: 22,
      leaveDays: 0,
      lopDays: 0
    },
    grossSalary: 92500,
    totalDeductions: 8850,
    netPay: 83650,
    status: 'paid',
    paymentDate: new Date('2026-10-01'),
    paymentMode: 'bank_transfer',
    generatedBy: hrUser._id
  });
  console.log('✅ Seeded Payslip for Akshay User');

  // 16. Seed Holidays & Announcements
  await Holiday.insertMany([
    { name: 'Diwali Festival', date: new Date('2026-11-01'), companyId: company._id, type: 'national', description: 'Festival of Lights' },
    { name: 'Guru Nanak Jayanti', date: new Date('2026-11-24'), companyId: company._id, type: 'optional', description: 'Guru Nanak Birthday' },
    { name: 'Christmas Day', date: new Date('2026-12-25'), companyId: company._id, type: 'company', description: 'Christmas Corporate Holiday' }
  ]);

  await Announcement.insertMany([
    {
      title: 'Mandatory 2-Tier Approval Workflow Active',
      content: 'Effective today, all employee leave and reimbursement requests require initial approval from your Reporting Manager, followed by final sign-off from HR Operations.',
      companyId: company._id,
      priority: 'high',
      createdAt: now,
      author: hrUser._id,
      targetRoles: ['employee', 'hr', 'admin', 'super_admin']
    },
    {
      title: 'Annual Performance Appraisal Cycle 2026',
      content: 'Self-assessment forms are now accessible on the Employee Portal. Please submit before end of month for manager review.',
      companyId: company._id,
      priority: 'medium',
      createdAt: new Date(now.getTime() - 86400000 * 3),
      author: adminUser._id,
      targetRoles: ['employee', 'hr', 'admin', 'super_admin']
    }
  ]);
  console.log('✅ Seeded Holidays & Announcements');

  // 17. Seed Helpdesk Tickets
  await HelpdeskTicket.insertMany([
    {
      ticketNumber: 'TKT-2026-101',
      companyId: company._id,
      employee: regularUser._id,
      assignedTo: hrUser._id,
      category: TICKET_CATEGORIES.PAYROLL,
      priority: TICKET_PRIORITY.HIGH,
      status: TICKET_STATUS.OPEN,
      subject: 'Inquiry regarding Provident Fund (PF) UAN Number link',
      description: 'Kindly share the updated UAN portal link and help link my previous company EPFO transfer certificate.',
      responses: []
    }
  ]);
  console.log('✅ Seeded Support Ticket');

  // 18. Seed Dynamic Notifications for all roles
  await Notification.insertMany([
    // Employee Notifications
    {
      recipient: regularUser._id,
      companyId: company._id,
      sender: userManager._id,
      title: 'Leave Request Awaiting Manager Sign-Off',
      message: 'Your casual leave request for 2 days has been submitted and is in Stage 1 manager review.',
      type: 'leave_request',
      priority: 'medium',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 30), // 30 mins ago
    },
    {
      recipient: regularUser._id,
      companyId: company._id,
      sender: hrUser._id,
      title: 'Payslip Available for Download',
      message: 'Your payslip for the current monthly cycle has been generated and is available in Payslips.',
      type: 'broadcast',
      priority: 'low',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 180), // 3 hours ago
    },
    {
      recipient: regularUser._id,
      companyId: company._id,
      sender: adminUser._id,
      title: 'Statutory Policy Compliance Update',
      message: 'The organization statutory leave and work policies for 2026 have been published.',
      type: 'policy',
      priority: 'low',
      isRead: true,
      createdAt: new Date(now.getTime() - 86400000 * 2), // 2 days ago
    },

    // Manager Notifications
    {
      recipient: userManager._id,
      companyId: company._id,
      sender: regularUser._id,
      title: 'New Leave Request (Stage 1 Review)',
      message: 'Akshay User submitted a 2-day Casual Leave request. Kindly review and endorse.',
      type: 'leave_request',
      priority: 'high',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 25), // 25 mins ago
    },
    {
      recipient: userManager._id,
      companyId: company._id,
      sender: regularUser._id,
      title: 'Out-Duty Pass Awaiting Endorsement',
      message: 'Akshay User requested an Out-Duty pass for Google Bengaluru Tech Campus client visit.',
      type: 'broadcast',
      priority: 'medium',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 120), // 2 hours ago
    },

    // HR Notifications
    {
      recipient: hrUser._id,
      companyId: company._id,
      sender: userManager._id,
      title: 'Manager Approved Leave (Awaiting HR Final Sign-off)',
      message: 'Akshay Manager endorsed Akshay User leave request. Final HR clearance required.',
      type: 'leave_approved',
      priority: 'high',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 45), // 45 mins ago
    },
    {
      recipient: hrUser._id,
      companyId: company._id,
      sender: regularUser._id,
      title: 'New Helpdesk Query: TKT-2026-101',
      message: 'Inquiry regarding Provident Fund (PF) UAN Number link was submitted.',
      type: 'system_alert',
      priority: 'medium',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 240), // 4 hours ago
    },

    // Admin Notifications
    {
      recipient: adminUser._id,
      companyId: company._id,
      sender: hrUser._id,
      title: 'Organization Audit & Compliance Sync',
      message: 'All daily attendance logs, shift rules, and geo-fence tracking are functioning normally.',
      type: 'system_alert',
      priority: 'low',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 60), // 1 hour ago
    },

    // Super Admin Notifications
    {
      recipient: superAdmin._id,
      companyId: company._id,
      sender: adminUser._id,
      title: 'Enterprise Plan Active',
      message: 'ASTPL Technologies enterprise subscription is active with 250 allocated seats.',
      type: 'system_alert',
      priority: 'low',
      isRead: false,
      createdAt: new Date(now.getTime() - 1000 * 60 * 300), // 5 hours ago
    },
  ]);
  console.log('✅ Seeded Dynamic Notifications for all roles');

  console.log('\n======================================================');
  console.log('🎉 DATABASE SEEDING COMPLETED SUCCESSFULLY!');
  console.log('======================================================');
  console.log('👑 Super Admin   : superadmin@akshay.com    / 123456');
  console.log('🏢 Admin         : admin@akshay.com         / 123456');
  console.log('👩‍💼 HR            : hr@akshay.com            / 123456');
  console.log('👨‍💼 User Manager : user.manager@akshay.com   / 123456');
  console.log('👨‍💻 User          : user@akshay.com          / 123456');
  console.log('🔄 Approval Flow : Employee Request ➔ Manager (Stage 1) ➔ HR (Stage 2: Final)');
  console.log('======================================================\n');

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Seeding failed:', err);
  process.exit(1);
});
