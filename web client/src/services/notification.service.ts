import api from './api';

export interface WebNotification {
  _id: string;
  title: string;
  message: string;
  type?: string;
  category?: 'leave' | 'loan' | 'attendance' | 'payroll' | 'approval' | 'system' | string;
  read: boolean;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  link?: string;
  relatedModel?: string;
  relatedId?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface NotificationResponse {
  notifications: WebNotification[];
  total: number;
  unreadCount: number;
  page: number;
  limit: number;
}

export const notificationService = {
  getAll: async (params?: { category?: string; unreadOnly?: boolean; page?: number; limit?: number }): Promise<NotificationResponse> => {
    const res = await api.get('/notifications', { params });
    const payload = res.data?.data;
    if (Array.isArray(payload)) {
      return {
        notifications: payload,
        total: payload.length,
        unreadCount: payload.filter((n: WebNotification) => !n.read).length,
        page: 1,
        limit: payload.length,
      };
    }
    return {
      notifications: payload?.notifications || [],
      total: payload?.total || 0,
      unreadCount: payload?.unreadCount || 0,
      page: payload?.page || 1,
      limit: payload?.limit || 20,
    };
  },

  getUnreadCount: async (): Promise<number> => {
    const res = await api.get('/notifications/unread-count');
    return res.data?.data?.unreadCount ?? 0;
  },

  markAsRead: async (id: string): Promise<WebNotification> => {
    const res = await api.patch(`/notifications/${id}/read`);
    return res.data?.data;
  },

  markAllAsRead: async (): Promise<{ count: number }> => {
    const res = await api.patch('/notifications/mark-all-read');
    return res.data?.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/notifications/${id}`);
  },

  clearAll: async (): Promise<void> => {
    await api.delete('/notifications/clear-all');
  },
};

export default notificationService;
