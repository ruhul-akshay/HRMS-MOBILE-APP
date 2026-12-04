import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, Leave, PaginatedResponse, LeaveBalance } from '@/src/types';

export const leaveService = {
  apply: async (data: any): Promise<ApiResponse<Leave>> => {
    const response = await api.post(ENDPOINTS.LEAVES.APPLY, data);
    return response.data;
  },

  getMyLeaves: async (params?: any): Promise<ApiResponse<PaginatedResponse<Leave>>> => {
    try {
      const response = await api.get(ENDPOINTS.LEAVES.MY_LEAVES, { params });
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        // Fallback between /leaves/me and /leaves/my-leaves
        const fallback = ENDPOINTS.LEAVES.MY_LEAVES === '/leaves/me' ? '/leaves/my-leaves' : '/leaves/me';
        const response = await api.get(fallback, { params });
        return response.data;
      }
      throw err;
    }
  },

  getAllLeaves: async (params?: any): Promise<ApiResponse<PaginatedResponse<Leave>>> => {
    try {
      const response = await api.get(ENDPOINTS.LEAVES.ALL, { params });
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 404) {
        // Fallback between /leaves/all and /leaves
        const fallback = ENDPOINTS.LEAVES.ALL === '/leaves/all' ? '/leaves' : '/leaves/all';
        const response = await api.get(fallback, { params });
        return response.data;
      }
      throw err;
    }
  },

  approve: async (id: string, data?: any): Promise<ApiResponse<Leave>> => {
    try {
      const response = await api.put(ENDPOINTS.LEAVES.APPROVE(id), data);
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        const response = await api.patch(ENDPOINTS.LEAVES.APPROVE(id), data);
        return response.data;
      }
      throw err;
    }
  },

  reject: async (id: string, data?: any): Promise<ApiResponse<Leave>> => {
    try {
      const response = await api.put(ENDPOINTS.LEAVES.REJECT(id), data);
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        const response = await api.patch(ENDPOINTS.LEAVES.REJECT(id), data);
        return response.data;
      }
      throw err;
    }
  },

  cancel: async (id: string): Promise<ApiResponse<Leave>> => {
    try {
      const response = await api.put(ENDPOINTS.LEAVES.CANCEL(id));
      return response.data;
    } catch (err: any) {
      if (err?.response?.status === 404 || err?.response?.status === 405) {
        const response = await api.patch(ENDPOINTS.LEAVES.CANCEL(id));
        return response.data;
      }
      throw err;
    }
  },

  getBalance: async (): Promise<ApiResponse<LeaveBalance[]>> => {
    const response = await api.get(ENDPOINTS.LEAVES.BALANCE);
    return response.data;
  },

  getMyBalance: async (year?: number): Promise<any> => {
    try {
      const response = await api.get(ENDPOINTS.LEAVE_BALANCES.MY, { params: { year } });
      return response.data;
    } catch {
      const response = await api.get(ENDPOINTS.LEAVES.BALANCE);
      return response.data;
    }
  },

  getAllBalances: async (year?: number): Promise<any> => {
    const response = await api.get(ENDPOINTS.LEAVE_BALANCES.ALL, { params: { year } });
    return response.data;
  },

  getUserBalance: async (userId: string, year?: number): Promise<any> => {
    const response = await api.get(ENDPOINTS.LEAVE_BALANCES.BY_USER(userId), { params: { year } });
    return response.data;
  },

  updateUserBalance: async (userId: string, data: any): Promise<any> => {
    const response = await api.put(ENDPOINTS.LEAVE_BALANCES.BY_USER(userId), data);
    return response.data;
  },

  deleteUserBalance: async (userId: string, year?: number): Promise<any> => {
    const response = await api.delete(ENDPOINTS.LEAVE_BALANCES.BY_USER(userId), { params: { year } });
    return response.data;
  },

  adjustBalance: async (userId: string, data: { leaveType: string; adjustment: number; reason?: string; year?: number }): Promise<any> => {
    const response = await api.patch(ENDPOINTS.LEAVE_BALANCES.ADJUST(userId), data);
    return response.data;
  },

  bulkAdjustBalances: async (data: any): Promise<any> => {
    const response = await api.post(ENDPOINTS.LEAVE_BALANCES.BULK_ADJUST, data);
    return response.data;
  },

  getPolicy: async (): Promise<any> => {
    const response = await api.get(ENDPOINTS.LEAVE_BALANCES.POLICY);
    return response.data;
  },

  updatePolicy: async (data: any): Promise<any> => {
    const response = await api.put(ENDPOINTS.LEAVE_BALANCES.POLICY, data);
    return response.data;
  },

  previewCarryForward: async (data: { fromYear: number; toYear: number }): Promise<any> => {
    const response = await api.post(ENDPOINTS.LEAVE_BALANCES.CARRY_FORWARD_PREVIEW, data);
    return response.data;
  },

  executeCarryForward: async (data: { fromYear: number; toYear: number }): Promise<any> => {
    const response = await api.post(ENDPOINTS.LEAVE_BALANCES.CARRY_FORWARD_EXECUTE, data);
    return response.data;
  },

  getLeaveTypes: async (): Promise<any> => {
    const response = await api.get(ENDPOINTS.LEAVE_TYPES.BASE);
    return response.data;
  },

  createLeaveType: async (data: any): Promise<any> => {
    const response = await api.post(ENDPOINTS.LEAVE_TYPES.BASE, data);
    return response.data;
  },

  updateLeaveType: async (id: string, data: any): Promise<any> => {
    const response = await api.put(ENDPOINTS.LEAVE_TYPES.BY_ID(id), data);
    return response.data;
  },

  deleteLeaveType: async (id: string): Promise<any> => {
    const response = await api.delete(ENDPOINTS.LEAVE_TYPES.BY_ID(id));
    return response.data;
  },
};

export default leaveService;
