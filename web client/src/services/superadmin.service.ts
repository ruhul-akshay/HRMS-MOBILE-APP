import api from './api';
import type {
  Company,
  SubscriptionPlan,
  PromoCode,
  GovernmentPolicy,
  ComplianceSummary,
  SuperAdminDashboard,
} from '@/types';

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
}

export const companyService = {
  getAll: async (params?: { status?: string; plan?: string; search?: string; page?: number; limit?: number }) => {
    const res = await api.get('/companies', { params });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get(`/companies/${id}`);
    return res.data;
  },

  create: async (data: Partial<Company> & { adminEmail?: string }) => {
    const res = await api.post('/companies', data);
    return res.data;
  },

  update: async (id: string, data: Partial<Company>) => {
    const res = await api.put(`/companies/${id}`, data);
    return res.data;
  },

  toggleStatus: async (id: string) => {
    const res = await api.patch(`/companies/${id}/status`);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/companies/${id}`);
    return res.data;
  },

  createAdmin: async (companyId: string, data: { firstName: string; lastName?: string; email: string; password?: string; role?: 'admin' | 'hr' }) => {
    const res = await api.post(`/companies/${companyId}/admin`, data);
    return res.data;
  },

  assignPlan: async (companyId: string, data: {
    planId?: string;
    planName?: string;
    billingModel?: string;
    price?: number;
    pricePerUser?: number;
    maxEmployees?: number;
    features?: any;
    startDate?: string;
    endDate?: string;
    amountPaid?: number;
    paymentMethod?: string;
    autoRenew?: boolean;
  }) => {
    const res = await api.post(`/companies/${companyId}/assign-plan`, data);
    return res.data;
  },
};

export const planService = {
  getAllPlans: async () => {
    try {
      const res = await api.get('/plans/all');
      return res.data;
    } catch {
      const res = await api.get('/plans');
      return res.data;
    }
  },

  getActivePlans: async (billingModel?: string) => {
    const res = await api.get('/plans', { params: billingModel ? { billingModel } : {} });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await api.get(`/plans/${id}`);
    return res.data;
  },

  create: async (data: Partial<SubscriptionPlan>) => {
    const res = await api.post('/plans', data);
    return res.data;
  },

  update: async (id: string, data: Partial<SubscriptionPlan>) => {
    const res = await api.put(`/plans/${id}`, data);
    return res.data;
  },

  toggleStatus: async (id: string) => {
    const res = await api.patch(`/plans/${id}/status`);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/plans/${id}`);
    return res.data;
  },
};

export const promoCodeService = {
  getAll: async () => {
    const res = await api.get('/promocodes');
    return res.data;
  },

  create: async (data: Partial<PromoCode>) => {
    const res = await api.post('/promocodes', data);
    return res.data;
  },

  update: async (id: string, data: Partial<PromoCode>) => {
    const res = await api.put(`/promocodes/${id}`, data);
    return res.data;
  },

  toggleStatus: async (id: string) => {
    const res = await api.patch(`/promocodes/${id}/status`);
    return res.data;
  },

  delete: async (id: string) => {
    const res = await api.delete(`/promocodes/${id}`);
    return res.data;
  },
};

export const governmentPolicyService = {
  getPolicies: async () => {
    const res = await api.get('/government-policies');
    return res.data;
  },

  getSummary: async () => {
    const res = await api.get('/government-policies/summary');
    return res.data;
  },

  getPolicyById: async (id: string) => {
    const res = await api.get(`/government-policies/${id}`);
    return res.data;
  },

  createPolicy: async (data: Partial<GovernmentPolicy>) => {
    const res = await api.post('/government-policies', data);
    return res.data;
  },

  updatePolicy: async (id: string, data: Partial<GovernmentPolicy>) => {
    const res = await api.put(`/government-policies/${id}`, data);
    return res.data;
  },

  deletePolicy: async (id: string) => {
    const res = await api.delete(`/government-policies/${id}`);
    return res.data;
  },

  syncLivePolicies: async () => {
    const res = await api.post('/government-policies/sync-live');
    return res.data;
  },

  updateCompanyControl: async (id: string, data: any) => {
    const res = await api.put(`/government-policies/${id}/company-control`, data);
    return res.data;
  },
};

export const superAdminService = {
  getDashboard: async (): Promise<ApiResponse<SuperAdminDashboard>> => {
    const res = await api.get('/superadmin/dashboard');
    return res.data;
  },

  getAllAdmins: async () => {
    const res = await api.get('/superadmin/admins');
    return res.data;
  },

  getSystemHealth: async () => {
    const res = await api.get('/superadmin/health');
    return res.data;
  },

  getReports: async (params?: { range?: string; clientId?: string }): Promise<ApiResponse<any>> => {
    const res = await api.get('/superadmin/reports', { params });
    return res.data;
  },

  getSettings: async () => {
    const res = await api.get('/superadmin/settings');
    return res.data;
  },

  updateSettings: async (data: Record<string, any>) => {
    const res = await api.put('/superadmin/settings', data);
    return res.data;
  },

  getFeatures: async () => {
    const res = await api.get('/features');
    return res.data;
  },

  toggleFeature: async (featureKey: string, isEnabled: boolean, reason?: string) => {
    const res = await api.patch(`/features/${featureKey}/toggle`, { isEnabled, reason });
    return res.data;
  },

  getAuditLogs: async (params?: { limit?: number; page?: number; module?: string }) => {
    const res = await api.get('/audit-logs', { params });
    return res.data;
  },

  updateProfile: async (data: { firstName?: string; lastName?: string; phone?: string; avatar?: string; designation?: string }) => {
    const res = await api.put('/users/profile', data);
    return res.data;
  },

  changePassword: async (data: { currentPassword: string; newPassword: string }) => {
    const res = await api.put('/auth/change-password', data);
    return res.data;
  },
};
