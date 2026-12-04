export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  HR: 'hr',
  MANAGER: 'manager',
  EMPLOYEE: 'employee'
};

export const PLAN_TYPES = {
  FREE: 'free',
  STARTER: 'starter',
  PROFESSIONAL: 'professional',
  ENTERPRISE: 'enterprise'
};

export const COMPANY_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  SUSPENDED: 'suspended',
  TRIAL: 'trial'
};

export const BILLING_MODELS = {
  PER_USER_MONTHLY: 'per_user_monthly',
  PER_USER_YEARLY: 'per_user_yearly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
  ONE_TIME: 'one_time',
  FREE: 'free'
};

export const SUBSCRIPTION_STATUS = {
  ACTIVE: 'active',
  TRIALING: 'trialing',
  PAST_DUE: 'past_due',
  CANCELED: 'canceled',
  EXPIRED: 'expired'
};

export const LEAVE_TYPES = {
  CASUAL: 'casual',
  SICK: 'sick',
  EARNED: 'earned',
  UNPAID: 'unpaid',
  MATERNITY: 'maternity',
  PATERNITY: 'paternity',
  WFH: 'wfh'
};

export const LEAVE_STATUS = {
  PENDING: 'pending',
  PENDING_MANAGER: 'pending_manager',
  PENDING_HR: 'pending_hr',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  CANCELLED: 'cancelled'
};

export const ATTENDANCE_STATUS = {
  PRESENT: 'present',
  ABSENT: 'absent',
  HALF_DAY: 'half_day',
  LATE: 'late',
  ON_LEAVE: 'on_leave',
  WFH: 'wfh',
  WORK_FROM_HOME: 'work_from_home'
};

export const WORK_MODES = {
  OFFICE: 'office',
  WFH: 'wfh',
  HYBRID: 'hybrid',
  REMOTE: 'remote',
  CLIENT_VISIT: 'client_visit'
};

export const NOTIFICATION_TYPES = {
  LEAVE_REQUEST: 'leave_request',
  LEAVE_APPROVED: 'leave_approved',
  LEAVE_REJECTED: 'leave_rejected',
  WFH_REQUEST: 'wfh_request',
  WFH_APPROVED: 'wfh_approved',
  WFH_REJECTED: 'wfh_rejected',
  SYSTEM_ALERT: 'system_alert',
  ANNOUNCEMENT: 'announcement',
  BROADCAST: 'broadcast',
  URGENT: 'urgent',
  POLICY: 'policy',
  EVENT: 'event',
  TICKET_CREATED: 'ticket_created',
  TICKET_UPDATED: 'ticket_updated',
  TICKET_RESPONDED: 'ticket_responded',
  TICKET_RESOLVED: 'ticket_resolved',
};

export const TICKET_STATUS = {
  OPEN: 'open',
  IN_PROGRESS: 'in_progress',
  WAITING_FOR_EMPLOYEE: 'waiting_for_employee',
  RESOLVED: 'resolved',
  CLOSED: 'closed',
};

export const TICKET_PRIORITY = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
};

export const TICKET_CATEGORIES = {
  PAYROLL: 'payroll',
  LEAVE_ATTENDANCE: 'leave_attendance',
  BENEFITS: 'benefits',
  POLICY_COMPLIANCE: 'policy_compliance',
  WORKPLACE_FACILITIES: 'workplace_facilities',
  PERFORMANCE_APPRAISAL: 'performance_appraisal',
  IT_EQUIPMENT: 'it_equipment',
  GENERAL: 'general',
  OTHER: 'other',
};

export const DEFAULT_LEAVE_BALANCE = {
  casual: 12,
  sick: 12,
  earned: 15,
  wfh: 24,
  unpaid: 999
};

export const DEFAULT_ROLE_PERMISSIONS = {
  [ROLES.SUPER_ADMIN]: {
    globalAccess: true,
    manageOrganizations: true,
    manageGlobalUsers: true,
    managePlans: true,
    manageSystemSettings: true,
    manageRolesPermissions: true,
    managePolicies: true,
    manageHelpdesk: true,
  },
  [ROLES.ADMIN]: {
    globalAccess: false,
    manageOrganizationSettings: true,
    manageDepartments: true,
    manageHRUsers: true,
    manageManagers: true,
    manageEmployees: true,
    viewEmployees: true,
    manageAttendance: true,
    approveLeaves: true,
    manageLeaves: true,
    manageLeaveTypes: true,
    manageLeaveBalances: true,
    managePayroll: true,
    managePolicies: true,
    manageAnnouncements: true,
    manageHolidays: true,
    viewSubscription: true,
    managePermissions: true,
    manageHelpdesk: true,
  },
  [ROLES.HR]: {
    globalAccess: false,
    manageOrganizationSettings: false,
    manageDepartments: true,
    manageHRUsers: false,
    manageManagers: true,
    manageEmployees: true,
    viewEmployees: true,
    manageAttendance: true,
    approveLeaves: true,
    manageLeaves: true,
    manageLeaveTypes: true,
    manageLeaveBalances: true,
    managePayroll: true,
    managePolicies: true,
    manageAnnouncements: true,
    manageHolidays: true,
    viewSubscription: false,
    managePermissions: false,
    manageHelpdesk: true,
  },
  [ROLES.MANAGER]: {
    globalAccess: false,
    manageOrganizationSettings: false,
    manageDepartments: false,
    manageHRUsers: false,
    manageManagers: false,
    manageEmployees: false,
    viewEmployees: true,
    manageAttendance: true,
    approveLeaves: true,
    managePayroll: false,
    managePolicies: false,
    manageAnnouncements: false,
    manageHolidays: false,
    viewSubscription: false,
    managePermissions: false,
    manageHelpdesk: false,
    // Manager self-service capabilities
    selfAttendance: true,
    selfLeaves: true,
    selfPayroll: true,
    selfProfile: true,
    selfDocuments: true,
    selfPolicies: true,
    selfHelpdesk: true,
  },
  [ROLES.EMPLOYEE]: {
    globalAccess: false,
    manageOrganizationSettings: false,
    manageDepartments: false,
    manageHRUsers: false,
    manageEmployees: false,
    viewEmployees: false,
    manageAttendance: false,
    approveLeaves: false,
    managePayroll: false,
    managePolicies: false,
    manageAnnouncements: false,
    manageHolidays: false,
    viewSubscription: false,
    managePermissions: false,
    manageHelpdesk: false,
    // Employee self-service capabilities:
    selfAttendance: true,
    selfLeaves: true,
    selfPayroll: true,
    selfProfile: true,
    selfDocuments: true,
    selfPolicies: true,
    selfHelpdesk: true,
  },
};

