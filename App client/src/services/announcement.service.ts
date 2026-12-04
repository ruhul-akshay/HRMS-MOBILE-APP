import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, Announcement, PaginatedResponse } from '@/src/types';

export const announcementService = {
  getAll: async (params?: any): Promise<ApiResponse<PaginatedResponse<Announcement>>> => {
    const response = await api.get(ENDPOINTS.ANNOUNCEMENTS.BASE, { params });
    return response.data;
  },

  create: async (data: any): Promise<ApiResponse<Announcement>> => {
    const response = await api.post(ENDPOINTS.ANNOUNCEMENTS.BASE, data);
    return response.data;
  },

  update: async (id: string, data: any): Promise<ApiResponse<Announcement>> => {
    const response = await api.put(ENDPOINTS.ANNOUNCEMENTS.BY_ID(id), data);
    return response.data;
  },

  remove: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(ENDPOINTS.ANNOUNCEMENTS.BY_ID(id));
    return response.data;
  },
};
