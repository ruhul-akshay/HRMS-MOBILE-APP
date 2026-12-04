import api from './api';
import { ApiResponse } from '@/src/types';

export interface LoanApplication {
  _id?: string;
  id?: string;
  user?: any;
  companyId?: string;
  loanType: string;
  amount: number;
  tenureMonths: number;
  interestRate: number;
  monthlyEmi: number;
  totalRepayment: number;
  reason: string;
  disbursementAccount?: string;
  guarantor?: string;
  supportingDoc?: string;
  status: 'pending' | 'approved' | 'rejected' | 'disbursed' | 'closed';
  approvedBy?: any;
  adminRemarks?: string;
  deductionStartMonth?: string;
  createdAt?: string;
}

export const loanService = {
  apply: async (data: Partial<LoanApplication>): Promise<ApiResponse<LoanApplication>> => {
    const response = await api.post('/loans', data);
    return response.data;
  },

  getMyLoans: async (): Promise<ApiResponse<LoanApplication[]>> => {
    const response = await api.get('/loans/my');
    return response.data;
  },

  getAllLoans: async (params?: { status?: string }): Promise<ApiResponse<LoanApplication[]>> => {
    const response = await api.get('/loans', { params });
    return response.data;
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string; deductionStartMonth?: string }): Promise<ApiResponse<LoanApplication>> => {
    const response = await api.patch(`/loans/${id}/status`, data);
    return response.data;
  },
};
