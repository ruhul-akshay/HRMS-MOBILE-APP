import Feature from '../models/Feature.js';
import CompanyFeature from '../models/CompanyFeature.js';
import AuditLog from '../models/AuditLog.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { invalidateFeatureCache } from '../middleware/featureToggle.js';
import { resolveTenantId } from '../middleware/auth.js';

const DEFAULT_FEATURES = [
  // Employee & Documents
  { key: 'employee.directory',  name: 'Employee Directory',      description: 'View employee list and profiles',                  category: 'employee',      defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'employee.create',     name: 'Add Employee',            description: 'Create new employee accounts',                     category: 'employee',      defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'employee.documents',  name: 'Employee Document Vault', description: 'Upload and manage employee documents',             category: 'employee',      defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Attendance & Out-Duty
  { key: 'attendance.checkin',        name: 'Attendance Check-In/Out',   description: 'Daily mobile attendance tracking & punch',    category: 'attendance',    defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'attendance.geofencing',     name: 'Geofencing',                description: 'Location-based attendance enforcement',       category: 'attendance',    defaultEnabled: false, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'attendance.regularization', name: 'Attendance Regularization', description: 'Request corrections to attendance records',  category: 'attendance',    defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'attendance.overtime',       name: 'Overtime Tracking',         description: 'Track and approve overtime hours',           category: 'attendance',    defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'outduty.apply',             name: 'Out-Duty Requests',         description: 'Apply for client visits and field work',      category: 'attendance',    defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Leave
  { key: 'leave.apply',    name: 'Leave Applications',      description: 'Employees can apply for leave requests',       category: 'leave', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'leave.history',  name: 'Leave History & Records', description: 'View history of leaves, quotas & approvals',    category: 'leave', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'leave.approve',  name: 'Leave Approvals',         description: 'Manager/HR approval of leave requests',        category: 'leave', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'leave.balances', name: 'Leave Balance Tracking',  description: 'Per-employee leave balance quota management',  category: 'leave', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Payroll & Payslips
  { key: 'payroll.view',    name: 'Payslip & Salary Access', description: 'Employees can view and download monthly payslips', category: 'payroll', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'payroll.process', name: 'Payroll Processing',      description: 'Generate and publish company payroll',             category: 'payroll', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Loans & Allowances
  { key: 'loans.apply',     name: 'Loan Applications',       description: 'Employees can apply for salary advance & loans',   category: 'loans', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'loans.approve',   name: 'Loan Approvals',          description: 'Manager/HR loan approval workflow',                category: 'loans', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'allowance.claim', name: 'Allowance Claims',        description: 'Employees can claim tax-free & travel allowances', category: 'loans', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'expenses.apply',  name: 'Expense Reimbursements',  description: 'Employees can submit expense claims with receipts',category: 'loans', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Helpdesk
  { key: 'helpdesk.tickets', name: 'HR Helpdesk & Grievance',description: 'Employee helpdesk ticket and query system',       category: 'system', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Reports
  { key: 'reports.attendance', name: 'Attendance Reports',   description: 'Attendance analytics and exports',            category: 'reports', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'reports.leave',      name: 'Leave Reports',        description: 'Leave usage analytics',                       category: 'reports', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'reports.payroll',    name: 'Payroll Reports',      description: 'Payroll and compensation analytics',          category: 'reports', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Notifications
  { key: 'notifications.email', name: 'Email Notifications',  description: 'Send automated emails for HRMS events',      category: 'notifications', defaultEnabled: false, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  { key: 'notifications.inapp', name: 'In-App Notifications', description: 'Real-time in-app notification center',       category: 'notifications', defaultEnabled: true,  canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
  // Recruitment
  { key: 'recruitment.interviews', name: 'Interview Scheduling', description: 'Schedule and track candidate interviews',  category: 'recruitment', defaultEnabled: true, canBeDisabledBy: ['super_admin', 'admin', 'hr'], isCritical: false },
];

// GET /api/v1/features
export const getFeatures = asyncHandler(async (req, res) => {
  const isSuperAdmin = req.user?.role === 'super_admin';
  const companyId = resolveTenantId(req, { required: !isSuperAdmin });

  // Ensure all default features exist and can be disabled by HR/Admin
  for (const feat of DEFAULT_FEATURES) {
    await Feature.findOneAndUpdate(
      { key: feat.key },
      { 
        $set: { 
          name: feat.name, 
          description: feat.description, 
          category: feat.category, 
          canBeDisabledBy: feat.canBeDisabledBy, 
          isCritical: feat.isCritical 
        },
        $setOnInsert: { defaultEnabled: feat.defaultEnabled }
      },
      { upsert: true, new: true }
    );
  }

  const features = await Feature.find().sort({ category: 1, key: 1 }).lean();

  // Overlay company-specific overrides if companyId is present
  const overrides = companyId
    ? await CompanyFeature.find({ companyId }).lean()
    : [];
  const overrideMap = {};
  overrides.forEach(o => { overrideMap[o.featureKey] = o; });

  const result = features.map(f => ({
    ...f,
    isEnabled: overrideMap[f.key] !== undefined ? overrideMap[f.key].isEnabled : f.defaultEnabled,
    override:  overrideMap[f.key] || null,
  }));

  res.json(ApiResponse.success(result));
});

// GET /api/v1/features/:featureKey
export const getFeatureState = asyncHandler(async (req, res, next) => {
  const { featureKey } = req.params;
  const isSuperAdmin = req.user?.role === 'super_admin';
  const companyId = resolveTenantId(req, { required: !isSuperAdmin });
  const feature = await Feature.findOne({ key: featureKey }).lean();
  if (!feature) return next(new ApiError(404, `Feature "${featureKey}" not found`));
  const override = companyId ? await CompanyFeature.findOne({ companyId, featureKey }).lean() : null;
  res.json(ApiResponse.success({
    feature,
    isEnabled: override ? override.isEnabled : feature.defaultEnabled,
    override,
  }));
});

// PATCH /api/v1/features/:featureKey/toggle
export const toggleFeature = asyncHandler(async (req, res, next) => {
  const { featureKey } = req.params;
  const { isEnabled, reason } = req.body;
  const isSuperAdmin = req.user?.role === 'super_admin';
  const companyId = resolveTenantId(req, { required: !isSuperAdmin });

  const feature = await Feature.findOne({ key: featureKey });
  if (!feature) return next(new ApiError(404, `Feature "${featureKey}" not found`));

  if (feature.isCritical && !isEnabled) {
    return next(new ApiError(400, `Feature "${feature.name}" is a critical system feature and cannot be disabled`));
  }

  if (!feature.canBeDisabledBy.includes(req.user.role)) {
    return next(new ApiError(403, `Your role (${req.user.role}) does not have permission to toggle "${feature.name}"`));
  }

  const toggleReason = reason?.trim() || (isEnabled ? `Enabled by ${req.user.role}` : `Disabled by ${req.user.role}`);

  let result;
  if (companyId) {
    const update = {
      featureKey, companyId,
      isEnabled: !!isEnabled,
      reason: toggleReason,
      updatedAt: new Date(),
      ...(isEnabled ? { enabledBy: req.user.id } : { disabledBy: req.user.id }),
    };

    result = await CompanyFeature.findOneAndUpdate(
      { companyId, featureKey },
      update,
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    invalidateFeatureCache(companyId);
  } else {
    // Global toggle by Super Admin
    feature.defaultEnabled = !!isEnabled;
    await feature.save();
    result = feature;
  }

  // Audit
  await AuditLog.log({
    companyId: companyId || null,
    actor:             req.user.id,
    actorName:         `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim() || 'Admin',
    actorRole:         req.user.role,
    action:            isEnabled ? 'FEATURE_ENABLED' : 'FEATURE_DISABLED',
    module:            'feature',
    targetDescription: `${feature.name} (${featureKey})`,
    newState:          { isEnabled: !!isEnabled },
    reason:            reason || '',
  }).catch(() => {});

  res.json(ApiResponse.success(result, `Feature "${feature.name}" ${isEnabled ? 'enabled' : 'disabled'} successfully`));
});

// POST /api/v1/features/seed  (super_admin only)
export const seedFeatures = asyncHandler(async (req, res) => {
  let seeded = 0;
  for (const feat of DEFAULT_FEATURES) {
    await Feature.findOneAndUpdate(
      { key: feat.key },
      { $setOnInsert: feat },
      { upsert: true, new: true }
    );
    seeded++;
  }
  res.json(ApiResponse.success({ count: seeded }, `${seeded} feature definitions seeded`));
});
