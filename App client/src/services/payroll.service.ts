import api from './api';
import { PaySlip, ApiResponse, PayrollSummary } from '@/src/types';

export const payrollService = {
  // Employee: get my payslips
  getMyPayslips: (year?: number) =>
    api.get<ApiResponse<PaySlip[]>>('/payroll/my', { params: year ? { year } : {} }),

  // Admin/HR: get all company payroll
  getAllPayroll: (params?: { month?: number; year?: number; userId?: string; status?: string }) =>
    api.get<ApiResponse<PaySlip[]>>('/payroll', { params }),

  // Get payroll summary (admin/hr)
  getPayrollSummary: (params?: { month?: number; year?: number }) =>
    api.get<ApiResponse<PayrollSummary[]>>('/payroll/summary', { params }),

  // Get single payslip
  getPayslip: (id: string) =>
    api.get<ApiResponse<PaySlip>>(`/payroll/${id}`),

  // Generate payslip (admin/hr)
  generate: (data: {
    userId: string;
    month: number;
    year: number;
    salary?: Partial<PaySlip['salary']>;
    deductions?: Partial<PaySlip['deductions']>;
    attendance?: Partial<PaySlip['attendance']>;
    remarks?: string;
  }) =>
    api.post<ApiResponse<PaySlip>>('/payroll', data),

  // Publish payslip
  publish: (id: string) =>
    api.patch<ApiResponse<PaySlip>>(`/payroll/${id}/publish`),

  // Mark as paid
  markPaid: (id: string, data?: { paymentDate?: string; paymentMode?: string }) =>
    api.patch<ApiResponse<PaySlip>>(`/payroll/${id}/paid`, data),
};
