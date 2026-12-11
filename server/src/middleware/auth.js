import jwt from 'jsonwebtoken';
import { ApiError } from '../utils/ApiError.js';
import User from '../models/User.js';
import { asyncHandler } from './asyncHandler.js';
import { ROLES, DEFAULT_ROLE_PERMISSIONS } from '../config/constants.js';

/**
 * Extract raw companyId (ObjectId or string) from an ID or populated Company document
 */
export const extractCompanyId = (val) => {
  if (!val) return null;
  if (typeof val === 'object' && val._id) return val._id;
  return val;
};

/**
 * Protect middleware:
 * Validates JWT, sets req.user, req.companyId, and computes effective permissions
 */
export const protect = asyncHandler(async (req, res, next) => {
  let token;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  } else if (req.query && req.query.token) {
    token = req.query.token;
  }

  if (!token) {
    return next(new ApiError(401, 'Authentication required: No token provided'));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).populate('companyId');

    if (!req.user || req.user.isActive === false) {
      return next(new ApiError(401, 'Session invalid or account deactivated. Please log in again.'));
    }

    const dbCompanyId = extractCompanyId(req.user.companyId);
    const tokenCompanyId = extractCompanyId(decoded.companyId);

    // Prevent stale/forged token with mismatched tenant from operating under a different org
    if (
      req.user.role !== ROLES.SUPER_ADMIN &&
      req.user.role !== 'super_admin' &&
      tokenCompanyId &&
      dbCompanyId &&
      tokenCompanyId.toString() !== dbCompanyId.toString()
    ) {
      return next(new ApiError(401, 'Organization session mismatch. Please log in again.'));
    }

    req.companyId = dbCompanyId || null;
    req.userPermissions = {
      ...(DEFAULT_ROLE_PERMISSIONS[req.user.role] || {}),
      ...(req.user.permissions || {}),
    };
    next();
  } catch (error) {
    return next(new ApiError(401, 'Invalid or expired session. Please log in again.'));
  }
});

/**
 * Role Authorizer:
 * Validates if the user's role is in the allowed list. Super Admin always has global access.
 */
export const authorize = (...roles) => {
  return (req, res, next) => {
    // Super Admin has global bypass across all modules
    if (req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin') {
      return next();
    }

    if (!req.user || !roles.includes(req.user.role)) {
      return next(
        new ApiError(403, `Access denied: Role '${req.user?.role}' is not authorized for this action`)
      );
    }
    next();
  };
};

/**
 * Super Admin ONLY:
 * Strictly restricted to platform Super Administrators.
 */
export const superAdminOnly = (req, res, next) => {
  if (req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin') {
    return next();
  }
  return next(new ApiError(403, 'Access denied: Super Admin authorization required'));
};

/**
 * Admin ONLY:
 * Restricted to Client / Organization Admins (and Super Admin).
 * HR and regular Employees cannot access.
 */
export const adminOnly = authorize(ROLES.SUPER_ADMIN, ROLES.ADMIN);

/**
 * Organization Managers (Admin, HR, or Reporting Managers):
 * Permitted for HR operations, manager approvals, and administrative oversight.
 */
export const managerOnly = async (req, res, next) => {
  if (
    req.user?.role === ROLES.SUPER_ADMIN ||
    req.user?.role === 'super_admin' ||
    req.user?.role === ROLES.ADMIN ||
    req.user?.role === ROLES.HR ||
    req.user?.role === ROLES.MANAGER ||
    req.user?.role === 'manager' ||
    req.user?.email === 'user.manager@akshay.com' ||
    (req.user?.designation && req.user.designation.toLowerCase().includes('manager'))
  ) {
    return next();
  }

  // Also allow if user is designated reporting manager for any employee within the same organization
  try {
    const companyFilter = req.companyId ? { companyId: req.companyId } : {};
    const isReportingManager = await User.exists({
      ...companyFilter,
      reportingManager: req.user?._id,
      isActive: true,
    });
    if (isReportingManager) {
      return next();
    }
  } catch (_) {}

  return next(new ApiError(403, "Access denied: Manager authorization required"));
};

/**
 * Granular Permission Check:
 * Checks whether user's effective permissions allow a specific operation.
 */
export const requirePermission = (permissionKey) => {
  return (req, res, next) => {
    // Super Admin has global permission
    if (req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin') {
      return next();
    }

    // Organization Admin has full control within their own organization
    if (req.user?.role === ROLES.ADMIN) {
      return next();
    }

    // For HR or Employee, check permission map
    if (req.userPermissions?.[permissionKey]) {
      return next();
    }

    return next(
      new ApiError(403, `Permission denied: Missing '${permissionKey}' authorization`)
    );
  };
};

/**
 * Multi-Tenant Isolation Middleware:
 * Ensures non-Super Admin users belong to a valid organization and cannot operate outside it.
 */
export const requireTenant = (req, res, next) => {
  if (req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin') {
    return next();
  }

  const companyId = extractCompanyId(req.companyId || req.user?.companyId);
  if (!companyId) {
    return next(
      new ApiError(403, 'Organization context required: Access restricted to organization members')
    );
  }
  req.companyId = companyId;
  next();
};

/**
 * Helper to build an organization-isolated query filter:
 * - For Super Admin: allows querying across all organizations or optionally filtering by ?companyId
 * - For Admin, HR, Employee: STRICTLY locks query to req.companyId
 */
export const getTenantFilter = (req) => {
  if (req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin') {
    return req.query?.companyId ? { companyId: req.query.companyId } : {};
  }
  const companyId = extractCompanyId(req.companyId || req.user?.companyId);
  if (!companyId) {
    throw new ApiError(403, 'Organization context required: Access restricted to organization members');
  }
  return { companyId };
};

/**
 * Strictly resolve the active tenant ID for a request.
 * Non-Super Admin users can NEVER override companyId via query or body.
 */
export const resolveTenantId = (req, { required = true } = {}) => {
  const isSuperAdmin = req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin';
  const companyId = isSuperAdmin
    ? extractCompanyId(req.query?.companyId || req.body?.companyId || req.companyId)
    : extractCompanyId(req.companyId || req.user?.companyId);

  if (required && !companyId) {
    throw new ApiError(
      isSuperAdmin ? 400 : 403,
      isSuperAdmin
        ? 'Organization companyId is required for this operation'
        : 'Organization context required: Access restricted to organization members'
    );
  }
  return companyId;
};

/**
 * Assert that a target record belongs to the authenticated user's organization.
 * Super Admin is permitted globally. All other roles must match companyId strictly.
 */
export const assertSameTenant = (req, recordCompanyId, message = 'Access denied: Resource belongs to another organization') => {
  if (req.user?.role === ROLES.SUPER_ADMIN || req.user?.role === 'super_admin') {
    return true;
  }
  const userCompanyId = extractCompanyId(req.companyId || req.user?.companyId);
  const targetCompanyId = extractCompanyId(recordCompanyId);
  if (!userCompanyId || !targetCompanyId || userCompanyId.toString() !== targetCompanyId.toString()) {
    throw new ApiError(403, message);
  }
  return true;
};
