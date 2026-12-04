import React, { useState } from 'react';
import {
  Check,
  X,
  Users,
  Edit2,
  Trash2,
  Building2,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import type { SubscriptionPlan } from '@/types';
import { formatCurrency } from '@/utils/formatters';

interface PlanCardProps {
  plan: SubscriptionPlan | any;
  billingCycle: 'monthly' | 'yearly';
  onEdit: (plan: any) => void;
  onToggleStatus: (plan: any) => void;
  onDelete?: (planId: string) => void;
  className?: string;
}

const FEATURE_NAMES: Record<string, string> = {
  payroll: 'Payroll & Auto Payslips',
  documents: 'Employee Document Vault',
  recruitment: 'Recruitment & ATS',
  performance: 'Performance Appraisals',
  training: 'Training & LMS Portal',
  expenseManagement: 'Expense Reimbursements',
  geoFencing: 'Geo-Fenced Attendance',
  biometricSync: 'Biometric Cloud Sync',
  customReports: 'Analytics & Reports',
  apiAccess: 'Developer REST API',
};

export const PlanCard: React.FC<PlanCardProps> = ({
  plan,
  billingCycle,
  onEdit,
  onToggleStatus,
  onDelete,
  className = '',
}) => {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOneTime = plan.billingModel === 'one_time' || plan.billingCycle === 'lifetime';
  const isPerUser = (plan.billingModel || '').startsWith('per_user');
  const isYearly = !isOneTime && billingCycle === 'yearly';

  const price = isOneTime
    ? plan.price
    : isYearly
      ? (plan.yearlyPrice || Math.round((plan.monthlyPrice || plan.price) * 12 * (1 - (plan.yearlyDiscountPercent || 20) / 100)))
      : (plan.monthlyPrice || plan.price);

  const unitLabel = isOneTime
    ? 'one-time license'
    : isPerUser
      ? isYearly
        ? '/ user / year'
        : '/ user / month'
      : isYearly
        ? '/ year'
        : '/ month';

  const discount = plan.yearlyDiscountPercent || 0;
  const fullYearlyPrice = (plan.monthlyPrice || plan.price) * 12;
  const isPopular =
    plan.badge?.toLowerCase().includes('popular') ||
    plan.badge?.toLowerCase().includes('recommended') ||
    plan.code?.includes('professional');

  const tenantCount = plan.subscribedCompaniesCount ?? 0;

  return (
    <>
      <div
        className={`rounded-3xl border transition-all duration-300 p-6 flex flex-col justify-between relative bg-white dark:bg-slate-900 ${
          isPopular
            ? 'border-indigo-500 shadow-xl shadow-indigo-500/10 ring-1 ring-indigo-500/30'
            : 'border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md'
        } ${!plan.isActive ? 'opacity-70' : ''} ${className}`}
      >
        {plan.badge && (
          <div className="absolute -top-3 left-6">
            <span className="px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-md">
              {plan.badge}
            </span>
          </div>
        )}

        <div>
          {/* Header */}
          <div className="flex items-start justify-between gap-3 mb-3 pt-1">
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
                {plan.name}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                {plan.description || 'Enterprise workforce automation plan.'}
              </p>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0">
              <Badge variant={plan.isActive ? 'success' : 'neutral'} size="sm">
                {plan.isActive ? 'ACTIVE' : 'DRAFT'}
              </Badge>
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                <Building2 className="w-3 h-3 text-indigo-500" />
                {tenantCount} {tenantCount === 1 ? 'Tenant' : 'Tenants'}
              </span>
            </div>
          </div>

          {/* Pricing display */}
          <div className="my-5 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-3xl font-extrabold text-slate-900 dark:text-slate-100">
                {formatCurrency(price)}
              </span>
              <span className="text-xs text-slate-400">{unitLabel}</span>
            </div>

            {isYearly && discount > 0 && fullYearlyPrice > price && (
              <div className="mt-1 flex items-center gap-2">
                <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                  Save {discount}% annually
                </span>
                <span className="text-[10px] text-slate-400 line-through">
                  {formatCurrency(fullYearlyPrice)}
                </span>
              </div>
            )}

            <div className="mt-3 pt-3 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300 font-medium">
              <span className="flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-indigo-500" /> Seat Cap
              </span>
              <span className="font-bold text-indigo-600 dark:text-indigo-400">
                {plan.maxEmployees && plan.maxEmployees > 0 ? `${plan.maxEmployees} Employees` : 'Unlimited'}
              </span>
            </div>
          </div>

          {/* Feature List */}
          <div className="space-y-2 mb-6">
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-400">
              Included Modules:
            </p>
            {Object.entries(FEATURE_NAMES).map(([key, label]) => {
              const hasFeature = !!plan.features?.[key];
              return (
                <div
                  key={key}
                  className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300"
                >
                  {hasFeature ? (
                    <div className="w-4 h-4 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </div>
                  ) : (
                    <div className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400 flex items-center justify-center shrink-0">
                      <X className="w-2.5 h-2.5" />
                    </div>
                  )}
                  <span className={hasFeature ? 'font-medium' : 'text-slate-400 line-through decoration-slate-300 dark:decoration-slate-700'}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Footer Controls */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onToggleStatus(plan)}
            className={`flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition-colors cursor-pointer ${
              plan.isActive
                ? 'text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                : 'text-emerald-600 border-emerald-200 dark:border-emerald-800 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
            }`}
          >
            {plan.isActive ? 'Deactivate' : 'Publish'}
          </button>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEdit(plan)}
              icon={<Edit2 className="w-3.5 h-3.5" />}
            >
              Edit
            </Button>

            {onDelete && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="p-2 text-slate-400 hover:text-rose-600 rounded-xl hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                title="Delete Plan"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      <Modal
        isOpen={confirmDeleteOpen}
        onClose={() => setConfirmDeleteOpen(false)}
        title={`Delete "${plan.name}"?`}
        description="Plans with active subscribers cannot be deleted and must be deactivated instead."
        size="sm"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmDeleteOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={deleting}
            onClick={async () => {
              if (!onDelete) return;
              try {
                setDeleting(true);
                await onDelete(plan._id || plan.id);
                setConfirmDeleteOpen(false);
              } finally {
                setDeleting(false);
              }
            }}
          >
            Delete Plan
          </Button>
        </div>
      </Modal>
    </>
  );
};
