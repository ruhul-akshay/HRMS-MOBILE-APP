import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CalendarCheck2,
  CalendarRange,
  Banknote,
  Building2,
  Briefcase,
  Calendar,
  Megaphone,
  LifeBuoy,
  BarChart3,
  ShieldCheck,
  CreditCard,
  ScrollText,
  FileText,
  Send,
  UserCheck,
  MapPin,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Sparkles,
  Settings,
  ShieldAlert,
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { getInitials } from '@/utils/formatters';

interface SidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  to: string;
  label: string;
  icon: React.ReactNode;
  badge?: string | number;
}

export const Sidebar: React.FC<SidebarProps> = ({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) => {
  const { user, isSuperAdmin, isAdmin, isHR, isEmployee, logout } = useAuth();

  const getNavItems = (): NavItem[] => {
    if (isSuperAdmin) {
      return [
        { to: '/super-admin', label: 'Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
        { to: '/super-admin/companies', label: 'Client Directory', icon: <Building2 className="w-5 h-5" /> },
        { to: '/super-admin/reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-5 h-5" /> },
        { to: '/super-admin/plans', label: 'Subscription Plans', icon: <CreditCard className="w-5 h-5" /> },
        { to: '/super-admin/policies', label: 'Government Policies', icon: <ScrollText className="w-5 h-5" /> },
        { to: '/super-admin/settings', label: 'Platform Settings', icon: <Settings className="w-5 h-5" /> },
      ];
    }

    if (isAdmin) {
      return [
        { to: '/admin', label: 'Admin Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
        { to: '/admin/employees', label: 'All Staff Roster', icon: <Users className="w-5 h-5" /> },
        { to: '/admin/attendance', label: 'Attendance', icon: <CalendarCheck2 className="w-5 h-5" /> },
        { to: '/admin/attendance-rules', label: 'Attendance Rules', icon: <MapPin className="w-5 h-5" /> },
        { to: '/admin/leaves', label: 'Leave Management', icon: <CalendarRange className="w-5 h-5" /> },
        { to: '/admin/payroll', label: 'Payroll & Slips', icon: <Banknote className="w-5 h-5" /> },
        { to: '/admin/departments', label: 'Departments', icon: <Building2 className="w-5 h-5" /> },
        { to: '/admin/designations', label: 'Job Designations', icon: <Briefcase className="w-5 h-5" /> },
        { to: '/admin/holidays', label: 'Holidays', icon: <Calendar className="w-5 h-5" /> },
        { to: '/admin/announcements', label: 'Announcements', icon: <Megaphone className="w-5 h-5" /> },
        { to: '/admin/helpdesk', label: 'Helpdesk Operations', icon: <LifeBuoy className="w-5 h-5" /> },
        { to: '/admin/reports', label: 'Analytics & Reports', icon: <BarChart3 className="w-5 h-5" /> },
        { to: '/admin/roles-permissions', label: 'Permissions Matrix', icon: <ShieldCheck className="w-5 h-5" /> },
        { to: '/admin/features', label: 'Feature Management', icon: <Sparkles className="w-5 h-5" /> },
        { to: '/admin/documents', label: 'Document Vault', icon: <FileText className="w-5 h-5" /> },
        { to: '/admin/audit-logs', label: 'System Audit Logs', icon: <ShieldAlert className="w-5 h-5" /> },
        { to: '/admin/subscription', label: 'Company Subscription', icon: <CreditCard className="w-5 h-5" /> },
        { to: '/admin/policies', label: 'Statutory Policies', icon: <ScrollText className="w-5 h-5" /> },
      ];
    }

    if (isHR) {
      return [
        { to: '/hr', label: 'HR Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
        { to: '/hr/employees', label: 'Employees Directory', icon: <Users className="w-5 h-5" /> },
        { to: '/hr/managers', label: 'Managers & Leads', icon: <UserCheck className="w-5 h-5" /> },
        { to: '/hr/attendance', label: 'Attendance Tracking', icon: <CalendarCheck2 className="w-5 h-5" /> },
        { to: '/hr/attendance-rules', label: 'Shift & Geofence Rules', icon: <MapPin className="w-5 h-5" /> },
        { to: '/hr/leaves', label: 'Leave Management', icon: <CalendarRange className="w-5 h-5" /> },
        { to: '/hr/payroll', label: 'Payroll & Slips', icon: <Banknote className="w-5 h-5" /> },
        { to: '/hr/departments', label: 'Departments', icon: <Building2 className="w-5 h-5" /> },
        { to: '/hr/holidays', label: 'Holidays', icon: <Calendar className="w-5 h-5" /> },
        { to: '/hr/announcements', label: 'Announcements', icon: <Megaphone className="w-5 h-5" /> },
        { to: '/hr/documents', label: 'Document Compliance', icon: <FileText className="w-5 h-5" /> },
        { to: '/hr/helpdesk', label: 'HR Helpdesk', icon: <LifeBuoy className="w-5 h-5" />, badge: 2 },
        { to: '/hr/reports', label: 'HR Operations Reports', icon: <BarChart3 className="w-5 h-5" /> },
        { to: '/hr/policies', label: 'Statutory Policies', icon: <ScrollText className="w-5 h-5" /> },
      ];
    }

    if (user?.role === 'manager' || user?.email === 'user.manager@akshay.com') {
      return [
        { to: '/admin', label: 'Manager Overview', icon: <LayoutDashboard className="w-5 h-5" /> },
        { to: '/admin/leaves', label: '2-Tier Approvals (Step 1)', icon: <CalendarRange className="w-5 h-5" />, badge: 'Step 1' },
        { to: '/admin/employees', label: 'Team Members', icon: <Users className="w-5 h-5" /> },
        { to: '/admin/attendance', label: 'Team Attendance', icon: <CalendarCheck2 className="w-5 h-5" /> },
        { to: '/admin/announcements', label: 'Announcements', icon: <Megaphone className="w-5 h-5" /> },
        { to: '/admin/holidays', label: 'Holidays', icon: <Calendar className="w-5 h-5" /> },
        { to: '/employee', label: 'My Self-Service', icon: <UserCheck className="w-5 h-5" /> },
      ];
    }

    // Employee nav items
    return [
      { to: '/employee', label: 'Dashboard', icon: <LayoutDashboard className="w-5 h-5" /> },
      { to: '/employee/attendance', label: 'My Attendance', icon: <CalendarCheck2 className="w-5 h-5" /> },
      { to: '/employee/leaves', label: 'Leave Applications', icon: <CalendarRange className="w-5 h-5" /> },
      { to: '/employee/payslips', label: 'My Payslips', icon: <Banknote className="w-5 h-5" /> },
      { to: '/employee/documents', label: 'Company Documents', icon: <FileText className="w-5 h-5" /> },
      { to: '/employee/requests', label: 'Requests Hub', icon: <Send className="w-5 h-5" /> },
      { to: '/employee/helpdesk', label: 'Helpdesk Tickets', icon: <LifeBuoy className="w-5 h-5" /> },
      { to: '/employee/policies', label: 'Statutory Policies', icon: <ScrollText className="w-5 h-5" /> },
      { to: '/employee/profile', label: 'My Profile', icon: <UserCheck className="w-5 h-5" /> },
    ];
  };

  const navItems = getNavItems();

  const sidebarContent = (
    <aside
      className={`h-full flex flex-col bg-white dark:bg-slate-900 border-r border-slate-200/80 dark:border-slate-800 transition-all duration-300 select-none ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 px-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800/80">
        {!collapsed && (
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="flex flex-col truncate">
              <span className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate tracking-tight">
                ASTPL HRMS
              </span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium truncate">
                {isSuperAdmin ? 'Master Console' : 'Enterprise Suite'}
              </span>
            </div>
          </div>
        )}

        {collapsed && (
          <div className="mx-auto w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/20">
            <Sparkles className="w-5 h-5" />
          </div>
        )}

        <button
          onClick={onToggleCollapse}
          className="hidden md:flex p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation List */}
      <div className="flex-1 py-4 px-3 overflow-y-auto space-y-1 scrollbar-thin">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/admin' || item.to === '/super-admin' || item.to === '/employee' || item.to === '/hr'}
            onClick={onCloseMobile}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium transition-all duration-200 group ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-100'
              } ${collapsed ? 'justify-center px-2' : ''}`
            }
            title={collapsed ? item.label : undefined}
          >
            <span className="shrink-0 transition-transform duration-200 group-hover:scale-105">
              {item.icon}
            </span>
            {!collapsed && <span className="truncate flex-1">{item.label}</span>}
            {!collapsed && item.badge !== undefined && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500 text-white shadow-xs">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </div>

      {/* User Footer Profile: Removed for Super Admin since profile is in top header */}
      {!isSuperAdmin ? (
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/50">
          <div className={`flex items-center gap-3 ${collapsed ? 'justify-center' : ''}`}>
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.firstName}
                className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
              />
            ) : (
              <div className="w-9 h-9 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold text-xs flex items-center justify-center shrink-0">
                {getInitials(user?.firstName, user?.lastName)}
              </div>
            )}

            {!collapsed && (
              <div className="flex-1 truncate">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user?.firstName} {user?.lastName}
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate capitalize">
                  {user?.role?.replace('_', ' ')}
                </p>
              </div>
            )}

            {!collapsed && (
              <button
                onClick={logout}
                className="p-1.5 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-lg transition-colors"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="p-3 border-t border-slate-100 dark:border-slate-800/80 bg-slate-50/30 dark:bg-slate-900/30">
          <button
            onClick={logout}
            className={`w-full flex items-center gap-2 p-2 rounded-xl text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors text-xs font-semibold ${
              collapsed ? 'justify-center' : 'justify-between'
            }`}
            title="Sign out of Console"
          >
            <div className="flex items-center gap-2">
              <LogOut className="w-4 h-4 text-rose-500 shrink-0" />
              {!collapsed && <span>Sign Out</span>}
            </div>
            {!collapsed && (
              <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-500">
                Exit
              </span>
            )}
          </button>
        </div>
      )}
    </aside>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <div className="hidden md:block h-screen sticky top-0 shrink-0 z-30">
        {sidebarContent}
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
            onClick={onCloseMobile}
          />
          <div className="fixed inset-y-0 left-0 max-w-xs w-full shadow-2xl animate-slide-right">
            {sidebarContent}
          </div>
        </div>
      )}
    </>
  );
};
