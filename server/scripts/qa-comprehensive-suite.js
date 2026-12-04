/**
 * Comprehensive Senior QA Automated Test Suite for HRMS
 * Covers: Auth, RBAC, Multi-tenancy, Attendance, Leaves, Approvals, Users, Departments,
 *         Payroll, Notifications, Loans, OutDuty, Allowances, Documents, Helpdesk, Reports.
 */

const BASE_URL = process.env.BASE_URL || 'http://localhost:5002/api/v1';

let passed = 0;
let failed = 0;
const failures = [];

async function test(name, fn) {
  process.stdout.write(`  ⏳ ${name}... `);
  try {
    await fn();
    console.log(`\x1b[32mPASSED\x1b[0m`);
    passed++;
  } catch (err) {
    console.log(`\x1b[31mFAILED\x1b[0m`);
    console.log(`     \x1b[31mError: ${err.message}\x1b[0m`);
    failed++;
    failures.push({ name, error: err.message });
  }
}

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

async function request(path, options = {}) {
  const url = path.startsWith('http') ? path : `${BASE_URL}${path}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };
  const body = options.body ? (typeof options.body === 'string' ? options.body : JSON.stringify(options.body)) : undefined;

  const res = await fetch(url, {
    method: options.method || 'GET',
    headers,
    body,
  });

  let json = null;
  const text = await res.text();
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }

  return { status: res.status, ok: res.ok, data: json };
}

async function run() {
  console.log('\n===============================================================');
  console.log('       HRMS COMPREHENSIVE SENIOR QA AUTOMATED TEST SUITE        ');
  console.log('===============================================================\n');

  // Shared state across tests
  let superAdminToken = '';
  let adminToken = '';
  let hrToken = '';
  let managerToken = '';
  let employeeToken = '';

  let companyId = '';
  let deptId = '';
  let employeeId = '';
  let createdUserId = '';
  let createdLeaveId = '';
  let createdTicketId = '';
  let createdAllowanceId = '';

  // -------------------------------------------------------------
  // SUITE 1: System Health & Base Routes
  // -------------------------------------------------------------
  console.log('\n[SUITE 1] System Health & Base Configuration');
  await test('Server health check returns 200 OK', async () => {
    const res = await request('http://localhost:5002/api/health');
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.status === 'ok', 'Status was not ok');
  });

  await test('Unknown API route returns 404 with structured JSON', async () => {
    const res = await request('/non-existent-endpoint-xyz');
    assert(res.status === 404, `Expected 404, got ${res.status}`);
    assert(res.data?.success === false, 'Expected success: false');
  });

  // -------------------------------------------------------------
  // SUITE 2: Authentication & Identity Management
  // -------------------------------------------------------------
  console.log('\n[SUITE 2] Authentication & Identity Management');
  await test('Login with missing credentials returns 400', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: {},
    });
    assert(res.status === 400, `Expected 400, got ${res.status}`);
  });

  await test('Login with incorrect password returns 401', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@akshay.com', password: 'wrongpassword' },
    });
    assert(res.status === 401, `Expected 401, got ${res.status}`);
  });

  await test('SuperAdmin login succeeds (superadmin@akshay.com)', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'superadmin@akshay.com', password: '123456' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.data?.accessToken, 'Access token missing');
    assert(res.data?.data?.user?.role === 'super_admin', 'Role was not super_admin');
    superAdminToken = res.data.data.accessToken;
  });

  await test('Admin login succeeds (admin@akshay.com)', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'admin@akshay.com', password: '123456' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.data?.accessToken, 'Access token missing');
    assert(res.data?.data?.user?.role === 'admin', 'Role was not admin');
    adminToken = res.data.data.accessToken;
    companyId = res.data.data.user.companyId;
  });

  await test('HR login succeeds (hr@akshay.com)', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'hr@akshay.com', password: '123456' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.data?.user?.role === 'hr', 'Role was not hr');
    hrToken = res.data.data.accessToken;
  });

  await test('Manager login succeeds (user.manager@akshay.com)', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'user.manager@akshay.com', password: '123456' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    managerToken = res.data.data.accessToken;
  });

  await test('Employee login succeeds (user@akshay.com)', async () => {
    const res = await request('/auth/login', {
      method: 'POST',
      body: { email: 'user@akshay.com', password: '123456' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.data?.user?.email === 'user@akshay.com', 'Email mismatch');
    employeeToken = res.data.data.accessToken;
    employeeId = res.data.data.user._id;
  });

  await test('Get authenticated user profile (GET /auth/me)', async () => {
    const res = await request('/auth/me', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const myId = res.data?.data?._id || res.data?.data?.user?._id;
    assert(myId === employeeId, 'User ID mismatch');
  });

  // -------------------------------------------------------------
  // SUITE 3: RBAC & Security Boundaries
  // -------------------------------------------------------------
  console.log('\n[SUITE 3] RBAC & Authorization Boundaries');
  await test('Unauthorized request without token returns 401', async () => {
    const res = await request('/users');
    assert(res.status === 401, `Expected 401, got ${res.status}`);
  });

  await test('Employee accessing SuperAdmin routes returns 403 Forbidden', async () => {
    const res = await request('/superadmin/stats', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 403, `Expected 403, got ${res.status}`);
  });

  await test('Employee accessing Admin company settings returns 403 Forbidden', async () => {
    const res = await request(`/companies/${companyId}`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: { name: 'Hacked Name' },
    });
    assert(res.status === 403, `Expected 403, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 4: Departments & Designations
  // -------------------------------------------------------------
  console.log('\n[SUITE 4] Departments & Designations');
  await test('Get departments list', async () => {
    const res = await request('/departments', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const list = res.data?.data?.data || res.data?.data || [];
    assert(Array.isArray(list) && list.length > 0, 'Departments list empty');
    deptId = list[0]._id;
  });

  await test('Get designations list', async () => {
    const res = await request('/designations', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 5: Employee / User Management
  // -------------------------------------------------------------
  console.log('\n[SUITE 5] User & Employee Management');
  await test('Admin retrieves user list', async () => {
    const res = await request('/users?limit=50', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const users = res.data?.data?.users || res.data?.data || [];
    assert(Array.isArray(users) && users.length > 0, 'Users list empty');
  });

  await test('Admin creates new employee', async () => {
    const testEmail = `qa.emp.${Date.now()}@akshay.com`;
    const res = await request('/users', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        employeeId: `EMP-${Date.now().toString().slice(-4)}`,
        firstName: 'QA',
        lastName: 'AutomatedTester',
        email: testEmail,
        password: 'Password@123',
        role: 'employee',
        department: deptId,
        designation: 'QA Automation Engineer',
        employmentType: 'Full Time',
        dateOfJoining: '2026-01-01',
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    createdUserId = res.data?.data?._id || res.data?.data?.user?._id;
    assert(createdUserId, 'Created user ID missing');
  });

  await test('Admin retrieves created employee details', async () => {
    assert(createdUserId, 'No created user ID');
    const res = await request(`/users/${createdUserId}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.data?.firstName === 'QA', 'User firstName mismatch');
  });

  // -------------------------------------------------------------
  // SUITE 6: Attendance Module
  // -------------------------------------------------------------
  console.log('\n[SUITE 6] Attendance & Clock In/Out Module');
  await test('Employee gets today attendance status', async () => {
    const res = await request('/attendance/today', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Employee checks in', async () => {
    const res = await request('/attendance/check-in', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        workMode: 'office',
        location: { latitude: 12.9716, longitude: 77.5946 },
      },
    });
    // Can be 200/201 or 400 if already checked in today
    assert(res.status === 200 || res.status === 201 || res.status === 400, `Unexpected status ${res.status}`);
  });

  await test('Employee checks out', async () => {
    const res = await request('/attendance/check-out', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        workMode: 'office',
        location: { latitude: 12.9716, longitude: 77.5946 },
      },
    });
    // Can be 200 or 400 if already checked out or not checked in
    assert(res.status === 200 || res.status === 400, `Unexpected status ${res.status}`);
  });

  await test('Employee retrieves my attendance records', async () => {
    const res = await request('/attendance/my', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Admin retrieves full company attendance logs', async () => {
    const res = await request('/attendance/all', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Get company attendance rules', async () => {
    const res = await request('/attendance-rules', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 7: Leave Management & 2-Tier Approvals
  // -------------------------------------------------------------
  console.log('\n[SUITE 7] Leave Management & 2-Tier Approval Workflow');
  await test('Employee retrieves leave balances', async () => {
    const res = await request('/leaves/balance', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Employee submits new leave application', async () => {
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 14);
    const startDate = futureDate.toISOString().split('T')[0];
    futureDate.setDate(futureDate.getDate() + 1);
    const endDate = futureDate.toISOString().split('T')[0];

    const res = await request('/leaves', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        leaveType: 'casual',
        startDate,
        endDate,
        reason: 'Automated QA End-to-End Test Leave Application',
        totalDays: 2,
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    createdLeaveId = res.data?.data?._id;
    assert(createdLeaveId, 'Created leave ID is missing');
  });

  await test('Employee retrieves my leaves list', async () => {
    const res = await request('/leaves/my', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const leaves = res.data?.data?.leaves || res.data?.data || [];
    assert(Array.isArray(leaves), 'Leaves should be an array');
  });

  await test('Stage 1: Reporting Manager approves leave application', async () => {
    assert(createdLeaveId, 'No leave ID to approve');
    const res = await request(`/leaves/${createdLeaveId}/approve`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${managerToken}` },
      body: { adminRemarks: 'Stage 1 Approved by Manager' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Stage 2: HR grants final approval to leave application', async () => {
    assert(createdLeaveId, 'No leave ID to approve');
    const res = await request(`/leaves/${createdLeaveId}/approve`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${hrToken}` },
      body: { adminRemarks: 'Stage 2 Final Sign-Off by HR' },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 8: Push Notifications & Broadcast Center
  // -------------------------------------------------------------
  console.log('\n[SUITE 8] Push Notifications & Broadcast Center');
  await test('Admin pushes broadcast to ALL employees', async () => {
    const res = await request('/notifications/push', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: 'QA All Hands Broadcast',
        message: 'This is an automated test broadcast to all employees.',
        target: 'all',
        priority: 'high',
      },
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(res.data?.data?.count > 0, 'Recipient count should be > 0');
  });

  await test('HR pushes broadcast to a specific department', async () => {
    const res = await request('/notifications/push', {
      method: 'POST',
      headers: { Authorization: `Bearer ${hrToken}` },
      body: {
        title: 'QA Department Alert',
        message: 'Departmental operational notice.',
        target: 'department',
        departmentId: deptId,
        priority: 'medium',
      },
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
  });

  await test('Admin pushes notification to a specific employee', async () => {
    const res = await request('/notifications/push', {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: {
        title: 'QA Individual Message',
        message: 'Personal notice delivered to specific employee.',
        target: 'individual',
        recipientId: employeeId,
        priority: 'urgent',
      },
    });
    assert(res.status === 201, `Expected 201, got ${res.status}`);
    assert(res.data?.data?.count === 1, 'Recipient count should be 1');
  });

  await test('Employee receives pushed notifications', async () => {
    const res = await request('/notifications?limit=20', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const notifs = res.data?.data?.notifications || res.data?.data || [];
    assert(Array.isArray(notifs) && notifs.length > 0, 'Employee should have notifications');
  });

  await test('Employee marks all notifications as read', async () => {
    const res = await request('/notifications/mark-all-read', {
      method: 'PUT',
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Admin checks sent broadcast history & read metrics', async () => {
    const res = await request('/notifications/sent-history', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const history = res.data?.data || [];
    assert(Array.isArray(history) && history.length > 0, 'History should contain sent broadcasts');
  });

  // -------------------------------------------------------------
  // SUITE 9: Payroll & Compensation
  // -------------------------------------------------------------
  console.log('\n[SUITE 9] Payroll & Salary Management');
  await test('Employee fetches my payslips', async () => {
    const res = await request('/payroll/my', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  await test('Admin retrieves company payroll records', async () => {
    const res = await request('/payroll', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 10: Loans, Out-Duty, Allowances & Expenses
  // -------------------------------------------------------------
  console.log('\n[SUITE 10] Loans, Out-Duty, Allowances & Expenses');
  await test('Employee applies for an allowance claim', async () => {
    const res = await request('/allowances', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        category: 'travel_conveyance',
        amount: 1450,
        expenseDate: new Date().toISOString().split('T')[0],
        merchantName: 'Metro Transit Taxi Corp',
        invoiceNumber: `INV-${Date.now()}`,
        description: 'Client on-site travel reimbursement',
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    createdAllowanceId = res.data?.data?._id;
  });

  await test('Employee gets my allowance claims and quota balance', async () => {
    const res = await request('/allowances/my', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(res.data?.data?.summary, 'Allowance quota summary missing');
    assert(typeof res.data.data.summary.totalQuota === 'number', 'totalQuota should be number');
  });

  await test('Employee applies for Out-Duty request', async () => {
    const today = new Date().toISOString().split('T')[0];
    const res = await request('/out-duty', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        clientName: 'Metro Architecture Corp',
        startDate: today,
        endDate: today,
        location: 'Indiranagar Client Office',
        purpose: 'Architecture sync and requirement gathering',
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
  });

  await test('Employee applies for salary advance / loan', async () => {
    const res = await request('/loans', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        amount: 25000,
        tenureMonths: 6,
        reason: 'Home relocation deposit and advance rent',
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 11: Document Vault
  // -------------------------------------------------------------
  console.log('\n[SUITE 11] Employee Document Vault');
  await test('Employee uploads a document', async () => {
    const res = await request('/documents', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        title: 'Government Identity Proof PAN.pdf',
        category: 'personal',
        fileType: 'pdf',
        fileSize: '1.4 MB',
        fileUrl: 'https://example.com/docs/pan.pdf',
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
  });

  await test('Employee fetches my documents', async () => {
    const res = await request('/documents/my', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 12: HR Helpdesk & Ticketing
  // -------------------------------------------------------------
  console.log('\n[SUITE 12] HR Helpdesk & Ticketing');
  await test('Employee creates a helpdesk query ticket', async () => {
    const res = await request('/helpdesk', {
      method: 'POST',
      headers: { Authorization: `Bearer ${employeeToken}` },
      body: {
        subject: 'Query regarding EPF contribution deduction',
        category: 'payroll',
        priority: 'medium',
        description: 'Please clarify the PF statutory deductions on this month payslip.',
      },
    });
    assert(res.status === 201 || res.status === 200, `Expected 201/200, got ${res.status}`);
    createdTicketId = res.data?.data?._id;
  });

  await test('Employee retrieves my helpdesk tickets', async () => {
    const res = await request('/helpdesk/my', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // SUITE 13: Government Policies & Compliance
  // -------------------------------------------------------------
  console.log('\n[SUITE 13] Statutory Policies & Labour Compliance');
  await test('Get government compliance policies', async () => {
    const res = await request('/government-policies', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    const policies = res.data?.data || [];
    assert(Array.isArray(policies), 'Policies must be an array');
  });

  // -------------------------------------------------------------
  // SUITE 14: Analytics & Dashboards
  // -------------------------------------------------------------
  console.log('\n[SUITE 14] Dashboards & Analytics');
  await test('Admin dashboard summary returns live metrics', async () => {
    const res = await request('/dashboard/admin', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
    assert(typeof res.data?.data?.totalEmployees === 'number', 'totalEmployees should be number');
  });

  await test('Employee dashboard returns dynamic overview', async () => {
    const res = await request('/dashboard/employee', {
      headers: { Authorization: `Bearer ${employeeToken}` },
    });
    assert(res.status === 200, `Expected 200, got ${res.status}`);
  });

  // -------------------------------------------------------------
  // FINAL SCORECARD
  // -------------------------------------------------------------
  console.log('\n===============================================================');
  console.log(`TOTAL TESTS: ${passed + failed}`);
  console.log(`PASSED:      \x1b[32m${passed}\x1b[0m`);
  console.log(`FAILED:      \x1b[31m${failed}\x1b[0m`);
  console.log(`SUCCESS RATE: ${Math.round((passed / (passed + failed)) * 100)}%`);
  console.log('===============================================================\n');

  if (failures.length > 0) {
    console.log('FAILURES SUMMARY:');
    failures.forEach((f, idx) => {
      console.log(` ${idx + 1}. [${f.name}] -> ${f.error}`);
    });
    process.exit(1);
  } else {
    console.log('🎉 ALL TEST SUITES PASSED FLAWLESSLY WITH ZERO FAILURES!\n');
    process.exit(0);
  }
}

run().catch((err) => {
  console.error('Test Runner Fatal Error:', err);
  process.exit(1);
});
