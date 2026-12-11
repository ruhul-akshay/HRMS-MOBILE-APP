import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse } from '@/src/types';

export interface MobileRegularization {
  _id: string;
  user?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    employeeId?: string;
    designation?: string;
  };
  date: string;
  originalStatus?: string;
  originalCheckIn?: string;
  originalCheckOut?: string;
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  requestedStatus: string;
  workType: string;
  reason: string;
  status: string;
  approvalStage?: string;
  adminRemarks?: string;
  managerApproval?: {
    status: string;
    approvedByName?: string;
    approvedAt?: string;
    remarks?: string;
  };
  hrApproval?: {
    status: string;
    approvedByName?: string;
    approvedAt?: string;
    remarks?: string;
  };
  createdAt: string;
}

export const regularizationService = {
  submit: async (data: {
    date: string;
    requestedCheckIn?: string;
    requestedCheckOut?: string;
    requestedStatus?: string;
    workType?: string;
    reason: string;
  }): Promise<ApiResponse<MobileRegularization>> => {
    const res = await api.post(ENDPOINTS.REGULARIZATION.BASE, data);
    return res.data;
  },

  getMyRegularizations: async (params?: { page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.REGULARIZATION.MY, { params });
    return res.data as ApiResponse<{ regularizations: MobileRegularization[]; total: number; page: number; limit: number }>;
  },

  getAllRegularizations: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.REGULARIZATION.BASE, { params });
    return res.data as ApiResponse<{ regularizations: MobileRegularization[]; total: number; page: number; limit: number }>;
  },

  updateStatus: async (id: string, data: { status: string; adminRemarks?: string }) => {
    const res = await api.patch(ENDPOINTS.REGULARIZATION.STATUS(id), data);
    return res.data;
  },
};

export default regularizationService;
