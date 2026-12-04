import api from './api';
import { ENDPOINTS } from '../constants/api';
import { ApiResponse } from '../types';

export interface RoleMatrixItem {
  key: string;
  name: string;
  scope: string;
  description: string;
  permissions: Record<string, boolean>;
}

export interface RoleMatrixResponse {
  roles: RoleMatrixItem[];
  defaultPermissions: Record<string, Record<string, boolean>>;
}

export interface OrganizationRoleUser {
  _id: string;
  name: string;
  email: string;
  employeeId: string;
  role: 'super_admin' | 'admin' | 'hr' | 'employee';
  designation?: string;
  department?: { name: string } | string;
  isActive: boolean;
  avatar?: string;
  customPermissions: Record<string, boolean>;
  effectivePermissions: Record<string, boolean>;
}

export const rolePermissionService = {
  getMatrix: async (): Promise<ApiResponse<RoleMatrixResponse>> => {
    const response = await api.get(ENDPOINTS.ROLES_PERMISSIONS.MATRIX);
    return response.data;
  },

  getOrganizationUsers: async (): Promise<ApiResponse<OrganizationRoleUser[]>> => {
    const response = await api.get(ENDPOINTS.ROLES_PERMISSIONS.USERS);
    return response.data;
  },

  updateUserPermissions: async (
    userId: string,
    data: { role?: string; permissions?: Record<string, boolean> }
  ): Promise<ApiResponse<any>> => {
    const response = await api.put(ENDPOINTS.ROLES_PERMISSIONS.UPDATE_USER(userId), data);
    return response.data;
  },
};

export default rolePermissionService;
