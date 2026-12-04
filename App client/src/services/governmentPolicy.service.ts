import api from './api';
import { ENDPOINTS } from '../constants/api';
import { ApiResponse, GovernmentPolicy, ComplianceSummary } from '../types';

export const governmentPolicyService = {
  getPolicies: async (): Promise<ApiResponse<GovernmentPolicy[]>> => {
    const response = await api.get(ENDPOINTS.GOVERNMENT_POLICIES.BASE);
    return response.data;
  },

  getSummary: async (): Promise<ApiResponse<ComplianceSummary>> => {
    const response = await api.get(ENDPOINTS.GOVERNMENT_POLICIES.SUMMARY);
    return response.data;
  },

  getPolicyById: async (id: string): Promise<ApiResponse<GovernmentPolicy>> => {
    const response = await api.get(ENDPOINTS.GOVERNMENT_POLICIES.BY_ID(id));
    return response.data;
  },

  updateCompanyControl: async (
    id: string,
    data: {
      isEnabled?: boolean;
      complianceStatus?: 'compliant' | 'in_progress' | 'exempted' | 'audit_pending';
      customRate?: string;
      adminNotes?: string;
      acknowledgementRequired?: boolean;
    }
  ): Promise<ApiResponse<GovernmentPolicy>> => {
    const response = await api.put(ENDPOINTS.GOVERNMENT_POLICIES.UPDATE_COMPANY_CONTROL(id), data);
    return response.data;
  },

  acknowledgePolicy: async (id: string): Promise<ApiResponse<{ message: string }>> => {
    const response = await api.post(ENDPOINTS.GOVERNMENT_POLICIES.ACKNOWLEDGE(id));
    return response.data;
  },

  syncLivePolicies: async (): Promise<ApiResponse<{ message: string; syncTimestamp: string }>> => {
    const response = await api.post(ENDPOINTS.GOVERNMENT_POLICIES.SYNC_LIVE);
    return response.data;
  },

  createPolicy: async (data: Partial<GovernmentPolicy>): Promise<ApiResponse<GovernmentPolicy>> => {
    const response = await api.post(ENDPOINTS.GOVERNMENT_POLICIES.BASE, data);
    return response.data;
  },

  updatePolicy: async (id: string, data: Partial<GovernmentPolicy>): Promise<ApiResponse<GovernmentPolicy>> => {
    const response = await api.put(ENDPOINTS.GOVERNMENT_POLICIES.BY_ID(id), data);
    return response.data;
  },

  deletePolicy: async (id: string): Promise<ApiResponse<{ id: string }>> => {
    const response = await api.delete(ENDPOINTS.GOVERNMENT_POLICIES.BY_ID(id));
    return response.data;
  },
};

export default governmentPolicyService;
