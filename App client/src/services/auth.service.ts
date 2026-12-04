import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, AuthTokens, LoginCredentials, User } from '@/src/types';

export const authService = {
  login: async (credentials: LoginCredentials): Promise<ApiResponse<{ user: User; accessToken: string; refreshToken: string }>> => {
    const identifier = (credentials.email || credentials.username || '').trim();
    const payload = {
      email: identifier,
      username: identifier,
      password: credentials.password,
    };
    const response = await api.post(ENDPOINTS.AUTH.LOGIN, payload);
    return response.data;
  },

  logout: async (): Promise<ApiResponse<null>> => {
    const response = await api.post(ENDPOINTS.AUTH.LOGOUT);
    return response.data;
  },

  refreshToken: async (token: string): Promise<ApiResponse<AuthTokens>> => {
    const response = await api.post(ENDPOINTS.AUTH.REFRESH, { refreshToken: token });
    return response.data;
  },

  getProfile: async (): Promise<ApiResponse<User>> => {
    const response = await api.get(ENDPOINTS.AUTH.ME);
    return response.data;
  },

  changePassword: async (data: any): Promise<ApiResponse<null>> => {
    const response = await api.post(ENDPOINTS.AUTH.CHANGE_PASSWORD, data);
    return response.data;
  },
};
