import React, { useState } from 'react';
import { Banknote, Calculator, Send } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { formatCurrency } from '@/utils/formatters';
import type { LoanApplication } from '@/types';

interface LoanApplyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (loan: Partial<LoanApplication>) => Promise<void>;
}

export const LoanApplyModal: React.FC<LoanApplyModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [loanType, setLoanType] = useState('Personal Emergency Loan');
  const [amount, setAmount] = useState('50000');
  const [tenureMonths, setTenureMonths] = useState(6);
  const [reason, setReason] = useState('');
  const [disbursementAccount, setDisbursementAccount] = useState('HDFC Bank •••• 4892');
  const [loading, setLoading] = useState(false);

  // Dynamic EMI Calculation
  const numAmount = parseFloat(amount) || 0;
  const interestRate = 0; // 0% interest corporate salary advance
  const monthlyEmi = tenureMonths > 0 ? Math.round(numAmount / tenureMonths) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numAmount <= 0 || !reason.trim()) return;

    try {
      setLoading(true);
      await onSubmit({
        loanType,
        amount: numAmount,
        tenureMonths,
        monthlyEmi,
        totalRepayment: numAmount,
        interestRate: 0,
        reason: reason.trim(),
        disbursementAccount,
        status: 'pending_manager',
        approvalStage: 'manager',
      });
      onClose();
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Apply for Salary Advance / Loan"
      description="2-tier approval workflow: Manager verification followed by HR payroll sanction"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Application Category
          </label>
          <select
            value={loanType}
            onChange={(e) => setLoanType(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
          >
            <option value="Personal Emergency Loan">Personal Emergency Loan</option>
            <option value="Salary Advance">Salary Advance (Next Paycheck)</option>
            <option value="Medical Emergency Advance">Medical Emergency Advance</option>
            <option value="Work Equipment / Laptop Loan">Work Equipment / Laptop Loan</option>
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Sanction Amount (₹)
            </label>
            <input
              type="number"
              min="5000"
              max="500000"
              step="5000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Repayment Tenure (Months)
            </label>
            <select
              value={tenureMonths}
              onChange={(e) => setTenureMonths(parseInt(e.target.value))}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
            >
              <option value={3}>3 Months</option>
              <option value={6}>6 Months</option>
              <option value={12}>12 Months</option>
              <option value={18}>18 Months</option>
              <option value={24}>24 Months</option>
            </select>
          </div>
        </div>

        {/* Dynamic EMI Calculator Card */}
        <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-900/60 flex items-center justify-between text-xs">
          <div className="flex items-center gap-2 text-indigo-700 dark:text-indigo-300 font-semibold">
            <Calculator className="w-4 h-4" />
            <span>Monthly Payroll Deduction:</span>
          </div>
          <span className="font-extrabold text-base text-indigo-900 dark:text-indigo-100 font-mono">
            {formatCurrency(monthlyEmi)} / mo
          </span>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Purpose & Reason for Application
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please detail why the advance is requested..."
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Salary Account for Disbursement
          </label>
          <input
            type="text"
            value={disbursementAccount}
            onChange={(e) => setDisbursementAccount(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono"
            required
          />
        </div>

        <div className="pt-2 flex items-center justify-end gap-3 border-t border-slate-100 dark:border-slate-800">
          <Button variant="ghost" type="button" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            type="submit"
            icon={<Send className="w-4 h-4" />}
            disabled={loading}
          >
            {loading ? 'Submitting...' : 'Submit Loan Request'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
