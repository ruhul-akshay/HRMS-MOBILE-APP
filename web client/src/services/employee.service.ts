import api from './api';
import type {
  Attendance,
  AttendanceConfig,
  Leave,
  LeaveBalance,
  LoanApplication,
  AllowanceClaim,
  OutDutyRequest,
  PaySlip,
  EmployeeDocument,
  HelpdeskTicket,
  GovernmentPolicy,
  User,
} from '@/types';

export const employeeAttendanceService = {
  checkIn: async (data: { workMode?: string; coordinates?: { latitude: number; longitude: number }; selfieImage?: string }) => {
    try {
      const res = await api.post('/attendance/check-in', data);
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  checkOut: async (data: { workMode?: string; coordinates?: { latitude: number; longitude: number }; selfieImage?: string }) => {
    try {
      const res = await api.post('/attendance/check-out', data);
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  getTodayStatus: async () => {
    try {
      const res = await api.get('/attendance/today');
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  getMyAttendance: async (params?: { month?: number; year?: number; startDate?: string; endDate?: string; limit?: number; page?: number }) => {
    try {
      const res = await api.get('/attendance/my-history', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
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
};

export const employeeLeaveService = {
  getMyLeaves: async () => {
    try {
      const res = await api.get('/leaves/me');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getBalance: async () => {
    try {
      const res = await api.get('/leaves/balance');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  apply: async (data: Partial<Leave>) => {
    const res = await api.post('/leaves/apply', data);
    return res.data;
  },

  cancel: async (id: string) => {
    const res = await api.put(`/leaves/${id}/cancel`);
    return res.data;
  },
};

export const employeeRequestsService = {
  // Loans
  getMyLoans: async () => {
    try {
      const res = await api.get('/loans/my-loans');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  applyLoan: async (data: Partial<LoanApplication>) => {
    const res = await api.post('/loans/apply', data);
    return res.data;
  },

  // Allowances & Expense Claims
  getMyAllowances: async () => {
    try {
      const res = await api.get('/allowances/my-allowances');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  claimAllowance: async (data: Partial<AllowanceClaim>) => {
    const res = await api.post('/allowances/apply', data);
    return res.data;
  },

  // Out-Duty Travel Passes
  getMyOutDuty: async () => {
    try {
      const res = await api.get('/outduty/my-outduty');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  applyOutDuty: async (data: Partial<OutDutyRequest>) => {
    const res = await api.post('/outduty/apply', data);
    return res.data;
  },
};

export const employeePayrollService = {
  getMyPayslips: async () => {
    try {
      const res = await api.get('/payroll/my-payslips');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },
};

export const employeeDocumentService = {
  getMyDocuments: async () => {
    try {
      const res = await api.get('/documents/my');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getAllDocuments: async (params?: { category?: string; status?: string; userId?: string }) => {
    try {
      const res = await api.get('/documents', { params });
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getUserDocuments: async (userId: string) => {
    try {
      const res = await api.get(`/documents/user/${userId}`);
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  getRequirements: async (userId?: string) => {
    try {
      const url = userId ? `/documents/requirements/${userId}` : '/documents/requirements';
      const res = await api.get(url);
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  upload: async (data: Partial<EmployeeDocument> & { userId?: string }) => {
    const res = await api.post('/documents', data);
    return res.data;
  },

  verify: async (id: string, data: { status: 'verified' | 'rejected'; notes?: string; rejectionReason?: string }) => {
    const res = await api.patch(`/documents/${id}/verify`, data);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/documents/${id}`);
    return res.data;
  },
};

export const employeeHelpdeskService = {
  getMyTickets: async () => {
    try {
      const res = await api.get('/helpdesk/my-tickets');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  create: async (data: Partial<HelpdeskTicket>) => {
    const res = await api.post('/helpdesk', data);
    return res.data;
  },

  reply: async (id: string, message: string) => {
    const res = await api.post(`/helpdesk/${id}/reply`, { message });
    return res.data;
  },
};

export const employeeProfileService = {
  getMyProfile: async () => {
    try {
      const res = await api.get('/users/profile');
      return res.data;
    } catch {
      return { success: false, data: null };
    }
  },

  updateProfile: async (data: Partial<User>) => {
    const res = await api.put('/users/profile', data);
    return res.data;
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    const res = await api.put('/auth/change-password', data);
    return res.data;
  },
};

export const employeePolicyService = {
  getPolicies: async () => {
    try {
      const res = await api.get('/government-policies');
      return res.data;
    } catch {
      return { success: false, data: [] };
    }
  },

  acknowledge: async (id: string) => {
    const res = await api.post(`/government-policies/${id}/acknowledge`);
    return res.data;
  },
};

// ─── Expense Service (Employee) ───────────────────────────────────────────────

export interface ExpenseClaim {
  _id: string;
  title: string;
  category: string;
  amount: number;
  currency: string;
  expenseDate: string;
  description: string;
  receipts?: { name: string; url: string }[];
  projectCode?: string;
  status: 'draft' | 'submitted' | 'pending_manager' | 'pending_hr' | 'approved' | 'rejected' | 'paid';
  approvalStage?: string;
  managerApproval?: { status: string; approvedByName?: string; approvedAt?: string; remarks?: string };
  hrApproval?: { status: string; approvedByName?: string; approvedAt?: string; remarks?: string };
  approvedAmount?: number;
  adminRemarks?: string;
  createdAt?: string;
}

export const employeeExpenseService = {
  getMyExpenses: async (params?: { status?: string; page?: number; limit?: number }) => {
    try {
      const res = await api.get('/expenses/my', { params });
      return res.data as { success: boolean; data: { expenses: ExpenseClaim[]; total: number; page: number; limit: number } };
    } catch {
      return { success: false, data: { expenses: [], total: 0, page: 1, limit: 10 } };
    }
  },

  submit: async (data: {
    title: string;
    category: string;
    amount: number;
    expenseDate: string;
    description: string;
    projectCode?: string;
    receipts?: { name: string; url: string }[];
  }) => {
    const res = await api.post('/expenses', data);
    return res.data;
  },
};

// ─── Regularization Service (Employee) ───────────────────────────────────────

export interface RegularizationRequest {
  _id: string;
  date: string;
  originalStatus?: string;
  originalCheckIn?: string;
  originalCheckOut?: string;
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  requestedStatus: string;
  reason: string;
  workType: string;
  status: 'pending' | 'pending_manager' | 'pending_hr' | 'approved' | 'rejected';
  approvalStage?: string;
  adminRemarks?: string;
  managerApproval?: { status: string; approvedByName?: string; approvedAt?: string; remarks?: string };
  hrApproval?: { status: string; approvedByName?: string; approvedAt?: string; remarks?: string };
  createdAt?: string;
}

export const employeeRegularizationService = {
  getMyRequests: async (params?: { page?: number; limit?: number }) => {
    try {
      const res = await api.get('/regularization/my', { params });
      return res.data as { success: boolean; data: { regularizations: RegularizationRequest[]; total: number } };
    } catch {
      return { success: false, data: { regularizations: [], total: 0 } };
    }
  },

  submit: async (data: {
    date: string;
    requestedCheckIn?: string;
    requestedCheckOut?: string;
    requestedStatus?: string;
    reason: string;
    workType?: string;
  }) => {
    const res = await api.post('/regularization', data);
    return res.data;
  },
};

// ─── Password Reset Service ───────────────────────────────────────────────────

export const passwordResetService = {
  requestReset: async (email: string) => {
    const res = await api.post('/password-reset/request', { email });
    return res.data;
  },

  confirmReset: async (token: string, newPassword: string) => {
    const res = await api.post('/password-reset/reset', { token, newPassword });
    return res.data;
  },
};
