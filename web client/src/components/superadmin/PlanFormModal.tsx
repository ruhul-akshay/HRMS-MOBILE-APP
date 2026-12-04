import React, { useState, useEffect } from 'react';
import { CreditCard, Sparkles, Check, X, Shield, Users, Save } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import type { SubscriptionPlan } from '@/types';

interface PlanFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan?: SubscriptionPlan | any | null;
  onSave: (data: Partial<SubscriptionPlan>) => Promise<void>;
}

const FEATURE_MODULES = [
  { key: 'payroll', label: 'Payroll & Automated Payslips' },
  { key: 'documents', label: 'Employee Document Vault' },
  { key: 'recruitment', label: 'Recruitment & Candidate ATS' },
  { key: 'performance', label: 'Performance Appraisals & KPIs' },
  { key: 'training', label: 'Training & LMS Portal' },
  { key: 'expenseManagement', label: 'Expense Reimbursement Claims' },
  { key: 'geoFencing', label: 'Geo-Fenced Mobile Attendance' },
  { key: 'biometricSync', label: 'Biometric Scanner Cloud Sync' },
  { key: 'customReports', label: 'Advanced Analytics & Exports' },
  { key: 'apiAccess', label: 'Developer REST API Access' },
];

export const PlanFormModal: React.FC<PlanFormModalProps> = ({
  isOpen,
  onClose,
  plan,
  onSave,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('');
  const [pricingType, setPricingType] = useState<'flat' | 'per_user'>('flat');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [price, setPrice] = useState('4999');
  const [discountPercent, setDiscountPercent] = useState('20');
  const [seats, setSeats] = useState('50');
  const [isActive, setIsActive] = useState(true);

  const [features, setFeatures] = useState<Record<string, boolean>>({
    payroll: true,
    documents: true,
    recruitment: true,
    performance: true,
    training: false,
    expenseManagement: true,
    geoFencing: true,
    biometricSync: false,
    customReports: true,
    apiAccess: false,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (plan) {
      setName(plan.name || '');
      setCode(plan.code || '');
      setDescription(plan.description || '');
      setBadge(plan.badge || '');
      setPricingType((plan.billingModel || '').includes('per_user') ? 'per_user' : 'flat');
      setBillingCycle(plan.billingCycle || 'yearly');
      setPrice((plan.yearlyPrice || plan.price || 4999).toString());
      setDiscountPercent((plan.yearlyDiscountPercent || 20).toString());
      setSeats((plan.maxEmployees || 50).toString());
      setIsActive(plan.isActive !== false);
      if (plan.features) {
        setFeatures({ ...plan.features });
      }
    } else {
      setName('');
      setCode('');
      setDescription('');
      setBadge('');
      setPricingType('flat');
      setBillingCycle('yearly');
      setPrice('4999');
      setDiscountPercent('20');
      setSeats('50');
      setIsActive(true);
      setFeatures({
        payroll: true,
        documents: true,
        recruitment: true,
        performance: true,
        training: false,
        expenseManagement: true,
        geoFencing: true,
        biometricSync: false,
        customReports: true,
        apiAccess: false,
      });
    }
  }, [plan, isOpen]);

  const handleToggleFeature = (key: string) => {
    setFeatures((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Plan name is required.');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const numericPrice = Number(price) || 0;
      const numericDiscount = Number(discountPercent) || 0;
      const numericSeats = Number(seats) || 50;

      let monthlyPrice = numericPrice;
      let yearlyPrice = numericPrice;

      if (billingCycle === 'yearly') {
        yearlyPrice = numericPrice;
        monthlyPrice = Math.round((numericPrice / 12) * (numericDiscount > 0 ? (100 / (100 - numericDiscount)) : 1));
      } else {
        monthlyPrice = numericPrice;
        yearlyPrice = Math.round(numericPrice * 12 * (1 - numericDiscount / 100));
      }

      let billingModel: any = 'yearly';
      if (pricingType === 'flat') {
        billingModel = billingCycle === 'yearly' ? 'yearly' : 'monthly';
      } else {
        billingModel = billingCycle === 'yearly' ? 'per_user_yearly' : 'per_user_monthly';
      }

      const generatedCode = code.trim() || name.toLowerCase().replace(/[^a-z0-9]/g, '-');

      await onSave({
        name: name.trim(),
        code: generatedCode,
        description: description.trim(),
        badge: badge.trim() || undefined,
        price: numericPrice,
        monthlyPrice,
        yearlyPrice,
        yearlyDiscountPercent: numericDiscount,
        billingModel,
        billingCycle,
        maxEmployees: numericSeats,
        features: features as any,
        isActive,
      });

      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save subscription plan.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={plan ? `Edit Subscription Plan: ${plan.name}` : 'Create Subscription Plan'}
      description="Configure pricing, billing model, seat caps, and bundled HR module features."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Plan Tier Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!plan) setCode(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, '-'));
              }}
              placeholder="e.g. Enterprise Growth Suite"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Plan Code Slug
            </label>
            <input
              type="text"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="e.g. enterprise-growth"
              className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Pricing Model
            </label>
            <select
              value={pricingType}
              onChange={(e) => setPricingType(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="flat">Flat Tier Fixed Fee</option>
              <option value="per_user">Per User / Seat Fee</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Billing Cycle
            </label>
            <select
              value={billingCycle}
              onChange={(e) => setBillingCycle(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="yearly">Yearly (Annual Contract)</option>
              <option value="monthly">Monthly Recurring</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Price (INR ₹)
            </label>
            <input
              type="number"
              min={0}
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Max Employee Capacity
            </label>
            <input
              type="number"
              min={1}
              value={seats}
              onChange={(e) => setSeats(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Annual Discount %
            </label>
            <input
              type="number"
              min={0}
              max={99}
              value={discountPercent}
              onChange={(e) => setDiscountPercent(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Marketing Badge Pill
            </label>
            <input
              type="text"
              value={badge}
              onChange={(e) => setBadge(e.target.value)}
              placeholder="e.g. Popular, Most Value"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Plan Description
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Comprehensive tier with automated payroll, documents, and compliance..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Feature Modules Switches */}
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-2">
            Included Module Feature Flags
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
            {FEATURE_MODULES.map((item) => {
              const isChecked = !!features[item.key];
              return (
                <label
                  key={item.key}
                  className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer select-none"
                >
                  <input
                    type="checkbox"
                    checked={isChecked}
                    onChange={() => handleToggleFeature(item.key)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
                  />
                  <span className="text-xs text-slate-700 dark:text-slate-300 font-medium">
                    {item.label}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Active / Visible to prospective companies
            </span>
          </label>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={loading}
              icon={<Save className="w-4 h-4" />}
            >
              {loading ? 'Saving...' : 'Save Plan'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
