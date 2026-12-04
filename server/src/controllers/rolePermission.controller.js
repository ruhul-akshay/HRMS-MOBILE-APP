import User from '../models/User.js';
import { asyncHandler } from '../middleware/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ROLES, DEFAULT_ROLE_PERMISSIONS } from '../config/constants.js';
import { getTenantFilter } from '../middleware/auth.js';

/**
 * GET /api/v1/roles-permissions/matrix
 * Returns the canonical permission matrix for all 4 roles
 */
export const getRoleMatrix = asyncHandler(async (req, res) => {
  res.status(200).json(
    ApiResponse.success({
      roles: [
        {
          key: ROLES.SUPER_ADMIN,
          name: 'Super Admin',
          scope: 'Platform Global',
          description: 'Platform owner with full system-wide access to all organizations, clients, plans, and global settings.',
          permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.SUPER_ADMIN],
        },
        {
          key: ROLES.ADMIN,
          name: 'Organization Admin',
          scope: 'Organization Isolated',
          description: 'Client administrator who manages organization settings, departments, HR users, employees, and compliance within their own organization.',
          permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.ADMIN],
        },
        {
          key: ROLES.HR,
          name: 'HR Manager',
          scope: 'Organization Isolated',
          description: 'Human resources operational lead responsible for employee records, attendance, leaves, payroll, and communications based on Admin-delegated permissions.',
          permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.HR],
        },
        {
          key: ROLES.EMPLOYEE,
          name: 'Employee / User',
          scope: 'Personal Records Isolated',
          description: 'Regular employees who access only their own attendance, leave applications, payslips, personal documents, and compliance notices.',
          permissions: DEFAULT_ROLE_PERMISSIONS[ROLES.EMPLOYEE],
        },
      ],
      defaultPermissions: DEFAULT_ROLE_PERMISSIONS,
    })
  );
});

/**
 * GET /api/v1/roles-permissions/users
 * Returns users in the current organization with their effective permissions
 */
export const getOrganizationRoleUsers = asyncHandler(async (req, res) => {
  const tenantFilter = getTenantFilter(req);
  const users = await User.find({
    ...tenantFilter,
    role: { $in: [ROLES.ADMIN, ROLES.HR, ROLES.EMPLOYEE] }
  })
    .select('firstName lastName email employeeId role designation department permissions isActive avatar')
    .populate('department', 'name')
    .sort({ role: 1, firstName: 1 });

  const formatted = users.map((u) => {
    const effective = {
      ...(DEFAULT_ROLE_PERMISSIONS[u.role] || {}),
      ...(u.permissions || {}),
    };
    return {
      _id: u._id,
      name: `${u.firstName} ${u.lastName}`,
      email: u.email,
      employeeId: u.employeeId,
      role: u.role,
      designation: u.designation,
      department: u.department,
      isActive: u.isActive,
      avatar: u.avatar,
      customPermissions: u.permissions || {},
      effectivePermissions: effective,
    };
  });

  res.status(200).json(ApiResponse.success(formatted));
});

/**
 * PUT /api/v1/roles-permissions/users/:id
 * Admin assigns customized permissions to an HR or Employee in their organization
 */
export const updateUserPermissions = asyncHandler(async (req, res, next) => {
  const targetUser = await User.findById(req.params.id);
  if (!targetUser) return next(new ApiError(404, 'User not found'));

  const isSuperAdmin = req.user.role === ROLES.SUPER_ADMIN;

  // Tenant Isolation Check
  if (!isSuperAdmin && targetUser.companyId && req.companyId) {
    if (targetUser.companyId.toString() !== req.companyId.toString()) {
      return next(new ApiError(403, 'Access denied: User belongs to another organization'));
    }
  }

  // Non-Super Admin cannot modify permissions of a Super Admin or change another Admin
  if (!isSuperAdmin && targetUser.role === ROLES.SUPER_ADMIN) {
    return next(new ApiError(403, 'Cannot modify Super Admin permissions'));
  }

  const { permissions, role } = req.body;

  if (role && [ROLES.ADMIN, ROLES.HR, ROLES.EMPLOYEE].includes(role)) {
    // Only Super Admin can promote to Admin or demote Admin
    if (!isSuperAdmin && (role === ROLES.ADMIN || targetUser.role === ROLES.ADMIN)) {
      return next(new ApiError(403, 'Only Super Admin can alter Organization Administrator roles'));
    }
    targetUser.role = role;
  }

  if (permissions !== undefined) {
    targetUser.permissions = {
      ...(targetUser.permissions || {}),
      ...permissions,
    };
  }

  await targetUser.save();

  const effective = {
    ...(DEFAULT_ROLE_PERMISSIONS[targetUser.role] || {}),
    ...(targetUser.permissions || {}),
  };

  res.status(200).json(
    ApiResponse.success(
      {
        _id: targetUser._id,
        role: targetUser.role,
        permissions: targetUser.permissions,
        effectivePermissions: effective,
      },
      'User role and access permissions updated successfully'
    )
  );
});
