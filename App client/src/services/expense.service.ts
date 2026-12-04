import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse } from '@/src/types';

export interface MobileExpenseClaim {
  _id: string;
  title: string;
  category: string;
  amount: number;
  currency?: string;
  expenseDate: string;
  description: string;
  projectCode?: string;
  status: string;
  approvalStage?: string;
  managerApproval?: {
    status: string;
    approvedByName?: string;
    remarks?: string;
  };
  hrApproval?: {
    status: string;
    approvedByName?: string;
    remarks?: string;
  };
  approvedAmount?: number;
  createdAt: string;
}

export const expenseService = {
  submit: async (data: {
    title: string;
    category: string;
    amount: number;
    expenseDate: string;
    description: string;
    projectCode?: string;
  }): Promise<ApiResponse<MobileExpenseClaim>> => {
    const res = await api.post(ENDPOINTS.EXPENSES.BASE, data);
    return res.data;
  },

  getMyExpenses: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.EXPENSES.MY, { params });
    return res.data as ApiResponse<{ expenses: MobileExpenseClaim[]; total: number; page: number; limit: number }>;
  },

  getAllExpenses: async (params?: { status?: string; category?: string; page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.EXPENSES.BASE, { params });
    return res.data as ApiResponse<{ expenses: MobileExpenseClaim[]; total: number; page: number; limit: number }>;
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string; approvedAmount?: number }) => {
    const res = await api.patch(ENDPOINTS.EXPENSES.STATUS(id), data);
    return res.data;
  },
};

export default expenseService;
