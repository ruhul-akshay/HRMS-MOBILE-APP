import api from './api';
import { SubscriptionPlan, ApiResponse } from '@/src/types';

export const planService = {
  // Get active plans (HR/Admin & Super Admin)
  getActivePlans: (billingModel?: string) =>
    api.get<ApiResponse<SubscriptionPlan[]>>('/plans', {
      params: billingModel ? { billingModel } : {}
    }),

  // Get all plans including inactive (Super Admin)
  getAllPlans: () =>
    api.get<ApiResponse<SubscriptionPlan[]>>('/plans/all'),

  // Get plan by ID
  getById: (id: string) =>
    api.get<ApiResponse<SubscriptionPlan>>(`/plans/${id}`),

  // Create plan (Super Admin)
  create: (data: Partial<SubscriptionPlan>) =>
    api.post<ApiResponse<SubscriptionPlan>>('/plans', data),

  // Update plan (Super Admin)
  update: (id: string, data: Partial<SubscriptionPlan>) =>
    api.put<ApiResponse<SubscriptionPlan>>(`/plans/${id}`, data),

  // Toggle active/inactive
  toggleStatus: (id: string) =>
    api.patch<ApiResponse<SubscriptionPlan>>(`/plans/${id}/status`),

  // Delete plan
  delete: (id: string) =>
    api.delete<ApiResponse<null>>(`/plans/${id}`),
};
