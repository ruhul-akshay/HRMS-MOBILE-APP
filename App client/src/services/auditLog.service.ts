import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse } from '@/src/types';

export interface MobileAuditLog {
  _id: string;
  actorName: string;
  actorRole: string;
  action: string;
  module: string;
  targetDescription?: string;
  reason?: string;
  createdAt: string;
}

export const mobileAuditLogService = {
  getLogs: async (params?: { module?: string; action?: string; page?: number; limit?: number }) => {
    const res = await api.get(ENDPOINTS.AUDIT_LOGS.BASE, { params });
    return res.data as ApiResponse<{ logs: MobileAuditLog[]; total: number; page: number; limit: number }>;
  },

  getModules: async () => {
    const res = await api.get(ENDPOINTS.AUDIT_LOGS.MODULES);
    return res.data as ApiResponse<string[]>;
  },
};

export default mobileAuditLogService;
