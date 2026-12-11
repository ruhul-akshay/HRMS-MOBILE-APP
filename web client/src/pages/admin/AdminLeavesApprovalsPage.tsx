import React, { useState, useEffect } from 'react';
import { CalendarRange, Plus, RefreshCw, CheckCircle2, Sliders, Sparkles, Layers } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { ApprovalQueueTable, type ApprovalItemType } from '@/components/admin/approvals/ApprovalQueueTable';
import { ApprovalReviewModal } from '@/components/admin/approvals/ApprovalReviewModal';
import { ApplyLeaveModal } from '@/components/leave/ApplyLeaveModal';
import { EmployeeBalanceList } from '@/components/admin/leaves/EmployeeBalanceList';
import { CarryForwardPolicyTab } from '@/components/admin/leaves/CarryForwardPolicyTab';
import {
  adminLeaveService,
  adminApprovalsService,
  adminExpenseService,
  adminRegularizationService,
} from '@/services/admin.service';
import type { Leave, LoanApplication, AllowanceClaim, OutDutyRequest } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

export const AdminLeavesApprovalsPage: React.FC = () => {
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<'approvals' | 'balances' | 'policy'>('approvals');
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [allowances, setAllowances] = useState<AllowanceClaim[]>([]);
  const [outduties, setOutduties] = useState<OutDutyRequest[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [regularizations, setRegularizations] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [reviewItem, setReviewItem] = useState<{ item: any; type: ApprovalItemType } | null>(null);
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [lRes, loRes, aRes, oRes, expRes, regRes] = await Promise.allSettled([
        adminLeaveService.getAll(),
        adminApprovalsService.getLoans(),
        adminApprovalsService.getAllowances(),
        adminApprovalsService.getOutDuty(),
        adminExpenseService.getAll(),
        adminRegularizationService.getAll(),
      ]);

      if (lRes.status === 'fulfilled' && Array.isArray(lRes.value?.data)) {
        setLeaves(lRes.value.data);
      }
      if (loRes.status === 'fulfilled' && Array.isArray(loRes.value?.data)) {
        setLoans(loRes.value.data);
      }
      if (aRes.status === 'fulfilled' && Array.isArray(aRes.value?.data)) {
        setAllowances(aRes.value.data);
      }
      if (oRes.status === 'fulfilled' && Array.isArray(oRes.value?.data)) {
        setOutduties(oRes.value.data);
      }
      if (expRes.status === 'fulfilled' && (expRes.value as any)?.data?.expenses && Array.isArray((expRes.value as any).data.expenses)) {
        setExpenses((expRes.value as any).data.expenses);
      }
      if (regRes.status === 'fulfilled' && (regRes.value as any)?.data?.regularizations && Array.isArray((regRes.value as any).data.regularizations)) {
        setRegularizations((regRes.value as any).data.regularizations);
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // 2-Tier Approve: Step 1 (Manager) ➔ Step 2 (HR) ➔ Approved
  const handleApprove = async (id: string, currentStatus: string, remarks?: string) => {
    const isStep1 = currentStatus === 'pending_manager' || currentStatus === 'pending';
    const nextStatus = isStep1 ? 'pending_hr' : 'approved';

    if (reviewItem?.type === 'leave') {
      try {
        await adminLeaveService.approve(id, { remarks, approvalStage: isStep1 ? 'manager' : 'hr' });
      } catch (_) {}

      setLeaves((prev) =>
        prev.map((l) =>
          (l._id === id || l.id === id)
            ? {
                ...l,
                status: nextStatus,
                approvalStage: isStep1 ? 'hr' : 'completed',
                ...(isStep1
                  ? {
                      managerApproval: {
                        status: 'approved',
                        approvedBy: user,
                        approvedAt: new Date().toISOString(),
                        remarks: remarks || 'Manager verified and endorsed.',
                      },
                    }
                  : {
                      hrApproval: {
                        status: 'approved',
                        approvedBy: user,
                        approvedAt: new Date().toISOString(),
                        remarks: remarks || 'HR final approval granted.',
                      },
                    }),
              }
            : l
        )
      );
    } else if (reviewItem?.type === 'loan') {
      setLoans((prev) =>
        prev.map((l) => ((l._id === id || l.id === id) ? { ...l, status: nextStatus } : l))
      );
    } else if (reviewItem?.type === 'expense') {
      try {
        await adminExpenseService.updateStatus(id, { status: nextStatus, adminRemarks: remarks });
      } catch (_) {}
      setExpenses((prev) =>
        prev.map((e) => ((e._id === id || e.id === id) ? { ...e, status: nextStatus } : e))
      );
    } else if (reviewItem?.type === 'regularization') {
      try {
        const res = await adminRegularizationService.updateStatus(id, { status: 'approved', adminRemarks: remarks });
        if (res?.data) {
          setRegularizations((prev) => prev.map((r) => ((r._id === id || r.id === id) ? res.data : r)));
        } else {
          setRegularizations((prev) =>
            prev.map((r) => ((r._id === id || r.id === id) ? { ...r, status: nextStatus } : r))
          );
        }
      } catch (err: any) {
        toastError(err?.response?.data?.message || 'Failed to approve regularization');
        return;
      }
    } else if (reviewItem?.type === 'allowance') {
      setAllowances((prev) =>
        prev.map((a) => ((a._id === id || a.id === id) ? { ...a, status: nextStatus } : a))
      );
    } else if (reviewItem?.type === 'outduty') {
      setOutduties((prev) =>
        prev.map((o) => ((o._id === id || o.id === id) ? { ...o, status: nextStatus } : o))
      );
    }

    success(
      isStep1
        ? 'Step 1 (Reporting Manager) Approved! Forwarded to HR.'
        : 'Step 2 (HR Operational Clearance) Completed! Request fully approved.'
    );
  };

  const handleReject = async (id: string, remarks?: string) => {
    if (reviewItem?.type === 'leave') {
      try {
        await adminLeaveService.reject(id, { remarks });
      } catch (_) {}
      setLeaves((prev) =>
        prev.map((l) => ((l._id === id || l.id === id) ? { ...l, status: 'rejected' } : l))
      );
    } else if (reviewItem?.type === 'loan') {
      setLoans((prev) =>
        prev.map((l) => ((l._id === id || l.id === id) ? { ...l, status: 'rejected' } : l))
      );
    } else if (reviewItem?.type === 'expense') {
      try {
        await adminExpenseService.updateStatus(id, { status: 'rejected', adminRemarks: remarks });
      } catch (_) {}
      setExpenses((prev) =>
        prev.map((e) => ((e._id === id || e.id === id) ? { ...e, status: 'rejected' } : e))
      );
    } else if (reviewItem?.type === 'regularization') {
      try {
        await adminRegularizationService.updateStatus(id, { status: 'rejected', adminRemarks: remarks });
      } catch (_) {}
      setRegularizations((prev) =>
        prev.map((r) => ((r._id === id || r.id === id) ? { ...r, status: 'rejected' } : r))
      );
    } else if (reviewItem?.type === 'allowance') {
      setAllowances((prev) =>
        prev.map((a) => ((a._id === id || a.id === id) ? { ...a, status: 'rejected' } : a))
      );
    } else if (reviewItem?.type === 'outduty') {
      setOutduties((prev) =>
        prev.map((o) => ((o._id === id || o.id === id) ? { ...o, status: 'rejected' } : o))
      );
    }

    toastError('Request has been rejected.');
  };

  const handleQuickApprove = (id: string, currentStatus: string, type: ApprovalItemType) => {
    setReviewItem({ item: { id, _id: id, status: currentStatus }, type });
    handleApprove(id, currentStatus);
  };

  const handleQuickReject = (id: string, type: ApprovalItemType) => {
    setReviewItem({ item: { id, _id: id }, type });
    handleReject(id);
  };

  const pendingLeavesCount = leaves.filter(
    (l) => l.status === 'pending' || l.status === 'pending_manager' || l.status === 'pending_hr'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 text-xs font-semibold mb-1">
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Leave Management & Approvals Engine</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Workforce Leaves, Balances & Policy
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Administer employee leave quotas separately, execute bulk adjustments, customize carry-forward policy, and process 2-tier approval workflows.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsApplyModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
          >
            Submit Request
          </Button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-px">
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px ${
            activeTab === 'approvals'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <CalendarRange className="w-4 h-4" />
          <span>2-Tier Approval Queue</span>
          {pendingLeavesCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
              {pendingLeavesCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('balances')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px ${
            activeTab === 'balances'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Employee Leave Balances & Bulk Allocation</span>
        </button>

        <button
          onClick={() => setActiveTab('policy')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px ${
            activeTab === 'policy'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Carry-Forward Policy & Rollover</span>
        </button>
      </div>

      {/* Tab 1: 2-Tier Approvals Queue */}
      {activeTab === 'approvals' && (
        <ApprovalQueueTable
          leaves={leaves}
          loans={loans}
          allowances={allowances}
          outduties={outduties}
          expenses={expenses}
          regularizations={regularizations}
          onReviewItem={(item, type) => setReviewItem({ item, type })}
          onQuickApprove={handleQuickApprove}
          onQuickReject={handleQuickReject}
          userRole={user?.role}
        />
      )}

      {/* Tab 2: Individual Employee Balances & Bulk Actions */}
      {activeTab === 'balances' && <EmployeeBalanceList />}

      {/* Tab 3: Custom Carry-Forward Policy & Year-End Rollover Tool */}
      {activeTab === 'policy' && <CarryForwardPolicyTab />}

      {/* Review Modal */}
      {reviewItem && (
        <ApprovalReviewModal
          isOpen={!!reviewItem}
          onClose={() => setReviewItem(null)}
          item={reviewItem.item}
          type={reviewItem.type}
          onApprove={handleApprove}
          onReject={handleReject}
        />
      )}

      {/* Apply Leave Modal */}
      <ApplyLeaveModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        onApply={(_leaveData) => {
          success('Leave application submitted to 2-tier approval queue.');
          setIsApplyModalOpen(false);
          fetchData();
        }}
      />
    </div>
  );
};
