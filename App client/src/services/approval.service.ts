import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse } from '@/src/types';

export const mobileApprovalService = {
  getQueue: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.APPROVALS.QUEUE, { params });
    return res.data;
  },

  getMyRequests: async (params?: { status?: string; page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.APPROVALS.MY_REQUESTS, { params });
    return res.data;
  },

  processDecision: async (id: string, data: { decision: 'approved' | 'rejected' | 'returned'; remarks?: string; approvedAmount?: number }) => {
    const res = await api.post(ENDPOINTS.APPROVALS.DECISION(id), data);
    return res.data;
  },

  getWorkflows: async () => {
    const res = await api.get(ENDPOINTS.APPROVALS.WORKFLOWS);
    return res.data;
  },
};

export default mobileApprovalService;
