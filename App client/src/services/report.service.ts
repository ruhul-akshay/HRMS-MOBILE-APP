import api from './api';
import { ENDPOINTS } from '@/src/constants/api';

export interface ReportFilterParams {
  period?: 'today' | 'this_week' | 'this_month' | 'last_month' | 'last_90_days' | 'all' | 'custom';
  departmentId?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface AttendanceReportItem {
  _id: string;
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    avatar?: string;
    department?: { _id: string; name: string };
    designation?: string;
  };
  date: string;
  checkIn?: string;
  checkOut?: string;
  status: 'present' | 'absent' | 'late' | 'half_day' | 'wfh' | string;
  workMode: 'office' | 'wfh' | 'remote';
  workHours: number;
  location?: string;
}

export interface LeaveReportItem {
  _id: string;
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    avatar?: string;
    department?: { _id: string; name: string };
    designation?: string;
  };
  leaveType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  isHalfDay?: boolean;
  status: 'pending' | 'approved' | 'rejected';
  reason: string;
  appliedAt: string;
  decidedAt?: string;
  approvedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
    role: string;
    avatar?: string;
  };
  turnaroundTimeFormatted: string;
  turnaroundMs: number;
}

export interface PayrollReportItem {
  _id: string;
  user: {
    _id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    avatar?: string;
    department?: { _id: string; name: string };
    designation?: string;
  };
  month: number;
  year: number;
  grossSalary: number;
  deductions: number;
  netPay: number;
  status: 'draft' | 'published' | 'paid';
  paymentDate?: string;
  paymentMode?: string;
}

export interface HelpdeskReportItem {
  _id: string;
  ticketNumber: string;
  employee: {
    _id: string;
    firstName: string;
    lastName: string;
    employeeId: string;
    avatar?: string;
    department?: { _id: string; name: string };
    designation?: string;
  };
  assignedTo?: {
    _id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  resolvedBy?: {
    _id: string;
    firstName: string;
    lastName: string;
    avatar?: string;
  };
  category: string;
  priority: string;
  status: string;
  subject: string;
  createdAt: string;
  resolvedAt?: string;
  durationFormatted: string;
  durationHours?: string | null;
}

export interface HRMemberPerformance {
  _id: string;
  name: string;
  email: string;
  role: string;
  designation: string;
  avatar?: string;
  totalActions: number;
  leavesApproved: number;
  ticketsResolved: number;
  avgTatHours: number;
  avgTatFormatted: string;
  fastestTatFormatted: string;
  slowestTatFormatted: string;
  pendingBacklog: number;
  slaComplianceRate: number;
  rating: string;
  speedBadge: 'Fast' | 'On Track' | 'Needs Attention';
}

export interface HRActionLog {
  id: string;
  actionType: 'leave_decision' | 'query_resolution';
  title: string;
  details: string;
  targetEmployee: string;
  actorId: string;
  actorName: string;
  actorAvatar?: string;
  actorRole: string;
  requestedAt: string;
  actionAt: string;
  tatMs: number;
  tatHours: number;
  tatFormatted: string;
  withinSLA: boolean;
  status: string;
}

export interface HRPerformanceData {
  summary: {
    avgTatHours: number;
    avgTatFormatted: string;
    slaComplianceRate: number;
    totalActionsPerformed: number;
    pendingBacklogCount: number;
    activeHrCount: number;
  };
  hrMembers: HRMemberPerformance[];
  recentActions: HRActionLog[];
}

export interface ReportAnalyticsResponse {
  period: string;
  dateRange: { start: string | null; end: string | null };
  departments: Array<{ _id: string; name: string; description?: string }>;
  attendance: {
    summary: {
      totalRecords: number;
      presentCount: number;
      absentCount: number;
      lateCount: number;
      wfhCount: number;
      avgWorkHours: string;
      presentRate: number;
    };
    records: AttendanceReportItem[];
  };
  leaves: {
    summary: {
      totalApplications: number;
      pendingCount: number;
      approvedCount: number;
      rejectedCount: number;
      totalDaysTaken: number;
      byType: Record<string, number>;
    };
    records: LeaveReportItem[];
  };
  payroll: {
    summary: {
      totalEmployees: number;
      totalGrossSalary: number;
      totalDeductions: number;
      totalNetPay: number;
      avgSalary: number;
      paidCount: number;
      pendingCount: number;
    };
    records: PayrollReportItem[];
  };
  helpdesk: {
    summary: {
      totalTickets: number;
      openCount: number;
      inProgressCount: number;
      waitingCount: number;
      resolvedCount: number;
      avgResolutionHours: string;
      avgResolutionFormatted: string;
      resolutionRate: number;
    };
    records: HelpdeskReportItem[];
  };
  headcount: {
    summary: {
      totalHeadcount: number;
      departmentsCount: number;
      fullTimeCount: number;
    };
    departments: Array<{ name: string; count: number; percent: number }>;
  };
  hrPerformance?: HRPerformanceData | null;
  isAdmin: boolean;
}

export const reportService = {
  getReportAnalytics: async (params?: ReportFilterParams): Promise<ReportAnalyticsResponse> => {
    const res = await api.get(ENDPOINTS.REPORTS.ANALYTICS, { params });
    return res.data?.data;
  },
};

export default reportService;
