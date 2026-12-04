import React, { useState } from 'react';
import {
  CalendarRange,
  Banknote,
  Send,
  Plane,
  CheckCircle2,
  Clock,
  XCircle,
  Search,
  Check,
  X,
  Eye,
  UserCheck,
  Receipt,
  FileClock,
  LayoutGrid,
  List,
  AlertTriangle,
  FileText,
  Calendar,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { Leave, LoanApplication, AllowanceClaim, OutDutyRequest } from '@/types';
import { formatDate, formatCurrency } from '@/utils/formatters';

export type ApprovalItemType = 'leave' | 'loan' | 'allowance' | 'outduty' | 'expense' | 'regularization';

interface ApprovalQueueTableProps {
  leaves: Leave[];
  loans: LoanApplication[];
  allowances: AllowanceClaim[];
  outduties: OutDutyRequest[];
  expenses?: any[];
  regularizations?: any[];
  onReviewItem: (item: any, type: ApprovalItemType) => void;
  onQuickApprove: (id: string, currentStatus: string, type: ApprovalItemType) => void;
  onQuickReject: (id: string, type: ApprovalItemType) => void;
  userRole?: string;
  className?: string;
}

export const ApprovalQueueTable: React.FC<ApprovalQueueTableProps> = ({
  leaves,
  loans,
  allowances,
  outduties,
  expenses = [],
  regularizations = [],
  onReviewItem,
  onQuickApprove,
  onQuickReject,
  userRole,
  className = '',
}) => {
  const [activeTab, setActiveTab] = useState<ApprovalItemType>('leave');
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const getStageBadge = (status: string) => {
    switch (status) {
      case 'pending_manager':
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            ⏳ Pending
          </span>
        );
      case 'pending_hr':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
            ⏳ Pending
          </span>
        );
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
            ✅ Approved
          </span>
        );
      case 'rejected':
      case 'declined':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-800 dark:bg-rose-950/40 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
            ✕ Declined
          </span>
        );
      default:
        return <Badge variant="neutral" size="sm">{(status || '').toUpperCase()}</Badge>;
    }
  };

  const getRawList = () => {
    if (activeTab === 'leave') return leaves;
    if (activeTab === 'loan') return loans;
    if (activeTab === 'expense') return expenses;
    if (activeTab === 'regularization') return regularizations;
    if (activeTab === 'allowance') return allowances;
    if (activeTab === 'outduty') return outduties;
    return [];
  };

  const rawList = getRawList();

  // Compute counts for filter pills
  const pendingCount = rawList.filter((i) => (i.status || '').includes('pending')).length;
  const approvedCount = rawList.filter((i) => i.status === 'approved').length;
  const declinedCount = rawList.filter((i) => i.status === 'rejected' || i.status === 'declined').length;

  const currentList = rawList.filter((item) => {
    const q = search.toLowerCase();
    const empName = `${item.user?.firstName || ''} ${item.user?.lastName || ''}`.toLowerCase();
    const reason = (item.reason || item.purpose || item.description || item.title || '').toLowerCase();
    const type = (item.leaveType || item.loanType || item.category || item.type || '').toLowerCase();
    const matchesSearch = empName.includes(q) || reason.includes(q) || type.includes(q);

    const status = (item.status || 'pending').toLowerCase();
    let matchesStatus = true;
    if (statusFilter === 'pending') {
      matchesStatus = status.includes('pending');
    } else if (statusFilter === 'approved') {
      matchesStatus = status === 'approved';
    } else if (statusFilter === 'declined') {
      matchesStatus = status === 'rejected' || status === 'declined';
    }

    return matchesSearch && matchesStatus;
  });

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Category Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('leave')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'leave'
              ? 'bg-[#0D6548] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <CalendarRange className="w-4 h-4" />
          <span>Leaves</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {leaves.filter((l) => (l.status || '').includes('pending')).length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('loan')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'loan'
              ? 'bg-[#0D6548] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Banknote className="w-4 h-4" />
          <span>Loans</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {loans.filter((l) => (l.status || '').includes('pending')).length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('expense')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'expense'
              ? 'bg-[#0D6548] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Receipt className="w-4 h-4" />
          <span>Expenses</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {expenses.filter((e) => (e.status || '').includes('pending')).length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('regularization')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'regularization'
              ? 'bg-[#0D6548] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <FileClock className="w-4 h-4" />
          <span>Regularization</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {regularizations.filter((r) => (r.status || '').includes('pending')).length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('allowance')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'allowance'
              ? 'bg-[#0D6548] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Allowances</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {allowances.filter((a) => (a.status || '').includes('pending')).length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('outduty')}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
            activeTab === 'outduty'
              ? 'bg-[#0D6548] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
        >
          <Plane className="w-4 h-4" />
          <span>Out-Duty Passes</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-white/20">
            {outduties.filter((o) => (o.status || '').includes('pending')).length}
          </span>
        </button>
      </div>

      {/* Filter Chips Bar (Exact styling from Mockup) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1 sm:pb-0">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'all'
                ? 'bg-[#0D6548] text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            All
          </button>

          <button
            onClick={() => setStatusFilter('pending')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'pending'
                ? 'bg-[#0D6548] text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            ⏳ Pending ({pendingCount})
          </button>

          <button
            onClick={() => setStatusFilter('approved')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'approved'
                ? 'bg-[#0D6548] text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            ✅ Approved ({approvedCount})
          </button>

          <button
            onClick={() => setStatusFilter('declined')}
            className={`px-4 py-2 rounded-full text-xs font-bold transition-all shrink-0 ${
              statusFilter === 'declined'
                ? 'bg-[#0D6548] text-white shadow-sm'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            ✕ Declined ({declinedCount})
          </button>
        </div>

        {/* Search & View Mode Switch */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search employee or reason..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0D6548]"
            />
          </div>

          <div className="flex items-center p-1 bg-slate-100 dark:bg-slate-800 rounded-xl shrink-0">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'cards'
                  ? 'bg-white dark:bg-slate-900 text-[#0D6548] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Modern Card Layout"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-[#0D6548] shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Classic Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* ── VIEW MODE 1: MODERN CARDS LAYOUT (Exact match to Mockup) ── */}
      {viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {currentList.length === 0 ? (
            <div className="col-span-full py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800">
              <CalendarRange className="w-10 h-10 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No requests found</p>
              <p className="text-xs text-slate-400 mt-1">There are no requests matching your selected filter.</p>
            </div>
          ) : (
            currentList.map((item) => {
              const user = item.user || {};
              const empName = `${user.firstName || 'Employee'} ${user.lastName || ''}`.trim();
              const deptName = typeof user.department === 'object' && user.department !== null
                ? user.department.name
                : user.department || user.designation || 'Staff Member';
              const timeAgo = item.timeAgo || 'Recently';
              const isPending = (item.status || '').includes('pending');

              // Type & Days Title
              const rawType = item.leaveType || item.loanType || item.category || 'Leave';
              const typeLabel =
                rawType.toLowerCase().includes('leave') || rawType === 'wfh'
                  ? rawType === 'wfh'
                    ? 'Work From Home'
                    : rawType
                  : `${rawType.charAt(0).toUpperCase() + rawType.slice(1)} Leave`;
              
              const daysText = `${item.totalDays || 1} ${item.totalDays === 1 ? 'Day' : 'Days'}`;

              // Date string
              const dateString = item.startDate
                ? `${formatDate(item.startDate)}${item.endDate && item.endDate !== item.startDate ? ` – ${formatDate(item.endDate)}` : ''}`
                : formatDate(item.date || item.createdAt);

              // Overlaps & conflict
              const teammatesOff = item.teammatesOff || (item as any).teammatesConflictCount;
              const balanceRemaining = item.balanceDays || (item as any).leaveBalanceRemaining;
              const attachment = item.attachment || item.attachmentName;

              return (
                <div
                  key={item._id || item.id}
                  className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/90 dark:border-slate-800 p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
                >
                  <div>
                    {/* Header: Avatar, Name, Dept, Status Badge */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        {user.avatar ? (
                          <img
                            src={user.avatar}
                            alt={empName}
                            className="w-11 h-11 rounded-full object-cover shrink-0 border border-slate-100 dark:border-slate-800 shadow-2xs"
                          />
                        ) : (
                          <div className="w-11 h-11 rounded-full bg-[#0D6548] text-white flex items-center justify-center font-bold text-sm shrink-0">
                            {user.firstName?.[0] || 'E'}
                          </div>
                        )}

                        <div className="min-w-0">
                          <h4 className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-slate-100 truncate">
                            {empName}
                          </h4>
                          <p className="text-xs text-slate-500 truncate">
                            {deptName} • {timeAgo}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">{getStageBadge(item.status)}</div>
                    </div>

                    {/* Main Title: "Casual Leave • 2 Days" */}
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 dark:text-slate-100 mt-3.5 tracking-tight">
                      {typeLabel} • {daysText}
                    </h3>

                    {/* Date with Calendar Icon */}
                    <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 mt-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{dateString}</span>
                    </div>

                    {/* Leave Balance Pill */}
                    {balanceRemaining !== undefined && (
                      <div className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 mt-2">
                        Leave Balance: {balanceRemaining} days remaining
                      </div>
                    )}

                    {/* Teammates Conflict Alert Banner */}
                    {teammatesOff !== undefined && teammatesOff > 0 && (
                      <div className="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200/80 dark:border-amber-800 text-xs font-semibold text-amber-900 dark:text-amber-300 mt-2.5">
                        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                        <span>{teammatesOff} teammates off on these dates</span>
                      </div>
                    )}

                    {/* Attachment Badge */}
                    {attachment && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 mt-2.5">
                        <FileText className="w-3.5 h-3.5 text-rose-500" />
                        <span>{attachment}</span>
                      </div>
                    )}

                    {/* Reason Container */}
                    <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 mt-3">
                      <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block mb-0.5">
                        Reason
                      </span>
                      <p className="text-xs text-slate-800 dark:text-slate-200 line-clamp-3">
                        {item.reason || item.purpose || item.description || 'No specific justification stated.'}
                      </p>
                    </div>
                  </div>

                  {/* Action Buttons Row: [✕ Decline] and [✓ Approve] */}
                  {isPending ? (
                    <div className="flex items-center gap-2.5 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <button
                        onClick={() => onQuickReject(item._id || item.id, activeTab)}
                        className="flex-1 py-2.5 px-3 rounded-xl border border-slate-900 dark:border-slate-200 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 font-bold text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-all text-center"
                      >
                        ✕ Decline
                      </button>

                      <button
                        onClick={() => onQuickApprove(item._id || item.id, item.status, activeTab)}
                        className="flex-1 py-2.5 px-3 rounded-xl bg-[#0D6548] hover:bg-[#0b543c] text-white font-bold text-xs transition-all shadow-xs text-center"
                      >
                        ✓ Approve
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-xs text-slate-400 mt-4 pt-3 border-t border-slate-100 dark:border-slate-800">
                      <span>Status: {(item.status || '').toUpperCase()}</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onReviewItem(item, activeTab)}
                        className="text-xs py-1 px-2.5"
                      >
                        View Details
                      </Button>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      ) : (
        /* ── VIEW MODE 2: CLASSIC TABLE VIEW ── */
        <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Employee</th>
                <th className="py-3 px-4">Request Type</th>
                <th className="py-3 px-4">Details / Metric</th>
                <th className="py-3 px-4">Justification</th>
                <th className="py-3 px-4">Workflow Stage</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {currentList.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No requests found in this workflow queue.
                  </td>
                </tr>
              ) : (
                currentList.map((item) => {
                  const empName = `${item.user?.firstName || 'Staff'} ${item.user?.lastName || ''}`;
                  const isPending = (item.status || '').includes('pending');

                  return (
                    <tr
                      key={item._id || item.id || Math.random().toString()}
                      className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-xl bg-[#0D6548] text-white flex items-center justify-center font-bold text-xs shrink-0">
                            {item.user?.firstName?.[0] || 'S'}
                          </div>
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-slate-100">{empName}</p>
                            <p className="text-[10px] text-slate-400">
                              {item.user?.department?.name || item.user?.designation || 'Staff'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="font-medium text-slate-800 dark:text-slate-200 capitalize">
                          {item.leaveType || item.loanType || item.category || item.dutyType || 'Standard'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        {activeTab === 'leave' && (
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">
                              {item.totalDays || 1} Day{item.totalDays > 1 ? 's' : ''}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formatDate(item.startDate)} - {formatDate(item.endDate)}
                            </p>
                          </div>
                        )}
                        {(activeTab === 'loan' || activeTab === 'allowance' || activeTab === 'expense') && (
                          <div>
                            <p className="font-bold text-[#0D6548] dark:text-emerald-400">
                              {formatCurrency(item.amount || 0)}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {item.tenureMonths
                                ? `${item.tenureMonths} Months EMI`
                                : formatDate(item.expenseDate || item.createdAt || new Date().toISOString())}
                            </p>
                          </div>
                        )}
                        {activeTab === 'regularization' && (
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200 capitalize">
                              {item.requestedStatus || 'Present'} ({item.workType || 'Office'})
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formatDate(item.date)} • {item.requestedCheckIn || '09:30'} - {item.requestedCheckOut || '18:30'}
                            </p>
                          </div>
                        )}
                        {activeTab === 'outduty' && (
                          <div>
                            <p className="font-bold text-slate-800 dark:text-slate-200">
                              {item.clientName || item.location || 'On-site'}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              {formatDate(item.startDate)} ({item.totalDays || 1} Days)
                            </p>
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 max-w-xs truncate text-slate-600 dark:text-slate-400">
                        {item.reason || item.purpose || item.description || 'No remarks provided'}
                      </td>

                      <td className="py-3.5 px-4">{getStageBadge(item.status)}</td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => onReviewItem(item, activeTab)}
                            icon={<Eye className="w-3 h-3" />}
                          >
                            Review
                          </Button>

                          {isPending && (
                            <>
                              <button
                                onClick={() => onQuickApprove(item._id || item.id, item.status, activeTab)}
                                className="p-1 rounded-lg text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800"
                                title="Approve"
                              >
                                <Check className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => onQuickReject(item._id || item.id, activeTab)}
                                className="p-1 rounded-lg text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-rose-200 dark:border-rose-800"
                                title="Reject"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
