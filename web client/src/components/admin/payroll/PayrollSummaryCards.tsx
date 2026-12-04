import React from 'react';
import { Banknote, Wallet, ShieldCheck, Users, ArrowUpRight } from 'lucide-react';
import { formatCurrency } from '@/utils/formatters';

interface PayrollSummaryCardsProps {
  grossTotal: number;
  netDisbursed: number;
  statutoryDeductions: number;
  processedCount: number;
  className?: string;
}

export const PayrollSummaryCards: React.FC<PayrollSummaryCardsProps> = ({
  grossTotal,
  netDisbursed,
  statutoryDeductions,
  processedCount,
  className = '',
}) => {
  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Gross Total Payroll
          </span>
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400 flex items-center justify-center">
            <Banknote className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          {formatCurrency(grossTotal)}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">Pre-deductions monthly CTC</p>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Net Salary Disbursed
          </span>
          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400 flex items-center justify-center">
            <Wallet className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400">
          {formatCurrency(netDisbursed)}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">Direct bank bank credit transfer</p>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Statutory Deductions
          </span>
          <div className="w-8 h-8 rounded-lg bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400">
          {formatCurrency(statutoryDeductions)}
        </p>
        <p className="text-[11px] text-slate-400 mt-1">EPF, ESI, Professional Tax & TDS</p>
      </div>

      <div className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            Processed Payslips
          </span>
          <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
        </div>
        <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          {processedCount} Slips
        </p>
        <p className="text-[11px] text-emerald-600 font-semibold mt-1">100% Disbursed</p>
      </div>
    </div>
  );
};
