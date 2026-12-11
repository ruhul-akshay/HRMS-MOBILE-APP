import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { notificationService } from '@/src/services/notification.service';
import { Notification } from '@/src/types';
import { useAuth } from './AuthContext';

interface NotificationContextType {
  unreadCount: number;
  notifications: Notification[];
  loading: boolean;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const rawCompanyId = (user as any)?.companyId;
  const currentCompanyId =
    typeof rawCompanyId === 'string'
      ? rawCompanyId
      : rawCompanyId?._id
      ? String(rawCompanyId._id)
      : null;
  const currentUserId = (user as any)?._id || (user as any)?.id || null;

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await notificationService.getUnreadCount();
      if (res.success && res.data) {
        setUnreadCount(res.data.count || 0);
      }
    } catch (_) {}
  }, [isAuthenticated, currentUserId, currentCompanyId]);

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      return;
    }
    setLoading(true);
    try {
      const [allRes, countRes] = await Promise.all([
        notificationService.getAll({ limit: 50 }),
        notificationService.getUnreadCount(),
      ]);

      if (allRes.success && allRes.data) {
        const notifList = (allRes.data as any).notifications || allRes.data || [];
        setNotifications(Array.isArray(notifList) ? notifList : []);
      }

      if (countRes.success && countRes.data) {
        setUnreadCount(countRes.data.count || 0);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, currentUserId, currentCompanyId]);

  useEffect(() => {
    if (isAuthenticated) {
      setNotifications([]);
      setUnreadCount(0);
      refreshNotifications();
    } else {
      setNotifications([]);
      setUnreadCount(0);
    }
  }, [isAuthenticated, refreshNotifications]);

  const markAsRead = async (id: string) => {
    try {
      // Optimistic update
      setNotifications((prev) =>
        prev.map((n) => (n._id === id || n.id === id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      await notificationService.markAsRead(id);
      fetchUnreadCount();
    } catch (err) {
      console.error('Failed to mark notification as read:', err);
      refreshNotifications();
    }
  };

  const markAllAsRead = async () => {
    try {
      // Optimistic update
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);

      await notificationService.markAllAsRead();
      fetchUnreadCount();
    } catch (err) {
      console.error('Failed to mark all notifications as read:', err);
      refreshNotifications();
    }
  };

  const deleteNotification = async (id: string) => {
    try {
      // Optimistic update
      const target = notifications.find((n) => n._id === id || n.id === id);
      setNotifications((prev) => prev.filter((n) => n._id !== id && n.id !== id));
      if (target && !target.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }

      await notificationService.delete(id);
      fetchUnreadCount();
    } catch (err) {
      console.error('Failed to delete notification:', err);
      refreshNotifications();
    }
  };

  const clearAllNotifications = async () => {
    try {
      setNotifications([]);
      setUnreadCount(0);
      await notificationService.clearAll();
    } catch (err) {
      console.error('Failed to clear all notifications:', err);
      refreshNotifications();
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        unreadCount,
        notifications,
        loading,
        refreshNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAllNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
