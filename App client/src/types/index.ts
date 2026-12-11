// ─── Core Entities ────────────────────────────────────────────────────────────

export type BillingModel = 'per_user_monthly' | 'per_user_yearly' | 'monthly' | 'yearly' | 'one_time' | 'free';

export interface CompanyFeatures {
  payroll: boolean;
  documents: boolean;
  recruitment: boolean;
  performance: boolean;
  training: boolean;
  expenseManagement: boolean;
  geoFencing?: boolean;
  biometricSync?: boolean;
  customReports?: boolean;
  apiAccess?: boolean;
}

export interface SubscriptionPlan {
  _id: string;
  id?: string;
  name: string;
  code: string;
  billingModel: BillingModel;
  price: number;
  currency: string;
  billingCycle: 'monthly' | 'yearly' | 'one_time' | 'lifetime' | 'trial' | 'free';
  maxEmployees: number;
  trialDays?: number;
  description: string;
  badge?: string;
  features: CompanyFeatures;
  isActive: boolean;
  isCustom?: boolean;
  sortOrder?: number;
  subscribedCompaniesCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CompanySubscription {
  planName: string;
  billingModel: string;
  billingCycle: string;
  price: number;
  pricePerUser?: number;
  maxEmployees: number;
  startDate: string;
  endDate?: string | null;
  amountPaid?: number;
  billingStatus: 'active' | 'trialing' | 'past_due' | 'canceled' | 'expired';
  autoRenew?: boolean;
  paymentMethod?: string;
}

export interface CompanySubscriptionDetails {
  company: {
    _id: string;
    name: string;
    email?: string;
    logo?: string;
    status: string;
  };
  subscription: CompanySubscription;
  plan: Partial<SubscriptionPlan>;
  features: CompanyFeatures;
  usage: {
    activeEmployees: number;
    maxEmployees: number;
    availableSeats: number;
    seatUsagePercent: number;
    isNearLimit: boolean;
  };
  validity: {
    daysRemaining: number | null;
    isExpired: boolean;
    isOneTime: boolean;
  };
  availableUpgradePlans: SubscriptionPlan[];
}

export interface Company {
  _id: string;
  id: string;
  name: string;
  slug: string;
  logo?: string;
  email?: string;
  phone?: string;
  website?: string;
  industry?: string;
  size?: '1-10' | '11-50' | '51-200' | '201-500' | '500+';
  plan: string;
  planId?: string | SubscriptionPlan;
  billingModel?: BillingModel;
  status: 'active' | 'inactive' | 'suspended' | 'trial';
  features: CompanyFeatures;
  settings: {
    workingDays: string[];
    workingHours: { start: string; end: string };
    timezone: string;
    currency: string;
    dateFormat: string;
    leaveYearStart: string;
  };
  subscription: CompanySubscription;
  employeeCount?: number;
  stats?: {
    employeeCount: number;
    adminCount: number;
    pendingLeaves: number;
  };
  createdBy?: { firstName: string; lastName: string; email: string };
  createdAt: string;
  updatedAt: string;
}

export interface User {
  _id?: string;
  id: string;
  employeeId: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee';
  reportingManager?: any;
  reportingManagerName?: string;
  permissions?: Record<string, boolean>;
  companyId?: string | Company | null;
  department?: Department | string;
  departmentId?: string;
  designation?: string;
  dateOfJoining?: string;
  dateOfBirth?: string;
  gender?: 'male' | 'female' | 'other';
  bloodGroup?: string;
  maritalStatus?: string;
  nationality?: string;
  panNumber?: string;
  shiftTiming?: string;
  workMode?: string;
  workLocation?: string;
  grade?: string;
  experience?: string;
  employmentType?: string;
  employeeStatus?: string;
  isActive: boolean;
  avatar?: string;
  avatarUrl?: string;
  salary?: {
    basic?: number;
    hra?: number;
    transport?: number;
    medical?: number;
    special?: number;
  };
  address?: {
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    zipCode?: string;
  };
  emergencyContact?: {
    name?: string;
    relationship?: string;
    phone?: string;
  };
  bankDetails?: {
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  createdAt?: string;
  updatedAt?: string;
}

export interface OfficeLocation {
  latitude: number;
  longitude: number;
  address?: string;
  radiusMeters: number;
}

export interface AttendanceConfig {
  simpleCheckInOut: boolean;
  liveImage: boolean;
  location: boolean;
  locationMatching: boolean;
  wfhRequiresHomeLocation?: boolean;
  officeLocation: OfficeLocation;
}

export interface HomeLocation {
  isRegistered?: boolean;
  isApproved?: boolean;
  latitude?: number | null;
  longitude?: number | null;
  address?: string;
  radiusMeters?: number;
  requestedAt?: string | null;
  approvedAt?: string | null;
  notes?: string;
}

export interface HybridSchedule {
  officeDays: string[];
  minOfficeDaysPerWeek: number;
}

export interface TodayAttendanceStatusPayload {
  attendance: Attendance | null;
  assignedWorkMode: 'office' | 'wfh' | 'hybrid';
  effectiveTodayMode: 'office' | 'wfh';
  isScheduledOfficeDay: boolean;
  todayDayName: string;
  scheduledOfficeDays: string[];
  minOfficeDaysPerWeek: number;
  homeLocation: HomeLocation;
  officeLocation?: OfficeLocation;
  config?: AttendanceConfig;
}

export interface Attendance {
  _id?: string;
  id?: string;
  userId?: string;
  user?: any;
  date: string;
  checkIn: string;
  checkOut?: string;
  status: 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'wfh' | 'work_from_home' | string;
  workMode?: 'office' | 'wfh' | 'remote' | 'client_visit' | string;
  workHours?: number;
  location?: {
    latitude?: number;
    longitude?: number;
    address?: string;
    distanceMeters?: number;
    isWithinRadius?: boolean;
  };
  checkOutLocation?: {
    latitude?: number;
    longitude?: number;
    address?: string;
    distanceMeters?: number;
    isWithinRadius?: boolean;
  };
  selfieImage?: string;
  checkOutSelfieImage?: string;
  isRegularized?: boolean;
  regularizationId?: string;
  notes?: string;
}

export interface Leave {
  _id?: string;
  id?: string;
  userId?: string;
  user?: any;
  type?: string;
  leaveType?: 'casual' | 'sick' | 'earned' | 'unpaid' | 'wfh' | 'maternity' | 'paternity' | string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  status: 'pending' | 'pending_manager' | 'pending_hr' | 'approved' | 'rejected' | 'cancelled' | string;
  approvalStage?: 'manager' | 'hr' | 'completed';
  managerApproval?: {
    status?: string;
    approvedBy?: any;
    approvedAt?: string;
    remarks?: string;
  };
  hrApproval?: {
    status?: string;
    approvedBy?: any;
    approvedAt?: string;
    remarks?: string;
  };
  adminRemarks?: string;
  isHalfDay?: boolean;
  halfDayType?: 'first_half' | 'second_half' | string;
  workHandover?: string;
  contactDuringLeave?: string;
  attachments?: Array<{ name: string; url: string; size?: number; fileType?: string }>;
  createdAt?: string;
  attachment?: string;
  attachmentName?: string;
}

export interface Department {
  id: string;
  name: string;
  description?: string;
  companyId?: string;
}

export interface Notification {
  _id: string;
  id?: string;
  recipient?: any;
  userId?: string;
  sender?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    avatar?: string;
    role?: string;
  };
  title: string;
  message: string;
  read?: boolean;
  isRead?: boolean;
  type?: string;
  category?: 'leave' | 'loan' | 'attendance' | 'payroll' | 'approval' | 'system' | string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  link?: string;
  relatedModel?: string;
  relatedId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface Holiday {
  id: string;
  name: string;
  date: string;
  type?: 'national' | 'optional' | 'company';
  description?: string;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  priority?: 'low' | 'medium' | 'high';
  createdAt: string;
}

// ─── Payroll ──────────────────────────────────────────────────────────────────

export interface PaySlip {
  _id: string;
  id: string;
  userId: string | User;
  companyId: string;
  month: number;
  year: number;
  salary: {
    basic: number;
    hra: number;
    transport: number;
    medical: number;
    special: number;
    otherAllowances: number;
  };
  deductions: {
    pf: number;
    esi: number;
    tax: number;
    loanEmi: number;
    otherDeductions: number;
  };
  attendance: {
    workingDays: number;
    presentDays: number;
    leaveDays: number;
    lopDays: number;
  };
  grossSalary: number;
  totalDeductions: number;
  netPay: number;
  status: 'draft' | 'published' | 'paid';
  paymentDate?: string;
  paymentMode?: string;
  remarks?: string;
  generatedBy?: User;
  createdAt: string;
}

export interface PayrollSummary {
  _id: { month: number; year: number };
  totalGross: number;
  totalDeductions: number;
  totalNet: number;
  employeeCount: number;
  published: number;
  paid: number;
}

// ─── Auth ─────────────────────────────────────────────────────────────────────

export interface LoginCredentials {
  email?: string;
  username?: string;
  password?: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface AuthState {
  user: User | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  isAuthenticated: boolean;
}

// ─── API ─────────────────────────────────────────────────────────────────────

export interface ApiResponse<T> {
  data: T;
  message?: string;
  success: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export interface LeaveType {
  _id?: string;
  id?: string;
  name: string;
  code: string;
  description?: string;
  annualQuota: number;
  isPaid: boolean;
  isActive: boolean;
  carryForwardAllowed: boolean;
  maxCarryForwardDays: number;
  color?: string;
}

export interface LeaveBalance {
  type: string;
  allocated: number;
  used: number;
  remaining: number;
}

export interface DashboardStats {
  totalEmployees: number;
  presentToday: number;
  pendingLeaves: number;
  departmentsCount: number;
}

export interface SuperAdminDashboard {
  stats: {
    totalCompanies: number;
    activeCompanies: number;
    inactiveCompanies: number;
    totalUsers: number;
  };
  recentCompanies: Company[];
  topCompanies: { name: string; plan: string; status: string; employeeCount: number }[];
  planDistribution: { _id: string; count: number }[];
  statusDistribution: { _id: string; count: number }[];
}

export interface EmployeeDashboard {
  attendanceToday: Attendance | null;
  leaveBalances: LeaveBalance[];
  upcomingHolidays: Holiday[];
  recentAnnouncements: Announcement[];
}

export interface AttendanceReport {
  summary: {
    present: number;
    absent: number;
    late: number;
    halfDay: number;
  };
  records: Attendance[];
}

// ─── Government Policies & Compliance ───────────────────────────────────────

export type PolicyCategory =
  | 'statutory_benefits'
  | 'labor_code'
  | 'leave_statutory'
  | 'prevention_harassment'
  | 'wfh_remote'
  | 'taxation'
  | 'minimum_wages';

export interface CompanyPolicyControl {
  isEnabled: boolean;
  complianceStatus: 'compliant' | 'in_progress' | 'exempted' | 'audit_pending';
  customRate?: string | null;
  adminNotes?: string;
  acknowledgementRequired: boolean;
  hasAcknowledged?: boolean;
}

export interface GovernmentPolicy {
  _id: string;
  policyCode: string;
  title: string;
  actName: string;
  category: PolicyCategory;
  jurisdiction: string;
  summary: string;
  fullGuidelines: string[];
  statutoryRules: Record<string, any>;
  mandatory: boolean;
  liveStatus: 'active' | 'revised' | 'upcoming_amendment';
  sourceUrl: string;
  lastGovSync: string;
  companyControl: CompanyPolicyControl;
}

export interface ComplianceSummary {
  complianceScore: number;
  totalPolicies: number;
  activeEnforced: number;
  compliantCount: number;
  inProgressCount: number;
  exemptedCount: number;
  lastLiveSync: string;
  portalAuthority: string;
}

// ─── HR Helpdesk ─────────────────────────────────────────────────────────────

export type TicketStatus = 'open' | 'in_progress' | 'waiting_for_employee' | 'resolved' | 'closed';

export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';

export type TicketCategory =
  | 'payroll'
  | 'leave_attendance'
  | 'benefits'
  | 'policy_compliance'
  | 'workplace_facilities'
  | 'performance_appraisal'
  | 'it_equipment'
  | 'general'
  | 'other'
  | string;

export interface TicketAttachment {
  name: string;
  url: string;
  fileType?: string;
  size?: number;
}

export interface TicketResponse {
  _id?: string;
  sender: User | any;
  senderRole: 'employee' | 'hr' | 'admin' | 'super_admin';
  message: string;
  attachments?: TicketAttachment[];
  createdAt: string;
}

export interface HelpdeskTicket {
  _id: string;
  id?: string;
  ticketNumber: string;
  companyId: any;
  employee: User | any;
  assignedTo?: User | any;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  description: string;
  attachments?: TicketAttachment[];
  responses: TicketResponse[];
  resolvedAt?: string | null;
  resolvedBy?: User | any;
  resolutionNotes?: string;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HelpdeskStats {
  total: number;
  open: number;
  inProgress: number;
  waitingForEmployee: number;
  resolved: number;
  closed: number;
  urgent: number;
  active: number;
  resolutionRate: number;
  byCategory: Array<{ _id: string; count: number }>;
  recentTickets: HelpdeskTicket[];
}

