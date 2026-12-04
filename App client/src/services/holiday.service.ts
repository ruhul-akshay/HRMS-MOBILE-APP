import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, Holiday, PaginatedResponse } from '@/src/types';

export const holidayService = {
  getAll: async (params?: any): Promise<ApiResponse<PaginatedResponse<Holiday>>> => {
    const response = await api.get(ENDPOINTS.HOLIDAYS.BASE, { params });
    return response.data;
  },

  create: async (data: any): Promise<ApiResponse<Holiday>> => {
    const response = await api.post(ENDPOINTS.HOLIDAYS.BASE, data);
    return response.data;
  },

  update: async (id: string, data: any): Promise<ApiResponse<Holiday>> => {
    const response = await api.put(ENDPOINTS.HOLIDAYS.BY_ID(id), data);
    return response.data;
  },

  remove: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(ENDPOINTS.HOLIDAYS.BY_ID(id));
    return response.data;
  },
};
