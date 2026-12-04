import { Platform } from 'react-native';
import Constants from 'expo-constants';

const getBaseUrl = () => {
  // 1. Dynamic host IP from Expo Metro bundler for physical devices & simulators
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host && host !== 'localhost' && host !== '127.0.0.1') {
    return `http://${host}:5002/api/v1`;
  }

  // 2. Explicit environment variable (if not localhost on real devices)
  if (process.env.EXPO_PUBLIC_API_URL) {
    const envUrl = process.env.EXPO_PUBLIC_API_URL;
    if (Platform.OS === 'web' || !envUrl.includes('localhost')) {
      return envUrl;
    }
  }

  // 3. Android emulator loopback
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:5002/api/v1';
  }

  // 4. Fallback to Mac LAN IP for physical iPhones
  return 'http://192.168.1.16:5002/api/v1';
};

export const API_BASE_URL = getBaseUrl();

export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/auth/login',
    REGISTER: '/auth/register',
    LOGOUT: '/auth/logout',
    REFRESH: '/auth/refresh',
    ME: '/auth/me',
    CHANGE_PASSWORD: '/auth/change-password',
  },
  USERS: {
    BASE: '/users',
    BY_ID: (id: string) => `/users/${id}`,
    PROFILE: (id: string) => `/users/${id}/profile`,
    MY_PROFILE: '/users/profile',
    HR_SUMMARY: '/users/hr-summary',
    MANAGERS_SUMMARY: '/users/managers-summary',
  },
  ATTENDANCE: {
    CHECK_IN: '/attendance/check-in',
    CHECK_OUT: '/attendance/check-out',
    TODAY: '/attendance/today',
    MY_HISTORY: '/attendance/my-history',
    ALL: '/attendance/all',
    REPORT: '/attendance/report',
    CONFIG: '/attendance/config',
    HOME_LOCATION: '/attendance/home-location',
    APPROVE_HOME_LOCATION: (userId: string) => `/attendance/home-location/${userId}/approve`,
    EMPLOYEE_SCHEDULE: (userId: string) => `/attendance/employee-schedule/${userId}`,
    WORK_MODE_OVERVIEW: '/attendance/work-mode-overview',
  },
  LEAVES: {
    APPLY: '/leaves/apply',
    MY_LEAVES: '/leaves/me',
    ALL: '/leaves/all',
    APPROVE: (id: string) => `/leaves/${id}/approve`,
    REJECT: (id: string) => `/leaves/${id}/reject`,
    CANCEL: (id: string) => `/leaves/${id}/cancel`,
    BALANCE: '/leaves/balance',
  },
  DEPARTMENTS: {
    BASE: '/departments',
    BY_ID: (id: string) => `/departments/${id}`,
  },
  NOTIFICATIONS: {
    BASE: '/notifications',
    PUSH: '/notifications/push',
    HISTORY: '/notifications/sent-history',
    MARK_READ: (id: string) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/mark-all-read',
    UNREAD_COUNT: '/notifications/unread-count',
  },
  DASHBOARD: {
    ADMIN: '/dashboard/admin',
    EMPLOYEE: '/dashboard/employee',
  },
  HOLIDAYS: {
    BASE: '/holidays',
    BY_ID: (id: string) => `/holidays/${id}`,
  },
  ANNOUNCEMENTS: {
    BASE: '/announcements',
    BY_ID: (id: string) => `/announcements/${id}`,
  },
  SUPERADMIN: {
    DASHBOARD: '/superadmin/dashboard',
    REPORTS: '/superadmin/reports',
    ADMINS: '/superadmin/admins',
    HEALTH: '/superadmin/health',
    SETTINGS: '/superadmin/settings',
    COMPANIES: '/companies',
    COMPANY_BY_ID: (id: string) => `/companies/${id}`,
    COMPANY_STATUS: (id: string) => `/companies/${id}/status`,
    COMPANY_ADMIN: (id: string) => `/companies/${id}/admin`,
    ASSIGN_PLAN: (id: string) => `/companies/${id}/assign-plan`,
  },
  PLANS: {
    BASE: '/plans',
    BY_ID: (id: string) => `/plans/${id}`,
    ALL: '/plans/all',
    VALIDATE_PROMO: '/plans/validate-promo',
  },
  PROMOCODES: {
    BASE: '/promocodes',
    BY_ID: (id: string) => `/promocodes/${id}`,
    STATUS: (id: string) => `/promocodes/${id}/status`,
    VALIDATE: '/promocodes/validate',
  },
  GOVERNMENT_POLICIES: {
    BASE: '/government-policies',
    SUMMARY: '/government-policies/summary',
    BY_ID: (id: string) => `/government-policies/${id}`,
    UPDATE_COMPANY_CONTROL: (id: string) => `/government-policies/${id}/company-control`,
    ACKNOWLEDGE: (id: string) => `/government-policies/${id}/acknowledge`,
    SYNC_LIVE: '/government-policies/sync-live',
  },
  ROLES_PERMISSIONS: {
    MATRIX: '/roles-permissions/matrix',
    USERS: '/roles-permissions/users',
    UPDATE_USER: (id: string) => `/roles-permissions/users/${id}`,
  },
  HELPDESK: {
    TICKETS: '/helpdesk/tickets',
    MY_TICKETS: '/helpdesk/tickets/my-tickets',
    TICKET_BY_ID: (id: string) => `/helpdesk/tickets/${id}`,
    RESPONSES: (id: string) => `/helpdesk/tickets/${id}/responses`,
    UPDATE_STATUS: (id: string) => `/helpdesk/tickets/${id}/status`,
    ASSIGN: (id: string) => `/helpdesk/tickets/${id}/assign`,
    STATS: '/helpdesk/stats',
    HR_AGENTS: '/helpdesk/hr-agents',
  },
  REPORTS: {
    ANALYTICS: '/reports/analytics',
    SUMMARY: '/reports/summary',
  },
  EXPENSES: {
    BASE: '/expenses',
    MY: '/expenses/my',
    STATUS: (id: string) => `/expenses/${id}/status`,
  },
  REGULARIZATION: {
    BASE: '/regularization',
    MY: '/regularization/my',
    STATUS: (id: string) => `/regularization/${id}/status`,
  },
  APPROVALS: {
    WORKFLOWS: '/approvals/workflows',
    WORKFLOW_BY_TYPE: (type: string) => `/approvals/workflows/${type}`,
    QUEUE: '/approvals/queue',
    MY_REQUESTS: '/approvals/my-requests',
    DECISION: (id: string) => `/approvals/${id}/decision`,
  },
  FEATURES: {
    BASE: '/features',
    BY_KEY: (key: string) => `/features/${key}`,
    TOGGLE: (key: string) => `/features/${key}/toggle`,
    SEED: '/features/seed',
  },
  AUDIT_LOGS: {
    BASE: '/audit-logs',
    MODULES: '/audit-logs/modules',
  },
  LEAVE_BALANCES: {
    MY: '/leave-balances/my',
    ALL: '/leave-balances',
    BY_USER: (userId: string) => `/leave-balances/${userId}`,
    ADJUST: (userId: string) => `/leave-balances/${userId}/adjust`,
    POLICY: '/leave-balances/policy',
    BULK_ADJUST: '/leave-balances/bulk-adjust',
    CARRY_FORWARD_PREVIEW: '/leave-balances/carry-forward/preview',
    CARRY_FORWARD_EXECUTE: '/leave-balances/carry-forward/execute',
  },
  ATTENDANCE_RULES: {
    BASE: '/attendance-rules',
  },
  PASSWORD_RESET: {
    REQUEST: '/password-reset/request',
    RESET: '/password-reset/reset',
  },
  DESIGNATIONS: {
    BASE: '/designations',
    BY_ID: (id: string) => `/designations/${id}`,
  },
  LEAVE_TYPES: {
    BASE: '/leave-types',
    BY_ID: (id: string) => `/leave-types/${id}`,
  },
  EMPLOYMENT_TYPES: {
    BASE: '/employment-types',
    BY_ID: (id: string) => `/employment-types/${id}`,
  },
};

