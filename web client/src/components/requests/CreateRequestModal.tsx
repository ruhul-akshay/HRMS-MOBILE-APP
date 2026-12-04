import React, { useState } from 'react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';
import { formatCurrency } from '@/utils/formatters';

interface CreateRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'loan' | 'allowance' | 'outduty';
  onSubmit: (data: any) => void;
}

export const CreateRequestModal: React.FC<CreateRequestModalProps> = ({
  isOpen,
  onClose,
  type,
  onSubmit,
}) => {
  const { success } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Loan state
  const [loanAmount, setLoanAmount] = useState('100000');
  const [tenureMonths, setTenureMonths] = useState('12');
  const [loanReason, setLoanReason] = useState('');

  // Allowance state
  const [allowanceCategory, setAllowanceCategory] = useState('internet_mobile');
  const [allowanceAmount, setAllowanceAmount] = useState('2500');
  const [merchantName, setMerchantName] = useState('');
  const [allowanceDesc, setAllowanceDesc] = useState('');

  // Out duty state
  const [dutyType, setDutyType] = useState('client_visit');
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [outDutyDate, setOutDutyDate] = useState('');
  const [dutyPurpose, setDutyPurpose] = useState('');

  const handleLoanSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      const amt = Number(loanAmount);
      const tenure = Number(tenureMonths);
      const rate = 6.5;
      const emi = Math.round(amt / tenure + (amt * (rate / 100)) / 12);
      onSubmit({
        loanType: 'Personal / Salary Advance',
        amount: amt,
        tenureMonths: tenure,
        interestRate: rate,
        monthlyEmi: emi,
        totalRepayment: emi * tenure,
        reason: loanReason,
        status: 'pending_manager',
        approvalStage: 'manager',
        managerApproval: { status: 'pending' },
        hrApproval: { status: 'pending' },
      });
      success('Loan application submitted for Stage 1 Manager vetting!');
      onClose();
    }, 600);
  };

  const handleAllowanceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onSubmit({
        category: allowanceCategory,
        amount: Number(allowanceAmount),
        expenseDate: new Date().toISOString().split('T')[0],
        merchantName: merchantName || 'Official Vendor',
        description: allowanceDesc,
        status: 'pending_manager',
        approvalStage: 'manager',
        managerApproval: { status: 'pending' },
        hrApproval: { status: 'pending' },
      });
      success('Expense claim submitted for Stage 1 Manager vetting!');
      onClose();
    }, 600);
  };

  const handleOutDutySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      onSubmit({
        dutyType,
        clientName,
        location,
        startDate: outDutyDate || new Date().toISOString().split('T')[0],
        endDate: outDutyDate || new Date().toISOString().split('T')[0],
        purpose: dutyPurpose,
        status: 'pending_manager',
        approvalStage: 'manager',
        managerApproval: { status: 'pending' },
        hrApproval: { status: 'pending' },
      });
      success('Out-Duty visit request recorded for Stage 1 Manager review!');
      onClose();
    }, 600);
  };

  if (type === 'loan') {
    const amt = Number(loanAmount) || 0;
    const tenure = Number(tenureMonths) || 12;
    const estimatedEmi = Math.round(amt / tenure + (amt * 0.065) / 12);

    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Apply for Company Loan / Advance"
        description="Low-interest salary advance with automatic payroll deduction"
        size="md"
      >
        <form onSubmit={handleLoanSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Requested Amount (INR) *
            </label>
            <input
              type="number"
              required
              min="10000"
              max="500000"
              value={loanAmount}
              onChange={(e) => setLoanAmount(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Tenure (Months) *
            </label>
            <select
              value={tenureMonths}
              onChange={(e) => setTenureMonths(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="6">6 Months</option>
              <option value="12">12 Months (1 Year)</option>
              <option value="24">24 Months (2 Years)</option>
              <option value="36">36 Months (3 Years)</option>
            </select>
          </div>

          <div className="p-3 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200/50 dark:border-indigo-800/50 flex justify-between text-xs">
            <div>
              <span className="text-slate-500 dark:text-slate-400 block">Estimated Monthly EMI</span>
              <span className="font-bold text-sm text-indigo-700 dark:text-indigo-300">
                {formatCurrency(estimatedEmi)} / mo
              </span>
            </div>
            <div className="text-right">
              <span className="text-slate-500 dark:text-slate-400 block">Subsidized Interest</span>
              <span className="font-semibold text-emerald-600">6.5% p.a.</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Purpose / Justification *
            </label>
            <textarea
              rows={3}
              required
              value={loanReason}
              onChange={(e) => setLoanReason(e.target.value)}
              placeholder="Medical emergency, home improvement, tuition, etc."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
              Submit Application
            </Button>
          </div>
        </form>
      </Modal>
    );
  }

  if (type === 'allowance') {
    return (
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title="Submit Expense Claim"
        description="Claim monthly allowances and business project expenses"
        size="md"
      >
        <form onSubmit={handleAllowanceSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Category *
              </label>
              <select
                value={allowanceCategory}
                onChange={(e) => setAllowanceCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="internet_mobile">Internet & Broadband</option>
                <option value="travel_conveyance">Travel & Conveyance</option>
                <option value="food_meal">Food & Client Meal</option>
                <option value="medical_health">Medical Out-of-pocket</option>
                <option value="special_project">Special Project</option>
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Amount (INR) *
              </label>
              <input
                type="number"
                required
                value={allowanceAmount}
                onChange={(e) => setAllowanceAmount(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Merchant / Provider Name *
            </label>
            <input
              type="text"
              required
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              placeholder="e.g. Airtel, Uber, Starbucks"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Description / Business Context *
            </label>
            <textarea
              rows={3}
              required
              value={allowanceDesc}
              onChange={(e) => setAllowanceDesc(e.target.value)}
              placeholder="Brief description of the official expense..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
              Submit Claim
            </Button>
          </div>
        </form>
      </Modal>
    );
  }

  // Out Duty Request Modal
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Request Out-Duty Authorization"
      description="Record client site visit, conference, or off-site business travel"
      size="md"
    >
      <form onSubmit={handleOutDutySubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Duty Type *
            </label>
            <select
              value={dutyType}
              onChange={(e) => setDutyType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              <option value="client_visit">Client Site Visit</option>
              <option value="business_travel">Business Travel</option>
              <option value="conference">Conference & Summit</option>
              <option value="field_work">Field Engineering</option>
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
              Date *
            </label>
            <input
              type="date"
              required
              value={outDutyDate}
              onChange={(e) => setOutDutyDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Client / Organization Name *
          </label>
          <input
            type="text"
            required
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            placeholder="e.g. Infosys, TCS, Global Banking Client"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Destination Location *
          </label>
          <input
            type="text"
            required
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="e.g. Electronic City Campus, Bengaluru"
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
            Purpose & Agenda *
          </label>
          <textarea
            rows={3}
            required
            value={dutyPurpose}
            onChange={(e) => setDutyPurpose(e.target.value)}
            placeholder="Objectives and expected deliverables during this on-site visit..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            Submit Out-Duty Request
          </Button>
        </div>
      </form>
    </Modal>
  );
};
