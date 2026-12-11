import api from './api';
import type {
  Attendance,
  AttendanceConfig,
  AttendanceReport,
  Leave,
  PaySlip,
  Department,
  Holiday,
  Announcement,
  HelpdeskTicket,
  LoanApplication,
  AllowanceClaim,
  OutDutyRequest,
  CompanySubscriptionDetails,
  GovernmentPolicy,
} from '@/types';

export const adminAttendanceService = {
  getAll: async (params?: { startDate?: string; endDate?: string; userId?: string; status?: string; page?: number; limit?: number }) => {
    try {
      const res = await api.get('/attendance/all', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getReport: async (params?: { month?: number; year?: number; departmentId?: string }) => {
    try {
      const res = await api.get('/attendance/report', { params });
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  getConfig: async () => {
    try {
      const res = await api.get('/attendance/config');
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  updateConfig: async (data: Partial<AttendanceConfig>) => {
    const res = await api.put('/attendance/config', data);
    return res.data;
  },

  adjustAttendance: async (id: string, data: Partial<Attendance>) => {
    const res = await api.put(`/attendance/${id}`, data);
    return res.data;
  },
};

export const adminLeaveService = {
  getAll: async (params?: {
    status?: string;
    leaveType?: string;
    search?: string;
    employee?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }) => {
    try {
      const res = await api.get('/leaves', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  approve: async (id: string, data?: { remarks?: string; approvalStage?: 'manager' | 'hr' }) => {
    try {
      const res = await api.put(`/leaves/${id}/approve`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/leaves/${id}/approve`, data);
      return res.data;
    }
  },

  reject: async (id: string, data?: { remarks?: string }) => {
    try {
      const res = await api.put(`/leaves/${id}/reject`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/leaves/${id}/reject`, data);
      return res.data;
    }
  },
};

export const adminApprovalsService = {
  // Loans
  getLoans: async (params?: any) => {
    try {
      const res = await api.get('/loans', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },
  approveLoan: async (id: string, data?: any) => {
    try {
      const res = await api.put(`/loans/${id}/approve`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/loans/${id}/approve`, data);
      return res.data;
    }
  },
  rejectLoan: async (id: string, data?: any) => {
    try {
      const res = await api.put(`/loans/${id}/reject`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/loans/${id}/reject`, data);
      return res.data;
    }
  },

  // Allowances
  getAllowances: async (params?: any) => {
    try {
      const res = await api.get('/allowances', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },
  approveAllowance: async (id: string, data?: any) => {
    try {
      const res = await api.put(`/allowances/${id}/approve`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/allowances/${id}/approve`, data);
      return res.data;
    }
  },
  rejectAllowance: async (id: string, data?: any) => {
    try {
      const res = await api.put(`/allowances/${id}/reject`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/allowances/${id}/reject`, data);
      return res.data;
    }
  },

  // OutDuty
  getOutDuty: async (params?: any) => {
    try {
      const res = await api.get('/outduty', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },
  approveOutDuty: async (id: string, data?: any) => {
    try {
      const res = await api.put(`/outduty/${id}/approve`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/outduty/${id}/approve`, data);
      return res.data;
    }
  },
  rejectOutDuty: async (id: string, data?: any) => {
    try {
      const res = await api.put(`/outduty/${id}/reject`, data);
      return res.data;
    } catch {
      const res = await api.patch(`/outduty/${id}/reject`, data);
      return res.data;
    }
  },
};

export const adminPayrollService = {
  getAll: async (params?: { month?: number; year?: number }) => {
    try {
      const res = await api.get('/payroll', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  generate: async (data: { month: number; year: number }) => {
    const res = await api.post('/payroll/generate', data);
    return res.data;
  },

  getSummary: async (month?: number, year?: number) => {
    try {
      const res = await api.get('/payroll/summary', { params: { month, year } });
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },
};

export const adminDepartmentService = {
  getAll: async () => {
    try {
      const res = await api.get('/departments');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  create: async (data: { name: string; description?: string }) => {
    const res = await api.post('/departments', data);
    return res.data;
  },

  update: async (id: string, data: Partial<Department>) => {
    const res = await api.put(`/departments/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/departments/${id}`);
    return res.data;
  },
};

export const adminHolidayService = {
  getAll: async (params?: { year?: number }) => {
    try {
      const res = await api.get('/holidays', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  create: async (data: { name: string; date: string; type?: string; description?: string }) => {
    const res = await api.post('/holidays', data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/holidays/${id}`);
    return res.data;
  },
};

export const adminAnnouncementService = {
  getAll: async () => {
    try {
      const res = await api.get('/announcements');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  create: async (data: { title: string; content: string; priority?: 'low' | 'medium' | 'high' }) => {
    const res = await api.post('/announcements', data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/announcements/${id}`);
    return res.data;
  },
};

export const adminHelpdeskService = {
  getAll: async (params?: { status?: string; priority?: string; category?: string; page?: number; limit?: number }) => {
    try {
      const res = await api.get('/helpdesk', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getById: async (id: string) => {
    const res = await api.get(`/helpdesk/${id}`);
    return res.data;
  },

  reply: async (id: string, data: { message: string }) => {
    const res = await api.post(`/helpdesk/${id}/reply`, data);
    return res.data;
  },

  updateStatus: async (id: string, data: { status: string; resolutionNotes?: string }) => {
    const res = await api.put(`/helpdesk/${id}/status`, data);
    return res.data;
  },
};

export const adminRolePermissionService = {
  getAll: async () => {
    try {
      const res = await api.get('/roles-permissions');
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  update: async (role: string, permissions: Record<string, boolean>) => {
    const res = await api.put(`/roles-permissions/${role}`, { permissions });
    return res.data;
  },
};

export const adminSubscriptionService = {
  getMySubscription: async (): Promise<{ success: boolean; data: CompanySubscriptionDetails }> => {
    const res = await api.get('/companies/my/subscription');
    return res.data;
  },
};

// ─── Feature Management Service ──────────────────────────────────────────────

export interface Feature {
  _id: string;
  key: string;
  name: string;
  description?: string;
  category: string;
  parentKey?: string | null;
  dependencies?: string[];
  isGlobal?: boolean;
  defaultEnabled: boolean;
  canBeDisabledBy: string[];
  isCritical: boolean;
  isEnabled: boolean; // effective state (with company override)
  override?: {
    isEnabled: boolean;
    reason?: string;
    updatedAt?: string;
  } | null;
}

export const adminFeatureService = {
  getAll: async (): Promise<{ success: boolean; data: Feature[] }> => {
    try {
      const res = await api.get('/features');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  toggle: async (featureKey: string, isEnabled: boolean, reason?: string): Promise<{ success: boolean; data: unknown; message?: string }> => {
    const res = await api.patch(`/features/${featureKey}/toggle`, { isEnabled, reason });
    return res.data;
  },

  seedDefaults: async (): Promise<{ success: boolean; data: unknown }> => {
    const res = await api.post('/features/seed');
    return res.data;
  },
};

// ─── Expense Service (Admin) ──────────────────────────────────────────────────

export const adminExpenseService = {
  getAll: async (params?: { status?: string; category?: string; page?: number; limit?: number }) => {
    try {
      const res = await api.get('/expenses', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string; approvedAmount?: number }) => {
    const res = await api.patch(`/expenses/${id}/status`, data);
    return res.data;
  },
};

// ─── Regularization Service (Admin) ──────────────────────────────────────────

export const adminRegularizationService = {
  getAll: async (params?: { status?: string; page?: number; limit?: number }) => {
    try {
      const res = await api.get('/regularization', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string }) => {
    const res = await api.patch(`/regularization/${id}/status`, data);
    return res.data;
  },
};

// ─── Audit Log Service (Admin) ────────────────────────────────────────────────

export interface AuditLogItem {
  _id: string;
  actor: {
    _id: string;
    firstName: string;
    lastName: string;
    employeeId?: string;
    role: string;
  };
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  targetId?: string;
  targetModel?: string;
  targetDescription?: string;
  previousState?: any;
  newState?: any;
  reason?: string;
  success: boolean;
  createdAt: string;
}

export const adminAuditLogService = {
  getLogs: async (params?: { module?: string; action?: string; from?: string; to?: string; page?: number; limit?: number }) => {
    try {
      const res = await api.get('/audit-logs', { params });
      return res.data as { success: boolean; data: { logs: AuditLogItem[]; total: number; page: number; limit: number } };
    } catch {
      return { success: false, data: { logs: [], total: 0, page: 1, limit: 20 } };
    }
  },

  getModules: async () => {
    try {
      const res = await api.get('/audit-logs/modules');
      return res.data as { success: boolean; data: string[] };
    } catch {
      return { success: false, data: [] };
    }
  },
};

// ─── Approval Workflow Service (Admin) ────────────────────────────────────────

export const adminApprovalWorkflowService = {
  getWorkflows: async () => {
    const res = await api.get('/approvals/workflows');
    return res.data;
  },

  getWorkflowByType: async (requestType: string) => {
    const res = await api.get(`/approvals/workflows/${requestType}`);
    return res.data;
  },

  upsertWorkflow: async (data: any) => {
    const res = await api.post('/approvals/workflows', data);
    return res.data;
  },

  getQueue: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get('/approvals/queue', { params });
    return res.data;
  },

  processDecision: async (id: string, data: { decision: 'approved' | 'rejected' | 'returned'; remarks?: string; approvedAmount?: number }) => {
    const res = await api.post(`/approvals/${id}/decision`, data);
    return res.data;
  },
};

// ─── Dashboard Service (Admin) ──────────────────────────────────────────────────

export const adminDashboardService = {
  getStats: async () => {
    const res = await api.get('/dashboard/admin');
    return res.data;
  },
};

// ─── Leave Balance & Carry Forward Policy Service (Admin / HR) ───────────────

export const adminLeaveBalanceService = {
  getAll: async (params?: { year?: number; department?: string; search?: string }) => {
    try {
      const res = await api.get('/leave-balances', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getUserBalance: async (userId: string, year?: number) => {
    const res = await api.get(`/leave-balances/${userId}`, { params: { year } });
    return res.data;
  },

  updateUserBalance: async (
    userId: string,
    data: { balances?: any; carryForward?: number; notes?: string; reason?: string; year?: number }
  ) => {
    const res = await api.put(`/leave-balances/${userId}`, data);
    return res.data;
  },

  deleteUserBalance: async (userId: string, year?: number) => {
    const res = await api.delete(`/leave-balances/${userId}`, { params: { year } });
    return res.data;
  },

  adjustBalance: async (
    userId: string,
    data: { leaveType: string; adjustment: number; reason?: string; year?: number }
  ) => {
    const res = await api.patch(`/leave-balances/${userId}/adjust`, data);
    return res.data;
  },

  bulkAdjust: async (data: {
    userIds?: string[];
    all?: boolean;
    departmentId?: string;
    designation?: string;
    role?: string;
    action: 'adjust' | 'set' | 'reset';
    leaveType?: string;
    value?: number;
    year?: number;
    reason?: string;
  }) => {
    const res = await api.post('/leave-balances/bulk-adjust', data);
    return res.data;
  },

  getPolicy: async () => {
    try {
      const res = await api.get('/leave-balances/policy');
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  updatePolicy: async (data: { carryForward?: any; defaultAllocations?: any }) => {
    const res = await api.put('/leave-balances/policy', data);
    return res.data;
  },

  previewCarryForward: async (data: { fromYear: number; toYear: number; userIds?: string[] }) => {
    const res = await api.post('/leave-balances/carry-forward/preview', data);
    return res.data;
  },

  executeCarryForward: async (data: { fromYear: number; toYear: number; selectedUserIds?: string[] }) => {
    const res = await api.post('/leave-balances/carry-forward/execute', data);
    return res.data;
  },
};

// ─── Leave Categories / Types Service (Admin / HR) ───────────────────────────

export const adminLeaveTypeService = {
  getAll: async (params?: { activeOnly?: boolean }) => {
    try {
      const res = await api.get('/leave-types', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  create: async (data: any) => {
    const res = await api.post('/leave-types', data);
    return res.data;
  },

  update: async (id: string, data: any) => {
    const res = await api.put(`/leave-types/${id}`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/leave-types/${id}`);
    return res.data;
  },
};




