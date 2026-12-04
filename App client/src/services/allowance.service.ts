import api from './api';
import { ApiResponse } from '@/src/types';

export interface AllowanceClaim {
  _id?: string;
  id?: string;
  user?: any;
  companyId?: string;
  category: 'travel_conveyance' | 'food_meal' | 'internet_mobile' | 'medical_health' | 'relocation' | 'special_project' | 'other';
  amount: number;
  expenseDate: string;
  merchantName: string;
  invoiceNumber?: string;
  description: string;
  projectCode?: string;
  payoutMode?: string;
  billReceipt?: string;
  status: 'pending' | 'approved' | 'rejected' | 'settled';
  approvedBy?: any;
  adminRemarks?: string;
  settledMonth?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AllowanceSummary {
  totalQuota: number;
  totalClaimed: number;
  totalApproved: number;
  totalPending: number;
  remainingQuota: number;
}

export const allowanceService = {
  apply: async (data: Partial<AllowanceClaim>): Promise<ApiResponse<AllowanceClaim>> => {
    const response = await api.post('/allowances', data);
    return response.data;
  },

  getMyAllowances: async (): Promise<ApiResponse<{ claims: AllowanceClaim[]; summary: AllowanceSummary }>> => {
    const response = await api.get('/allowances/my');
    return response.data;
  },

  getAllAllowances: async (params?: { status?: string; category?: string }): Promise<ApiResponse<AllowanceClaim[]>> => {
    const response = await api.get('/allowances', { params });
    return response.data;
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string; settledMonth?: string }): Promise<ApiResponse<AllowanceClaim>> => {
    const response = await api.patch(`/allowances/${id}/status`, data);
    return response.data;
  },
};
