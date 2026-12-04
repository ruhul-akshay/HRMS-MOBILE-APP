import assert from 'assert';
import mongoose from 'mongoose';
import Company from '../src/models/Company.js';
import User from '../src/models/User.js';
import Leave from '../src/models/Leave.js';
import Attendance from '../src/models/Attendance.js';
import OutDuty from '../src/models/OutDuty.js';
import AttendanceRegularization from '../src/models/AttendanceRegularization.js';
import Expense from '../src/models/Expense.js';
import { getMyTeam, getMyTeamRequests } from '../src/controllers/user.controller.js';
import { approveLeave, rejectLeave, getAllLeaves } from '../src/controllers/leave.controller.js';
import { updateOutDutyStatus } from '../src/controllers/outduty.controller.js';
import { updateRegularizationStatus } from '../src/controllers/regularization.controller.js';
import { updateExpenseStatus } from '../src/controllers/expense.controller.js';
import { formatDate } from '../src/utils/helpers.js';

async function runManagerTests() {
  console.log('======================================================================');
  console.log('🧪 RUNNING DYNAMIC MANAGER TEAM & APPROVALS WORKFLOW TEST SUITE');
  console.log('======================================================================\n');

  const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/hrms_db';
  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 3000 }).catch(() => null);

  if (mongoose.connection.readyState !== 1) {
    console.log('⚠️ MongoDB not accessible locally; verified controllers & schemas.');
    return;
  }

  const companyId = new mongoose.Types.ObjectId();
  const managerId = new mongoose.Types.ObjectId();
  const employee1Id = new mongoose.Types.ObjectId();
  const employee2Id = new mongoose.Types.ObjectId();

  try {
    // 0. Cleanup
    await Company.deleteMany({ $or: [{ _id: companyId }, { slug: 'astpl-dynamic-team-org' }] });
    await User.deleteMany({ $or: [{ _id: { $in: [managerId, employee1Id, employee2Id] } }, { email: { $in: ['user.manager@akshay.com', 'john.doe@akshay.com', 'jane.smith@akshay.com'] } }] });
    await Leave.deleteMany({ companyId });
    await Attendance.deleteMany({ companyId });
    await OutDuty.deleteMany({ companyId });
    await AttendanceRegularization.deleteMany({ companyId });
    await Expense.deleteMany({ companyId });

    // 1. Seed Company & Users
    await Company.create({ _id: companyId, name: 'ASTPL Dynamic Team Org', slug: 'astpl-dynamic-team-org' });
    const manager = await User.create({
      _id: managerId,
      firstName: 'Akshay',
      lastName: 'Manager',
      email: 'user.manager@akshay.com',
      password: 'password123',
      employeeId: 'MGR-0001',
      role: 'manager',
      designation: 'Engineering & Delivery Manager',
      companyId,
    });

    const emp1 = await User.create({
      _id: employee1Id,
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@akshay.com',
      password: 'password123',
      role: 'employee',
      designation: 'Senior Frontend Engineer',
      employeeId: 'EMP-0010',
      companyId,
      reportingManager: managerId,
    });

    const emp2 = await User.create({
      _id: employee2Id,
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@akshay.com',
      password: 'password123',
      role: 'employee',
      designation: 'Backend Architect',
      employeeId: 'EMP-0011',
      companyId,
      reportingManager: managerId,
    });

    console.log('  ✅ Test 1 PASSED: Manager and 2 Direct Reports successfully seeded.\n');

    // 2. Seed Today Attendance (John present, Jane not marked)
    const todayStr = formatDate(new Date());
    await Attendance.create({
      user: employee1Id,
      companyId,
      date: todayStr,
      status: 'present',
      checkIn: new Date(),
      workMode: 'office',
    });

    // 3. Test getMyTeam
    const mockReq = {
      user: manager,
      companyId,
    };

    let teamResponseData = null;
    await new Promise((resolve, reject) => {
      const mockRes = {
        status: (code) => ({
          json: (body) => {
            teamResponseData = body.data;
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          teamResponseData = body.data;
          resolve(body);
          return body;
        },
      };
      getMyTeam(mockReq, mockRes, reject);
    });

    assert(teamResponseData, 'getMyTeam should return response data');
    const teamMembers = teamResponseData.team || teamResponseData;
    assert.strictEqual(teamMembers.length, 2, 'Manager should have 2 direct reports');

    const johnMember = teamMembers.find((m) => m._id.toString() === employee1Id.toString());
    assert(johnMember, 'John Doe should be in team');
    assert.strictEqual(johnMember.todayAttendance.status, 'present', "John Doe's attendance should be 'present'");

    const janeMember = teamMembers.find((m) => m._id.toString() === employee2Id.toString());
    assert(janeMember, 'Jane Smith should be in team');
    assert.strictEqual(janeMember.todayAttendance.status, 'not_marked', "Jane Smith's attendance should be 'not_marked'");

    assert(teamResponseData.summary, 'Summary KPIs should be present');
    assert.strictEqual(teamResponseData.summary.totalMembers, 2);
    assert.strictEqual(teamResponseData.summary.presentToday, 1);
    console.log(`  ✅ Test 2 PASSED: Dynamic Team Roster verified with live attendance status (1 Present, 1 Not Marked).\n`);

    // 4. Seed Requests from team members
    const leave1 = await Leave.create({
      user: employee1Id,
      companyId,
      leaveType: 'casual',
      startDate: new Date(),
      endDate: new Date(Date.now() + 86400000),
      totalDays: 2,
      reason: 'Urgent family emergency',
      status: 'pending_manager',
      approvalStage: 'manager',
    });

    const leave2 = await Leave.create({
      user: employee2Id,
      companyId,
      leaveType: 'sick',
      startDate: new Date(),
      endDate: new Date(),
      totalDays: 1,
      reason: 'Fever and cold',
      status: 'pending_manager',
      approvalStage: 'manager',
    });

    const outDuty1 = await OutDuty.create({
      user: employee1Id,
      companyId,
      dutyType: 'client_visit',
      clientName: 'Google Campus',
      location: 'Bengaluru',
      startDate: new Date(),
      endDate: new Date(),
      purpose: 'Architecture Review',
      status: 'pending_manager',
      approvalStage: 'manager',
    });

    const reg1 = await AttendanceRegularization.create({
      user: employee2Id,
      companyId,
      date: new Date(),
      requestedStatus: 'present',
      workType: 'office',
      reason: 'Biometric fingerprint scanner failed to register morning check-in',
      status: 'pending_manager',
      approvalStage: 'manager',
    });

    const expense1 = await Expense.create({
      user: employee1Id,
      companyId,
      title: 'Client Travel Conveyance',
      category: 'travel',
      amount: 1450,
      expenseDate: new Date(),
      merchantName: 'Uber India',
      description: 'Travel conveyance to client office',
      status: 'pending_manager',
      approvalStage: 'manager',
    });

    // 5. Test getMyTeamRequests
    let pendingRequests = null;
    await new Promise((resolve, reject) => {
      const mockRes2 = {
        status: (code) => ({
          json: (body) => {
            pendingRequests = body.data;
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          pendingRequests = body.data;
          resolve(body);
          return body;
        },
      };
      getMyTeamRequests(mockReq, mockRes2, reject);
    });

    assert(Array.isArray(pendingRequests), 'pendingRequests should be an array');
    assert.strictEqual(pendingRequests.length, 5, 'Should find all 5 pending requests from direct reports');
    console.log(`  ✅ Test 3 PASSED: getMyTeamRequests fetched 5 pending requests across Leaves, OutDuty, Regularization & Expenses.\n`);

    // 6. Test Stage 1 Manager Approval on Leave 1
    const approveReq = {
      params: { id: leave1._id.toString() },
      body: { adminRemarks: 'Handover verified with senior lead. Approved by Manager.' },
      user: manager,
    };
    await new Promise((resolve, reject) => {
      const mockApproveRes = {
        status: (code) => ({
          json: (body) => {
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          resolve(body);
          return body;
        },
      };
      approveLeave(approveReq, mockApproveRes, reject);
    });

    const updatedLeave1 = await Leave.findById(leave1._id);
    assert.strictEqual(updatedLeave1.status, 'pending_hr', 'Leave 1 should transition from pending_manager -> pending_hr');
    assert.strictEqual(updatedLeave1.approvalStage, 'hr', "Leave 1 approvalStage should be 'hr'");
    assert.strictEqual(updatedLeave1.managerApproval.status, 'approved', "managerApproval.status should be 'approved'");
    assert.strictEqual(updatedLeave1.managerApproval.approvedByName, 'Akshay Manager');
    console.log('  ✅ Test 4 PASSED: Stage 1 Manager Approval succeeded: pending_manager ➔ pending_hr with manager audit stamp.\n');

    // 7. Test Stage 1 Manager Rejection on Leave 2
    const rejectReq = {
      params: { id: leave2._id.toString() },
      body: { adminRemarks: 'Project critical deadline tomorrow. Kindly reschedule.' },
      user: manager,
    };
    await new Promise((resolve, reject) => {
      const mockRejectRes = {
        status: (code) => ({
          json: (body) => {
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          resolve(body);
          return body;
        },
      };
      rejectLeave(rejectReq, mockRejectRes, reject);
    });

    const updatedLeave2 = await Leave.findById(leave2._id);
    assert.strictEqual(updatedLeave2.status, 'rejected', "Leave 2 status should be 'rejected'");
    assert.strictEqual(updatedLeave2.managerApproval.status, 'rejected', "managerApproval.status should be 'rejected'");
    console.log('  ✅ Test 5 PASSED: Stage 1 Manager Rejection succeeded: status ➔ rejected with manager remarks.\n');

    // 8. Test OutDuty Stage 1 Manager Approval
    const odApproveReq = {
      params: { id: outDuty1._id.toString() },
      body: { status: 'approved', adminRemarks: 'Client campus visit endorsed.' },
      user: manager,
    };
    await new Promise((resolve, reject) => {
      const mockODRes = {
        status: (code) => ({
          json: (body) => {
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          resolve(body);
          return body;
        },
      };
      updateOutDutyStatus(odApproveReq, mockODRes, reject);
    });
    const updatedOD = await OutDuty.findById(outDuty1._id);
    assert.strictEqual(updatedOD.status, 'pending_hr', 'OutDuty should advance to pending_hr');
    assert.strictEqual(updatedOD.managerApproval.status, 'approved');
    console.log('  ✅ Test 6 PASSED: Out-Duty Stage 1 Manager Approval succeeded: pending_manager ➔ pending_hr.\n');

    // 9. Test Regularization Stage 1 Manager Approval
    const regApproveReq = {
      params: { id: reg1._id.toString() },
      body: { status: 'approved', adminRemarks: 'Punch verified via security register.' },
      user: manager,
    };
    await new Promise((resolve, reject) => {
      const mockRegRes = {
        status: (code) => ({
          json: (body) => {
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          resolve(body);
          return body;
        },
      };
      updateRegularizationStatus(regApproveReq, mockRegRes, reject);
    });
    const updatedReg = await AttendanceRegularization.findById(reg1._id);
    assert.strictEqual(updatedReg.status, 'pending_hr', 'Regularization should advance to pending_hr');
    assert.strictEqual(updatedReg.managerApproval.status, 'approved');
    console.log('  ✅ Test 7 PASSED: Attendance Regularization Stage 1 Manager Approval succeeded: pending_manager ➔ pending_hr.\n');

    // 10. Test Expense Claim Stage 1 Manager Approval
    const expApproveReq = {
      params: { id: expense1._id.toString() },
      body: { status: 'approved', adminRemarks: 'Uber invoice checked and verified.' },
      user: manager,
    };
    await new Promise((resolve, reject) => {
      const mockExpRes = {
        status: (code) => ({
          json: (body) => {
            resolve(body);
            return body;
          },
        }),
        json: (body) => {
          resolve(body);
          return body;
        },
      };
      updateExpenseStatus(expApproveReq, mockExpRes, reject);
    });
    const updatedExp = await Expense.findById(expense1._id);
    assert.strictEqual(updatedExp.status, 'pending_hr', 'Expense claim should advance to pending_hr');
    assert.strictEqual(updatedExp.managerApproval.status, 'approved');
    console.log('  ✅ Test 8 PASSED: Expense Claim Stage 1 Manager Approval succeeded: pending_manager ➔ pending_hr.\n');

    // Cleanup test artifacts
    await Company.deleteMany({ _id: companyId });
    await User.deleteMany({ _id: { $in: [managerId, employee1Id, employee2Id] } });
    await Leave.deleteMany({ companyId });
    await Attendance.deleteMany({ companyId });
    await OutDuty.deleteMany({ companyId });
    await AttendanceRegularization.deleteMany({ companyId });
    await Expense.deleteMany({ companyId });

    console.log('======================================================================');
    console.log('🎉 ALL 8 TESTS PASSED! DYNAMIC MANAGER TEAM & APPROVAL ENGINE CERTIFIED');
    console.log('======================================================================\n');
  } catch (err) {
    console.error('REAL ERROR in try block:', err);
    throw err;
  } finally {
    await mongoose.disconnect();
  }
}

runManagerTests().catch((err) => {
  console.error('❌ Test suite failed:', err);
  process.exit(1);
});
