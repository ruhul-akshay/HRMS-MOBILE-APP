import api from './api';
import { ENDPOINTS } from '@/src/constants/api';
import { ApiResponse, Notification, PaginatedResponse } from '@/src/types';

export interface PushNotificationPayload {
  title: string;
  message: string;
  target: 'all' | 'department' | 'individual' | 'role';
  departmentId?: string;
  recipientIds?: string[];
  recipientId?: string;
  targetRole?: string;
  type?: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  sendEmail?: boolean;
}

export interface SentBroadcastRecord {
  _id: any;
  id?: string;
  title: string;
  message: string;
  type: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  targetAudience: 'all' | 'department' | 'individual' | 'role';
  totalSent: number;
  readCount: number;
  createdAt: string;
  sender?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export const notificationService = {
  getAll: async (params?: any): Promise<ApiResponse<PaginatedResponse<Notification>>> => {
    const response = await api.get(ENDPOINTS.NOTIFICATIONS.BASE, { params });
    return response.data;
  },

  markAsRead: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.patch(ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
    return response.data;
  },

  markAllAsRead: async (): Promise<ApiResponse<null>> => {
    const response = await api.patch(ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
    return response.data;
  },

  getUnreadCount: async (): Promise<ApiResponse<{ count: number }>> => {
    const response = await api.get(ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT);
    return response.data;
  },

  push: async (data: PushNotificationPayload): Promise<ApiResponse<{ count: number; title: string }>> => {
    const response = await api.post(ENDPOINTS.NOTIFICATIONS.PUSH, data);
    return response.data;
  },

  getSentHistory: async (params?: any): Promise<ApiResponse<SentBroadcastRecord[]>> => {
    const response = await api.get(ENDPOINTS.NOTIFICATIONS.HISTORY, { params });
    return response.data;
  },

  delete: async (id: string): Promise<ApiResponse<null>> => {
    const response = await api.delete(`/notifications/${id}`);
    return response.data;
  },

  clearAll: async (): Promise<ApiResponse<null>> => {
    const response = await api.delete('/notifications/clear-all');
    return response.data;
  },
};
