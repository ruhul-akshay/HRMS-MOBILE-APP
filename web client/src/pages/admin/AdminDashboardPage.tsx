import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Users,
  CalendarCheck2,
  CalendarRange,
  LifeBuoy,
  UserPlus,
  Banknote,
  FileBarChart,
  CheckCircle2,
  XCircle,
  Clock,
  MapPin,
  Megaphone,
  RefreshCw,
  Sparkles,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  ShieldCheck,
  Building2,
  Activity,
  Layers,
  ChevronRight,
} from 'lucide-react';
import { StatCard } from '@/components/common/StatCard';
import { Card } from '@/components/common/Card';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import { adminDashboardService, adminLeaveService } from '@/services/admin.service';
import { formatDate, getInitials } from '@/utils/formatters';
import { AddEmployeeModal } from '@/components/employees/AddEmployeeModal';
import type { User, Leave, Attendance, Announcement } from '@/types';

export const AdminDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error } = useToast();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [addEmployeeOpen, setAddEmployeeOpen] = useState(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Live Dynamic Dashboard State
  const [stats, setStats] = useState({
    totalEmployees: 0,
    activeEmployees: 0,
    presentToday: 0,
    absentToday: 0,
    wfhToday: 0,
    lateToday: 0,
    attendanceRate: 0,
    totalDepartments: 0,
    pendingLeaves: 0,
    openPositions: 0,
    helpdeskStats: {
      openTickets: 0,
      totalTickets: 0,
    },
  });

  const [pendingLeaveRequests, setPendingLeaveRequests] = useState<any[]>([]);
  const [todayAttendances, setTodayAttendances] = useState<any[]>([]);
  const [recentAnnouncements, setRecentAnnouncements] = useState<any[]>([]);

  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminDashboardService.getStats();
      if (res?.data) {
        const d = res.data;
        setStats({
          totalEmployees: d.totalEmployees ?? 0,
          activeEmployees: d.activeEmployees ?? 0,
          presentToday: d.presentToday ?? 0,
          absentToday: d.absentToday ?? 0,
          wfhToday: d.wfhToday ?? 0,
          lateToday: d.lateToday ?? 0,
          attendanceRate: d.attendanceRate ?? (d.totalEmployees ? Math.round(((d.presentToday + d.wfhToday) / d.totalEmployees) * 100) : 0),
          totalDepartments: d.totalDepartments ?? 0,
          pendingLeaves: d.pendingLeaves ?? 0,
          openPositions: d.openPositions ?? 0,
          helpdeskStats: {
            openTickets: d.helpdeskStats?.openTickets ?? 0,
            totalTickets: d.helpdeskStats?.totalTickets ?? 0,
          },
        });

        if (Array.isArray(d.leaveRequests)) {
          setPendingLeaveRequests(d.leaveRequests);
        }
        if (Array.isArray(d.todayAttendances)) {
          setTodayAttendances(d.todayAttendances);
        }
        if (Array.isArray(d.recentAnnouncements)) {
          setRecentAnnouncements(d.recentAnnouncements);
        }
      }
    } catch (err: any) {
      console.error('Failed to load live admin dashboard stats:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const handleRefresh = () => {
    setRefreshing(true);
    fetchDashboardData();
  };

  const handleApproveLeave = async (leaveId: string) => {
    try {
      setActionLoadingId(leaveId);
      await adminLeaveService.approve(leaveId);
      success('Leave application approved successfully!');
      setPendingLeaveRequests((prev) => prev.filter((l) => (l._id || l.id) !== leaveId));
      setStats((prev) => ({
        ...prev,
        pendingLeaves: Math.max(0, prev.pendingLeaves - 1),
      }));
    } catch (err: any) {
      error(err?.response?.data?.message || err?.message || 'Failed to approve leave request');
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectLeave = async (leaveId: string) => {
    try {
      setActionLoadingId(leaveId);
      await adminLeaveService.reject(leaveId);
      success('Leave application rejected.');
      setPendingLeaveRequests((prev) => prev.filter((l) => (l._id || l.id) !== leaveId));
      setStats((prev) => ({
        ...prev,
        pendingLeaves: Math.max(0, prev.pendingLeaves - 1),
      }));
    } catch (err: any) {
      error(err?.response?.data?.message || err?.message || 'Failed to reject leave request');
    } finally {
      setActionLoadingId(null);
    }
  };

  const formatPunchTime = (timestamp?: string | Date) => {
    if (!timestamp) return 'Just now';
    try {
      const d = new Date(timestamp);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return String(timestamp);
    }
  };

  const todayLabel = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div className="space-y-6">
      {/* Top Banner / Executive Hub Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 sm:p-8 text-white shadow-xl border border-slate-800">
        <div className="absolute -right-12 -bottom-12 w-64 h-64 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute right-32 top-0 w-48 h-48 bg-violet-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-semibold mb-2 border border-indigo-500/30">
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>Workspace Administration • {todayLabel}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Workforce & Operations Hub
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
              Live biometric attendance, dynamic employee provisioning, leave approvals, and multi-tenant telemetry.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${refreshing || loading ? 'animate-spin' : ''}`} />}
              className="bg-white/10 hover:bg-white/20 text-white border-white/20"
            >
              Refresh Data
            </Button>

            <Button
              variant="primary"
              size="sm"
              icon={<UserPlus className="w-4 h-4" />}
              onClick={() => setAddEmployeeOpen(true)}
              className="bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30"
            >
              + Add Employee
            </Button>

            <Button
              variant="secondary"
              size="sm"
              icon={<Banknote className="w-4 h-4" />}
              onClick={() => navigate('/admin/payroll')}
              className="bg-emerald-600 hover:bg-emerald-500 text-white border-transparent"
            >
              Run Payroll
            </Button>
          </div>
        </div>
      </div>

      {/* KPI Metric Cards Grid - Fully Responsive */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        {/* Stat 1: Headcount */}
        <StatCard
          title="Total Workforce"
          value={stats.totalEmployees}
          change={`${stats.activeEmployees} Active`}
          isPositive={true}
          icon={<Users className="w-5 h-5" />}
          variant="indigo"
          subtitle={`${stats.totalDepartments} Departments`}
        />

        {/* Stat 2: Present Today */}
        <StatCard
          title="Present Today"
          value={`${stats.presentToday} / ${stats.totalEmployees}`}
          change={`${stats.attendanceRate}%`}
          isPositive={stats.attendanceRate >= 70}
          icon={<CalendarCheck2 className="w-5 h-5" />}
          variant="emerald"
          subtitle={`${stats.wfhToday} WFH • ${stats.absentToday} Absent`}
        />

        {/* Stat 3: Pending Leaves */}
        <StatCard
          title="Pending Approvals"
          value={stats.pendingLeaves}
          change={stats.pendingLeaves > 0 ? 'Requires Action' : 'Cleared'}
          isPositive={stats.pendingLeaves === 0}
          icon={<CalendarRange className="w-5 h-5" />}
          variant="amber"
          subtitle="Manager & HR Pipeline"
        />

        {/* Stat 4: Helpdesk */}
        <StatCard
          title="Helpdesk Inquiries"
          value={`${stats.helpdeskStats.openTickets} Open`}
          change={`${stats.helpdeskStats.totalTickets} Total`}
          isPositive={stats.helpdeskStats.openTickets === 0}
          icon={<LifeBuoy className="w-5 h-5" />}
          variant="purple"
          subtitle="Employee Support Queue"
        />

        {/* Stat 5: Late Arrivals & Punctuality */}
        <StatCard
          title="Late Arrivals"
          value={stats.lateToday}
          change={stats.lateToday > 0 ? 'Grace Over' : 'On-Time'}
          isPositive={stats.lateToday === 0}
          icon={<Clock className="w-5 h-5" />}
          variant="rose"
          subtitle="Check-ins After Start Window"
        />
      </div>

      {/* Main Responsive Grid Layout (2 Cols Left + 1 Col Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Real-time Leave Approvals & Live Attendance Stream */}
        <div className="lg:col-span-2 space-y-6">
          {/* Pending Leave Applications Card */}
          <Card
            title="Pending Leave Applications"
            subtitle={`${pendingLeaveRequests.length} pending requests awaiting administrative decision`}
            headerBorder={true}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin/leaves')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-semibold"
              >
                View All Leaves →
              </Button>
            }
          >
            {pendingLeaveRequests.length === 0 ? (
              <div className="text-center py-10 px-4">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto mb-3">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  All Leave Requests Processed
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  There are no pending employee leave requests requiring authorization at this moment.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 -my-2">
                {pendingLeaveRequests.map((leave) => {
                  const emp = (leave.user || {}) as Partial<User>;
                  const leaveId = leave._id || leave.id;
                  const isProcessing = actionLoadingId === leaveId;

                  return (
                    <div
                      key={leaveId}
                      className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-xl px-2"
                    >
                      <div className="flex items-start sm:items-center gap-3">
                        {emp.avatar ? (
                          <img
                            src={emp.avatar}
                            alt={emp.firstName}
                            className="w-10 h-10 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(emp.firstName, emp.lastName)}
                          </div>
                        )}
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100">
                              {emp.firstName} {emp.lastName}
                            </h4>
                            <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-md bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-200/50 dark:border-amber-800/50">
                              {leave.leaveType || 'LEAVE'}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {formatDate(leave.startDate)} to {formatDate(leave.endDate)} •{' '}
                            <strong className="text-slate-700 dark:text-slate-300">
                              {leave.totalDays || 1} {leave.totalDays === 1 ? 'Day' : 'Days'}
                            </strong>
                          </p>
                          {leave.reason && (
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 italic line-clamp-1">
                              "{leave.reason}"
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                        <Button
                          size="sm"
                          variant="success"
                          disabled={isProcessing}
                          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          onClick={() => handleApproveLeave(leaveId)}
                          className="text-xs"
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={isProcessing}
                          icon={<XCircle className="w-3.5 h-3.5" />}
                          onClick={() => handleRejectLeave(leaveId)}
                          className="text-xs"
                        >
                          Reject
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Today's Live Attendance Stream Card */}
          <Card
            title="Today's Live Attendance Stream"
            subtitle={`${todayAttendances.length} staff checked in today with GPS location and biometric tags`}
            headerBorder={true}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin/attendance')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-semibold"
              >
                Detailed Logs →
              </Button>
            }
          >
            {todayAttendances.length === 0 ? (
              <div className="text-center py-10 px-4">
                <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                  No Attendance Records Yet Today
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
                  Employees check-in records via web, mobile geofence, or biometric devices will stream here in real-time.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 -my-2">
                {todayAttendances.map((att) => {
                  const u = (att.user || {}) as Partial<User>;
                  const isLate = att.status === 'late' || att.isLate;

                  return (
                    <div
                      key={att._id || att.id}
                      className="py-3 flex items-center justify-between gap-4 transition-colors hover:bg-slate-50/50 dark:hover:bg-slate-800/30 rounded-xl px-2"
                    >
                      <div className="flex items-center gap-3">
                        {u.avatar ? (
                          <img
                            src={u.avatar}
                            alt={u.firstName}
                            className="w-9 h-9 rounded-xl object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(u.firstName, u.lastName)}
                          </div>
                        )}
                        <div>
                          <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                            {u.firstName} {u.lastName}
                          </h5>
                          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3 text-slate-400" />
                              {formatPunchTime(att.checkIn || att.createdAt)}
                            </span>
                            {att.location?.distanceMeters !== undefined && (
                              <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                                • <MapPin className="w-2.5 h-2.5" />
                                Within {Math.round(att.location.distanceMeters)}m
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isLate
                              ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400 border border-rose-200/50'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400 border border-emerald-200/50'
                          }`}
                        >
                          {isLate ? 'LATE' : 'PRESENT'}
                        </span>
                        <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400 uppercase">
                          {att.workMode || 'OFFICE'}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Right 1 Col: Quick Actions, Company Bulletins & Live Telemetry */}
        <div className="space-y-6">
          {/* Quick Operations Matrix */}
          <Card title="Quick Management Actions" headerBorder={true}>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <button
                onClick={() => setAddEmployeeOpen(true)}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/20 text-left transition-all group"
              >
                <div className="w-7 h-7 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <UserPlus className="w-4 h-4" />
                </div>
                <span className="font-bold block text-slate-900 dark:text-slate-100">
                  New Hire
                </span>
                <span className="text-[10px] text-slate-400">Onboard employee</span>
              </button>

              <button
                onClick={() => navigate('/admin/payroll')}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/20 text-left transition-all group"
              >
                <div className="w-7 h-7 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Banknote className="w-4 h-4" />
                </div>
                <span className="font-bold block text-slate-900 dark:text-slate-100">
                  Run Payroll
                </span>
                <span className="text-[10px] text-slate-400">Disburse salaries</span>
              </button>

              <button
                onClick={() => navigate('/admin/reports')}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-purple-500 hover:bg-purple-50/40 dark:hover:bg-purple-950/20 text-left transition-all group"
              >
                <div className="w-7 h-7 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <FileBarChart className="w-4 h-4" />
                </div>
                <span className="font-bold block text-slate-900 dark:text-slate-100">
                  Analytics
                </span>
                <span className="text-[10px] text-slate-400">Monthly reports</span>
              </button>

              <button
                onClick={() => navigate('/admin/attendance-rules')}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-rose-500 hover:bg-rose-50/40 dark:hover:bg-rose-950/20 text-left transition-all group"
              >
                <div className="w-7 h-7 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <MapPin className="w-4 h-4" />
                </div>
                <span className="font-bold block text-slate-900 dark:text-slate-100">
                  Geo-Fence
                </span>
                <span className="text-[10px] text-slate-400">Office radius limits</span>
              </button>

              <button
                onClick={() => navigate('/admin/roles-permissions')}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-sky-500 hover:bg-sky-50/40 dark:hover:bg-sky-950/20 text-left transition-all group"
              >
                <div className="w-7 h-7 rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <span className="font-bold block text-slate-900 dark:text-slate-100">
                  Permissions
                </span>
                <span className="text-[10px] text-slate-400">RBAC security matrix</span>
              </button>

              <button
                onClick={() => navigate('/admin/announcements')}
                className="p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 hover:border-amber-500 hover:bg-amber-50/40 dark:hover:bg-amber-950/20 text-left transition-all group"
              >
                <div className="w-7 h-7 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                  <Megaphone className="w-4 h-4" />
                </div>
                <span className="font-bold block text-slate-900 dark:text-slate-100">
                  Bulletins
                </span>
                <span className="text-[10px] text-slate-400">Broadcast updates</span>
              </button>
            </div>
          </Card>

          {/* Real-time Company Bulletins Card */}
          <Card
            title="Company Bulletins"
            subtitle="Active notices broadcasted to workforce"
            headerBorder={true}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/admin/announcements')}
                className="text-xs text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 font-semibold"
              >
                Manage →
              </Button>
            }
          >
            {recentAnnouncements.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                <Megaphone className="w-6 h-6 mx-auto mb-2 text-slate-300 dark:text-slate-700" />
                <p>No active company announcements.</p>
                <button
                  onClick={() => navigate('/admin/announcements')}
                  className="text-indigo-600 dark:text-indigo-400 font-semibold mt-1 hover:underline text-xs"
                >
                  + Create Bulletin
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {recentAnnouncements.map((item) => (
                  <div
                    key={item._id || item.id}
                    className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 text-xs transition-colors hover:border-slate-300 dark:hover:border-slate-700"
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </span>
                      <span
                        className={`text-[9px] uppercase font-bold px-1.5 py-0.5 rounded-md ${
                          item.priority === 'high'
                            ? 'bg-rose-50 text-rose-600 border border-rose-200'
                            : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {item.priority || 'NORMAL'}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-[11px] line-clamp-2">
                      {item.content}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-2 block">
                      {formatDate(item.createdAt || new Date().toISOString())}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Add Employee Modal (Dynamic Callback) */}
      <AddEmployeeModal
        isOpen={addEmployeeOpen}
        onClose={() => setAddEmployeeOpen(false)}
        onAdd={() => {
          fetchDashboardData();
        }}
      />
    </div>
  );
};

export default AdminDashboardPage;
