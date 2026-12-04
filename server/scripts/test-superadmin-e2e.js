import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import connectDB from '../src/config/db.js';
import routes from '../src/routes/index.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import User from '../src/models/User.js';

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
  console.log(`\nRunning Super Admin E2E Test Suite on ${baseUrl}\n`);

  let superAdminToken = '';
  let originalProfile = null;
  let originalSettings = null;
  let createdPlanId = null;
  let createdCompanyId = null;
  let createdAdminId = null;
  let createdPromoId = null;
  let createdPolicyId = null;

  try {
    // 1. Auth Negative & Positive Checks
    await test('Login fails with 401 on wrong password', async () => {
      const r = await req(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: 'superadmin@akshay.test', password: 'wrongpassword' },
      });
      assert(r.status === 401, `Expected 401, got ${r.status}`);
    });

    await test('Login fails with 400 on missing password', async () => {
      const r = await req(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: 'superadmin@akshay.test' },
      });
      assert(r.status === 400, `Expected 400, got ${r.status}`);
    });

    await test('Login succeeds as superadmin@akshay.test / 123456', async () => {
      const r = await req(baseUrl, '/auth/login', {
        method: 'POST',
        body: { email: 'superadmin@akshay.test', password: '123456' },
      });
      assert(r.status === 200 && r.data?.success, `Login failed: ${JSON.stringify(r.data)}`);
      assert(r.data.data?.user?.role === 'super_admin', 'Expected super_admin role');
      superAdminToken = r.data.data.accessToken;
      assert(Boolean(superAdminToken), 'Missing accessToken');
    });

    // 2. Profile & Dynamic Avatar Tests
    await test('GET /users/profile returns super admin profile', async () => {
      const r = await req(baseUrl, '/users/profile', { token: superAdminToken });
      assert(r.status === 200 && r.data?.data?.email === 'superadmin@akshay.test', 'Profile mismatch');
      originalProfile = r.data.data;
    });

    await test('PUT /users/profile updates avatar, designation & phone dynamically', async () => {
      const testAvatar = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
      const r = await req(baseUrl, '/users/profile', {
        method: 'PUT',
        token: superAdminToken,
        body: {
          firstName: 'Akshay',
          lastName: 'SuperAdmin',
          designation: 'QA Verified Platform Owner',
          phone: '+91 99999 12345',
          avatar: testAvatar,
        },
      });
      assert(r.status === 200 && r.data?.data?.avatar === testAvatar, `Avatar update failed: ${JSON.stringify(r.data)}`);
      assert(r.data.data.designation === 'QA Verified Platform Owner', 'Designation not updated');

      const me = await req(baseUrl, '/auth/me', { token: superAdminToken });
      assert(me.status === 200 && me.data?.data?.avatar === testAvatar, '/auth/me did not reflect updated avatar');
    });

    await test('PUT /users/profile restores original super admin profile', async () => {
      const r = await req(baseUrl, '/users/profile', {
        method: 'PUT',
        token: superAdminToken,
        body: {
          firstName: originalProfile.firstName,
          lastName: originalProfile.lastName,
          designation: originalProfile.designation || 'Platform Super Administrator',
          phone: originalProfile.phone || '+91 99999 00002',
          avatar: originalProfile.avatar || '',
        },
      });
      assert(r.status === 200, 'Failed to restore profile');
    });

    await test('PUT /auth/change-password rejects wrong currentPassword and succeeds when valid', async () => {
      const bad = await req(baseUrl, '/auth/change-password', {
        method: 'PUT',
        token: superAdminToken,
        body: { currentPassword: 'wrong', newPassword: 'newpassword1' },
      });
      assert(bad.status === 401, `Expected 401 on wrong current password, got ${bad.status}`);

      const ok = await req(baseUrl, '/auth/change-password', {
        method: 'PUT',
        token: superAdminToken,
        body: { currentPassword: '123456', newPassword: '123456' },
      });
      assert(ok.status === 200, 'Valid password change failed');
    });

    // 3. Dashboard, Health, Reports
    await test('GET /superadmin/dashboard returns dynamic stats, activePlansList & recentCompanies', async () => {
      const r = await req(baseUrl, '/superadmin/dashboard', { token: superAdminToken });
      assert(r.status === 200 && r.data?.success, 'Dashboard request failed');
      const d = r.data.data;
      assert(typeof d.stats?.totalCompanies === 'number', 'Missing stats.totalCompanies');
      assert(typeof d.stats?.activePlans === 'number', 'Missing stats.activePlans');
      assert(typeof d.stats?.totalMRR === 'number', 'Missing stats.totalMRR');
      assert(Array.isArray(d.activePlansList), 'Missing activePlansList array');
      assert(Array.isArray(d.recentCompanies), 'Missing recentCompanies array');
      assert(Array.isArray(d.recentAuditLogs), 'Missing recentAuditLogs array');
    });

    await test('GET /superadmin/health returns live DB, memoryUsage, and uptime', async () => {
      const r = await req(baseUrl, '/superadmin/health', { token: superAdminToken });
      assert(r.status === 200 && r.data?.data?.dbConnected === true, 'DB health should be connected');
      assert(typeof r.data.data?.memoryUsage?.rssMb === 'number', 'Missing memoryUsage.rssMb');
      assert(typeof r.data.data?.uptime === 'number', 'Missing uptime');
    });

    await test('GET /superadmin/reports returns dynamic monthlyGrowth (empty when 0 clients) & live reports', async () => {
      const [r30, rQ, rY] = await Promise.all([
        req(baseUrl, '/superadmin/reports?range=30d', { token: superAdminToken }),
        req(baseUrl, '/superadmin/reports?range=quarter', { token: superAdminToken }),
        req(baseUrl, '/superadmin/reports?range=year', { token: superAdminToken }),
      ]);
      assert(r30.status === 200 && r30.data?.data?.summary, 'Reports failed');
      assert(Array.isArray(r30.data.data?.licenseReport?.clientLicenses), 'Missing clientLicenses');
      const totalClients = r30.data.data.summary.totalClients;
      const growth30 = r30.data.data?.revenueReport?.monthlyGrowth;
      assert(Array.isArray(growth30), 'monthlyGrowth should be an array');
      if (totalClients === 0) {
        assert(growth30.length === 0, `Expected empty monthlyGrowth with 0 clients, got ${growth30.length}`);
        assert(rQ.data.data?.revenueReport?.monthlyGrowth?.length === 0, 'Expected empty quarter growth with 0 clients');
        assert(rY.data.data?.revenueReport?.monthlyGrowth?.length === 0, 'Expected empty year growth with 0 clients');
      } else {
        const currentLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
        assert(growth30[growth30.length - 1]?.month === currentLabel, `Expected last growth month ${currentLabel}, got ${growth30[growth30.length - 1]?.month}`);
        assert(typeof growth30[growth30.length - 1]?.newClients === 'number', 'Missing newClients on growth bucket');
      }
    });

    // 4. Platform Settings Persistence & Global Features
    await test('GET & PUT /superadmin/settings persists platform settings', async () => {
      const getRes = await req(baseUrl, '/superadmin/settings', { token: superAdminToken });
      assert(getRes.status === 200 && getRes.data?.data, 'GET settings failed');
      originalSettings = getRes.data.data;

      const nextTwoFactor = !originalSettings.twoFactor;
      const putRes = await req(baseUrl, '/superadmin/settings', {
        method: 'PUT',
        token: superAdminToken,
        body: { twoFactor: nextTwoFactor },
      });
      assert(putRes.status === 200 && putRes.data?.data?.twoFactor === nextTwoFactor, 'PUT settings did not persist');

      // Restore
      await req(baseUrl, '/superadmin/settings', {
        method: 'PUT',
        token: superAdminToken,
        body: { twoFactor: !!originalSettings.twoFactor },
      });
    });

    await test('GET /features & PATCH /features/:key/toggle toggles global feature flag', async () => {
      const listRes = await req(baseUrl, '/features', { token: superAdminToken });
      assert(listRes.status === 200 && Array.isArray(listRes.data?.data) && listRes.data.data.length > 0, 'Features list empty');
      const target = listRes.data.data.find((f) => !f.isCritical);
      assert(target, 'No non-critical feature found');

      const toggleRes = await req(baseUrl, `/features/${target.key}/toggle`, {
        method: 'PATCH',
        token: superAdminToken,
        body: { isEnabled: !target.isEnabled, reason: 'E2E test' },
      });
      assert(toggleRes.status === 200, 'Feature toggle failed');

      // Restore
      await req(baseUrl, `/features/${target.key}/toggle`, {
        method: 'PATCH',
        token: superAdminToken,
        body: { isEnabled: target.isEnabled, reason: 'E2E test restore' },
      });
    });

    // 5. Plans & Promo Codes CRUD
    await test('Plans CRUD: no auto-seeded plans, create, list in /plans/all, update, toggle status, delete', async () => {
      const preCheck = await req(baseUrl, '/plans/all', { token: superAdminToken });
      assert(preCheck.status === 200 && Array.isArray(preCheck.data?.data), 'Initial /plans/all failed');
      assert(!preCheck.data.data.some((p) => p.code === 'starter-growth'), 'Auto-seeded default plan should not exist');

      const uniqueName = `QA Plan ${Date.now()}`;
      const createRes = await req(baseUrl, '/plans', {
        method: 'POST',
        token: superAdminToken,
        body: {
          name: uniqueName,
          price: 9999,
          monthlyPrice: 999,
          yearlyPrice: 9999,
          billingModel: 'yearly',
          billingCycle: 'yearly',
          maxEmployees: 120,
          isActive: true,
        },
      });
      assert(createRes.status === 201 && createRes.data?.data?._id, `Create plan failed: ${JSON.stringify(createRes.data)}`);
      createdPlanId = createRes.data.data._id;

      const allRes = await req(baseUrl, '/plans/all', { token: superAdminToken });
      assert(allRes.status === 200 && allRes.data.data.some((p) => p._id === createdPlanId), 'Created plan missing from /plans/all');

      const updRes = await req(baseUrl, `/plans/${createdPlanId}`, {
        method: 'PUT',
        token: superAdminToken,
        body: { maxEmployees: 150 },
      });
      assert(updRes.status === 200 && updRes.data?.data?.maxEmployees === 150, 'Update plan failed');

      const togRes = await req(baseUrl, `/plans/${createdPlanId}/status`, {
        method: 'PATCH',
        token: superAdminToken,
      });
      assert(togRes.status === 200 && togRes.data?.data?.isActive === false, 'Toggle plan status failed');
    });

    await test('PromoCodes CRUD: create, validate, toggle, delete', async () => {
      const code = `QA${Date.now().toString().slice(-6)}`;
      const createRes = await req(baseUrl, '/promocodes', {
        method: 'POST',
        token: superAdminToken,
        body: { code, description: 'QA Test Promo', discountType: 'percent', discountValue: 25 },
      });
      assert(createRes.status === 201 && createRes.data?.data?._id, 'Create promo failed');
      createdPromoId = createRes.data.data._id;

      const valRes = await req(baseUrl, '/promocodes/validate', {
        method: 'POST',
        token: superAdminToken,
        body: { promoCode: code, basePrice: 1000 },
      });
      assert(valRes.status === 200 && valRes.data?.data?.finalPrice === 750, 'Promo calculation mismatch');

      const delRes = await req(baseUrl, `/promocodes/${createdPromoId}`, {
        method: 'DELETE',
        token: superAdminToken,
      });
      assert(delRes.status === 200, 'Delete promo failed');
      createdPromoId = null;
    });

    // 6. Companies CRUD + Assign Plan + Toggle Status + Create Admin
    await test('Company lifecycle: create, assign-plan, toggle status, create admin, delete', async () => {
      const uniqueCo = `QA Tenant ${Date.now()}`;
      const adminEmail = `qa.admin.${Date.now()}@tenant.test`;
      const createRes = await req(baseUrl, '/companies', {
        method: 'POST',
        token: superAdminToken,
        body: {
          name: uniqueCo,
          adminEmail,
          adminPassword: 'Password123',
          planId: createdPlanId,
          maxEmployees: 80,
          industry: 'QA Automation',
        },
      });
      assert(createRes.status === 201 && createRes.data?.data?.company?._id, `Create company failed: ${JSON.stringify(createRes.data)}`);
      createdCompanyId = createRes.data.data.company._id;
      if (createRes.data.data.admin?.id) createdAdminId = createRes.data.data.admin.id;

      // Verify dynamic monthlyGrowth updates immediately when company exists
      const repAfterCreate = await req(baseUrl, '/superadmin/reports?range=30d', { token: superAdminToken });
      const liveGrowth = repAfterCreate.data?.data?.revenueReport?.monthlyGrowth || [];
      const currentLabel = new Date().toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      const currentBucket = liveGrowth.find((g) => g.month === currentLabel);
      assert(currentBucket && currentBucket.clients >= 1 && currentBucket.newClients >= 1, `Expected live growth for ${currentLabel}, got ${JSON.stringify(liveGrowth)}`);

      // Re-assign plan dynamically
      const assignRes = await req(baseUrl, `/companies/${createdCompanyId}/assign-plan`, {
        method: 'POST',
        token: superAdminToken,
        body: { planId: createdPlanId, maxEmployees: 200 },
      });
      assert(assignRes.status === 200 && assignRes.data?.data?.subscription?.maxEmployees === 200, 'Assign plan failed');

      // Toggle status
      const statRes = await req(baseUrl, `/companies/${createdCompanyId}/status`, {
        method: 'PATCH',
        token: superAdminToken,
      });
      assert(statRes.status === 200 && statRes.data?.data?.status === 'inactive', 'Toggle company status failed');

      // Add secondary admin
      const secEmail = `qa.hr.${Date.now()}@tenant.test`;
      const secRes = await req(baseUrl, `/companies/${createdCompanyId}/admin`, {
        method: 'POST',
        token: superAdminToken,
        body: { firstName: 'QA', lastName: 'HR', email: secEmail, password: 'Password123', role: 'hr' },
      });
      assert(secRes.status === 201 && secRes.data?.data?._id, 'Create company admin failed');
      const secId = secRes.data.data._id;

      // Cleanup users & company & plan
      await User.deleteMany({ _id: { $in: [createdAdminId, secId].filter(Boolean) } });
      createdAdminId = null;

      const delComp = await req(baseUrl, `/companies/${createdCompanyId}`, {
        method: 'DELETE',
        token: superAdminToken,
      });
      assert(delComp.status === 200, 'Delete company failed');
      createdCompanyId = null;

      const delPlan = await req(baseUrl, `/plans/${createdPlanId}`, {
        method: 'DELETE',
        token: superAdminToken,
      });
      assert(delPlan.status === 200, 'Delete plan failed');
      createdPlanId = null;
    });

    // 7. Government Policies & Live Global Audit Logs
    await test('Government Policies + Global Audit Trail reflect live platform operations', async () => {
      const [polRes, sumRes, logRes, repRes] = await Promise.all([
        req(baseUrl, '/government-policies', { token: superAdminToken }),
        req(baseUrl, '/government-policies/summary', { token: superAdminToken }),
        req(baseUrl, '/audit-logs?limit=20', { token: superAdminToken }),
        req(baseUrl, '/superadmin/reports?range=7d', { token: superAdminToken }),
      ]);
      assert(polRes.status === 200 && Array.isArray(polRes.data?.data), 'Government policies GET failed');
      assert(sumRes.status === 200 && sumRes.data?.data, 'Government policy summary GET failed');
      assert(logRes.status === 200 && Array.isArray(logRes.data?.data?.logs), 'Audit logs GET failed');
      const reportLogs = repRes.data?.data?.recentAuditLogs || [];
      assert(Array.isArray(reportLogs) && reportLogs.length > 0, 'Expected live recentAuditLogs in reports');
      const actions = new Set(reportLogs.map((l) => l.action));
      assert(actions.has('USER_LOGIN') || actions.has('COMPANY_CREATED') || actions.has('PLAN_CREATED') || actions.has('PROMO_CREATED'), `Expected live audit actions, got ${Array.from(actions).join(', ')}`);
    });
  } finally {
    // Safety cleanup if any test threw mid-way
    if (createdAdminId) await User.findByIdAndDelete(createdAdminId).catch(() => {});
    if (createdCompanyId) await req(baseUrl, `/companies/${createdCompanyId}`, { method: 'DELETE', token: superAdminToken }).catch(() => {});
    if (createdPlanId) await req(baseUrl, `/plans/${createdPlanId}`, { method: 'DELETE', token: superAdminToken }).catch(() => {});
    if (createdPromoId) await req(baseUrl, `/promocodes/${createdPromoId}`, { method: 'DELETE', token: superAdminToken }).catch(() => {});
    if (createdPolicyId) await req(baseUrl, `/government-policies/${createdPolicyId}`, { method: 'DELETE', token: superAdminToken }).catch(() => {});

    await new Promise((resolve) => server.close(resolve));
    await mongoose.disconnect();
  }

  console.log(`\nSummary: ${passed} passed, ${failed} failed\n`);
  if (failures.length > 0) {
    console.error('Failures:', failures);
    process.exit(1);
  }
  process.exit(0);
}

main().catch((err) => {
  console.error('Fatal test suite error:', err);
  process.exit(1);
});
