import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, User, PaginatedResponse } from '@/src/types';

export const userService = {
  getAll: async (params?: any): Promise<ApiResponse<PaginatedResponse<User>>> => {
    const response = await api.get(ENDPOINTS.USERS.BASE, { params });
    return response.data;
  },

  getById: async (id: string): Promise<ApiResponse<User>> => {
    const response = await api.get(ENDPOINTS.USERS.BY_ID(id));
    return response.data;
  },

  create: async (data: any): Promise<ApiResponse<User>> => {
    const response = await api.post(ENDPOINTS.USERS.BASE, data);
    return response.data;
  },

  update: async (id: string, data: any): Promise<ApiResponse<User>> => {
    const response = await api.put(ENDPOINTS.USERS.BY_ID(id), data);
    return response.data;
  },

  remove: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(ENDPOINTS.USERS.BY_ID(id));
    return response.data;
  },

  updateMyProfile: async (data: any): Promise<ApiResponse<User>> => {
    const response = await api.put('/users/profile', data);
    return response.data;
  },

  getMyProfile: async (): Promise<ApiResponse<User>> => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  getMyTeam: async (): Promise<ApiResponse<{ team: any[]; summary: { totalMembers: number; presentToday: number; onLeaveToday: number; pendingApprovals: number } }>> => {
    const response = await api.get('/users/my-team');
    return response.data;
  },

  getMyTeamRequests: async (): Promise<ApiResponse<any[]>> => {
    const response = await api.get('/users/my-team-requests');
    return response.data;
  },
};
