import React, { useState, useMemo } from 'react';
import { CalendarRange, Search, XCircle, CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { SearchInput } from '@/components/common/SearchInput';
import { formatDate } from '@/utils/formatters';
import type { Leave } from '@/types';

interface LeaveHistoryTableProps {
  leaves: Leave[];
  onCancelLeave?: (id: string) => void;
  className?: string;
}

export const LeaveHistoryTable: React.FC<LeaveHistoryTableProps> = ({
  leaves,
  onCancelLeave,
  className = '',
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [search, setSearch] = useState('');

  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      const status = l.status?.toLowerCase() || '';
      const matchesFilter =
        filter === 'all'
          ? true
          : filter === 'pending'
          ? status.includes('pending')
          : status === filter;

      const q = search.toLowerCase();
      const matchesSearch =
        !q ||
        l.leaveType?.toLowerCase().includes(q) ||
        l.reason?.toLowerCase().includes(q);

      return matchesFilter && matchesSearch;
    });
  }, [leaves, filter, search]);

  const getStageBadge = (leave: Leave) => {
    const status = leave.status?.toLowerCase();
    if (status === 'pending_manager' || status === 'pending') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          ⏳ Step 1/2: Awaiting Manager Review
        </span>
      );
    }
    if (status === 'pending_hr') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          📋 Step 2/2: Manager Approved ➔ Awaiting HR Sign-Off
        </span>
      );
    }
    if (status === 'approved') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          ✓ Fully Approved (2/2 Signed)
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          ✕ Rejected
        </span>
      );
    }
    return <Badge variant="neutral" size="sm">{status?.toUpperCase()}</Badge>;
  };

  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      {/* Top Controls: Search & Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
          {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all cursor-pointer ${
                filter === tab
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="w-full sm:w-72">
          <SearchInput
            placeholder="Search reasons or type..."
            value={search}
            onChange={setSearch}
          />
        </div>
      </div>

      {/* Leave Cards / Rows */}
      {filteredLeaves.length === 0 ? (
        <div className="p-12 text-center">
          <CalendarRange className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-2" />
          <p className="text-xs text-slate-500">No leave applications match the selected filter.</p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100 dark:divide-slate-800 -my-2">
          {filteredLeaves.map((leave) => {
            const isPending = leave.status?.toLowerCase().includes('pending');
            return (
              <div key={leave.id || leave._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {leave.totalDays}d
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 capitalize">
                        {leave.leaveType} Leave {leave.isHalfDay ? '(Half Day)' : ''}
                      </span>
                      {getStageBadge(leave)}
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Period: {formatDate(leave.startDate)} to {formatDate(leave.endDate)} ({leave.totalDays} Days)
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 italic">
                      "{leave.reason}"
                    </p>
                    {leave.managerApproval?.remarks && (
                      <p className="text-[11px] text-indigo-600 dark:text-indigo-400 mt-1">
                        Manager note: {leave.managerApproval.remarks}
                      </p>
                    )}
                  </div>
                </div>

                {isPending && onCancelLeave && (
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40 shrink-0 self-end sm:self-center"
                    icon={<XCircle className="w-3.5 h-3.5" />}
                    onClick={() => onCancelLeave(leave.id || leave._id!)}
                  >
                    Withdraw
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
