import api from './api';
import { Company, ApiResponse, SuperAdminDashboard, CompanySubscriptionDetails } from '@/src/types';

export const companyService = {
  // Get all companies (super admin)
  getAll: (params?: { status?: string; plan?: string; search?: string; page?: number; limit?: number }) =>
    api.get<ApiResponse<{ companies: Company[]; total: number; page: number; totalPages: number }>>('/companies', { params }),

  // Get single company
  getById: (id: string) =>
    api.get<ApiResponse<Company>>(`/companies/${id}`),

  // Create company
  create: (data: Partial<Company>) =>
    api.post<ApiResponse<Company>>('/companies', data),

  // Update company
  update: (id: string, data: Partial<Company>) =>
    api.put<ApiResponse<Company>>(`/companies/${id}`, data),

  // Toggle active/inactive
  toggleStatus: (id: string) =>
    api.patch<ApiResponse<Company>>(`/companies/${id}/status`),

  // Delete company
  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/companies/${id}`),

  // Create first admin for a company
  createAdmin: (companyId: string, data: { firstName: string; lastName?: string; email: string; password: string; role?: 'admin' | 'hr' }) =>
    api.post<ApiResponse<any>>(`/companies/${companyId}/admin`, data),

  // Assign or customize subscription plan for a company (Super Admin)
  assignPlan: (companyId: string, data: {
    planId?: string;
    planName?: string;
    billingModel?: string;
    price?: number;
    pricePerUser?: number;
    maxEmployees?: number;
    startDate?: string;
    endDate?: string;
    features?: any;
    amountPaid?: number;
    paymentMethod?: string;
    autoRenew?: boolean;
  }) =>
    api.post<ApiResponse<Company>>(`/companies/${companyId}/assign-plan`, data),

  // Get current company's subscription info (HR/Admin)
  getMySubscription: () =>
    api.get<ApiResponse<CompanySubscriptionDetails>>('/companies/my/subscription'),
};

export const superAdminService = {
  getDashboard: () =>
    api.get<ApiResponse<SuperAdminDashboard>>('/superadmin/dashboard'),

  getAllAdmins: () =>
    api.get<ApiResponse<any[]>>('/superadmin/admins'),

  getSystemHealth: () =>
    api.get<ApiResponse<any>>('/superadmin/health'),
};
