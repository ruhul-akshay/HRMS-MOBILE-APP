import LeaveBalance from '../models/LeaveBalance.js';
import LeaveType from '../models/LeaveType.js';
import Leave from '../models/Leave.js';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { resolveTenantId, assertSameTenant } from '../middleware/auth.js';

/**
 * 100% Dynamic Quota Calculation Engine
 * Synchronizes with active LeaveTypes in DB and live Leave records
 */
export const computeDynamicEmployeeBalances = async (userId, companyId, year = new Date().getFullYear()) => {
  if (!companyId) {
    throw new ApiError(403, 'Organization context required to compute leave balances');
  }
  // 1. Auto-seed default categories if company has no leave types yet
  try {
    await LeaveType.seedDefaults(companyId, userId);
  } catch {}

  // 2. Fetch all active leave types for this company from DB
  const activeLeaveTypes = await LeaveType.find({ companyId, isActive: true }).sort({ createdAt: 1 });

  // 3. Fetch or create the LeaveBalance record for this employee and year
  const balanceDoc = await LeaveBalance.getOrCreate(userId, companyId, year);

  // 4. Query live approved & pending leaves for this user in this year
  const startOfYear = new Date(year, 0, 1);
  const endOfYear = new Date(year, 11, 31, 23, 59, 59);

  const leavesInYear = await Leave.find({
    user: userId,
    companyId,
    startDate: { $gte: startOfYear, $lte: endOfYear },
    status: { $in: ['approved', 'pending', 'pending_manager', 'pending_hr'] },
  });

  // Calculate live used and pending days per category
  const usedMap = {};
  const pendingMap = {};

  leavesInYear.forEach((l) => {
    const rawKey = (l.leaveType || '').toLowerCase().trim();
    const cleanKey = rawKey.replace('_leave', '').replace(' leave', '');
    const days = Number(l.totalDays) || 0;

    const isPending = ['pending', 'pending_manager', 'pending_hr'].includes(l.status);
    const isApproved = l.status === 'approved';

    if (isApproved) {
      usedMap[rawKey] = (usedMap[rawKey] || 0) + days;
      if (cleanKey !== rawKey) {
        usedMap[cleanKey] = (usedMap[cleanKey] || 0) + days;
      }
    } else if (isPending) {
      pendingMap[rawKey] = (pendingMap[rawKey] || 0) + days;
      if (cleanKey !== rawKey) {
        pendingMap[cleanKey] = (pendingMap[cleanKey] || 0) + days;
      }
    }
  });

  // 5. Construct dynamic items from active LeaveTypes
  const dynamicBalances = [];
  const processedKeys = new Set();
  const balancesObject = {};

  activeLeaveTypes.forEach((lt) => {
    const code = (lt.code || lt.name).toLowerCase().trim();
    const cleanKey = code.replace('_leave', '').replace(' leave', '');
    processedKeys.add(code);
    processedKeys.add(cleanKey);

    // If balanceDoc has explicit customized allocation for this user, use it; else use category annualQuota
    const customBal = balanceDoc.balances?.[code] || balanceDoc.balances?.[cleanKey];
    const allocated = customBal?.allocated !== undefined ? Number(customBal.allocated) : (Number(lt.annualQuota) || 0);

    const used = usedMap[code] ?? usedMap[cleanKey] ?? (Number(customBal?.used) || 0);
    const pending = pendingMap[code] ?? pendingMap[cleanKey] ?? (Number(customBal?.pending) || 0);
    const remaining = Math.max(0, allocated - used);

    const item = {
      key: cleanKey,
      code,
      type: lt.name,
      name: lt.name,
      description: lt.description || '',
      allocated,
      used,
      pending,
      remaining,
      isPaid: lt.isPaid !== false,
      color: lt.color || '#4F46E5',
      carryForwardAllowed: Boolean(lt.carryForwardAllowed),
      maxCarryForwardDays: Number(lt.maxCarryForwardDays) || 0,
    };

    dynamicBalances.push(item);
    balancesObject[cleanKey] = { allocated, used, pending };
  });

  // 6. Also include any custom balances stored in balanceDoc that might not be in LeaveType collection
  if (balanceDoc.balances && typeof balanceDoc.balances === 'object') {
    const rawBalEntries = balanceDoc.balances.toObject ? balanceDoc.balances.toObject() : balanceDoc.balances;
    Object.entries(rawBalEntries).forEach(([k, v]) => {
      const code = k.toLowerCase().trim();
      const cleanKey = code.replace('_leave', '').replace(' leave', '');
      if (!processedKeys.has(code) && !processedKeys.has(cleanKey)) {
        processedKeys.add(code);
        processedKeys.add(cleanKey);

        const allocated = Number(v?.allocated) || 0;
        const used = usedMap[code] ?? usedMap[cleanKey] ?? (Number(v?.used) || 0);
        const pending = pendingMap[code] ?? pendingMap[cleanKey] ?? (Number(v?.pending) || 0);
        const remaining = Math.max(0, allocated - used);

        const item = {
          key: cleanKey,
          code,
          type: code.charAt(0).toUpperCase() + code.slice(1) + ' Leave',
          name: code.charAt(0).toUpperCase() + code.slice(1) + ' Leave',
          description: '',
          allocated,
          used,
          pending,
          remaining,
          isPaid: code !== 'unpaid' && code !== 'lop',
          color: '#6366F1',
          carryForwardAllowed: false,
          maxCarryForwardDays: 0,
        };

        dynamicBalances.push(item);
        balancesObject[cleanKey] = { allocated, used, pending };
      }
    });
  }

  // 7. Calculate aggregate summary
  const paidItems = dynamicBalances.filter((b) => b.isPaid);
  const totalAllocated = paidItems.reduce((acc, b) => acc + b.allocated, 0);
  const totalUsed = paidItems.reduce((acc, b) => acc + b.used, 0);
  const totalPending = paidItems.reduce((acc, b) => acc + b.pending, 0);
  const totalRemaining = paidItems.reduce((acc, b) => acc + b.remaining, 0);
  const utilizationPercent = totalAllocated > 0 ? Math.min(100, Math.round((totalUsed / totalAllocated) * 100)) : 0;

  return {
    _id: balanceDoc._id,
    user: userId,
    companyId,
    year,
    carryForward: balanceDoc.carryForward || 0,
    carryForwardBreakdown: balanceDoc.carryForwardBreakdown || {},
    balances: dynamicBalances,
    balancesMap: balancesObject,
    summary: {
      totalAllocated,
      totalUsed,
      totalPending,
      totalRemaining,
      utilizationPercent,
    },
    lastUpdated: balanceDoc.lastUpdated || balanceDoc.updatedAt || new Date(),
  };
};

// GET /api/v1/leave-balances/my
export const getMyLeaveBalance = asyncHandler(async (req, res) => {
  const companyId = resolveTenantId(req);
  const year = parseInt(req.query.year, 10) || new Date().getFullYear();
  const dynamicData = await computeDynamicEmployeeBalances(req.user.id, companyId, year);
  res.json(ApiResponse.success(dynamicData));
});

// GET /api/v1/leave-balances/:userId (admin/HR)
export const getUserLeaveBalance = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.userId).select('_id companyId');
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId);

  const companyId = targetUser.companyId || resolveTenantId(req);
  const year = parseInt(req.query.year, 10) || new Date().getFullYear();
  const dynamicData = await computeDynamicEmployeeBalances(req.params.userId, companyId, year);
  res.json(ApiResponse.success(dynamicData));
});

// GET /api/v1/leave-balances (admin/HR) — all employees for a year
export const getAllLeaveBalances = asyncHandler(async (req, res) => {
  const companyId = resolveTenantId(req);
  const year = parseInt(req.query.year, 10) || new Date().getFullYear();
  const { department, search } = req.query;

  const userQuery = { companyId, employeeStatus: { $ne: 'Inactive' } };
  if (department) {
    userQuery.department = department;
  }
  if (search) {
    userQuery.$or = [
      { firstName: { $regex: search, $options: 'i' } },
      { lastName: { $regex: search, $options: 'i' } },
      { employeeId: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
    ];
  }

  const users = await User.find(userQuery)
    .select('firstName lastName employeeId designation department avatar email employeeStatus')
    .populate('department', 'name');

  const userIds = users.map((u) => u._id);
  const existingBalances = await LeaveBalance.find({
    companyId,
    year,
    user: { $in: userIds },
  });

  const balanceMap = new Map();
  existingBalances.forEach((b) => balanceMap.set(b.user.toString(), b));

  const results = await Promise.all(
    users.map(async (u) => {
      let bal = balanceMap.get(u._id.toString());
      if (!bal) {
        bal = await LeaveBalance.getOrCreate(u._id, companyId, year);
      }
      const balObj = bal.toObject ? bal.toObject() : bal;
      balObj.user = u;
      return balObj;
    })
  );

  res.json(ApiResponse.success(results));
});

// PUT /api/v1/leave-balances/:userId (admin/HR — edit entire quotas & carry forward for an employee)
export const updateUserLeaveBalance = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.userId).select('_id companyId');
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId);

  const companyId = targetUser.companyId || resolveTenantId(req);
  const year = parseInt(req.body.year || req.query.year, 10) || new Date().getFullYear();
  const { balances, carryForward, notes, reason } = req.body;

  const balance = await LeaveBalance.getOrCreate(req.params.userId, companyId, year);

  if (balances && typeof balances === 'object') {
    for (const [type, data] of Object.entries(balances)) {
      if (balance.balances[type]) {
        if (data.allocated !== undefined) balance.balances[type].allocated = Math.max(0, Number(data.allocated));
        if (data.used !== undefined) balance.balances[type].used = Math.max(0, Number(data.used));
        if (data.pending !== undefined) balance.balances[type].pending = Math.max(0, Number(data.pending));
      }
    }
  }

  if (carryForward !== undefined) {
    balance.carryForward = Math.max(0, Number(carryForward));
  }
  if (notes !== undefined) {
    balance.notes = notes;
  }
  balance.lastUpdated = new Date();
  await balance.save();

  // Audit Log
  try {
    const AuditLog = (await import('../models/AuditLog.js')).default;
    await AuditLog.log({
      companyId,
      actor: req.user.id,
      actorName: `${req.user.firstName} ${req.user.lastName}`,
      actorRole: req.user.role,
      action: 'LEAVE_BALANCE_UPDATED',
      module: 'leave',
      targetId: balance._id,
      targetModel: 'LeaveBalance',
      targetDescription: `Customized leave quotas for user ${req.params.userId}`,
      newState: { balances: balance.balances, carryForward: balance.carryForward },
      reason: reason || notes || 'Individual employee quota management',
    });
  } catch {}

  res.json(ApiResponse.success(balance, 'Employee leave balance updated successfully'));
});

// PATCH /api/v1/leave-balances/:userId/adjust (admin/HR — quick adjustment + / -)
export const adjustLeaveBalance = asyncHandler(async (req, res, next) => {
  const { leaveType, adjustment, reason } = req.body;
  if (!leaveType || adjustment === undefined) {
    return next(new ApiError(400, 'leaveType and adjustment are required'));
  }

  const targetUser = await User.findById(req.params.userId).select('_id companyId');
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId);

  const companyId = targetUser.companyId || resolveTenantId(req);
  const year = parseInt(req.body.year, 10) || new Date().getFullYear();
  const balance = await LeaveBalance.getOrCreate(req.params.userId, companyId, year);

  if (leaveType === 'carryForward') {
    balance.carryForward = Math.max(0, balance.carryForward + Number(adjustment));
  } else if (balance.balances[leaveType]) {
    balance.balances[leaveType].allocated = Math.max(0, balance.balances[leaveType].allocated + Number(adjustment));
  } else {
    return next(new ApiError(400, `Unknown leave type: ${leaveType}`));
  }

  balance.lastUpdated = new Date();
  await balance.save();

  // Audit
  try {
    const AuditLog = (await import('../models/AuditLog.js')).default;
    await AuditLog.log({
      companyId,
      actor: req.user.id,
      actorName: `${req.user.firstName} ${req.user.lastName}`,
      actorRole: req.user.role,
      action: 'LEAVE_BALANCE_ADJUSTED',
      module: 'leave',
      targetId: balance._id,
      targetModel: 'LeaveBalance',
      targetDescription: `${leaveType} balance adjusted by ${adjustment}`,
      newState: { leaveType, adjustment },
      reason: reason || '',
    });
  } catch {}

  res.json(
    ApiResponse.success(
      balance,
      `${leaveType} balance adjusted by ${Number(adjustment) > 0 ? '+' : ''}${adjustment}`
    )
  );
});

// POST /api/v1/leave-balances/bulk-adjust (admin/HR — bulk allocate / add / deduct / reset)
export const bulkAdjustLeaveBalances = asyncHandler(async (req, res, next) => {
  const companyId = resolveTenantId(req);
  const { userIds, all, departmentId, designation, role, action, leaveType, value, year: reqYear, reason } = req.body;
  const year = parseInt(reqYear, 10) || new Date().getFullYear();

  if (!action || !['adjust', 'set', 'reset'].includes(action)) {
    return next(new ApiError(400, 'Invalid action. Supported actions: adjust, set, reset'));
  }

  let targetUserQuery = { companyId, employeeStatus: { $ne: 'Inactive' } };
  if (!all && Array.isArray(userIds) && userIds.length > 0) {
    targetUserQuery._id = { $in: userIds };
  } else {
    if (departmentId && departmentId !== 'all') {
      targetUserQuery.department = departmentId;
    }
    if (designation && designation !== 'all') {
      targetUserQuery.designation = { $regex: new RegExp(`^${designation.trim()}$`, 'i') };
    }
    if (role && role !== 'all') {
      targetUserQuery.role = role.trim();
    }
  }

  const users = await User.find(targetUserQuery).select('_id firstName lastName designation department role');
  if (users.length === 0) {
    return next(new ApiError(400, 'No employees found matching the criteria'));
  }

  const numValue = Number(value) || 0;
  const LeavePolicy = (await import('../models/LeavePolicy.js')).default;
  const policy = await LeavePolicy.getOrCreate(companyId, req.user.id);
  const defaultAllocations = policy.defaultAllocations || {};

  const validTypes = ['casual', 'sick', 'earned', 'wfh', 'unpaid', 'maternity', 'paternity'];
  const typesToUpdate = leaveType === 'all' || !leaveType ? validTypes : [leaveType];

  let modifiedCount = 0;
  for (const u of users) {
    const balance = await LeaveBalance.getOrCreate(u._id, companyId, year);
    if (!balance.balances) balance.balances = {};

    for (const t of typesToUpdate) {
      if (!balance.balances[t]) {
        balance.balances[t] = { allocated: 0, used: 0, pending: 0 };
      }

      if (action === 'reset') {
        balance.balances[t].allocated = defaultAllocations[t] !== undefined ? defaultAllocations[t] : 12;
      } else if (action === 'set') {
        balance.balances[t].allocated = Math.max(0, numValue);
      } else if (action === 'adjust') {
        balance.balances[t].allocated = Math.max(0, (balance.balances[t].allocated || 0) + numValue);
      }
    }

    balance.markModified('balances');
    balance.lastUpdated = new Date();
    await balance.save();
    modifiedCount++;
  }

  // Audit
  try {
    const AuditLog = (await import('../models/AuditLog.js')).default;
    await AuditLog.log({
      companyId,
      actor: req.user.id,
      actorName: `${req.user.firstName} ${req.user.lastName}`,
      actorRole: req.user.role,
      action: 'LEAVE_BALANCE_BULK_ADJUSTED',
      module: 'leave',
      targetModel: 'LeaveBalance',
      targetDescription: `Bulk ${action} for ${modifiedCount} employees on ${typesToUpdate.join(', ')}`,
      newState: { action, typesToUpdate, value: numValue, count: modifiedCount, year },
      reason: reason || `Bulk operation executed by ${req.user.role}`,
    });
  } catch {}

  res.json(
    ApiResponse.success(
      { modifiedCount },
      `Successfully updated leave balances for ${modifiedCount} employee(s)`
    )
  );
});

// GET /api/v1/leave-balances/policy (admin/HR)
export const getLeavePolicy = asyncHandler(async (req, res) => {
  const companyId = resolveTenantId(req);
  const LeavePolicy = (await import('../models/LeavePolicy.js')).default;
  const policy = await LeavePolicy.getOrCreate(companyId, req.user.id);
  res.json(ApiResponse.success(policy));
});

// PUT /api/v1/leave-balances/policy (admin/HR — customize carry forward & default allocations)
export const updateLeavePolicy = asyncHandler(async (req, res, next) => {
  const companyId = resolveTenantId(req);
  const LeavePolicy = (await import('../models/LeavePolicy.js')).default;
  const policy = await LeavePolicy.getOrCreate(companyId, req.user.id);

  const { carryForward, defaultAllocations } = req.body;
  if (carryForward) {
    policy.carryForward = {
      ...policy.carryForward.toObject(),
      ...carryForward,
    };
  }
  if (defaultAllocations) {
    policy.defaultAllocations = {
      ...policy.defaultAllocations.toObject(),
      ...defaultAllocations,
    };
  }
  policy.updatedBy = req.user.id;
  await policy.save();

  // Audit
  try {
    const AuditLog = (await import('../models/AuditLog.js')).default;
    await AuditLog.log({
      companyId,
      actor: req.user.id,
      actorName: `${req.user.firstName} ${req.user.lastName}`,
      actorRole: req.user.role,
      action: 'LEAVE_POLICY_UPDATED',
      module: 'leave',
      targetId: policy._id,
      targetModel: 'LeavePolicy',
      targetDescription: 'Updated leave carry-forward & allocation policies',
      newState: { carryForward: policy.carryForward, defaultAllocations: policy.defaultAllocations },
    });
  } catch {}

  res.json(ApiResponse.success(policy, 'Leave carry-forward policy updated successfully'));
});

// POST /api/v1/leave-balances/carry-forward/preview
export const previewCarryForward = asyncHandler(async (req, res, next) => {
  const companyId = resolveTenantId(req);
  const fromYear = parseInt(req.body.fromYear, 10) || new Date().getFullYear() - 1;
  const toYear = parseInt(req.body.toYear, 10) || new Date().getFullYear();
  const { userIds } = req.body;

  const LeavePolicy = (await import('../models/LeavePolicy.js')).default;
  const policy = await LeavePolicy.getOrCreate(companyId, req.user.id);

  const userQuery = { companyId, employeeStatus: { $ne: 'Inactive' } };
  if (Array.isArray(userIds) && userIds.length > 0) {
    userQuery._id = { $in: userIds };
  }
  const users = await User.find(userQuery)
    .select('firstName lastName employeeId designation department email avatar')
    .populate('department', 'name');

  const eligibleTypes = policy.carryForward.eligibleTypes || ['earned'];
  const maxTotalDays = policy.carryForward.maxTotalDays ?? 15;
  const maxDaysPerType = policy.carryForward.maxDaysPerType || { earned: 15 };
  const enabled = policy.carryForward.enabled;

  const previewList = [];

  for (const u of users) {
    const prevBalance = await LeaveBalance.findOne({ user: u._id, companyId, year: fromYear });
    let totalEligible = 0;
    const typeBreakdown = {};
    const unusedBreakdown = {};

    eligibleTypes.forEach((t) => {
      const allocated = prevBalance?.balances?.[t]?.allocated || 0;
      const used = prevBalance?.balances?.[t]?.used || 0;
      const unused = Math.max(0, allocated - used);
      unusedBreakdown[t] = unused;

      if (enabled) {
        const typeLimit = maxDaysPerType[t] !== undefined ? maxDaysPerType[t] : unused;
        const carryForThisType = Math.min(unused, typeLimit);
        typeBreakdown[t] = carryForThisType;
        totalEligible += carryForThisType;
      } else {
        typeBreakdown[t] = 0;
      }
    });

    const finalCarried = enabled ? Math.min(totalEligible, maxTotalDays) : 0;
    const surplusDays = Math.max(0, totalEligible - finalCarried);
    const encashableDays = policy.carryForward.allowEncashment
      ? Math.min(surplusDays, policy.carryForward.maxEncashmentDays || 0)
      : 0;

    previewList.push({
      user: u,
      fromYear,
      toYear,
      unusedBreakdown,
      typeBreakdown,
      totalEligible,
      finalCarried,
      surplusDays,
      encashableDays,
      policyEnabled: enabled,
    });
  }

  res.json(
    ApiResponse.success({
      policy: policy.carryForward,
      fromYear,
      toYear,
      employees: previewList,
      totalCarriedOverall: previewList.reduce((acc, curr) => acc + curr.finalCarried, 0),
    })
  );
});

// POST /api/v1/leave-balances/carry-forward/execute
export const executeCarryForward = asyncHandler(async (req, res, next) => {
  const companyId = resolveTenantId(req);
  const fromYear = parseInt(req.body.fromYear, 10) || new Date().getFullYear() - 1;
  const toYear = parseInt(req.body.toYear, 10) || new Date().getFullYear();
  const { userIds, selectedUserIds } = req.body;
  const targetIds = selectedUserIds || userIds;

  const LeavePolicy = (await import('../models/LeavePolicy.js')).default;
  const policy = await LeavePolicy.getOrCreate(companyId, req.user.id);

  if (!policy.carryForward.enabled) {
    return next(new ApiError(400, 'Carry forward policy is currently disabled. Please enable it first.'));
  }

  const userQuery = { companyId, employeeStatus: { $ne: 'Inactive' } };
  if (Array.isArray(targetIds) && targetIds.length > 0) {
    userQuery._id = { $in: targetIds };
  }
  const users = await User.find(userQuery).select('_id firstName lastName employeeId');

  const eligibleTypes = policy.carryForward.eligibleTypes || ['earned'];
  const maxTotalDays = policy.carryForward.maxTotalDays ?? 15;
  const maxDaysPerType = policy.carryForward.maxDaysPerType || { earned: 15 };

  let processedCount = 0;
  let totalCarriedDays = 0;

  for (const u of users) {
    const prevBalance = await LeaveBalance.findOne({ user: u._id, companyId, year: fromYear });
    let totalEligible = 0;
    const typeBreakdown = {};

    eligibleTypes.forEach((t) => {
      const allocated = prevBalance?.balances?.[t]?.allocated || 0;
      const used = prevBalance?.balances?.[t]?.used || 0;
      const unused = Math.max(0, allocated - used);
      const typeLimit = maxDaysPerType[t] !== undefined ? maxDaysPerType[t] : unused;
      const carryForThisType = Math.min(unused, typeLimit);
      typeBreakdown[t] = carryForThisType;
      totalEligible += carryForThisType;
    });

    const finalCarried = Math.min(totalEligible, maxTotalDays);

    const targetBalance = await LeaveBalance.getOrCreate(u._id, companyId, toYear);
    targetBalance.carryForward = finalCarried;
    targetBalance.carryForwardBreakdown = typeBreakdown;

    // Add carried forward days into allocated balance of eligible leave types
    let remainingAllocationCap = finalCarried;
    for (const t of eligibleTypes) {
      if (remainingAllocationCap <= 0) break;
      const amountForType = Math.min(typeBreakdown[t] || 0, remainingAllocationCap);
      if (targetBalance.balances[t]) {
        targetBalance.balances[t].allocated = (targetBalance.balances[t].allocated || 0) + amountForType;
        remainingAllocationCap -= amountForType;
      }
    }

    targetBalance.notes = `Rolled over ${finalCarried} days from ${fromYear} under Carry-Forward Policy`;
    targetBalance.lastUpdated = new Date();
    await targetBalance.save();

    processedCount++;
    totalCarriedDays += finalCarried;
  }

  // Audit Log
  try {
    const AuditLog = (await import('../models/AuditLog.js')).default;
    await AuditLog.log({
      companyId,
      actor: req.user.id,
      actorName: `${req.user.firstName} ${req.user.lastName}`,
      actorRole: req.user.role,
      action: 'LEAVE_CARRY_FORWARD_EXECUTED',
      module: 'leave',
      targetModel: 'LeaveBalance',
      targetDescription: `Carry forward executed from ${fromYear} to ${toYear} for ${processedCount} employees`,
      newState: { fromYear, toYear, processedCount, totalCarriedDays },
    });
  } catch {}

    res.json(
      ApiResponse.success(
        {
          processedCount,
          totalCarriedDays,
          fromYear,
          toYear,
        },
        `Successfully executed carry-forward for ${processedCount} employees. Total ${totalCarriedDays} days rolled over to ${toYear}.`
      )
    );
  }
);

// DELETE /api/v1/leave-balances/:userId
export const deleteUserLeaveBalance = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.userId).select('_id companyId');
  if (!targetUser) return next(new ApiError(404, 'Employee not found'));
  assertSameTenant(req, targetUser.companyId);

  const companyId = targetUser.companyId || resolveTenantId(req);
  const year = parseInt(req.query.year, 10) || new Date().getFullYear();

  const balance = await LeaveBalance.findOneAndDelete({
    user: req.params.userId,
    companyId,
    year,
  });

  if (!balance) {
    return next(new ApiError(404, 'Leave balance record not found for this user and year'));
  }

  // Audit Log
  try {
    const AuditLog = (await import('../models/AuditLog.js')).default;
    await AuditLog.log({
      companyId,
      actor: req.user.id,
      actorName: `${req.user.firstName} ${req.user.lastName}`,
      actorRole: req.user.role,
      action: 'LEAVE_BALANCE_DELETED',
      module: 'leave',
      targetId: balance._id,
      targetModel: 'LeaveBalance',
      targetDescription: `Reset/Deleted leave balance record for user ${req.params.userId} (Year ${year})`,
    });
  } catch {}

  res.json(ApiResponse.success(null, 'Employee leave balance record successfully reset/deleted.'));
});
