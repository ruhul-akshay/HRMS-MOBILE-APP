// Master feature registry — canonical list of all HRMS features
export const FEATURE_KEYS = {
  LEAVE_APPLY: 'leave.apply',
  LEAVE_HISTORY: 'leave.history',
  LEAVE_APPROVE: 'leave.approve',
  PAYROLL: 'payroll.view',
  OUTDUTY: 'outduty.apply',
  LOANS: 'loans.apply',
  ALLOWANCE: 'allowance.claim',
  DOCUMENTS: 'employee.documents',
  HELPDESK: 'helpdesk.tickets',
  REGULARIZATION: 'attendance.regularization',
  ATTENDANCE_CHECKIN: 'attendance.checkin',
  RECRUITMENT: 'recruitment.interviews',
  PERFORMANCE: 'performance',
  TRAINING: 'training',
  EXPENSE_MANAGEMENT: 'expenses.apply',
  GEO_FENCING: 'attendance.geofencing',
  CUSTOM_REPORTS: 'reports.attendance',
} as const;

export type FeatureKey = string;

// Default enabled state for all features (used as fallback)
export const DEFAULT_FEATURES: Record<string, boolean> = {
  'leave.apply': true,
  'leave.history': true,
  'leave.approve': true,
  'payroll.view': true,
  'outduty.apply': true,
  'loans.apply': true,
  'allowance.claim': true,
  'employee.documents': true,
  'helpdesk.tickets': true,
  'attendance.regularization': true,
  'attendance.checkin': true,
  'recruitment.interviews': false,
  'performance': false,
  'training': false,
  'expenses.apply': true,
  'attendance.geofencing': false,
  'reports.attendance': true,
};

export const FEATURE_LABELS: Record<string, string> = {
  'leave.apply': 'Leave Application',
  'leave.history': 'Leave History & Records',
  'leave.approve': 'Leave Approvals',
  'payroll.view': 'Payslips & Salary Statements',
  'outduty.apply': 'Out-Duty & Field Requests',
  'loans.apply': 'Salary Advance & Loans',
  'allowance.claim': 'Allowance & Expense Claims',
  'employee.documents': 'Employee Document Vault',
  'helpdesk.tickets': 'HR Helpdesk & Inquiries',
  'attendance.regularization': 'Attendance Regularization',
  'attendance.checkin': 'Mobile Attendance Punch',
  'recruitment.interviews': 'Recruitment & Interviews',
  'performance': 'Performance Appraisals',
  'training': 'Training & Courses',
  'expenses.apply': 'Expense Claims',
  'attendance.geofencing': 'Attendance Geofencing',
  'reports.attendance': 'Attendance Reports',
};
