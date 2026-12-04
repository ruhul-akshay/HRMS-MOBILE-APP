import React, { useState, useEffect, useCallback } from 'react';
import {
  Menu,
  Sun,
  Moon,
  Palette,
  Bell,
  CheckCircle2,
  Clock,
  Sparkles,
  Shield,
  UserCheck,
  Briefcase,
  CheckCheck,
  Loader2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth, getRedirectPathForUser } from '@/contexts/AuthContext';
import { useTheme, THEME_COLOR_MAP, type ThemeColorKey } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';
import { getInitials } from '@/utils/formatters';
import api from '@/services/api';
import { notificationService, type WebNotification } from '@/services/notification.service';

interface HeaderProps {
  onOpenMobile: () => void;
  onOpenPunchModal?: () => void;
  isCheckedIn?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  onOpenMobile,
  onOpenPunchModal,
  isCheckedIn = true,
}) => {
  const navigate = useNavigate();
  const { user, isEmployee, isSuperAdmin, switchRole } = useAuth();
  const { mode, toggleMode, colorKey, setColorKey } = useTheme();
  const { success, error } = useToast();
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<WebNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState<number>(0);
  const [loadingNotifications, setLoadingNotifications] = useState(false);
  const [orgContext, setOrgContext] = useState<{ label: string; badge: string }>({
    label: 'Akshay HRMS',
    badge: 'Enterprise',
  });
  const [avatarFailed, setAvatarFailed] = useState(false);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    const loadHeaderContext = async () => {
      try {
        if (isSuperAdmin) {
          const [dashRes, settingsRes] = await Promise.allSettled([
            api.get('/superadmin/dashboard'),
            api.get('/superadmin/settings'),
          ]);
          if (!active) return;
          const stats = dashRes.status === 'fulfilled' ? dashRes.value?.data?.data?.stats : null;
          const platformName =
            settingsRes.status === 'fulfilled'
              ? settingsRes.value?.data?.data?.platformName
              : null;
          setOrgContext({
            label: platformName || 'Akshay HRMS Platform',
            badge: stats
              ? `${stats.activePlans ?? 0} Active Plans · ${stats.activeCompanies ?? 0} Tenants`
              : 'Super Admin Console',
          });
        } else if (user.companyId) {
          const res = await api.get('/companies/my/subscription');
          if (!active) return;
          const d = res.data?.data;
          if (d?.company) {
            setOrgContext({
              label: d.company.name || 'Akshay HRMS',
              badge: d.plan?.name || d.subscription?.planName || 'Active Plan',
            });
          }
        }
      } catch {
        // Keep clean fallback if endpoint unavailable for employee role
        if (active && isSuperAdmin) {
          setOrgContext({ label: 'Akshay HRMS Platform', badge: 'Master Console' });
        }
      }
    };
    loadHeaderContext();
    return () => {
      active = false;
    };
  }, [user, isSuperAdmin]);

  const fetchNotifications = useCallback(async () => {
    if (!user) return;
    try {
      setLoadingNotifications(true);
      const res = await notificationService.getAll({ limit: 15 });
      setNotifications(res.notifications);
      setUnreadCount(res.unreadCount);
    } catch {
      // silently handle notification fetch fail in header
    } finally {
      setLoadingNotifications(false);
    }
  }, [user]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleMarkAllRead = async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      setUnreadCount(0);
      success('All notifications marked as read');
    } catch {
      error('Failed to mark all as read');
    }
  };

  const handleNotificationClick = async (notif: WebNotification) => {
    if (!notif.read) {
      try {
        await notificationService.markAsRead(notif._id);
        setNotifications((prev) =>
          prev.map((n) => (n._id === notif._id ? { ...n, read: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
      } catch {
        // ignore
      }
    }
    setShowNotifications(false);
    if (notif.link) {
      navigate(notif.link);
    } else if (notif.relatedModel === 'Leave') {
      navigate('/employee/leaves');
    } else if (notif.relatedModel === 'Attendance') {
      navigate('/employee/attendance');
    } else if (notif.relatedModel === 'ApprovalRequest') {
      navigate('/manager/team');
    }
  };

  const formatRelativeTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} mins ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const roles = [
    { key: 'super_admin', label: 'Super Admin', icon: <Sparkles className="w-3.5 h-3.5" /> },
    { key: 'admin', label: 'Admin', icon: <Shield className="w-3.5 h-3.5" /> },
    { key: 'hr', label: 'HR (Step 2)', icon: <Briefcase className="w-3.5 h-3.5" /> },
    { key: 'manager', label: 'Manager (Step 1)', icon: <UserCheck className="w-3.5 h-3.5" /> },
    { key: 'employee', label: 'Employee', icon: <UserCheck className="w-3.5 h-3.5" /> },
  ] as const;

  const handleRoleSwitch = async (roleKey: 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee') => {
    try {
      const updatedUser = await switchRole(roleKey);
      success(`Switched role to ${roleKey.replace('_', ' ').toUpperCase()}`);
      navigate(getRedirectPathForUser(updatedUser), { replace: true });
    } catch (err: any) {
      error(err.message || 'Failed to switch role via backend');
    }
  };

  return (
    <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-200/80 dark:border-slate-800 sticky top-0 z-20 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Menu & Organization Label */}
      <div className="flex items-center gap-3">
        <button
          onClick={onOpenMobile}
          className="md:hidden p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="hidden sm:flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {orgContext.label}
          </span>
          <span className="text-[10px] px-2 py-0.5 rounded-md bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-bold border border-indigo-200/50 dark:border-indigo-800/50">
            {orgContext.badge}
          </span>
        </div>
      </div>

      {/* Center: Live Role Switcher (Instant Multi-Role Preview) */}
      <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200/60 dark:border-slate-700/60 overflow-x-auto max-w-full">
        {roles.map((r) => {
          const isActive = user?.role === r.key;
          return (
            <button
              key={r.key}
              onClick={() => handleRoleSwitch(r.key)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                isActive
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {r.icon}
              <span className="hidden lg:inline">{r.label}</span>
            </button>
          );
        })}
      </div>

      {/* Right: Quick Punch Widget, Theme, Notifications, User */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Punch Status Widget (Employee / Admin) */}
        {isEmployee && onOpenPunchModal && (
          <button
            onClick={onOpenPunchModal}
            className={`hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
              isCheckedIn
                ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800 hover:bg-amber-100'
            }`}
          >
            {isCheckedIn ? (
              <>
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                <span>Punched In (09:28 AM)</span>
              </>
            ) : (
              <>
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Punch Attendance</span>
              </>
            )}
          </button>
        )}

        {/* Accent Color Picker Dropdown */}
        <div className="relative">
          <button
            onClick={() => setShowColorPicker(!showColorPicker)}
            className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Change theme accent"
          >
            <Palette className="w-4 h-4" />
          </button>

          {showColorPicker && (
            <div className="absolute right-0 mt-2 p-3 bg-white dark:bg-slate-800 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-700 z-50 flex items-center gap-2">
              {(Object.keys(THEME_COLOR_MAP) as ThemeColorKey[]).map((cKey) => (
                <button
                  key={cKey}
                  onClick={() => {
                    setColorKey(cKey);
                    setShowColorPicker(false);
                  }}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                    colorKey === cKey ? 'border-slate-900 dark:border-white scale-110 shadow-sm' : 'border-transparent'
                  }`}
                  style={{ backgroundColor: THEME_COLOR_MAP[cKey].primary }}
                  title={cKey}
                />
              ))}
            </div>
          )}
        </div>

        {/* Dark/Light Mode Switcher */}
        <button
          onClick={toggleMode}
          className="p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          title={mode === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {mode === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
        </button>

        {/* Notifications Bell */}
        <div className="relative">
          <button
            onClick={() => {
              setShowNotifications(!showNotifications);
              if (!showNotifications) fetchNotifications();
            }}
            className="relative p-2 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-slate-900" />
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-2 w-84 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-xl border border-slate-200 dark:border-slate-800 p-4 z-50 animate-scale-up">
              <div className="flex items-center justify-between mb-3 border-b border-slate-100 dark:border-slate-800 pb-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Notifications</h4>
                  {unreadCount > 0 && (
                    <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/70 border border-indigo-200/50 dark:border-indigo-800/50 px-2 py-0.5 rounded-full">
                      {unreadCount} New
                    </span>
                  )}
                </div>
                {unreadCount > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                )}
              </div>

              {loadingNotifications && notifications.length === 0 ? (
                <div className="py-8 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                  <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                  <span>Loading updates...</span>
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  <Bell className="w-6 h-6 mx-auto mb-2 text-slate-300 dark:text-slate-600 opacity-60" />
                  <p className="font-medium text-slate-600 dark:text-slate-300">All caught up!</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">No new notifications at this time.</p>
                </div>
              ) : (
                <div className="space-y-2 text-xs max-h-80 overflow-y-auto pr-1">
                  {notifications.slice(0, 8).map((notif) => {
                    const isUnread = !notif.read;
                    return (
                      <div
                        key={notif._id}
                        onClick={() => handleNotificationClick(notif)}
                        className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                          isUnread
                            ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900/40 hover:bg-indigo-50 dark:hover:bg-indigo-950/30'
                            : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-100 dark:border-slate-800 hover:bg-slate-100/70 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className={`font-semibold ${isUnread ? 'text-indigo-950 dark:text-indigo-200' : 'text-slate-800 dark:text-slate-200'}`}>
                            {notif.title}
                          </p>
                          {isUnread && (
                            <span className="w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0 mt-1" />
                          )}
                        </div>
                        <p className="text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                          {notif.message}
                        </p>
                        <span className="text-[10px] text-slate-400 mt-1 block">
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* User Profile Action in Top Header */}
        <button
          onClick={() => navigate(isSuperAdmin ? '/super-admin/profile' : '/employee/profile')}
          className="flex items-center gap-2 p-1 sm:px-2 sm:py-1 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors border border-slate-200/60 dark:border-slate-700/60 cursor-pointer"
          title="Open Profile"
        >
          {user?.avatar && !avatarFailed ? (
            <img
              src={user.avatar}
              alt={user.firstName}
              onError={() => setAvatarFailed(true)}
              className="w-7 h-7 rounded-lg object-cover ring-1 ring-slate-200 dark:ring-slate-700"
            />
          ) : (
            <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center">
              {getInitials(user?.firstName, user?.lastName)}
            </div>
          )}
          <div className="hidden sm:flex flex-col text-left">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-tight">
              {user?.firstName}
            </span>
            <span className="text-[10px] text-slate-500 dark:text-slate-400 capitalize leading-none">
              {user?.role?.replace('_', ' ')}
            </span>
          </div>
        </button>
      </div>
    </header>
  );
};
