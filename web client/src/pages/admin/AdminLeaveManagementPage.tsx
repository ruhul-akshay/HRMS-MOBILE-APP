import React, { useState } from 'react';
import {
  CalendarRange,
  Tag,
  Sliders,
  CheckCircle2,
  Sparkles,
  Layers,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { LeaveTypesTab } from '@/components/admin/leaves/LeaveTypesTab';
import { EmployeeBalanceList } from '@/components/admin/leaves/EmployeeBalanceList';
import { LeaveApprovalsTab } from '@/components/admin/leaves/LeaveApprovalsTab';
import { CarryForwardPolicyTab } from '@/components/admin/leaves/CarryForwardPolicyTab';
import { ApplyLeaveModal } from '@/components/leave/ApplyLeaveModal';
import { useToast } from '@/contexts/ToastContext';

export const AdminLeaveManagementPage: React.FC = () => {
  const { success } = useToast();
  const [activeTab, setActiveTab] = useState<'types' | 'balances' | 'approvals' | 'policy'>('types');
  const [isApplyModalOpen, setIsApplyModalOpen] = useState(false);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-1">
            <CalendarRange className="w-3.5 h-3.5" />
            <span>Workforce Time-Off Administration</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Leave Management
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Administer leave categories, configure individual and bulk quota rules by Designation/Role, and process multi-tier approvals.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsApplyModalOpen(true)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold rounded-xl"
          >
            Apply On Behalf
          </Button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-px overflow-x-auto">
        {/* Tab 1: Leave Types */}
        <button
          onClick={() => setActiveTab('types')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px whitespace-nowrap ${
            activeTab === 'types'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Tag className="w-4 h-4" />
          <span>Leave Types</span>
        </button>

        {/* Tab 2: Leave Balances */}
        <button
          onClick={() => setActiveTab('balances')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px whitespace-nowrap ${
            activeTab === 'balances'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>Leave Balances</span>
        </button>

        {/* Tab 3: Leave Approvals */}
        <button
          onClick={() => setActiveTab('approvals')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px whitespace-nowrap ${
            activeTab === 'approvals'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <CheckCircle2 className="w-4 h-4" />
          <span>Leave Approvals</span>
        </button>

        {/* Tab 4: Year-End Carry Forward */}
        <button
          onClick={() => setActiveTab('policy')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl transition-all border-b-2 -mb-px whitespace-nowrap ${
            activeTab === 'policy'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Year-End Carry Forward</span>
        </button>
      </div>

      {/* Section 1: Leave Types */}
      {activeTab === 'types' && <LeaveTypesTab />}

      {/* Section 2: Leave Balance Management */}
      {activeTab === 'balances' && <EmployeeBalanceList />}

      {/* Section 3: Leave Approvals */}
      {activeTab === 'approvals' && <LeaveApprovalsTab />}

      {/* Section 4: Carry-Forward Policy */}
      {activeTab === 'policy' && <CarryForwardPolicyTab />}

      {/* Apply Leave Modal */}
      <ApplyLeaveModal
        isOpen={isApplyModalOpen}
        onClose={() => setIsApplyModalOpen(false)}
        onApply={(_leaveData) => {
          success('Leave application submitted successfully.');
          setIsApplyModalOpen(false);
        }}
      />
    </div>
  );
};

export default AdminLeaveManagementPage;
