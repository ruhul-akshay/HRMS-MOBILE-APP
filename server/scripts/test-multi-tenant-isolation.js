import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import connectDB from '../src/config/db.js';
import routes from '../src/routes/index.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import Company from '../src/models/Company.js';
import User from '../src/models/User.js';
import LeaveType from '../src/models/LeaveType.js';
import LeaveBalance from '../src/models/LeaveBalance.js';
import LeavePolicy from '../src/models/LeavePolicy.js';
import Leave from '../src/models/Leave.js';
import AttendanceRule from '../src/models/AttendanceRule.js';
import Attendance from '../src/models/Attendance.js';
import Department from '../src/models/Department.js';
import Designation from '../src/models/Designation.js';
import EmploymentType from '../src/models/EmploymentType.js';
import Holiday from '../src/models/Holiday.js';
import Announcement from '../src/models/Announcement.js';
import HelpdeskTicket from '../src/models/HelpdeskTicket.js';
import Document from '../src/models/Document.js';
import Payroll from '../src/models/Payroll.js';
import CompanyFeature from '../src/models/CompanyFeature.js';
import Notification from '../src/models/Notification.js';
import AuditLog from '../src/models/AuditLog.js';
import Expense from '../src/models/Expense.js';
import Loan from '../src/models/Loan.js';
import Allowance from '../src/models/Allowance.js';
import OutDuty from '../src/models/OutDuty.js';
import AttendanceRegularization from '../src/models/AttendanceRegularization.js';
import GovernmentPolicy from '../src/models/GovernmentPolicy.js';
import ApprovalWorkflow from '../src/models/ApprovalWorkflow.js';
import ApprovalRequest from '../src/models/ApprovalRequest.js';
import realtimeHub from '../src/services/realtime.service.js';

let passed = 0;
let failed = 0;
const failures = [];

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

async function test(name, fn) {
  process.stdout.write(`  [TEST] ${name}... `);
  try {
    await fn();
    console.log('PASS');
    passed++;
  } catch (err) {
    console.log(`FAIL -> ${err.message}`);
    failed++;
    failures.push({ name, error: err.message });
  }
}

async function req(baseUrl, path, { method = 'GET', token, body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${baseUrl}${path}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  return { status: res.status, ok: res.ok, data: json };
}

async function main() {
  console.log('======================================================================');
  console.log('🔒 MULTI-TENANT DATA ISOLATION E2E VERIFICATION SUITE');
  console.log('======================================================================');

  await connectDB();

  const app = express();
  app.use(express.json({ limit: '10mb' }));
  app.use('/api/v1', routes);
  app.use(errorHandler);

  const server = await new Promise((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const port = server.address().port;
  const baseUrl = `http://127.0.0.1:${port}/api/v1`;

  const tag = `iso_${Date.now()}`;
  const companyAId = new mongoose.Types.ObjectId();
  const companyBId = new mongoose.Types.ObjectId();
  const superAdminId = new mongoose.Types.ObjectId();
  const adminAId = new mongoose.Types.ObjectId();
  const empAId = new mongoose.Types.ObjectId();
  const adminBId = new mongoose.Types.ObjectId();
  const empBId = new mongoose.Types.ObjectId();
  const inactiveUserId = new mongoose.Types.ObjectId();
  const createdGovPolicyIds = [];
  const createdDocIds = [];
  const createdPayrollIds = [];
  const createdApprovalReqIds = [];

  try {
    // Seed 2 completely separate client companies + users
    await Company.create([
      { _id: companyAId, name: `Client Alpha ${tag}`, slug: `client-alpha-${tag}`, status: 'active' },
      { _id: companyBId, name: `Client Beta ${tag}`, slug: `client-beta-${tag}`, status: 'active' },
    ]);

    const superAdmin = await User.create({
      _id: superAdminId,
      employeeId: `SA-${tag}`,
      firstName: 'Super',
      lastName: 'Admin',
      email: `sa.${tag}@example.com`,
      password: 'Password@123',
      role: 'super_admin',
      companyId: null,
      isActive: true,
    });

    const adminA = await User.create({
      _id: adminAId,
      employeeId: `ADA-${tag}`,
      firstName: 'Alice',
      lastName: 'AdminA',
      email: `admina.${tag}@example.com`,
      password: 'Password@123',
      role: 'admin',
      companyId: companyAId,
      isActive: true,
    });

    const empA = await User.create({
      _id: empAId,
      employeeId: `EMPA-${tag}`,
      firstName: 'Aaron',
      lastName: 'EmpA',
      email: `empa.${tag}@example.com`,
      password: 'Password@123',
      role: 'employee',
      companyId: companyAId,
      isActive: true,
    });

    const adminB = await User.create({
      _id: adminBId,
      employeeId: `ADB-${tag}`,
      firstName: 'Bob',
      lastName: 'AdminB',
      email: `adminb.${tag}@example.com`,
      password: 'Password@123',
      role: 'admin',
      companyId: companyBId,
      isActive: true,
    });

    const empB = await User.create({
      _id: empBId,
      employeeId: `EMPB-${tag}`,
      firstName: 'Bella',
      lastName: 'EmpB',
      email: `empb.${tag}@example.com`,
      password: 'Password@123',
      role: 'employee',
      companyId: companyBId,
      isActive: true,
    });

    const inactiveUser = await User.create({
      _id: inactiveUserId,
      employeeId: `INACT-${tag}`,
      firstName: 'Inactive',
      lastName: 'User',
      email: `inactive.${tag}@example.com`,
      password: 'Password@123',
      role: 'admin',
      companyId: companyAId,
      isActive: false,
    });

    const tokens = {
      superAdmin: superAdmin.getSignedJwtToken(),
      adminA: adminA.getSignedJwtToken(),
      empA: empA.getSignedJwtToken(),
      adminB: adminB.getSignedJwtToken(),
      empB: empB.getSignedJwtToken(),
      inactive: inactiveUser.getSignedJwtToken(),
    };

    console.log('\n[1/7] Auth & Tenant Token Guards');
    await test('POST /auth/login rejects inactive users with 403/401 and returns matching companyId for active users', async () => {
      const inactiveLogin = await req(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: inactiveUser.email, password: 'Password@123' },
      });
      assert([401, 403].includes(inactiveLogin.status), `Expected 401/403 for inactive user login, got ${inactiveLogin.status}`);

      const loginA = await req(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: adminA.email, password: 'Password@123' },
      });
      assert(loginA.status === 200, `Admin A login failed: ${loginA.status}`);
      assert(String(loginA.data?.data?.user?.companyId?._id || loginA.data?.data?.user?.companyId) === String(companyAId), 'Login A wrong companyId');
    });
    await test('Rejects legacy demo_ bypass tokens with 401', async () => {
      const r = await req(baseUrl, '/leave-types', { token: 'demo_admin_token_123' });
      assert(r.status === 401, `Expected 401, got ${r.status}`);
    });

    await test('Rejects inactive user JWT with 401', async () => {
      const r = await req(baseUrl, '/leave-types', { token: tokens.inactive });
      assert(r.status === 401, `Expected 401, got ${r.status}`);
    });

    await test('Rejects JWT with tampered companyId claim mismatching DB user', async () => {
      const forgedToken = jwt.sign(
        { id: adminA._id, role: 'admin', companyId: companyBId.toString() },
        process.env.JWT_SECRET,
        { expiresIn: '1h' }
      );
      const r = await req(baseUrl, '/leave-types', { token: forgedToken });
      assert(r.status === 401, `Expected 401, got ${r.status}`);
    });

    await test('POST /auth/register & POST /users lock created user to caller companyId even if body injects another companyId', async () => {
      const regRes = await req(baseUrl, '/auth/register', {
        method: 'POST',
        token: tokens.adminA,
        body: {
          firstName: 'RegLocked',
          lastName: 'User',
          email: `reglocked.${tag}@example.com`,
          password: 'Password@123',
          role: 'employee',
        },
      });
      assert(regRes.status === 201, `Expected 201 on /auth/register, got ${regRes.status}: ${JSON.stringify(regRes.data)}`);
      const regUser = await User.findOne({ email: `reglocked.${tag}@example.com` });
      assert(regUser && String(regUser.companyId) === String(companyAId), 'Registered user had wrong companyId');

      const createRes = await req(baseUrl, '/users', {
        method: 'POST',
        token: tokens.adminA,
        body: {
          firstName: 'Locked',
          lastName: 'User',
          email: `locked.${tag}@example.com`,
          password: 'Password@123',
          employeeId: `LOCK-${tag}`,
          role: 'employee',
          companyId: companyBId.toString(),
        },
      });
      assert(createRes.status === 201, `Expected 201 on POST /users, got ${createRes.status}: ${JSON.stringify(createRes.data)}`);
      const created = await User.findOne({ email: `locked.${tag}@example.com` });
      assert(created && String(created.companyId) === String(companyAId), 'Created user leaked into Company B');
    });

    console.log('\n[2/7] Leave Types, Leave Balances & Leaves Isolation');
    let leaveTypeAId = null;
    await test('Admin A creates custom leave type; Client B never sees it and cannot mutate it', async () => {
      const createRes = await req(baseUrl, '/leave-types', {
        method: 'POST',
        token: tokens.adminA,
        body: {
          name: `ClientA Special ${tag}`,
          code: 'SPEC',
          annualQuota: 9,
          isPaid: true,
          companyId: companyBId.toString(), // spoof attempt
        },
      });
      assert(createRes.status === 201, `Create failed: ${createRes.status} ${JSON.stringify(createRes.data)}`);
      leaveTypeAId = createRes.data.data._id;
      assert(String(createRes.data.data.companyId) === String(companyAId), 'LeaveType stored under wrong companyId');

      const listA = await req(baseUrl, `/leave-types?companyId=${companyBId}`, { token: tokens.empA });
      assert(listA.status === 200, `List A failed: ${listA.status}`);
      assert(listA.data.data.some((lt) => String(lt._id) === String(leaveTypeAId)), 'Emp A should see Company A leave type');

      const listB = await req(baseUrl, `/leave-types?companyId=${companyAId}`, { token: tokens.adminB });
      assert(listB.status === 200, `List B failed: ${listB.status}`);
      assert(!listB.data.data.some((lt) => lt.code === 'spec'), 'LEAK: Client B saw Client A custom leave type spec!');

      const updB = await req(baseUrl, `/leave-types/${leaveTypeAId}`, {
        method: 'PUT',
        token: tokens.adminB,
        body: { name: 'Hacked by B', annualQuota: 99 },
      });
      assert([403, 404].includes(updB.status), `Expected 403/404 on cross-tenant PUT leave-type, got ${updB.status}`);

      const delB = await req(baseUrl, `/leave-types/${leaveTypeAId}`, {
        method: 'DELETE',
        token: tokens.adminB,
      });
      assert([403, 404].includes(delB.status), `Expected 403/404 on cross-tenant DELETE leave-type, got ${delB.status}`);
      const stillExists = await LeaveType.findById(leaveTypeAId);
      assert(stillExists && stillExists.annualQuota === 9, 'Client B mutated/deleted Client A leave type!');
    });

    await test('Client B can create its own SPEC leave type without colliding or modifying Client A', async () => {
      const createB = await req(baseUrl, '/leave-types', {
        method: 'POST',
        token: tokens.adminB,
        body: { name: `ClientB Special ${tag}`, code: 'SPEC', annualQuota: 3, isPaid: false },
      });
      assert(createB.status === 201, `Expected 201 for Client B same code, got ${createB.status}`);
      const listA = await req(baseUrl, '/leave-types', { token: tokens.adminA });
      const specA = listA.data.data.find((lt) => lt.code === 'spec');
      assert(specA && specA.annualQuota === 9, `Client B SPEC altered Client A SPEC quota: got ${specA?.annualQuota}`);
    });

    await test('Admin A editing & deleting SPEC leave type leaves Client B SPEC untouched', async () => {
      const updA = await req(baseUrl, `/leave-types/${leaveTypeAId}`, {
        method: 'PUT',
        token: tokens.adminA,
        body: { annualQuota: 12 },
      });
      assert(updA.status === 200, `Expected 200 updating own leave type, got ${updA.status}`);
      const listBBeforeDel = await req(baseUrl, '/leave-types', { token: tokens.adminB });
      assert(listBBeforeDel.data.data.find((lt) => lt.code === 'spec')?.annualQuota === 3, 'Client B SPEC changed when Client A edited');

      const delA = await req(baseUrl, `/leave-types/${leaveTypeAId}`, {
        method: 'DELETE',
        token: tokens.adminA,
      });
      assert(delA.status === 200, `Expected 200 deleting own leave type, got ${delA.status}`);
      const listBAfterDel = await req(baseUrl, '/leave-types', { token: tokens.empB });
      assert(listBAfterDel.data.data.some((lt) => lt.code === 'spec'), 'Client B SPEC deleted when Client A deleted theirs!');
    });

    await test('Leave Balances endpoints reject cross-tenant access and query overrides', async () => {
      const balA = await req(baseUrl, '/leave-balances/my', { token: tokens.empA });
      assert(balA.status === 200, `EmpA leave balance failed: ${balA.status}`);

      const crossGet = await req(baseUrl, `/leave-balances/${empAId}`, { token: tokens.adminB });
      assert(crossGet.status === 403, `Expected 403 on cross-tenant getUserLeaveBalance, got ${crossGet.status}`);

      const crossPut = await req(baseUrl, `/leave-balances/${empAId}`, {
        method: 'PUT',
        token: tokens.adminB,
        body: { casual: { total: 50 } },
      });
      assert(crossPut.status === 403, `Expected 403 on cross-tenant updateUserLeaveBalance, got ${crossPut.status}`);

      const crossAdj = await req(baseUrl, `/leave-balances/${empAId}/adjust`, {
        method: 'PATCH',
        token: tokens.adminB,
        body: { leaveType: 'casual', adjustment: 5, reason: 'cross' },
      });
      assert(crossAdj.status === 403, `Expected 403 on cross-tenant adjustLeaveBalance, got ${crossAdj.status}`);

      const crossDel = await req(baseUrl, `/leave-balances/${empAId}`, {
        method: 'DELETE',
        token: tokens.adminB,
      });
      assert(crossDel.status === 403, `Expected 403 on cross-tenant deleteUserLeaveBalance, got ${crossDel.status}`);
    });

    await test('Leaves apply / list / approve / reject strictly isolated per company', async () => {
      const applyA = await req(baseUrl, '/leaves', {
        method: 'POST',
        token: tokens.empA,
        body: {
          leaveType: 'casual',
          startDate: new Date(Date.now() + 86400000 * 5).toISOString(),
          endDate: new Date(Date.now() + 86400000 * 5).toISOString(),
          reason: `Family event ${tag}`,
        },
      });
      assert(applyA.status === 201, `Apply leave failed: ${applyA.status} ${JSON.stringify(applyA.data)}`);
      const leaveAId = applyA.data.data._id;

      const listB = await req(baseUrl, '/leaves', { token: tokens.adminB });
      assert(listB.status === 200, `Get all leaves B failed: ${listB.status}`);
      const leavesB = listB.data?.data?.leaves || listB.data?.data || [];
      assert(Array.isArray(leavesB), `Unexpected leavesB shape: ${JSON.stringify(listB.data)}`);
      assert(!leavesB.some((l) => String(l._id) === String(leaveAId)), 'LEAK: Admin B saw Emp A leave!');

      const appB = await req(baseUrl, `/leaves/${leaveAId}/approve`, { method: 'PUT', token: tokens.adminB, body: {} });
      assert(appB.status === 403, `Expected 403 on cross-tenant approveLeave, got ${appB.status}`);

      const rejB = await req(baseUrl, `/leaves/${leaveAId}/reject`, { method: 'PUT', token: tokens.adminB, body: {} });
      assert(rejB.status === 403, `Expected 403 on cross-tenant rejectLeave, got ${rejB.status}`);
    });

    console.log('\n[3/7] Attendance Config, Rules, Departments, Designations, Employment Types & Users');
    await test('Attendance config & rules ignore non-super_admin companyId overrides and block cross-tenant user updates', async () => {
      const updCfgA = await req(baseUrl, '/attendance/config', {
        method: 'PUT',
        token: tokens.adminA,
        body: {
          companyId: companyBId.toString(),
          simpleCheckInOut: true,
          liveImage: true,
          location: false,
          locationMatching: false,
        },
      });
      assert(updCfgA.status === 200, `Attendance config update failed: ${updCfgA.status} ${JSON.stringify(updCfgA.data)}`);

      const compBAfter = await Company.findById(companyBId);
      assert(compBAfter.attendanceConfig?.liveImage !== true, 'LEAK: Admin A mutated Company B attendanceConfig!');

      const updRulesA = await req(baseUrl, '/attendance-rules', {
        method: 'PUT',
        token: tokens.adminA,
        body: { companyId: companyBId.toString(), requireSelfie: true },
      });
      assert(updRulesA.status === 200, `Attendance rule update failed: ${updRulesA.status}`);
      const ruleB = await AttendanceRule.findOne({ companyId: companyBId });
      assert(!ruleB, 'LEAK: Admin A created AttendanceRule inside Company B!');

      const crossHome = await req(baseUrl, `/attendance/home-location/${empAId}/approve`, {
        method: 'PUT',
        token: tokens.adminB,
        body: { approved: true },
      });
      assert(crossHome.status === 403, `Expected 403 on cross-tenant approveHomeLocation, got ${crossHome.status}`);

      const crossSched = await req(baseUrl, `/attendance/employee-schedule/${empAId}`, {
        method: 'PUT',
        token: tokens.adminB,
        body: { workMode: 'remote' },
      });
      assert(crossSched.status === 403, `Expected 403 on cross-tenant updateEmployeeSchedule, got ${crossSched.status}`);
    });

    let deptAId = null;
    let deptBId = null;
    let desigAId = null;
    let empTypeAId = null;
    await test('Departments, Designations, EmploymentTypes & Users are strictly isolated', async () => {
      const dA = await req(baseUrl, '/departments', {
        method: 'POST',
        token: tokens.adminA,
        body: { name: `DeptA ${tag}`, code: `DA${tag.slice(-4)}` },
      });
      assert(dA.status === 201, `DeptA failed: ${dA.status}`);
      deptAId = dA.data.data._id;

      const dB = await req(baseUrl, '/departments', {
        method: 'POST',
        token: tokens.adminB,
        body: { name: `DeptB ${tag}`, code: `DB${tag.slice(-4)}` },
      });
      assert(dB.status === 201, `DeptB failed: ${dB.status}`);
      deptBId = dB.data.data._id;

      const deptsB = await req(baseUrl, '/departments', { token: tokens.adminB });
      assert(!deptsB.data.data.some((d) => String(d._id) === String(deptAId)), 'LEAK: Admin B saw Dept A');

      const dgA = await req(baseUrl, '/designations', {
        method: 'POST',
        token: tokens.adminA,
        body: { title: `DesigA ${tag}` },
      });
      assert(dgA.status === 201, `DesigA failed: ${dgA.status}`);
      desigAId = dgA.data.data._id;
      const dgsB = await req(baseUrl, '/designations', { token: tokens.empB });
      assert(!dgsB.data.data.some((d) => String(d._id) === String(desigAId)), 'LEAK: Emp B saw Desig A');

      const etA = await req(baseUrl, '/employment-types', {
        method: 'POST',
        token: tokens.adminA,
        body: { title: `EmpTypeA ${tag}`, description: 'Test type' },
      });
      assert(etA.status === 201, `EmpTypeA failed: ${etA.status} ${JSON.stringify(etA.data)}`);
      empTypeAId = etA.data.data._id;
      const etsB = await req(baseUrl, '/employment-types', { token: tokens.empB });
      assert(!etsB.data.data.some((e) => String(e._id) === String(empTypeAId)), 'LEAK: Emp B saw EmpType A');

      const usersBRes = await req(baseUrl, '/users', { token: tokens.adminB });
      const usersBList = usersBRes.data?.data?.users || usersBRes.data?.data || [];
      assert(Array.isArray(usersBList), `Unexpected usersBList shape: ${JSON.stringify(usersBRes.data)}`);
      assert(!usersBList.some((u) => String(u._id) === String(empAId)), 'LEAK: Admin B saw Emp A in /users');

      const crossUserGet = await req(baseUrl, `/users/${empAId}`, { token: tokens.adminB });
      assert(crossUserGet.status === 403, `Expected 403 on cross-tenant getUserById, got ${crossUserGet.status}`);

      const crossDeptAssign = await req(baseUrl, '/users', {
        method: 'POST',
        token: tokens.adminA,
        body: {
          firstName: 'Cross',
          lastName: 'Ref',
          email: `crossref.${tag}@example.com`,
          password: 'Password@123',
          employeeId: `XREF-${tag}`,
          department: deptBId,
        },
      });
      assert(crossDeptAssign.status === 400 || crossDeptAssign.status === 403, `Expected 400/403 on cross-tenant department reference, got ${crossDeptAssign.status}`);
    });

    console.log('\n[4/7] Holidays, Announcements & Helpdesk');
    await test('Holidays, Announcements & Helpdesk tickets enforce tenant isolation', async () => {
      const holA = await req(baseUrl, '/holidays', {
        method: 'POST',
        token: tokens.adminA,
        body: { name: `HolidayA ${tag}`, date: '2027-01-26', type: 'national' },
      });
      assert(holA.status === 201, `HolidayA failed: ${holA.status} ${JSON.stringify(holA.data)}`);
      const holAId = holA.data.data._id;
      const holsB = await req(baseUrl, '/holidays', { token: tokens.empB });
      const holListB = holsB.data?.data?.holidays || holsB.data?.data || [];
      assert(!holListB.some((h) => String(h._id) === String(holAId)), 'LEAK: Emp B saw Holiday A');
      const delHolB = await req(baseUrl, `/holidays/${holAId}`, { method: 'DELETE', token: tokens.adminB });
      assert([403, 404].includes(delHolB.status), `Expected 403/404 on cross-tenant delete holiday, got ${delHolB.status}`);

      const annA = await req(baseUrl, '/announcements', {
        method: 'POST',
        token: tokens.adminA,
        body: { title: `AnnA ${tag}`, content: 'Private Alpha notice' },
      });
      assert(annA.status === 201, `AnnA failed: ${annA.status}`);
      const annAId = annA.data.data._id;
      const annsB = await req(baseUrl, '/announcements', { token: tokens.empB });
      const annListB = annsB.data?.data?.announcements || annsB.data?.data || [];
      assert(!annListB.some((a) => String(a._id) === String(annAId)), 'LEAK: Emp B saw Announcement A');
      const delAnnB = await req(baseUrl, `/announcements/${annAId}`, { method: 'DELETE', token: tokens.adminB });
      assert([403, 404].includes(delAnnB.status), `Expected 403/404 on cross-tenant delete announcement, got ${delAnnB.status}`);

      const tktA = await req(baseUrl, '/helpdesk/tickets', {
        method: 'POST',
        token: tokens.empA,
        body: {
          subject: `HelpA ${tag}`,
          description: 'Need payslip clarification from Company A HR',
          category: 'payroll',
          priority: 'medium',
        },
      });
      assert(tktA.status === 201, `TicketA failed: ${tktA.status} ${JSON.stringify(tktA.data)}`);
      const tktAId = tktA.data.data._id;

      const tktsB = await req(baseUrl, '/helpdesk/tickets', { token: tokens.adminB });
      const tktListB = tktsB.data?.data?.tickets || tktsB.data?.data || [];
      assert(!tktListB.some((t) => String(t._id) === String(tktAId)), 'LEAK: Admin B saw Ticket A');

      const getTktB = await req(baseUrl, `/helpdesk/tickets/${tktAId}`, { token: tokens.adminB });
      assert(getTktB.status === 403, `Expected 403 on cross-tenant getTicketById, got ${getTktB.status}`);

      const assignCross = await req(baseUrl, `/helpdesk/tickets/${tktAId}/assign`, {
        method: 'PATCH',
        token: tokens.adminA,
        body: { assignedTo: adminBId.toString() },
      });
      assert(assignCross.status === 400 || assignCross.status === 403, `Expected 400/403 assigning cross-tenant HR agent, got ${assignCross.status}`);
    });

    console.log('\n[5/7] Documents, Payroll, Role Permissions & Approvals');
    await test('Documents, Payroll, RolePermissions & Approvals reject cross-tenant access', async () => {
      const docA = await Document.create({
        user: empAId,
        companyId: companyAId,
        title: `DocA ${tag}`,
        category: 'personal',
        documentType: 'passport',
        fileUrl: '/uploads/test.pdf',
      });
      createdDocIds.push(docA._id);

      const docsB = await req(baseUrl, `/documents/user/${empAId}`, { token: tokens.adminB });
      assert(docsB.status === 403, `Expected 403 on cross-tenant getUserDocuments, got ${docsB.status}`);
      const verifyB = await req(baseUrl, `/documents/${docA._id}/verify`, {
        method: 'PATCH',
        token: tokens.adminB,
        body: { status: 'verified' },
      });
      assert(verifyB.status === 403, `Expected 403 on cross-tenant verifyDocument, got ${verifyB.status}`);

      const payA = await Payroll.create({
        userId: empAId,
        companyId: companyAId,
        month: 1,
        year: 2026,
        salary: { basic: 50000 },
      });
      createdPayrollIds.push(payA._id);

      const getPayB = await req(baseUrl, `/payroll/${payA._id}`, { token: tokens.adminB });
      assert(getPayB.status === 403, `Expected 403 on cross-tenant getPayslip, got ${getPayB.status}`);
      const pubPayB = await req(baseUrl, `/payroll/${payA._id}/publish`, { method: 'PATCH', token: tokens.adminB });
      assert(pubPayB.status === 403, `Expected 403 on cross-tenant publishPayslip, got ${pubPayB.status}`);

      const permB = await req(baseUrl, `/roles-permissions/users/${empAId}`, {
        method: 'PUT',
        token: tokens.adminB,
        body: { permissions: { manageEmployees: true } },
      });
      assert(permB.status === 403, `Expected 403 on cross-tenant updateUserPermissions, got ${permB.status}`);

      const appReqA = await ApprovalRequest.create({
        entityId: new mongoose.Types.ObjectId(),
        entityModel: 'Leave',
        requestType: 'leave',
        requester: empAId,
        companyId: companyAId,
        status: 'pending',
        currentStageOrder: 1,
        currentStageName: 'Review',
        stages: [
          {
            stageOrder: 1,
            stageName: 'Review',
            approverType: 'role',
            assignedRole: 'admin',
            action: 'pending',
          },
        ],
      });
      createdApprovalReqIds.push(appReqA._id);
      const decB = await req(baseUrl, `/approvals/${appReqA._id}/decision`, {
        method: 'POST',
        token: tokens.adminB,
        body: { decision: 'approved' },
      });
      assert(decB.status === 403 || decB.status === 404, `Expected 403/404 on cross-tenant approval decision, got ${decB.status}: ${JSON.stringify(decB.data)}`);
    });

    console.log('\n[6/7] Features & Government Policies');
    await test('Features & GovernmentPolicies block cross-tenant overrides & client catalog tampering', async () => {
      const togA = await req(baseUrl, '/features/attendance.regularization/toggle', {
        method: 'PATCH',
        token: tokens.adminA,
        body: { isEnabled: false, companyId: companyBId.toString() },
      });
      assert(togA.status === 200, `Expected 200 toggling own feature, got ${togA.status}: ${JSON.stringify(togA.data)}`);
      const featA = await CompanyFeature.findOne({ companyId: companyAId, featureKey: 'attendance.regularization' });
      const featB = await CompanyFeature.findOne({ companyId: companyBId, featureKey: 'attendance.regularization' });
      assert(featA && featA.isEnabled === false, 'Company A feature flag did not update');
      assert(!featB || featB.isEnabled !== false, 'LEAK: Admin A toggled Company B feature flag!');

      const clientCreateGov = await req(baseUrl, '/government-policies', {
        method: 'POST',
        token: tokens.adminA,
        body: {
          policyCode: `GOV_${tag}`.toUpperCase(),
          title: `Forbidden Gov ${tag}`,
          actName: 'Labor Code Act',
          category: 'labor_code',
          summary: 'Client cannot mutate global catalog',
        },
      });
      assert(clientCreateGov.status === 403, `Expected 403 when client Admin creates GovernmentPolicy, got ${clientCreateGov.status}`);

      const saCreateGov = await req(baseUrl, '/government-policies', {
        method: 'POST',
        token: tokens.superAdmin,
        body: {
          policyCode: `GOV_SA_${tag}`.toUpperCase(),
          title: `Global Gov ${tag}`,
          actName: 'Labor Code Act',
          category: 'labor_code',
          summary: 'Super admin global policy',
        },
      });
      assert(saCreateGov.status === 201, `Expected 201 for super_admin policy create, got ${saCreateGov.status}: ${JSON.stringify(saCreateGov.data)}`);
      if (saCreateGov.data?.data?._id) createdGovPolicyIds.push(saCreateGov.data.data._id);
    });

    console.log('\n[7/8] Company Onboarding Collision & Realtime SSE Tenant Isolation');
    await test('Creating a new company rejects duplicate adminEmail instead of hijacking existing tenant user', async () => {
      const dupCo = await req(baseUrl, '/companies', {
        method: 'POST',
        token: tokens.superAdmin,
        body: {
          name: `Hijack Corp ${tag}`,
          slug: `hijack-${tag}`,
          adminFirstName: 'Alice',
          adminLastName: 'Hijack',
          adminEmail: adminA.email,
          adminPassword: 'Password@123',
        },
      });
      assert(dupCo.status === 409, `Expected 409 conflict on existing adminEmail, got ${dupCo.status}`);
      const adminAAfter = await User.findById(adminAId);
      assert(String(adminAAfter.companyId) === String(companyAId), 'Admin A companyId was reassigned!');
    });

    await test('RealtimeHub emitToCompany delivers ONLY to matching tenant & super_admin, never another client', async () => {
      const receivedA = [];
      const receivedB = [];
      const receivedSA = [];
      const makeMockRes = (bucket) => ({
        write: (chunk) => bucket.push(chunk),
        on: () => {},
        end: () => {},
      });

      const idA = realtimeHub.addClient(companyAId.toString(), { id: empAId, role: 'employee', companyId: companyAId }, makeMockRes(receivedA));
      const idB = realtimeHub.addClient(companyBId.toString(), { id: empBId, role: 'employee', companyId: companyBId }, makeMockRes(receivedB));
      const idSA = realtimeHub.addClient(null, { id: superAdminId, role: 'super_admin', companyId: null }, makeMockRes(receivedSA));

      realtimeHub.broadcastToCompany(companyAId.toString(), 'leave_type:updated', { code: 'spec', tag });

      assert(receivedA.some((c) => c.includes('leave_type:updated') && c.includes(tag)), 'Client A did not receive its own event');
      assert(!receivedB.some((c) => c.includes(tag)), 'LEAK: Client B received Client A SSE event!');
      assert(receivedSA.some((c) => c.includes(tag)), 'Super Admin global room did not receive monitoring event');

      realtimeHub.removeClient(companyAId.toString(), idA);
      realtimeHub.removeClient(companyBId.toString(), idB);
      realtimeHub.removeClient(null, idSA);
    });

    console.log('\n[8/8] Claims, Loans, Regularization, Notifications, Audit Logs & Reports Isolation');
    await test('Loans, Allowances, OutDuty, Expenses & Regularizations enforce strict tenant isolation', async () => {
      const loanA = await Loan.create({
        user: empAId,
        companyId: companyAId,
        loanType: 'personal',
        amount: 10000,
        tenureMonths: 10,
        monthlyEmi: 1000,
        totalRepayment: 10000,
        reason: `LoanA ${tag}`,
      });
      const loansB = await req(baseUrl, '/loans', { token: tokens.adminB });
      const loansBList = loansB.data?.data?.loans || loansB.data?.data || [];
      assert(!loansBList.some((l) => String(l._id) === String(loanA._id)), 'LEAK: Admin B saw Loan A');
      const updLoanB = await req(baseUrl, `/loans/${loanA._id}/status`, { method: 'PATCH', token: tokens.adminB, body: { status: 'approved' } });
      assert(updLoanB.status === 403, `Expected 403 on cross-tenant loan update, got ${updLoanB.status}`);

      const allowA = await Allowance.create({
        user: empAId,
        companyId: companyAId,
        allowanceType: 'travel',
        amount: 500,
        expenseDate: new Date(),
        merchantName: `Taxi ${tag}`,
        description: 'Client visit',
      });
      const allowsB = await req(baseUrl, '/allowances', { token: tokens.adminB });
      const allowsBList = allowsB.data?.data?.allowances || allowsB.data?.data || [];
      assert(!allowsBList.some((a) => String(a._id) === String(allowA._id)), 'LEAK: Admin B saw Allowance A');
      const updAllowB = await req(baseUrl, `/allowances/${allowA._id}/status`, { method: 'PATCH', token: tokens.adminB, body: { status: 'approved' } });
      assert(updAllowB.status === 403, `Expected 403 on cross-tenant allowance update, got ${updAllowB.status}`);

      const odA = await OutDuty.create({
        user: empAId,
        companyId: companyAId,
        dutyType: 'client_visit',
        startDate: new Date(),
        endDate: new Date(),
        clientName: `ClientVisit ${tag}`,
        location: 'Mumbai',
        purpose: 'Demo',
      });
      const odsB = await req(baseUrl, '/out-duty', { token: tokens.adminB });
      const odsBList = odsB.data?.data?.outDuties || odsB.data?.data || [];
      assert(!odsBList.some((o) => String(o._id) === String(odA._id)), 'LEAK: Admin B saw OutDuty A');
      const updOdB = await req(baseUrl, `/out-duty/${odA._id}/status`, { method: 'PATCH', token: tokens.adminB, body: { status: 'approved' } });
      assert(updOdB.status === 403, `Expected 403 on cross-tenant out-duty update, got ${updOdB.status}`);

      const expA = await Expense.create({
        user: empAId,
        companyId: companyAId,
        title: `ExpA ${tag}`,
        category: 'travel',
        amount: 250,
        expenseDate: new Date(),
        description: 'Cab fare',
      });
      const expsB = await req(baseUrl, '/expenses', { token: tokens.adminB });
      const expsBList = expsB.data?.data?.expenses || expsB.data?.data || [];
      assert(!expsBList.some((e) => String(e._id) === String(expA._id)), 'LEAK: Admin B saw Expense A');
      const updExpB = await req(baseUrl, `/expenses/${expA._id}/status`, { method: 'PATCH', token: tokens.adminB, body: { status: 'approved' } });
      assert(updExpB.status === 403, `Expected 403 on cross-tenant expense update, got ${updExpB.status}`);

      const regA = await AttendanceRegularization.create({
        user: empAId,
        companyId: companyAId,
        date: new Date(),
        reason: `Biometric miss ${tag}`,
      });
      const regsB = await req(baseUrl, '/regularization', { token: tokens.adminB });
      const regsBList = regsB.data?.data?.regularizations || regsB.data?.data || [];
      assert(!regsBList.some((r) => String(r._id) === String(regA._id)), 'LEAK: Admin B saw Regularization A');
      const updRegB = await req(baseUrl, `/regularization/${regA._id}/status`, { method: 'PATCH', token: tokens.adminB, body: { status: 'approved' } });
      assert(updRegB.status === 403, `Expected 403 on cross-tenant regularization update, got ${updRegB.status}`);
    });

    await test('Notifications sent-history, AuditLogs & Report Analytics stay scoped to caller companyId', async () => {
      await Notification.create({
        recipient: empAId,
        sender: adminAId,
        companyId: companyAId,
        title: `NotifA ${tag}`,
        message: 'Company A private notification',
        type: 'announcement',
      });
      const histB = await req(baseUrl, `/notifications/sent-history?companyId=${companyAId}`, { token: tokens.adminB });
      assert(histB.status === 200, `Notification history B failed: ${histB.status}`);
      const histBList = histB.data?.data?.notifications || histB.data?.data || [];
      assert(!histBList.some((n) => n.title === `NotifA ${tag}`), 'LEAK: Admin B saw Company A notification history');

      await AuditLog.create({
        actor: adminAId,
        companyId: companyAId,
        action: 'CREATE',
        module: 'LeaveType',
        description: `AuditA ${tag}`,
      });
      const logsB = await req(baseUrl, `/audit-logs?companyId=${companyAId}`, { token: tokens.adminB });
      assert(logsB.status === 200, `AuditLogs B failed: ${logsB.status}`);
      const logsBList = logsB.data?.data?.logs || logsB.data?.data || [];
      assert(!logsBList.some((l) => l.description === `AuditA ${tag}`), 'LEAK: Admin B saw Company A audit log');

      const repB = await req(baseUrl, `/reports/analytics?companyId=${companyAId}`, { token: tokens.adminB });
      assert(repB.status === 200, `Report B failed: ${repB.status}`);
    });
  } finally {
    // Cleanup ONLY test records created by this suite
    const testCompanyIds = [companyAId, companyBId];
    const testUserIds = [superAdminId, adminAId, empAId, adminBId, empBId, inactiveUserId];
    await Promise.all([
      LeaveType.deleteMany({ companyId: { $in: testCompanyIds } }),
      LeaveBalance.deleteMany({ companyId: { $in: testCompanyIds } }),
      LeavePolicy.deleteMany({ companyId: { $in: testCompanyIds } }),
      Leave.deleteMany({ companyId: { $in: testCompanyIds } }),
      AttendanceRule.deleteMany({ companyId: { $in: testCompanyIds } }),
      Attendance.deleteMany({ companyId: { $in: testCompanyIds } }),
      Department.deleteMany({ companyId: { $in: testCompanyIds } }),
      Designation.deleteMany({ companyId: { $in: testCompanyIds } }),
      EmploymentType.deleteMany({ companyId: { $in: testCompanyIds } }),
      Holiday.deleteMany({ companyId: { $in: testCompanyIds } }),
      Announcement.deleteMany({ companyId: { $in: testCompanyIds } }),
      HelpdeskTicket.deleteMany({ companyId: { $in: testCompanyIds } }),
      CompanyFeature.deleteMany({ companyId: { $in: testCompanyIds } }),
      Notification.deleteMany({ companyId: { $in: testCompanyIds } }),
      AuditLog.deleteMany({ companyId: { $in: testCompanyIds } }),
      Expense.deleteMany({ companyId: { $in: testCompanyIds } }),
      Loan.deleteMany({ companyId: { $in: testCompanyIds } }),
      Allowance.deleteMany({ companyId: { $in: testCompanyIds } }),
      OutDuty.deleteMany({ companyId: { $in: testCompanyIds } }),
      AttendanceRegularization.deleteMany({ companyId: { $in: testCompanyIds } }),
      ApprovalWorkflow.deleteMany({ companyId: { $in: testCompanyIds } }),
      ApprovalRequest.deleteMany({ _id: { $in: createdApprovalReqIds } }),
      Document.deleteMany({ _id: { $in: createdDocIds } }),
      Payroll.deleteMany({ _id: { $in: createdPayrollIds } }),
      GovernmentPolicy.deleteMany({ _id: { $in: createdGovPolicyIds } }),
      User.deleteMany({ $or: [{ _id: { $in: testUserIds } }, { companyId: { $in: testCompanyIds } }] }),
      Company.deleteMany({ _id: { $in: testCompanyIds } }),
    ]);
    await new Promise((resolve) => server.close(resolve));
    await mongoose.connection.close();
  }

  console.log('\n======================================================================');
  console.log(`SUMMARY: ${passed} passed, ${failed} failed`);
  if (failures.length > 0) {
    console.log('FAILURES:', failures);
  }
  console.log('======================================================================');
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error('Fatal suite error:', err);
  process.exit(1);
});
