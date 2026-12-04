import mongoose from 'mongoose';
import User from '../models/User.js';
import Company from '../models/Company.js';
import Leave from '../models/Leave.js';
import Attendance from '../models/Attendance.js';
import Plan from '../models/Plan.js';
import AuditLog from '../models/AuditLog.js';
import PlatformSetting from '../models/PlatformSetting.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ROLES } from '../config/constants.js';

// @desc    Super admin system dashboard stats
// @route   GET /api/v1/superadmin/dashboard
// @access  Super Admin
export const getSuperAdminDashboard = asyncHandler(async (req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const [
    allCompanies,
    allPlans,
    totalUsers,
    totalAdmins,
    newCompaniesThisMonth,
    recentAuditLogs,
  ] = await Promise.all([
    Company.find()
      .sort({ createdAt: -1 })
      .populate('createdBy', 'firstName lastName')
      .populate('planId')
      .lean(),
    Plan.find().sort({ sortOrder: 1, price: 1 }).lean(),
    User.countDocuments({ role: { $ne: ROLES.SUPER_ADMIN } }),
    User.countDocuments({ role: { $in: [ROLES.ADMIN, ROLES.HR] } }),
    Company.countDocuments({ createdAt: { $gte: monthStart } }),
    AuditLog.find()
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('actor', 'firstName lastName email avatar')
      .populate('companyId', 'name')
      .lean()
      .catch(() => []),
  ]);

  const totalCompanies = allCompanies.length;
  const activeCompanies = allCompanies.filter((c) => c.status === 'active').length;
  const activePlansListRaw = allPlans.filter((p) => p.isActive);

  // Employee counts across all companies
  const empCounts = await User.aggregate([
    { $match: { companyId: { $ne: null }, role: { $ne: ROLES.SUPER_ADMIN } } },
    { $group: { _id: '$companyId', count: { $sum: 1 } } },
  ]);
  const empCountMap = {};
  empCounts.forEach((e) => {
    if (e._id) empCountMap[e._id.toString()] = e.count;
  });

  // Compute real MRR, seat utilization, and dynamic plan distribution
  let totalMRR = 0;
  let totalProvisionedSeats = 0;
  let totalUtilizedSeats = 0;

  const planLookupById = new Map();
  const planLookupBySlug = new Map();
  allPlans.forEach((p) => {
    planLookupById.set(p._id.toString(), p);
    if (p.code) planLookupBySlug.set(p.code.toLowerCase(), p);
    if (p.name) planLookupBySlug.set(p.name.toLowerCase(), p);
  });

  const planCountsMap = new Map();
  const statusCountsMap = new Map();

  const enrichedCompanies = allCompanies.map((c) => {
    const empCount = empCountMap[c._id.toString()] || 0;
    const maxEmployees = c.subscription?.maxEmployees || c.planId?.maxEmployees || 50;
    totalProvisionedSeats += maxEmployees;
    totalUtilizedSeats += empCount;

    const statusKey = (c.status || 'active').toLowerCase();
    statusCountsMap.set(statusKey, (statusCountsMap.get(statusKey) || 0) + 1);

    const matchedPlan =
      (c.planId?._id ? planLookupById.get(c.planId._id.toString()) : null) ||
      (c.planId ? planLookupById.get(c.planId.toString()) : null) ||
      planLookupBySlug.get((c.plan || '').toLowerCase()) ||
      allPlans.find((p) => (c.plan || '').toLowerCase().includes((p.code || p.name || '').toLowerCase().split('-')[0]));

    const planName = matchedPlan?.name || c.subscription?.planName || c.plan || 'Starter';
    const planKey = matchedPlan?._id?.toString() || planName.toLowerCase();

    // Calculate monthly equivalent recurring revenue for active companies
    let monthlyFee = 0;
    if (statusKey === 'active') {
      if (c.subscription?.price) {
        const cycle = c.subscription.billingCycle || c.billingModel || 'monthly';
        if (cycle === 'yearly' || cycle === 'per_user_yearly') {
          monthlyFee = Math.round(c.subscription.price / 12);
        } else if (cycle === 'per_user_monthly') {
          monthlyFee = c.subscription.price * Math.max(empCount, 1);
        } else {
          monthlyFee = c.subscription.price;
        }
      } else if (matchedPlan) {
        monthlyFee = matchedPlan.monthlyPrice || (matchedPlan.billingCycle === 'yearly' ? Math.round(matchedPlan.price / 12) : matchedPlan.price) || 0;
      }
      totalMRR += monthlyFee;
    }

    const existing = planCountsMap.get(planKey) || {
      _id: planName,
      planId: matchedPlan?._id || null,
      code: matchedPlan?.code || planName.toLowerCase(),
      name: planName,
      count: 0,
      mrr: 0,
    };
    existing.count += 1;
    existing.mrr += monthlyFee;
    planCountsMap.set(planKey, existing);

    return {
      ...c,
      maxEmployees,
      employeeCount: empCount,
    };
  });

  // Build activePlansList enriched with tenant usage & share %
  const denom = totalCompanies || 1;
  const activePlansList = activePlansListRaw.map((p) => {
    const entry = planCountsMap.get(p._id.toString()) || { count: 0, mrr: 0 };
    return {
      _id: p._id,
      name: p.name,
      code: p.code,
      price: p.price,
      monthlyPrice: p.monthlyPrice,
      yearlyPrice: p.yearlyPrice,
      billingModel: p.billingModel,
      billingCycle: p.billingCycle,
      maxEmployees: p.maxEmployees,
      badge: p.badge,
      isActive: p.isActive,
      companyCount: entry.count,
      percentage: Math.round((entry.count / denom) * 100),
      mrrContribution: entry.mrr,
    };
  });

  const planDistribution = Array.from(planCountsMap.values()).map((item) => ({
    ...item,
    percentage: Math.round((item.count / denom) * 100),
  }));

  const statusDistribution = Array.from(statusCountsMap.entries()).map(([k, count]) => ({
    _id: k,
    count,
  }));

  const recentCompanies = enrichedCompanies.slice(0, 6);
  const topCompanies = [...enrichedCompanies]
    .sort((a, b) => b.employeeCount - a.employeeCount)
    .slice(0, 5)
    .map((c) => ({
      _id: c._id,
      name: c.name,
      slug: c.slug,
      plan: c.plan,
      status: c.status,
      employeeCount: c.employeeCount,
      maxEmployees: c.maxEmployees,
    }));

  res.status(200).json(ApiResponse.success({
    stats: {
      totalCompanies,
      activeCompanies,
      inactiveCompanies: Math.max(0, totalCompanies - activeCompanies),
      totalUsers,
      totalAdmins,
      activePlans: activePlansListRaw.length,
      totalPlans: allPlans.length,
      totalMRR,
      totalARR: totalMRR * 12,
      totalProvisionedSeats,
      totalUtilizedSeats,
      seatUtilizationPercent: totalProvisionedSeats > 0 ? Math.round((totalUtilizedSeats / totalProvisionedSeats) * 100) : 0,
      newCompaniesThisMonth,
    },
    activePlansList,
    recentCompanies,
    topCompanies,
    planDistribution,
    statusDistribution,
    recentAuditLogs,
  }));
});

// @desc    Get all super admin users (for management)
// @route   GET /api/v1/superadmin/admins
// @access  Super Admin
export const getAllAdmins = asyncHandler(async (req, res) => {
  const admins = await User.find({ role: { $in: [ROLES.ADMIN, ROLES.HR] } })
    .populate('companyId', 'name slug status')
    .select('-password -refreshToken')
    .sort({ createdAt: -1 });
  res.status(200).json(ApiResponse.success(admins));
});

// @desc    Get system health / overview
// @route   GET /api/v1/superadmin/health  
// @access  Super Admin
export const getSystemHealth = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [
    todayLogins,
    pendingLeaves,
    newUsersThisMonth,
    totalCompanies,
    activePlans
  ] = await Promise.all([
    Attendance.countDocuments({ date: { $gte: today, $lt: tomorrow } }),
    Leave.countDocuments({ status: 'pending' }),
    User.countDocuments({
      role: { $ne: ROLES.SUPER_ADMIN },
      createdAt: { $gte: new Date(today.getFullYear(), today.getMonth(), 1) }
    }),
    Company.countDocuments({ status: 'active' }),
    Plan.countDocuments({ isActive: true })
  ]);

  const mem = process.memoryUsage();
  const dbReady = mongoose.connection.readyState === 1;

  res.status(200).json(ApiResponse.success({
    todayLogins,
    pendingLeaves,
    newUsersThisMonth,
    activeTenants: totalCompanies,
    activePlans,
    systemStatus: dbReady ? 'healthy' : 'degraded',
    apiStatus: dbReady ? 'Operational' : 'Degraded',
    uptime: process.uptime(),
    databaseCluster: dbReady ? 'Connected (MongoDB Atlas)' : 'Disconnected',
    dbConnected: dbReady,
    memoryUsage: {
      rssMb: Math.round(mem.rss / 1024 / 1024),
      heapUsedMb: Math.round(mem.heapUsed / 1024 / 1024),
      heapTotalMb: Math.round(mem.heapTotal / 1024 / 1024),
    },
    nodeVersion: process.version,
    timestamp: new Date().toISOString(),
  }));
});

// @desc    Get global platform settings
// @route   GET /api/v1/superadmin/settings
// @access  Super Admin
export const getPlatformSettings = asyncHandler(async (req, res) => {
  let settings = await PlatformSetting.findOne({ key: 'global' }).lean();
  if (!settings) {
    settings = await PlatformSetting.create({ key: 'global' });
  }
  res.status(200).json(ApiResponse.success(settings));
});

// @desc    Update global platform settings
// @route   PUT /api/v1/superadmin/settings
// @access  Super Admin
export const updatePlatformSettings = asyncHandler(async (req, res) => {
  const allowed = [
    'maintenance',
    'newRegistrations',
    'emailNotifications',
    'auditLog',
    'twoFactor',
    'autoBackup',
    'platformName',
    'supportEmail',
  ];
  const updates = { updatedBy: req.user?._id || null };
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const settings = await PlatformSetting.findOneAndUpdate(
    { key: 'global' },
    { $set: updates },
    { upsert: true, new: true, runValidators: true }
  );

  await AuditLog.log({
    companyId: null,
    actor: req.user?._id,
    actorName: `${req.user?.firstName || ''} ${req.user?.lastName || ''}`.trim() || 'Super Admin',
    actorRole: req.user?.role || 'super_admin',
    action: 'PLATFORM_SETTINGS_UPDATED',
    module: 'superadmin',
    targetDescription: 'Global Platform Settings',
    newState: updates,
  }).catch(() => {});

  res.status(200).json(ApiResponse.success(settings, 'Platform settings updated successfully'));
});

// @desc    Get comprehensive system & client reports
// @route   GET /api/v1/superadmin/reports
// @access  Super Admin
export const getSuperAdminReports = asyncHandler(async (req, res) => {
  const { range = '30d', clientId } = req.query;

  // 1. Fetch all companies and plans
  const [companies, plans, totalEmployees] = await Promise.all([
    Company.find(clientId ? { _id: clientId } : {}).lean(),
    Plan.find({ isActive: true }).lean(),
    User.countDocuments({ role: { $ne: ROLES.SUPER_ADMIN }, ...(clientId ? { companyId: clientId } : {}) }),
  ]);

  const planPriceMap = {};
  plans.forEach(p => {
    planPriceMap[p.code?.toLowerCase() || p.name?.toLowerCase()] = p.price || 0;
  });
  // Defaults if plans not customized
  if (!planPriceMap['starter']) planPriceMap['starter'] = 4999;
  if (!planPriceMap['professional']) planPriceMap['professional'] = 14999;
  if (!planPriceMap['enterprise']) planPriceMap['enterprise'] = 39999;

  // 2. Compute dynamic employee count per company
  const companyIds = companies.map(c => c._id);
  const empCounts = await User.aggregate([
    { $match: { companyId: { $in: companyIds }, role: { $ne: ROLES.SUPER_ADMIN } } },
    { $group: { _id: '$companyId', count: { $sum: 1 } } }
  ]);
  const empCountMap = {};
  empCounts.forEach(e => { empCountMap[e._id.toString()] = e.count; });

  // 3. License Utilization Report
  let totalProvisionedSeats = 0;
  let totalUtilizedSeats = 0;

  const licenseUtilizationList = companies.map(comp => {
    const maxEmp = comp.maxEmployees || comp.subscription?.maxEmployees || 50;
    const currentEmp = empCountMap[comp._id.toString()] || 0;
    totalProvisionedSeats += maxEmp;
    totalUtilizedSeats += currentEmp;
    const utilRate = maxEmp > 0 ? Math.round((currentEmp / maxEmp) * 100) : 0;

    let healthStatus = 'Optimal';
    if (utilRate >= 90) healthStatus = 'Near Capacity';
    else if (utilRate < 20) healthStatus = 'Under-utilized';

    return {
      companyId: comp._id,
      name: comp.name,
      plan: comp.plan || 'enterprise',
      status: comp.status || 'active',
      currentEmployees: currentEmp,
      maxEmployees: maxEmp,
      utilizationRate: utilRate,
      healthStatus,
    };
  });

  // 4. Financial & MRR / ARR Analytics
  let totalMRR = 0;
  const planRevenueBreakdown = {};

  companies.forEach(comp => {
    if (comp.status === 'active') {
      const planKey = (comp.plan || 'enterprise').toLowerCase();
      const planFee = planPriceMap[planKey] || 15000;
      totalMRR += planFee;
      planRevenueBreakdown[planKey] = (planRevenueBreakdown[planKey] || 0) + planFee;
    }
  });

  const totalARR = totalMRR * 12;

  // 5. Client Status & Industry Breakdown
  const statusCounts = { active: 0, inactive: 0, suspended: 0 };
  const industryCounts = {};
  const featureAdoptionCounts = {
    payroll: 0,
    documents: 0,
    recruitment: 0,
    performance: 0,
    geoFencing: 0,
    biometricSync: 0,
    customReports: 0,
    apiAccess: 0,
  };

  companies.forEach(comp => {
    const s = (comp.status || 'active').toLowerCase();
    statusCounts[s] = (statusCounts[s] || 0) + 1;

    const ind = comp.industry || 'Technology';
    industryCounts[ind] = (industryCounts[ind] || 0) + 1;

    if (comp.features) {
      Object.keys(featureAdoptionCounts).forEach(feat => {
        if (comp.features[feat]) {
          featureAdoptionCounts[feat] += 1;
        }
      });
    }
  });

  const totalClientsCount = companies.length || 1;
  const featureAdoptionRates = Object.entries(featureAdoptionCounts).map(([key, count]) => ({
    feature: key,
    count,
    percentage: Math.round((count / totalClientsCount) * 100),
  }));

  // 6. Platform Attendance Aggregate (Today)
  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todayEnd = new Date(todayStart);
  todayEnd.setDate(todayEnd.getDate() + 1);

  const [todayAttendanceRecords, todayLeaves] = await Promise.all([
    Attendance.find({
      date: { $gte: todayStart, $lt: todayEnd },
      ...(clientId ? { companyId: clientId } : {}),
    }).lean(),
    Leave.countDocuments({
      status: 'approved',
      startDate: { $lte: todayStart },
      endDate: { $gte: todayStart },
      ...(clientId ? { companyId: clientId } : {}),
    }),
  ]);

  let presentCount = 0;
  let lateCount = 0;
  let geofencePunches = 0;
  let biometricPunches = 0;
  let webPunches = 0;

  todayAttendanceRecords.forEach(att => {
    if (att.status === 'present' || att.status === 'half_day') presentCount++;
    if (att.isLate || att.status === 'late') lateCount++;
    if (att.clockInLocation?.latitude) geofencePunches++;
    else if (att.source === 'biometric') biometricPunches++;
    else webPunches++;
  });

  // 7. Recent Security & Audit Events (live from AuditLog)
  let recentAuditLogs = [];
  try {
    const auditFilter = {};
    if (clientId) auditFilter.companyId = clientId;
    const nowRange = new Date();
    let rangeStart = null;
    if (range === '7d') rangeStart = new Date(nowRange.getTime() - 7 * 24 * 60 * 60 * 1000);
    else if (range === '30d') rangeStart = new Date(nowRange.getTime() - 30 * 24 * 60 * 60 * 1000);
    else if (range === 'quarter') rangeStart = new Date(nowRange.getTime() - 90 * 24 * 60 * 60 * 1000);
    else if (range === 'year') rangeStart = new Date(nowRange.getFullYear(), 0, 1);

    if (rangeStart) {
      auditFilter.createdAt = { $gte: rangeStart };
    }

    recentAuditLogs = await AuditLog.find(auditFilter)
      .sort({ createdAt: -1 })
      .limit(40)
      .populate('actor', 'firstName lastName email avatar role')
      .populate('companyId', 'name slug')
      .lean();
  } catch (_) {}

  // 8. Real Monthly Client Growth Velocity & Revenue Trend (only when organizations exist)
  const monthCount = range === 'year' ? 12 : range === 'quarter' ? 3 : 6;
  const nowDate = new Date();
  const monthlyGrowth = [];

  if (companies.length > 0) {
    const earliestTime = Math.min(
      ...companies.map((c) => (c.createdAt ? new Date(c.createdAt).getTime() : nowDate.getTime()))
    );
    const earliestDate = new Date(earliestTime);
    const earliestMonthStart = new Date(earliestDate.getFullYear(), earliestDate.getMonth(), 1, 0, 0, 0, 0);

    for (let i = monthCount - 1; i >= 0; i--) {
      const monthStart = new Date(nowDate.getFullYear(), nowDate.getMonth() - i, 1, 0, 0, 0, 0);
      const monthEnd = new Date(nowDate.getFullYear(), nowDate.getMonth() - i + 1, 0, 23, 59, 59, 999);
      if (monthEnd < earliestMonthStart) continue;

      const label = monthStart.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });

      const existingByMonthEnd = companies.filter((c) => {
        const created = c.createdAt ? new Date(c.createdAt) : nowDate;
        return created <= monthEnd;
      });

      const newInMonth = companies.filter((c) => {
        if (!c.createdAt) return false;
        const created = new Date(c.createdAt);
        return created >= monthStart && created <= monthEnd;
      }).length;

      let monthRevenue = 0;
      existingByMonthEnd.forEach((comp) => {
        if (comp.status === 'active') {
          if (comp.subscription?.price) {
            const cycle = comp.subscription.billingCycle || comp.billingModel || 'monthly';
            if (cycle === 'yearly' || cycle === 'per_user_yearly') {
              monthRevenue += Math.round(comp.subscription.price / 12);
            } else if (cycle === 'per_user_monthly') {
              const empCnt = empCountMap[comp._id.toString()] || 1;
              monthRevenue += comp.subscription.price * empCnt;
            } else {
              monthRevenue += comp.subscription.price;
            }
          } else {
            const planKey = (comp.plan || '').toLowerCase();
            monthRevenue += planPriceMap[planKey] || 0;
          }
        }
      });

      monthlyGrowth.push({
        month: label,
        clients: existingByMonthEnd.length,
        newClients: newInMonth,
        revenue: monthRevenue,
      });
    }
  }

  res.status(200).json(ApiResponse.success({
    summary: {
      totalClients: companies.length,
      activeClients: statusCounts.active || 0,
      totalEmployees,
      totalMRR,
      totalARR,
      avgRevenuePerClient: companies.length > 0 ? Math.round(totalMRR / companies.length) : 0,
      totalProvisionedSeats,
      totalUtilizedSeats,
      overallSeatUtilization: totalProvisionedSeats > 0 ? Math.round((totalUtilizedSeats / totalProvisionedSeats) * 100) : 0,
    },
    revenueReport: {
      totalMRR,
      totalARR,
      planRevenueBreakdown,
      monthlyGrowth,
    },
    licenseReport: {
      totalProvisionedSeats,
      totalUtilizedSeats,
      utilizationPercentage: totalProvisionedSeats > 0 ? Math.round((totalUtilizedSeats / totalProvisionedSeats) * 100) : 0,
      clientLicenses: licenseUtilizationList,
    },
    workforceAttendance: {
      totalEmployees,
      todayPresents: presentCount,
      todayLate: lateCount,
      todayOnLeave: todayLeaves,
      attendanceRate: totalEmployees > 0 ? Math.round((presentCount / totalEmployees) * 100) : 0,
      punchChannels: {
        geoFenceMobile: geofencePunches,
        biometricHardware: biometricPunches,
        webPortal: webPunches,
      },
    },
    featureAdoption: featureAdoptionRates,
    industryDistribution: industryCounts,
    recentAuditLogs,
  }));
});

