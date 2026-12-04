import React, { useState } from 'react';
import { CreditCard, Receipt, Send, Upload } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import type { AllowanceClaim } from '@/types';

interface AllowanceClaimModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (claim: Partial<AllowanceClaim>) => Promise<void>;
}

export const AllowanceClaimModal: React.FC<AllowanceClaimModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [category, setCategory] = useState<AllowanceClaim['category']>('travel_conveyance');
  const [amount, setAmount] = useState('2400');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [merchantName, setMerchantName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [description, setDescription] = useState('');
  const [receiptName, setReceiptName] = useState('Uber_Invoice_Oct12.pdf');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(amount) || 0;
    if (numAmount <= 0 || !merchantName.trim() || !description.trim()) return;

    try {
      setLoading(true);
      await onSubmit({
        category,
        amount: numAmount,
        expenseDate,
        merchantName: merchantName.trim(),
        invoiceNumber: invoiceNumber.trim() || undefined,
        description: description.trim(),
        billReceipt: 'https://example.com/receipt.pdf',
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
      title="Claim Business Expense Reimbursement"
      description="2-tier approval workflow: Manager bill verification followed by HR finance crediting"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Expense Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as any)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-medium"
            >
              <option value="travel_conveyance">Travel & Conveyance</option>
              <option value="food_meal">Food & Client Meal</option>
              <option value="internet_mobile">Internet & Mobile Bill</option>
              <option value="medical_health">Medical / Health Wellness</option>
              <option value="relocation">Relocation Allowance</option>
              <option value="special_project">Special Project Purchase</option>
              <option value="other">Other Out-of-Pocket Expense</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Claim Amount (₹)
            </label>
            <input
              type="number"
              min="10"
              step="10"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Merchant / Vendor Name
            </label>
            <input
              type="text"
              placeholder="e.g. Uber India, Blue Tokai Coffee"
              value={merchantName}
              onChange={(e) => setMerchantName(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Expense Incurred Date
            </label>
            <input
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Invoice / Bill Number (Optional)
          </label>
          <input
            type="text"
            placeholder="INV-2026-9482"
            value={invoiceNumber}
            onChange={(e) => setInvoiceNumber(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm font-mono"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Business Purpose & Description
          </label>
          <textarea
            rows={3}
            placeholder="State client context or business necessity..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 text-xs sm:text-sm"
            required
          />
        </div>

        {/* Receipt Attachment Input */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
            Tax Invoice / Payment Receipt
          </label>
          <div className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/40 text-xs text-slate-500">
            <Receipt className="w-5 h-5 text-indigo-500 shrink-0" />
            <span className="font-mono text-slate-700 dark:text-slate-300 truncate">{receiptName}</span>
            <button
              type="button"
              className="ml-auto text-indigo-600 hover:text-indigo-500 font-semibold text-[11px]"
              onClick={() => setReceiptName(`Invoice_${Date.now()}.pdf`)}
            >
              Change
            </button>
          </div>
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
            {loading ? 'Submitting...' : 'Submit Claim'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
