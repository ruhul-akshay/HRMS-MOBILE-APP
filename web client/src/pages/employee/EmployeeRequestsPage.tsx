import React, { useState, useEffect, useMemo } from 'react';
import {
  Send,
  CalendarRange,
  Banknote,
  CreditCard,
  MapPin,
  Plus,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  Receipt,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { ApplyLeaveModal } from '@/components/leave/ApplyLeaveModal';
import { LoanApplyModal } from '@/components/employee/requests/LoanApplyModal';
import { AllowanceClaimModal } from '@/components/employee/requests/AllowanceClaimModal';
import { OutDutyApplyModal } from '@/components/employee/requests/OutDutyApplyModal';
import { ExpenseClaimModal } from '@/components/employee/requests/ExpenseClaimModal';
import {
  employeeLeaveService,
  employeeRequestsService,
  employeeExpenseService,
  type ExpenseClaim,
} from '@/services/employee.service';
import type { Leave, LoanApplication, AllowanceClaim, OutDutyRequest } from '@/types';
import { formatDate, formatCurrency } from '@/utils/formatters';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';

export const EmployeeRequestsPage: React.FC = () => {
  const { user } = useAuth();
  const { success } = useToast();

  const [activeTab, setActiveTab] = useState<'all' | 'leaves' | 'loans' | 'allowances' | 'outduty' | 'expenses'>('all');
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loans, setLoans] = useState<LoanApplication[]>([]);
  const [allowances, setAllowances] = useState<AllowanceClaim[]>([]);
  const [outduties, setOutduties] = useState<OutDutyRequest[]>([]);
  const [expenses, setExpenses] = useState<ExpenseClaim[]>([]);
  const [loading, setLoading] = useState(false);

  // Modals
  const [modalType, setModalType] = useState<'leave' | 'loan' | 'allowance' | 'outduty' | 'expense' | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [lRes, loRes, aRes, oRes, eRes] = await Promise.allSettled([
        employeeLeaveService.getMyLeaves(),
        employeeRequestsService.getMyLoans(),
        employeeRequestsService.getMyAllowances(),
        employeeRequestsService.getMyOutDuty(),
        employeeExpenseService.getMyExpenses(),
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
      if (eRes.status === 'fulfilled' && Array.isArray(eRes.value?.data?.expenses)) {
        setExpenses(eRes.value.data.expenses);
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

  const getStageBadge = (status?: string) => {
    const s = status?.toLowerCase() || '';
    if (s === 'pending_manager' || s === 'pending') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
          ⏳ Step 1/2: Awaiting Manager Review
        </span>
      );
    }
    if (s === 'pending_hr') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">
          📋 Step 2/2: Manager Approved ➔ Awaiting HR Clearance
        </span>
      );
    }
    if (s === 'approved' || s === 'settled' || s === 'disbursed') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          ✓ Fully Approved (2/2 Signed)
        </span>
      );
    }
    if (s === 'rejected') {
      return (
        <span className="px-2.5 py-1 rounded-md text-[10px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
          ✕ Rejected
        </span>
      );
    }
    return <Badge variant="neutral" size="sm">{status?.toUpperCase()}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Unified 2-Tier Request Console
            </span>
            <span className="text-xs text-slate-500">Step 1 Manager ➔ Step 2 HR</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <Send className="w-6 h-6 text-indigo-600" />
            My Claims, Advances & Requests
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Submit expense claims, salary advances, leave applications, and out-duty visit authorizations with live tracking
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchData}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* 2-Tier Visual Progression Explainer */}
      <div className="p-4 rounded-3xl bg-gradient-to-r from-indigo-50/80 via-purple-50/50 to-emerald-50/60 dark:from-slate-900 dark:via-indigo-950/40 dark:to-slate-900 border border-indigo-100 dark:border-indigo-900/50">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-indigo-600/30">
              1
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Step 1: Reporting Manager Review</p>
              <p className="text-slate-500 text-[11px]">Akshay Manager (user.manager@akshay.com) initial vetting</p>
            </div>
          </div>
          <span className="hidden md:inline font-bold text-indigo-400">➔</span>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-amber-500/30">
              2
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Step 2: HR Operations Final Clearance</p>
              <p className="text-slate-500 text-[11px]">Akshay HR (hr@akshay.com) quota verification & payroll clearance</p>
            </div>
          </div>
          <span className="hidden md:inline font-bold text-indigo-400">➔</span>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shadow-md shadow-emerald-600/30">
              ✓
            </div>
            <div>
              <p className="font-semibold text-slate-900 dark:text-slate-100">Fully Approved</p>
              <p className="text-slate-500 text-[11px]">Direct bank credit, quota deduction, or attendance sync complete</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Action Trigger Buttons */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <button
          onClick={() => setModalType('leave')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-indigo-500 transition-all text-left flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <CalendarRange className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-slate-900 dark:text-slate-100">Apply Leave</p>
            <p className="text-[10px] text-slate-500">Casual, Sick, Annual</p>
          </div>
        </button>

        <button
          onClick={() => setModalType('loan')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-emerald-500 transition-all text-left flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Banknote className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-slate-900 dark:text-slate-100">Apply Loan</p>
            <p className="text-[10px] text-slate-500">Salary Advance</p>
          </div>
        </button>

        <button
          onClick={() => setModalType('expense')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-purple-500 transition-all text-left flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-slate-900 dark:text-slate-100">Expense Claim</p>
            <p className="text-[10px] text-slate-500">Travel, Meals, etc.</p>
          </div>
        </button>

        <button
          onClick={() => setModalType('allowance')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-amber-500 transition-all text-left flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-slate-900 dark:text-slate-100">Allowance</p>
            <p className="text-[10px] text-slate-500">Mobile, Internet</p>
          </div>
        </button>

        <button
          onClick={() => setModalType('outduty')}
          className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:border-rose-500 transition-all text-left flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-xl bg-rose-50 dark:bg-rose-950 text-rose-600 dark:text-rose-400 flex items-center justify-center group-hover:scale-105 transition-transform">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="font-bold text-xs text-slate-900 dark:text-slate-100">Out-Duty Pass</p>
            <p className="text-[10px] text-slate-500">Client Site Visit</p>
          </div>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 overflow-x-auto">
        <button
          onClick={() => setActiveTab('all')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'all'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          All ({leaves.length + loans.length + allowances.length + outduties.length + expenses.length})
        </button>
        <button
          onClick={() => setActiveTab('leaves')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'leaves'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Leaves ({leaves.length})
        </button>
        <button
          onClick={() => setActiveTab('loans')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'loans'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Loans ({loans.length})
        </button>
        <button
          onClick={() => setActiveTab('expenses')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'expenses'
              ? 'bg-white dark:bg-slate-900 text-purple-600 dark:text-purple-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Expenses ({expenses.length})
        </button>
        <button
          onClick={() => setActiveTab('allowances')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'allowances'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Allowances ({allowances.length})
        </button>
        <button
          onClick={() => setActiveTab('outduty')}
          className={`px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
            activeTab === 'outduty'
              ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
          }`}
        >
          Out-Duty ({outduties.length})
        </button>
      </div>

      {/* Unified Requests Feed */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs divide-y divide-slate-100 dark:divide-slate-800 -my-2">
        {/* Leaves */}
        {(activeTab === 'all' || activeTab === 'leaves') &&
          leaves.map((l) => (
            <div key={l.id || l._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                  <CalendarRange className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 capitalize">
                      {l.leaveType} Leave Request ({l.totalDays} Days)
                    </span>
                    {getStageBadge(l.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dates: {formatDate(l.startDate)} - {formatDate(l.endDate)} • Reason: "{l.reason}"
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* Loans */}
        {(activeTab === 'all' || activeTab === 'loans') &&
          loans.map((lo) => (
            <div key={lo.id || lo._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                  <Banknote className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                      {lo.loanType} — {formatCurrency(lo.amount)}
                    </span>
                    {getStageBadge(lo.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Tenure: {lo.tenureMonths} Months • Monthly EMI: {formatCurrency(lo.monthlyEmi)} • Reason: "{lo.reason}"
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* Allowances */}
        {(activeTab === 'all' || activeTab === 'allowances') &&
          allowances.map((al) => (
            <div key={al.id || al._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                      Expense Claim: {al.merchantName} — {formatCurrency(al.amount)}
                    </span>
                    {getStageBadge(al.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Date: {formatDate(al.expenseDate)} • Category: {al.category?.replace('_', ' ')} • "{al.description}"
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* Expense Claims */}
        {(activeTab === 'all' || activeTab === 'expenses') &&
          expenses.map((exp: ExpenseClaim) => (
            <div key={exp._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950 flex items-center justify-center flex-shrink-0">
                  <Receipt className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                      {exp.title}
                    </span>
                    {getStageBadge(exp.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {exp.category} • ₹{exp.amount?.toLocaleString('en-IN')} • {formatDate(exp.expenseDate)}
                    {exp.projectCode ? ` • Proj: ${exp.projectCode}` : ''}
                  </p>
                </div>
              </div>
            </div>
          ))}

        {/* Out-Duty */}
        {(activeTab === 'all' || activeTab === 'outduty') &&
          outduties.map((od) => (
            <div key={od.id || od._id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0 font-bold text-xs mt-0.5">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">
                      Out-Duty Pass: {od.clientName} ({od.location})
                    </span>
                    {getStageBadge(od.status)}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Dates: {formatDate(od.startDate)} - {formatDate(od.endDate)} • Mode: {od.transportMode || 'Office Cab'} • "{od.purpose}"
                  </p>
                </div>
              </div>
            </div>
          ))}
      </div>

      {/* Modals */}
      <ApplyLeaveModal
        isOpen={modalType === 'leave'}
        onClose={() => setModalType(null)}
        onApply={(data) => {
          setLeaves([
            {
              id: `leave_${Date.now()}`,
              startDate: data.startDate || '',
              endDate: data.endDate || '',
              leaveType: data.leaveType || 'casual',
              reason: data.reason || '',
              totalDays: data.totalDays || 1,
              status: 'pending_manager',
              approvalStage: 'manager',
            },
            ...leaves,
          ]);
          setModalType(null);
          success('Leave application submitted to Step 1 (Reporting Manager)!');
        }}
      />

      <LoanApplyModal
        isOpen={modalType === 'loan'}
        onClose={() => setModalType(null)}
        onSubmit={async (data) => {
          setLoans([data as LoanApplication, ...loans]);
          success('Loan application dispatched to Step 1 (Reporting Manager)!');
        }}
      />

      <AllowanceClaimModal
        isOpen={modalType === 'allowance'}
        onClose={() => setModalType(null)}
        onSubmit={async (data) => {
          setAllowances([data as AllowanceClaim, ...allowances]);
          success('Expense claim submitted for Step 1 (Manager Verification)!');
        }}
      />

      <OutDutyApplyModal
        isOpen={modalType === 'outduty'}
        onClose={() => setModalType(null)}
        onSubmit={async (data) => {
          setOutduties([data as OutDutyRequest, ...outduties]);
          success('Out-Duty pass submitted for Step 1 (Manager Clearance)!');
        }}
      />

      <ExpenseClaimModal
        isOpen={modalType === 'expense'}
        onClose={() => setModalType(null)}
        onSuccess={() => fetchData()}
      />
    </div>
  );
};
