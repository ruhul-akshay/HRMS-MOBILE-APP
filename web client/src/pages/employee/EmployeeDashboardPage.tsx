import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CalendarCheck2,
  CalendarRange,
  Banknote,
  LifeBuoy,
  Send,
  Clock,
  CheckCircle2,
  Calendar,
  UserCheck,
  RefreshCw,
} from 'lucide-react';
import { Card } from '@/components/common/Card';
import { StatCard } from '@/components/common/StatCard';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  employeeAttendanceService,
  employeeLeaveService,
  employeePayrollService,
  employeeHelpdeskService,
  employeeRequestsService,
} from '@/services/employee.service';
import { adminAnnouncementService, adminHolidayService } from '@/services/admin.service';
import { formatDate, formatCurrency } from '@/utils/formatters';
import { PunchModal } from '@/components/attendance/PunchModal';
import { ApplyLeaveModal } from '@/components/leave/ApplyLeaveModal';
import { PayslipModal } from '@/components/payroll/PayslipModal';
import { CreateTicketModal } from '@/components/helpdesk/CreateTicketModal';
import { CreateRequestModal } from '@/components/requests/CreateRequestModal';
import type { PaySlip, Leave, HelpdeskTicket, Attendance, Announcement, Holiday } from '@/types';

export const EmployeeDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [loading, setLoading] = useState(true);
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [todayRecord, setTodayRecord] = useState<Attendance | null>(null);
  const [attendanceList, setAttendanceList] = useState<Attendance[]>([]);
  const [leavesList, setLeavesList] = useState<Leave[]>([]);
  const [leaveBalances, setLeaveBalances] = useState<any[]>([]);
  const [payslips, setPayslips] = useState<PaySlip[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [ticketsList, setTicketsList] = useState<HelpdeskTicket[]>([]);

  const [isPunchModalOpen, setIsPunchModalOpen] = useState(false);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [selectedPayslip, setSelectedPayslip] = useState<PaySlip | null>(null);
  const [isTicketModalOpen, setIsTicketModalOpen] = useState(false);
  const [requestModalType, setRequestModalType] = useState<'loan' | 'allowance' | 'outduty' | null>(null);

  const loadDashboard = useCallback(async () => {
    try {
      setLoading(true);
      const [todayRes, attRes, leavesRes, balRes, payRes, tktRes, annRes, holRes] =
        await Promise.allSettled([
          employeeAttendanceService.getTodayStatus(),
          employeeAttendanceService.getMyAttendance(),
          employeeLeaveService.getMyLeaves(),
          employeeLeaveService.getBalance(),
          employeePayrollService.getMyPayslips(),
          employeeHelpdeskService.getMyTickets(),
          adminAnnouncementService.getAll(),
          adminHolidayService.getAll(),
        ]);

      if (todayRes.status === 'fulfilled' && todayRes.value?.data) {
        const t = todayRes.value.data;
        setTodayRecord(t);
        setIsCheckedIn(Boolean(t?.checkIn && !t?.checkOut));
      } else {
        setTodayRecord(null);
        setIsCheckedIn(false);
      }

      if (attRes.status === 'fulfilled' && Array.isArray(attRes.value?.data)) {
        setAttendanceList(attRes.value.data);
      }
      if (leavesRes.status === 'fulfilled' && Array.isArray(leavesRes.value?.data)) {
        setLeavesList(leavesRes.value.data);
      }
      if (balRes.status === 'fulfilled' && Array.isArray(balRes.value?.data)) {
        setLeaveBalances(balRes.value.data);
      }
      if (payRes.status === 'fulfilled' && Array.isArray(payRes.value?.data)) {
        setPayslips(payRes.value.data);
      }
      if (tktRes.status === 'fulfilled' && Array.isArray(tktRes.value?.data)) {
        setTicketsList(tktRes.value.data);
      }
      if (annRes.status === 'fulfilled' && Array.isArray(annRes.value?.data)) {
        setAnnouncements(annRes.value.data);
      }
      if (holRes.status === 'fulfilled' && Array.isArray(holRes.value?.data)) {
        setHolidays(holRes.value.data);
      }
    } catch {
      toastError('Failed to refresh dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handlePunchToggle = async (checkIn: boolean, workMode = 'office', selfie?: string) => {
    try {
      if (checkIn) {
        await employeeAttendanceService.checkIn({ workMode, selfieImage: selfie });
        success(`Punched in (${workMode.toUpperCase()})!`);
      } else {
        await employeeAttendanceService.checkOut({ workMode, selfieImage: selfie });
        success('Punched out successfully!');
      }
      await loadDashboard();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to log attendance punch.');
    }
  };

  const handleApplyLeave = async (newLeave: Partial<Leave>) => {
    try {
      await employeeLeaveService.apply(newLeave);
      success('Leave application submitted!');
      await loadDashboard();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to submit leave application.');
    }
  };

  const handleCreateTicket = async (newTkt: Partial<HelpdeskTicket>) => {
    try {
      await employeeHelpdeskService.create(newTkt);
      success('Helpdesk ticket submitted!');
      await loadDashboard();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to create ticket.');
    }
  };

  const handleCreateRequest = async (data: any) => {
    try {
      if (requestModalType === 'loan') await employeeRequestsService.applyLoan(data);
      else if (requestModalType === 'allowance') await employeeRequestsService.claimAllowance(data);
      else if (requestModalType === 'outduty') await employeeRequestsService.applyOutDuty(data);
      success('Request submitted successfully!');
      setRequestModalType(null);
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to submit request.');
    }
  };

  const presentDays = attendanceList.filter((a) => a.status === 'present' || a.status === 'late' || a.status === 'half_day').length;
  const lateDays = attendanceList.filter((a) => a.status === 'late').length;
  const attendanceRate = attendanceList.length > 0 ? Math.round((presentDays / attendanceList.length) * 100) : 0;

  const primaryBalance = leaveBalances[0];
  const totalAvailableLeaves = leaveBalances.reduce((acc, b) => acc + (b.remaining ?? b.available ?? 0), 0);
  const latestPayslip = payslips[0] || null;
  const openTicketsCount = ticketsList.filter((t) => t.status === 'open' || (t.status as string) === 'in_progress').length;
  const deptLabel =
    typeof user?.department === 'object' && user?.department
      ? (user.department as any).name
      : user?.department || 'Organization Member';

  return (
    <div className="space-y-6">
      {/* Employee Greeting Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 p-6 rounded-3xl text-white shadow-xl relative overflow-hidden border border-indigo-900/30">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
            <UserCheck className="w-3.5 h-3.5" />
            <span>Employee Self-Service Portal</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Welcome back, {user?.firstName} {user?.lastName}!
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-xl">
            {user?.designation || 'Team Member'} · {deptLabel}
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={loadDashboard}
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            className="text-slate-200 hover:bg-white/10"
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={isCheckedIn ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
            onClick={() => setIsPunchModalOpen(true)}
            className={isCheckedIn ? 'bg-emerald-600 hover:bg-emerald-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'}
          >
            {isCheckedIn && todayRecord?.checkIn ? `Punched In (${todayRecord.checkIn})` : 'Clock In Attendance'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={<CalendarRange className="w-4 h-4" />}
            onClick={() => setIsLeaveModalOpen(true)}
            className="bg-white/10 hover:bg-white/20 text-white border-white/20"
          >
            Apply Leave
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Attendance Logs"
          value={`${presentDays} Days`}
          change={`${attendanceRate}%`}
          isPositive={attendanceRate >= 80}
          icon={<CalendarCheck2 className="w-5 h-5" />}
          variant="indigo"
          subtitle={`${lateDays} Late · ${attendanceList.length} total entries`}
        />
        <StatCard
          title="Leave Balance"
          value={`${totalAvailableLeaves} Days`}
          change={primaryBalance?.leaveTypeName || 'Available'}
          isPositive={true}
          icon={<CalendarRange className="w-5 h-5" />}
          variant="emerald"
          subtitle={`${leaveBalances.length} leave quotas tracked`}
        />
        <StatCard
          title="Latest Net Salary"
          value={latestPayslip ? formatCurrency(latestPayslip.netPay) : '—'}
          change={latestPayslip ? `${latestPayslip.month}/${latestPayslip.year}` : 'No slips yet'}
          isPositive={true}
          icon={<Banknote className="w-5 h-5" />}
          variant="purple"
          subtitle={latestPayslip ? `Status: ${latestPayslip.status}` : 'Awaiting payroll run'}
        />
        <StatCard
          title="Active Support Tickets"
          value={openTicketsCount}
          change={`${ticketsList.length} total`}
          isPositive={true}
          icon={<LifeBuoy className="w-5 h-5" />}
          variant="amber"
          subtitle="HR & IT Helpdesk"
        />
      </div>

      {/* Quick Actions Strip */}
      <Card title="Quick Employee Requests" subtitle="Submit internal requests and applications in 1-click">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            onClick={() => setIsLeaveModalOpen(true)}
            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/30 hover:border-indigo-200 transition-all text-left flex flex-col gap-2 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <CalendarRange className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Apply Leave</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Casual, Sick, or Earned</p>
            </div>
          </button>

          <button
            onClick={() => setRequestModalType('allowance')}
            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/30 hover:border-emerald-200 transition-all text-left flex flex-col gap-2 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Banknote className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Claim Allowance</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Travel, meals, internet</p>
            </div>
          </button>

          <button
            onClick={() => setRequestModalType('loan')}
            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-purple-50/50 dark:hover:bg-purple-950/30 hover:border-purple-200 transition-all text-left flex flex-col gap-2 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-purple-100 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Salary Advance</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Personal loan request</p>
            </div>
          </button>

          <button
            onClick={() => setIsTicketModalOpen(true)}
            className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 hover:bg-amber-50/50 dark:hover:bg-amber-950/30 hover:border-amber-200 transition-all text-left flex flex-col gap-2 group cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-110 transition-transform">
              <LifeBuoy className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">Helpdesk Ticket</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">Contact HR or IT</p>
            </div>
          </button>
        </div>
      </Card>

      {/* Grid: Attendance Log & Payslips */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card
            title="My Attendance Logs"
            subtitle="Recent check-in entries"
            headerBorder={true}
            action={
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/employee/attendance')}>
                  View All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={<Clock className="w-3.5 h-3.5" />}
                  onClick={() => setIsPunchModalOpen(true)}
                >
                  Log Punch
                </Button>
              </div>
            }
          >
            {attendanceList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No attendance logs recorded yet.</div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Check In</th>
                      <th className="py-2.5 px-3">Check Out</th>
                      <th className="py-2.5 px-3">Work Mode</th>
                      <th className="py-2.5 px-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {attendanceList.slice(0, 6).map((att) => (
                      <tr key={att._id || att.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="py-3 px-3 font-semibold text-slate-900 dark:text-slate-100">
                          {formatDate(att.date)}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-mono">
                          {att.checkIn || '—'}
                        </td>
                        <td className="py-3 px-3 text-slate-600 dark:text-slate-300 font-mono">
                          {att.checkOut || 'Active'}
                        </td>
                        <td className="py-3 px-3 capitalize text-slate-600 dark:text-slate-400">
                          {att.workMode || 'Office'}
                        </td>
                        <td className="py-3 px-3">
                          <Badge
                            variant={
                              att.status === 'present'
                                ? 'success'
                                : att.status === 'late'
                                  ? 'warning'
                                  : 'info'
                            }
                            size="sm"
                          >
                            {(att.status || 'present').toUpperCase()}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card
            title="My Leave Applications"
            subtitle="Leave history and authorization status"
            headerBorder={true}
            action={
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => navigate('/employee/leaves')}>
                  View All
                </Button>
                <Button variant="outline" size="sm" onClick={() => setIsLeaveModalOpen(true)}>
                  + New Leave
                </Button>
              </div>
            }
          >
            {leavesList.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-400">No leave applications found.</div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 -my-2">
                {leavesList.slice(0, 5).map((l) => (
                  <div key={l._id || l.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 capitalize">
                          {l.leaveType} Leave
                        </span>
                        <span className="text-[11px] text-slate-400">({l.totalDays} Days)</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {formatDate(l.startDate)} - {formatDate(l.endDate)}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 italic">
                        "{l.reason}"
                      </p>
                    </div>
                    {l.status === 'pending_manager' || l.status === 'pending' ? (
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800 shrink-0">
                        Step 1/2: Manager Review
                      </span>
                    ) : l.status === 'pending_hr' ? (
                      <span className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800 shrink-0">
                        Step 2/2: HR Sign-Off
                      </span>
                    ) : (
                      <Badge variant={l.status === 'approved' ? 'success' : 'danger'} size="sm">
                        {l.status === 'approved' ? 'FULLY APPROVED' : 'REJECTED'}
                      </Badge>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card
            title="Recent Payslips"
            subtitle="Salary slips & tax deductions"
            headerBorder={true}
            action={
              <Button variant="ghost" size="sm" onClick={() => navigate('/employee/payslips')}>
                View All
              </Button>
            }
          >
            {payslips.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No payslips generated yet.</div>
            ) : (
              <div className="space-y-2.5">
                {payslips.slice(0, 3).map((ps) => (
                  <div
                    key={ps._id || ps.id}
                    className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs">
                        {ps.month}M
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {formatCurrency(ps.netPay)}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          Month {ps.month}, {ps.year}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-7 px-2"
                      onClick={() => setSelectedPayslip(ps)}
                    >
                      View Slip
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Announcements" subtitle="Organization broadcasts" headerBorder={true}>
            {announcements.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No announcements posted.</div>
            ) : (
              <div className="space-y-3">
                {announcements.slice(0, 3).map((ann) => (
                  <div
                    key={(ann as any)._id || ann.id}
                    className="p-3 rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {ann.title}
                      </span>
                      <Badge variant={ann.priority === 'high' ? 'danger' : 'indigo'} size="sm">
                        {(ann.priority || 'medium').toUpperCase()}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-3">
                      {ann.content}
                    </p>
                    <span className="text-[10px] text-slate-400 mt-2 block">
                      {formatDate(ann.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card title="Upcoming Holidays" subtitle="Declared organization breaks" headerBorder={true}>
            {holidays.length === 0 ? (
              <div className="py-6 text-center text-xs text-slate-400">No upcoming holidays listed.</div>
            ) : (
              <div className="space-y-2.5">
                {holidays.slice(0, 4).map((h) => (
                  <div
                    key={(h as any)._id || h.id}
                    className="p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center font-bold text-xs">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                          {h.name}
                        </p>
                        <p className="text-[10px] text-slate-500 capitalize">{h.type} holiday</p>
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                      {formatDate(h.date)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Modals */}
      <PunchModal
        isOpen={isPunchModalOpen}
        onClose={() => setIsPunchModalOpen(false)}
        isCheckedIn={isCheckedIn}
        onPunchToggle={handlePunchToggle}
      />

      <ApplyLeaveModal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        onApply={handleApplyLeave}
      />

      <PayslipModal
        isOpen={!!selectedPayslip}
        onClose={() => setSelectedPayslip(null)}
        payslip={selectedPayslip}
      />

      <CreateTicketModal
        isOpen={isTicketModalOpen}
        onClose={() => setIsTicketModalOpen(false)}
        onCreate={handleCreateTicket}
      />

      {requestModalType && (
        <CreateRequestModal
          isOpen={!!requestModalType}
          onClose={() => setRequestModalType(null)}
          type={requestModalType}
          onSubmit={handleCreateRequest}
        />
      )}
    </div>
  );
};
