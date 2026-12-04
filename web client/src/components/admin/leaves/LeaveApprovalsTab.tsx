import React, { useState, useEffect } from 'react';
import {
  CalendarRange,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Filter,
  RefreshCw,
  Eye,
  Check,
  X,
  UserCheck,
  Calendar,
  FileText,
  AlertCircle,
  MessageSquare,
  Paperclip,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { adminLeaveService } from '@/services/admin.service';
import type { Leave } from '@/types';
import { formatDate } from '@/utils/formatters';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

export const LeaveApprovalsTab: React.FC = () => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [employeeSearch, setEmployeeSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [selectedLeaveType, setSelectedLeaveType] = useState('all');

  // Modals
  const [actionModal, setActionModal] = useState<{
    leave: Leave;
    type: 'approve' | 'reject';
  } | null>(null);
  const [remarks, setRemarks] = useState('');
  const [submittingAction, setSubmittingAction] = useState(false);

  // Detail view modal
  const [inspectLeave, setInspectLeave] = useState<Leave | null>(null);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (statusFilter !== 'all') params.status = statusFilter;
      if (employeeSearch.trim()) params.search = employeeSearch.trim();
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      if (selectedLeaveType !== 'all') params.leaveType = selectedLeaveType;

      const res = await adminLeaveService.getAll(params);
      if (res?.success && res?.data?.leaves) {
        setLeaves(res.data.leaves);
      } else if (res?.data && Array.isArray(res.data)) {
        setLeaves(res.data);
      } else if (Array.isArray(res)) {
        setLeaves(res);
      }
    } catch {
      toastError('Failed to fetch leave requests');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, [statusFilter, selectedLeaveType, startDate, endDate]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchLeaves();
  };

  const handleResetFilters = () => {
    setStatusFilter('all');
    setEmployeeSearch('');
    setStartDate('');
    setEndDate('');
    setSelectedLeaveType('all');
  };

  const handleExecuteAction = async () => {
    if (!actionModal) return;
    const { leave, type } = actionModal;
    const leaveId = leave._id || leave.id!;

    try {
      setSubmittingAction(true);
      if (type === 'approve') {
        const isStep1 = leave.status === 'pending_manager' || leave.status === 'pending';
        const res = await adminLeaveService.approve(leaveId, {
          remarks: remarks || (isStep1 ? 'Approved by Manager' : 'Approved by HR/Admin'),
          approvalStage: isStep1 ? 'manager' : 'hr',
        });
        if (res?.success !== false) {
          success(`Leave request for ${leave.user?.firstName || 'Employee'} approved`);
          setActionModal(null);
          setRemarks('');
          fetchLeaves();
        } else {
          toastError(res?.message || 'Failed to approve leave');
        }
      } else {
        const res = await adminLeaveService.reject(leaveId, {
          remarks: remarks || 'Declined by Administrator',
        });
        if (res?.success !== false) {
          success(`Leave request for ${leave.user?.firstName || 'Employee'} rejected`);
          setActionModal(null);
          setRemarks('');
          fetchLeaves();
        } else {
          toastError(res?.message || 'Failed to reject leave');
        }
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Action failed');
    } finally {
      setSubmittingAction(false);
    }
  };

  // Metrics
  const totalCount = leaves.length;
  const pendingCount = leaves.filter(
    (l) => l.status === 'pending' || l.status === 'pending_manager' || l.status === 'pending_hr'
  ).length;
  const approvedCount = leaves.filter((l) => l.status === 'approved').length;
  const rejectedCount = leaves.filter((l) => l.status === 'rejected' || l.status === 'declined').length;

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending_manager':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-500 animate-pulse" />
            Stage 1: Pending Manager
          </span>
        );
      case 'pending_hr':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-50 text-purple-800 dark:bg-purple-950/40 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
            <Clock className="w-3 h-3 text-purple-500 animate-pulse" />
            Stage 2: Pending HR Sign-off
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            <Clock className="w-3 h-3 text-amber-500 animate-pulse" />
            Pending Approval
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
            Approved
          </span>
        );
      case 'rejected':
      case 'declined':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            <XCircle className="w-3 h-3 text-rose-500" />
            Rejected
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
            {status}
          </span>
        );
    }
  };

  const getLeaveTypeBadge = (type?: string) => {
    const t = (type || 'leave').toLowerCase();
    const styleMap: Record<string, string> = {
      casual: 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 border-blue-200',
      sick: 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 border-rose-200',
      earned: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 border-emerald-200',
      wfh: 'bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300 border-purple-200',
      unpaid: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 border-slate-200',
      maternity: 'bg-pink-50 text-pink-700 dark:bg-pink-950/40 dark:text-pink-300 border-pink-200',
      paternity: 'bg-cyan-50 text-cyan-700 dark:bg-cyan-950/40 dark:text-cyan-300 border-cyan-200',
    };
    const style = styleMap[t] || 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300 border-indigo-200';
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider border ${style}`}>
        {type}
      </span>
    );
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={() => setStatusFilter('all')}
          className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border cursor-pointer transition-all hover:shadow-md ${
            statusFilter === 'all'
              ? 'border-indigo-500 ring-2 ring-indigo-500/20'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Total Leave Requests</span>
            <div className="w-8 h-8 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <CalendarRange className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-slate-900 dark:text-slate-100 mt-2">{totalCount}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Recorded requests in filter</span>
        </div>

        <div
          onClick={() => setStatusFilter('pending')}
          className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border cursor-pointer transition-all hover:shadow-md ${
            statusFilter === 'pending'
              ? 'border-amber-500 ring-2 ring-amber-500/20'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Pending Review</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-2">{pendingCount}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Awaiting manager or HR sign-off</span>
        </div>

        <div
          onClick={() => setStatusFilter('approved')}
          className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border cursor-pointer transition-all hover:shadow-md ${
            statusFilter === 'approved'
              ? 'border-emerald-500 ring-2 ring-emerald-500/20'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Approved Leaves</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-2">{approvedCount}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Fully authorized and credited</span>
        </div>

        <div
          onClick={() => setStatusFilter('rejected')}
          className={`p-5 rounded-3xl bg-white dark:bg-slate-900 border cursor-pointer transition-all hover:shadow-md ${
            statusFilter === 'rejected'
              ? 'border-rose-500 ring-2 ring-rose-500/20'
              : 'border-slate-200/80 dark:border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Rejected Requests</span>
            <div className="w-8 h-8 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <XCircle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-2">{rejectedCount}</p>
          <span className="text-[11px] text-slate-400 mt-0.5 block">Declined applications</span>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-xs space-y-3">
        {/* Top filter row: Status Segmented Control & Employee Search */}
        <div className="flex flex-col lg:flex-row items-center justify-between gap-3">
          {/* Status buttons */}
          <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800/80 rounded-2xl w-full lg:w-auto">
            {(['all', 'pending', 'approved', 'rejected'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`flex-1 lg:flex-none px-4 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {st === 'all' ? 'All Requests' : st}
              </button>
            ))}
          </div>

          {/* Employee search */}
          <form onSubmit={handleSearchSubmit} className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Filter by employee name, ID or email..."
              value={employeeSearch}
              onChange={(e) => setEmployeeSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
            />
          </form>
        </div>

        {/* Second filter row: Date Range & Leave Type */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Start Date */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs">
              <span className="text-slate-400 font-medium">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden text-xs"
              />
            </div>

            {/* End Date */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs">
              <span className="text-slate-400 font-medium">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent font-medium text-slate-800 dark:text-slate-200 focus:outline-hidden text-xs"
              />
            </div>

            {/* Leave Type Select */}
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50 text-xs">
              <span className="text-slate-400 font-medium">Type:</span>
              <select
                value={selectedLeaveType}
                onChange={(e) => setSelectedLeaveType(e.target.value)}
                className="bg-transparent font-bold text-slate-800 dark:text-slate-200 focus:outline-hidden text-xs"
              >
                <option value="all">All Leave Categories</option>
                <option value="earned">Earned / PTO</option>
                <option value="casual">Casual Leave</option>
                <option value="sick">Sick Leave</option>
                <option value="wfh">Work From Home</option>
                <option value="unpaid">Unpaid Leave</option>
                <option value="maternity">Maternity Leave</option>
                <option value="paternity">Paternity Leave</option>
              </select>
            </div>

            {(startDate || endDate || employeeSearch || selectedLeaveType !== 'all') && (
              <button
                onClick={handleResetFilters}
                className="text-xs text-rose-600 dark:text-rose-400 hover:underline font-semibold px-2 py-1"
              >
                Reset Filters
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchLeaves}
              disabled={loading}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Leave Requests Cards List */}
      {loading ? (
        <div className="py-16 text-center">
          <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold text-slate-400">Loading leave requests...</p>
        </div>
      ) : leaves.length === 0 ? (
        <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 text-indigo-500 flex items-center justify-center mx-auto mb-3">
            <CalendarRange className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No Leave Requests Found</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1">
            There are currently no leave requests matching your chosen status, date, or search filters.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {leaves.map((leave) => {
            const leaveId = leave._id || leave.id!;
            const empName = `${leave.user?.firstName || ''} ${leave.user?.lastName || ''}`.trim() || 'Employee';
            const empId = leave.user?.employeeId || '';
            const empDesignation = leave.user?.designation || 'Staff Member';
            const isPending =
              leave.status === 'pending' ||
              leave.status === 'pending_manager' ||
              leave.status === 'pending_hr';

            return (
              <div
                key={leaveId}
                className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 shadow-xs hover:border-indigo-200 dark:hover:border-indigo-800/60 transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-5"
              >
                {/* Employee info & Leave Duration */}
                <div className="flex items-start gap-4 flex-1">
                  {/* Avatar */}
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold flex items-center justify-center text-sm shrink-0 shadow-xs overflow-hidden">
                    {leave.user?.avatar ? (
                      <img src={leave.user.avatar} alt={empName} className="w-full h-full object-cover" />
                    ) : (
                      empName.slice(0, 2).toUpperCase()
                    )}
                  </div>

                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">{empName}</h3>
                      {empId && (
                        <span className="text-[11px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-md">
                          {empId}
                        </span>
                      )}
                      {getLeaveTypeBadge(leave.leaveType || leave.type)}
                      {getStatusBadge(leave.status)}
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {empDesignation}
                    </p>

                    {/* Date Span & Duration */}
                    <div className="flex flex-wrap items-center gap-3 text-xs pt-1">
                      <span className="flex items-center gap-1.5 font-semibold text-slate-800 dark:text-slate-200">
                        <Calendar className="w-3.5 h-3.5 text-indigo-500" />
                        {formatDate(leave.startDate)} ➔ {formatDate(leave.endDate)}
                      </span>
                      <span className="font-extrabold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded-full text-[11px]">
                        {leave.totalDays} {leave.totalDays === 1 ? 'Day' : 'Days'}
                        {leave.isHalfDay ? ' (Half Day)' : ''}
                      </span>
                    </div>

                    {/* Reason */}
                    {leave.reason && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/40 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800 mt-2 max-w-2xl">
                        <span className="font-bold text-slate-700 dark:text-slate-300">Reason: </span>
                        {leave.reason}
                      </p>
                    )}

                    {/* Approval Remarks History */}
                    {(leave.managerApproval?.remarks || leave.hrApproval?.remarks || leave.adminRemarks) && (
                      <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
                        {leave.managerApproval?.remarks && (
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 text-amber-500" />
                            Manager: "{leave.managerApproval.remarks}"
                          </span>
                        )}
                        {leave.hrApproval?.remarks && (
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 text-purple-500" />
                            HR: "{leave.hrApproval.remarks}"
                          </span>
                        )}
                        {leave.adminRemarks && (
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3 h-3 text-indigo-500" />
                            Admin: "{leave.adminRemarks}"
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-2 shrink-0 border-t lg:border-t-0 pt-3 lg:pt-0">
                  <button
                    onClick={() => setInspectLeave(leave)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5 text-slate-400" />
                    Details
                  </button>

                  {isPending && (
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setActionModal({ leave, type: 'reject' });
                          setRemarks('');
                        }}
                        className="text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 border-rose-200 dark:border-rose-800 rounded-xl font-bold"
                        icon={<X className="w-3.5 h-3.5" />}
                      >
                        Reject
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => {
                          setActionModal({ leave, type: 'approve' });
                          setRemarks('');
                        }}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold shadow-xs"
                        icon={<Check className="w-3.5 h-3.5" />}
                      >
                        Approve
                      </Button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Approve / Reject Modal with Remarks */}
      {actionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-md p-6 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center font-bold ${
                    actionModal.type === 'approve'
                      ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400'
                      : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400'
                  }`}
                >
                  {actionModal.type === 'approve' ? <Check className="w-5 h-5" /> : <X className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {actionModal.type === 'approve' ? 'Approve Leave Request' : 'Reject Leave Request'}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {actionModal.leave.user?.firstName || 'Employee'} • {actionModal.leave.totalDays} Days
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActionModal(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-2xl text-xs space-y-1">
                <p className="font-semibold text-slate-700 dark:text-slate-300">
                  Duration: {formatDate(actionModal.leave.startDate)} to {formatDate(actionModal.leave.endDate)}
                </p>
                <p className="text-slate-500">
                  Reason: "{actionModal.leave.reason || 'N/A'}"
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  {actionModal.type === 'approve' ? 'Approval Remarks (Optional)' : 'Rejection Reason / Remarks (Recommended)'}
                </label>
                <textarea
                  rows={3}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder={
                    actionModal.type === 'approve'
                      ? 'e.g. Approved. Ensure hand-off to backup associate.'
                      : 'e.g. Declined due to high volume milestone deliverables during this sprint.'
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setActionModal(null)}
                  className="rounded-xl font-semibold"
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={submittingAction}
                  onClick={handleExecuteAction}
                  className={`rounded-xl font-bold text-white ${
                    actionModal.type === 'approve'
                      ? 'bg-emerald-600 hover:bg-emerald-500'
                      : 'bg-rose-600 hover:bg-rose-500'
                  }`}
                >
                  {submittingAction
                    ? 'Processing...'
                    : actionModal.type === 'approve'
                    ? 'Confirm Approval'
                    : 'Confirm Rejection'}
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inspect Leave Details Modal */}
      {inspectLeave && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-lg p-6 animate-in fade-in zoom-in-95 duration-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">Leave Application Details</h3>
                  <p className="text-xs text-slate-400">ID: {inspectLeave._id || inspectLeave.id}</p>
                </div>
              </div>
              <button
                onClick={() => setInspectLeave(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 font-medium">Employee</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {inspectLeave.user?.firstName} {inspectLeave.user?.lastName} ({inspectLeave.user?.employeeId})
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 font-medium">Leave Category</span>
                <span className="font-bold uppercase text-slate-900 dark:text-slate-100">
                  {inspectLeave.leaveType || inspectLeave.type}
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 font-medium">Dates & Duration</span>
                <span className="font-bold text-slate-900 dark:text-slate-100">
                  {formatDate(inspectLeave.startDate)} to {formatDate(inspectLeave.endDate)} ({inspectLeave.totalDays} Days)
                </span>
              </div>

              <div className="flex items-center justify-between py-1.5 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-500 font-medium">Current Status</span>
                <div>{getStatusBadge(inspectLeave.status)}</div>
              </div>

              <div className="py-2">
                <span className="text-slate-500 font-medium block mb-1">Reason for Leave:</span>
                <p className="p-3 bg-slate-50 dark:bg-slate-800 rounded-xl text-slate-700 dark:text-slate-300">
                  {inspectLeave.reason || 'None specified.'}
                </p>
              </div>

              {/* 2-Tier Workflow Status */}
              <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl space-y-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 block">Approval Workflow Trail:</span>
                
                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 rounded-full bg-indigo-500 mt-1 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Step 1 (Manager): {inspectLeave.managerApproval?.status?.toUpperCase() || 'PENDING'}
                    </span>
                    {inspectLeave.managerApproval?.approvedByName && (
                      <span className="text-slate-500 block">
                        By {inspectLeave.managerApproval.approvedByName} • Remarks: {inspectLeave.managerApproval.remarks || 'None'}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <div className="w-2 h-2 rounded-full bg-purple-500 mt-1 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      Step 2 (HR Sign-off): {inspectLeave.hrApproval?.status?.toUpperCase() || 'PENDING'}
                    </span>
                    {inspectLeave.hrApproval?.approvedByName && (
                      <span className="text-slate-500 block">
                        By {inspectLeave.hrApproval.approvedByName} • Remarks: {inspectLeave.hrApproval.remarks || 'None'}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setInspectLeave(null)}
                className="w-full rounded-xl font-bold"
              >
                Close Details
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
