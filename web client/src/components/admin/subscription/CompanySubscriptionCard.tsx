import React from 'react';
import {
  CreditCard,
  Users,
  Check,
  Calendar,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ArrowUpRight,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { CompanySubscriptionDetails } from '@/types';
import { formatCurrency, formatDate } from '@/utils/formatters';

interface CompanySubscriptionCardProps {
  subscriptionDetails?: CompanySubscriptionDetails | any | null;
  onUpgradePlan?: () => void;
  className?: string;
}

export const CompanySubscriptionCard: React.FC<CompanySubscriptionCardProps> = ({
  subscriptionDetails,
  onUpgradePlan,
  className = '',
}) => {
  const planName = subscriptionDetails?.plan?.name || subscriptionDetails?.subscription?.planName || subscriptionDetails?.plan || 'Standard Plan';
  const maxEmployees = subscriptionDetails?.usage?.maxEmployees ?? subscriptionDetails?.subscription?.maxEmployees ?? 10;
  const activeEmployees = subscriptionDetails?.usage?.activeEmployees ?? 0;
  const seatPercent = maxEmployees > 0 ? Math.min(Math.round((activeEmployees / maxEmployees) * 100), 100) : 0;
  const price = subscriptionDetails?.subscription?.price ?? subscriptionDetails?.plan?.price ?? 0;
  const billingCycle = subscriptionDetails?.subscription?.billingCycle || 'yearly';
  const status = subscriptionDetails?.subscription?.billingStatus || 'active';

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Plan Header Card */}
      <div className="bg-gradient-to-r from-purple-950 via-slate-900 to-indigo-950 p-6 sm:p-7 rounded-3xl text-white shadow-xl relative overflow-hidden border border-purple-800/30">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 relative z-10">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-300 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Current Cloud Subscription</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight">
              {planName}
            </h2>
            <p className="text-xs text-slate-300 mt-1">
              Billed {billingCycle} • Next auto-renewal on 15 Jan 2027
            </p>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
              ACTIVE SUBSCRIBER
            </span>

            {onUpgradePlan && (
              <Button
                variant="primary"
                size="sm"
                onClick={onUpgradePlan}
                icon={<ArrowUpRight className="w-4 h-4" />}
                className="bg-indigo-600 hover:bg-indigo-500 text-white"
              >
                Upgrade Seats
              </Button>
            )}
          </div>
        </div>

        {/* Seat Usage Bar */}
        <div className="mt-6 pt-6 border-t border-white/10 relative z-10">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-300 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-purple-400" />
              <span>Employee Seat Capacity</span>
            </span>
            <span className="font-bold text-white">
              {activeEmployees} of {maxEmployees} Seats Utilized ({seatPercent}%)
            </span>
          </div>

          <div className="w-full h-2.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                seatPercent > 85 ? 'bg-amber-400' : 'bg-gradient-to-r from-indigo-500 to-purple-500'
              }`}
              style={{ width: `${seatPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Feature Inclusions Checklist */}
      <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          Active Enterprise Modules & Privileges
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          All feature modules unlocked under your organization&apos;s current cloud license.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            'Payroll & Automated Salary Slips',
            'HR Document Storage Vault',
            'Recruitment & Applicant ATS',
            'Performance Appraisals & Goals',
            'GPS Geo-Fenced Mobile Attendance',
            'Biometric Scanner Cloud Sync',
            'Custom Workforce Analytics',
            'Developer REST API Access',
            'Priority 24/7 SLA Support',
          ].map((feat, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center gap-2.5"
            >
              <div className="w-5 h-5 rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Check className="w-3 h-3 stroke-[3]" />
              </div>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {feat}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
