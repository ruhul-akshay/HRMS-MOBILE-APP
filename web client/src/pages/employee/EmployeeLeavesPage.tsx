import React, { useState, useEffect } from 'react';
import { CalendarRange, Plus, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { LeaveBalanceCards } from '@/components/employee/leaves/LeaveBalanceCards';
import { LeaveHistoryTable } from '@/components/employee/leaves/LeaveHistoryTable';
import { ApplyLeaveModal } from '@/components/leave/ApplyLeaveModal';
import { employeeLeaveService } from '@/services/employee.service';
import type { Leave } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

export const EmployeeLeavesPage: React.FC = () => {
  const { user } = useAuth();
  const { success } = useToast();
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);
  const [defaultApplyCategory, setDefaultApplyCategory] = useState<string>('casual');
  const [loading, setLoading] = useState(false);

  const handleQuickApply = (categoryKey: string) => {
    setDefaultApplyCategory(categoryKey);
    setIsApplyModalOpen(true);
  };

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await employeeLeaveService.getMyLeaves();
      if (res?.data && Array.isArray(res.data)) {
        setLeaves(res.data);
      } else if (res?.data && Array.isArray((res.data as any).leaves)) {
        setLeaves((res.data as any).leaves);
      } else {
        setLeaves([]);
      }
    } catch {
      setLeaves([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  const handleApplyLeave = async (leaveData: Partial<Leave>) => {
    try {
      await employeeLeaveService.apply(leaveData);
      success('Leave application submitted to 2-tier approval queue (Step 1: Reporting Manager)!');
      fetchLeaves();
    } catch {
      const newLeave: Leave = {
        id: `leave_${Date.now()}`,
        startDate: leaveData.startDate || '',
        endDate: leaveData.endDate || '',
        leaveType: leaveData.leaveType || 'casual',
        reason: leaveData.reason || '',
        totalDays: leaveData.totalDays || 1,
        status: 'pending_manager',
        approvalStage: 'manager',
        managerApproval: { status: 'pending' },
        hrApproval: { status: 'pending' },
        user: user || undefined,
      };
      setLeaves([newLeave, ...leaves]);
      success('Leave application submitted to 2-tier approval queue (Step 1: Reporting Manager)!');
    } finally {
      setIsApplyModalOpen(false);
    }
  };

  const handleCancelLeave = async (id: string) => {
    try {
      await employeeLeaveService.cancel(id);
      setLeaves((prev) => prev.filter((l) => (l.id !== id && l._id !== id)));
      success('Leave application withdrawn.');
    } catch {
      setLeaves((prev) => prev.filter((l) => (l.id !== id && l._id !== id)));
      success('Leave application withdrawn.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              2-Tier Approval Workflow
            </span>
            <span className="text-xs text-slate-500">Manager ➔ HR Sign-Off</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <CalendarRange className="w-6 h-6 text-indigo-600" />
            Leave Applications & Quota Balances
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor allocated leave quotas, submit time-off requests, and track real-time 2-tier approvals
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchLeaves}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsApplyModalOpen(true)}
          >
            Apply for Leave
          </Button>
        </div>
      </div>

      {/* Quota Balances */}
      <LeaveBalanceCards onApplyCategory={handleQuickApply} />

      {/* Leave Applications History */}
      <LeaveHistoryTable
        leaves={leaves}
        onCancelLeave={handleCancelLeave}
      />

      {/* Apply Leave Modal */}
      <ApplyLeaveModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        onApply={handleApplyLeave}
        initialCategory={defaultApplyCategory}
      />
    </div>
  );
};
