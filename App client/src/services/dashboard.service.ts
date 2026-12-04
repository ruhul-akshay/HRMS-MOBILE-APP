import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, DashboardStats, EmployeeDashboard } from '@/src/types';

export const dashboardService = {
  getAdminDashboard: async (): Promise<ApiResponse<DashboardStats>> => {
    const response = await api.get(ENDPOINTS.DASHBOARD.ADMIN);
    return response.data;
  },

  getEmployeeDashboard: async (): Promise<ApiResponse<EmployeeDashboard>> => {
    const response = await api.get(ENDPOINTS.DASHBOARD.EMPLOYEE);
    return response.data;
  },
};
