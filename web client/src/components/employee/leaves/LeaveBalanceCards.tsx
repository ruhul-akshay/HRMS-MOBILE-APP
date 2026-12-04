import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarRange,
  HeartPulse,
  Sparkles,
  Home,
  AlertCircle,
  Coins,
  ArrowRight,
  Clock,
  PieChart,
  CheckCircle2,
  TrendingDown,
  Layers,
  ShieldCheck,
  Plane,
  Baby,
} from 'lucide-react';
import api from '@/services/api';

export interface ModernLeaveQuotaItem {
  key: string;
  name: string;
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
  isPaid: boolean;
  colorGradient: string;
  textColor: string;
  bgColor: string;
  borderColor: string;
  icon: React.ReactNode;
  description: string;
}

interface LeaveBalanceCardsProps {
  onApplyCategory?: (categoryKey: string) => void;
  className?: string;
}

export const LeaveBalanceCards: React.FC<LeaveBalanceCardsProps> = ({
  onApplyCategory,
  className = '',
}) => {
  const [carryForward, setCarryForward] = useState<number>(0);
  const [quotas, setQuotas] = useState<ModernLeaveQuotaItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'paid' | 'unpaid' | 'low'>('all');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchLiveBalances = async () => {
      try {
        setLoading(true);
        const [typesRes, balanceRes] = await Promise.allSettled([
          api.get('/leave-types'),
          api.get('/leave-balances/my'),
        ]);

        const rawTypes = typesRes.status === 'fulfilled' && typesRes.value?.data?.data ? typesRes.value.data.data : [];
        const rawBalance = balanceRes.status === 'fulfilled' && balanceRes.value?.data?.data ? balanceRes.value.data.data : null;

        if (rawBalance) {
          setCarryForward(Number(rawBalance.carryForward) || 0);
        }

        // 1. If backend dynamic balances array is provided from computeDynamicEmployeeBalances
        if (rawBalance?.balances && Array.isArray(rawBalance.balances) && rawBalance.balances.length > 0) {
          const items: ModernLeaveQuotaItem[] = rawBalance.balances.map((b: any) => {
            const code = (b.key || b.code || b.name || '').toLowerCase();
            const isSick = code.includes('sick') || code.includes('medical');
            const isEarned = code.includes('earned') || code.includes('annual');
            const isWfh = code.includes('wfh') || code.includes('home');
            const isParental = code.includes('maternity') || code.includes('paternity');
            const isUnpaid = code.includes('unpaid') || code.includes('lop') || b.isPaid === false;

            let colorGradient = 'from-indigo-500 to-indigo-600';
            let textColor = 'text-indigo-600 dark:text-indigo-400';
            let bgColor = 'bg-indigo-50 dark:bg-indigo-950/40';
            let borderColor = 'border-indigo-200 dark:border-indigo-800';
            let icon = <CalendarRange className="w-5 h-5 text-white" />;

            if (isSick) {
              colorGradient = 'from-emerald-500 to-emerald-600';
              textColor = 'text-emerald-600 dark:text-emerald-400';
              bgColor = 'bg-emerald-50 dark:bg-emerald-950/40';
              borderColor = 'border-emerald-200 dark:border-emerald-800';
              icon = <HeartPulse className="w-5 h-5 text-white" />;
            } else if (isEarned) {
              colorGradient = 'from-amber-500 to-amber-600';
              textColor = 'text-amber-600 dark:text-amber-400';
              bgColor = 'bg-amber-50 dark:bg-amber-950/40';
              borderColor = 'border-amber-200 dark:border-amber-800';
              icon = <Plane className="w-5 h-5 text-white" />;
            } else if (isWfh) {
              colorGradient = 'from-purple-500 to-purple-600';
              textColor = 'text-purple-600 dark:text-purple-400';
              bgColor = 'bg-purple-50 dark:bg-purple-950/40';
              borderColor = 'border-purple-200 dark:border-purple-800';
              icon = <Home className="w-5 h-5 text-white" />;
            } else if (isParental) {
              colorGradient = 'from-pink-500 to-rose-600';
              textColor = 'text-pink-600 dark:text-pink-400';
              bgColor = 'bg-pink-50 dark:bg-pink-950/40';
              borderColor = 'border-pink-200 dark:border-pink-800';
              icon = <Baby className="w-5 h-5 text-white" />;
            } else if (isUnpaid) {
              colorGradient = 'from-slate-500 to-slate-600';
              textColor = 'text-slate-600 dark:text-slate-400';
              bgColor = 'bg-slate-50 dark:bg-slate-800';
              borderColor = 'border-slate-200 dark:border-slate-700';
              icon = <AlertCircle className="w-5 h-5 text-white" />;
            }

            const allocated = Number(b.allocated) || 0;
            const used = Number(b.used) || 0;
            const pending = Number(b.pending) || 0;
            const remaining = Number(b.remaining) ?? Math.max(0, allocated - used);

            return {
              key: code,
              name: b.name || b.type || 'Leave',
              allocated,
              used,
              pending,
              remaining,
              isPaid: b.isPaid !== false,
              colorGradient,
              textColor,
              bgColor,
              borderColor,
              icon,
              description: b.description || (b.isPaid ? 'Standard compensated quota' : 'Unpaid leave quota'),
            };
          });

          setQuotas(items);
        } else if (Array.isArray(rawTypes) && rawTypes.length > 0) {
          // 2. Map from active leave types collection
          const items: ModernLeaveQuotaItem[] = rawTypes.map((t: any) => {
            const code = (t.code || t.name).toLowerCase();
            const isSick = code.includes('sick') || code.includes('medical');
            const isEarned = code.includes('earned') || code.includes('annual');
            const isWfh = code.includes('wfh') || code.includes('home');
            const isParental = code.includes('maternity') || code.includes('paternity');
            const isUnpaid = code.includes('unpaid') || code.includes('lop') || t.isPaid === false;

            let colorGradient = 'from-indigo-500 to-indigo-600';
            let textColor = 'text-indigo-600 dark:text-indigo-400';
            let bgColor = 'bg-indigo-50 dark:bg-indigo-950/40';
            let borderColor = 'border-indigo-200 dark:border-indigo-800';
            let icon = <CalendarRange className="w-5 h-5 text-white" />;

            if (isSick) {
              colorGradient = 'from-emerald-500 to-emerald-600';
              textColor = 'text-emerald-600 dark:text-emerald-400';
              bgColor = 'bg-emerald-50 dark:bg-emerald-950/40';
              borderColor = 'border-emerald-200 dark:border-emerald-800';
              icon = <HeartPulse className="w-5 h-5 text-white" />;
            } else if (isEarned) {
              colorGradient = 'from-amber-500 to-amber-600';
              textColor = 'text-amber-600 dark:text-amber-400';
              bgColor = 'bg-amber-50 dark:bg-amber-950/40';
              borderColor = 'border-amber-200 dark:border-amber-800';
              icon = <Plane className="w-5 h-5 text-white" />;
            } else if (isWfh) {
              colorGradient = 'from-purple-500 to-purple-600';
              textColor = 'text-purple-600 dark:text-purple-400';
              bgColor = 'bg-purple-50 dark:bg-purple-950/40';
              borderColor = 'border-purple-200 dark:border-purple-800';
              icon = <Home className="w-5 h-5 text-white" />;
            } else if (isParental) {
              colorGradient = 'from-pink-500 to-rose-600';
              textColor = 'text-pink-600 dark:text-pink-400';
              bgColor = 'bg-pink-50 dark:bg-pink-950/40';
              borderColor = 'border-pink-200 dark:border-pink-800';
              icon = <Baby className="w-5 h-5 text-white" />;
            } else if (isUnpaid) {
              colorGradient = 'from-slate-500 to-slate-600';
              textColor = 'text-slate-600 dark:text-slate-400';
              bgColor = 'bg-slate-50 dark:bg-slate-800';
              borderColor = 'border-slate-200 dark:border-slate-700';
              icon = <AlertCircle className="w-5 h-5 text-white" />;
            }

            const allocated = Number(t.annualQuota) || 0;
            return {
              key: code,
              name: t.name,
              allocated,
              used: 0,
              pending: 0,
              remaining: allocated,
              isPaid: t.isPaid !== false,
              colorGradient,
              textColor,
              bgColor,
              borderColor,
              icon,
              description: t.description || (t.isPaid ? 'Standard compensated quota' : 'Unpaid leave quota'),
            };
          });

          setQuotas(items);
        } else {
          setQuotas([]);
        }
      } catch (err) {
        console.warn('Could not load live leave quotas:', err);
        setQuotas([]);
      } finally {
        setLoading(false);
      }
    };

    fetchLiveBalances();
  }, []);

  // Aggregated Overall Quota Stats
  const metrics = useMemo(() => {
    let totalAlloc = 0;
    let totalUsed = 0;
    let totalPending = 0;
    let totalRem = 0;

    quotas.forEach((q) => {
      if (q.key !== 'unpaid') {
        totalAlloc += q.allocated;
        totalUsed += q.used;
        totalPending += q.pending;
        totalRem += q.remaining;
      }
    });

    const utilRate = totalAlloc > 0 ? Math.round((totalUsed / totalAlloc) * 100) : 0;
    return { totalAlloc, totalUsed, totalPending, totalRem, utilRate };
  }, [quotas]);

  // Filtered Cards
  const filteredQuotas = useMemo(() => {
    return quotas.filter((q) => {
      if (filter === 'paid') return q.isPaid;
      if (filter === 'unpaid') return !q.isPaid;
      if (filter === 'low') return q.key !== 'unpaid' && q.remaining <= 3;
      return true;
    });
  }, [quotas, filter]);

  return (
    <div className={`space-y-6 ${className}`}>
      {/* ─── 1. Modern Quota Health Dashboard Banner ─── */}
      <div className="relative overflow-hidden p-6 rounded-3xl bg-gradient-to-br from-indigo-900 via-slate-900 to-slate-950 text-white shadow-xl border border-indigo-800/40">
        {/* Glow ambient background circles */}
        <div className="absolute -right-12 -top-12 w-64 h-64 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -left-12 -bottom-12 w-64 h-64 bg-purple-500/20 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-xs font-semibold mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Annual Leave Quota Status • Year {new Date().getFullYear()}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-white">
                {metrics.totalRem} <span className="text-lg font-normal text-indigo-200">Days Available</span>
              </h2>
              <p className="text-xs text-indigo-200/80 mt-1 max-w-md leading-relaxed">
                You have consumed {metrics.totalUsed} of {metrics.totalAlloc} total allotted paid days ({metrics.utilRate}% utilized).
                {carryForward > 0 && ` Includes +${carryForward} rollover days from previous cycle.`}
              </p>
            </div>

            {/* Quick Metrics Cards */}
            <div className="grid grid-cols-3 gap-3 w-full md:w-auto">
              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
                <div className="text-[10px] uppercase font-bold text-indigo-200">Total Quota</div>
                <div className="text-xl font-black text-white mt-0.5">{metrics.totalAlloc}d</div>
                <div className="text-[10px] text-indigo-300/70">Allotted</div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
                <div className="text-[10px] uppercase font-bold text-amber-300">Pending</div>
                <div className="text-xl font-black text-amber-300 mt-0.5">{metrics.totalPending}d</div>
                <div className="text-[10px] text-amber-200/70">In Review</div>
              </div>

              <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-md text-center">
                <div className="text-[10px] uppercase font-bold text-emerald-300">Available</div>
                <div className="text-xl font-black text-emerald-300 mt-0.5">{metrics.totalRem}d</div>
                <div className="text-[10px] text-emerald-200/70">Remaining</div>
              </div>
            </div>
          </div>

          {/* Overall Health Progress Line */}
          <div className="mt-6 pt-5 border-t border-white/10">
            <div className="flex items-center justify-between text-xs text-indigo-200 font-medium mb-2">
              <span className="flex items-center gap-1.5">
                <PieChart className="w-3.5 h-3.5 text-indigo-400" />
                Workforce Quota Consumption
              </span>
              <span>{metrics.utilRate}% Utilized</span>
            </div>
            <div className="w-full bg-white/10 rounded-full h-2 overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 to-indigo-400 transition-all duration-500 rounded-full"
                style={{ width: `${Math.min(100, metrics.utilRate)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ─── 2. Carry-Forward Benefit Banner (if active) ─── */}
      {carryForward > 0 && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-purple-50 via-indigo-50 to-blue-50 dark:from-purple-950/40 dark:via-indigo-950/40 dark:to-blue-950/40 border border-purple-200/80 dark:border-purple-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold text-purple-950 dark:text-purple-200 flex items-center gap-2">
                Annual Carry-Forward Balance Applied
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-purple-600 text-white font-black">
                  +{carryForward} Days Rolled Over
                </span>
              </span>
              <p className="text-[11px] text-purple-700 dark:text-purple-300 mt-0.5">
                Unused paid leave credits from last year have been audited and merged into your active annual entitlement.
              </p>
            </div>
          </div>
          <span className="text-[11px] font-semibold text-purple-700 dark:text-purple-400 shrink-0">
            Valid through Dec 31
          </span>
        </div>
      )}

      {/* ─── 3. Quotas Toolbar & Category Filter ─── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
          <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Leave Entitlements by Category
          </span>
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            {filteredQuotas.length} Available
          </span>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
              filter === 'all'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            All Categories
          </button>
          <button
            onClick={() => setFilter('paid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
              filter === 'paid'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            Paid Only
          </button>
          <button
            onClick={() => setFilter('low')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
              filter === 'low'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            Low Quotas (&le; 3d)
          </button>
          <button
            onClick={() => setFilter('unpaid')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all shrink-0 ${
              filter === 'unpaid'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
            }`}
          >
            Unpaid / Special
          </button>
        </div>
      </div>

      {/* ─── 4. Dynamic Modern Quota Cards Grid ─── */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-9 h-9 rounded-xl bg-slate-200 dark:bg-slate-800" />
                <div className="space-y-1.5 flex-1">
                  <div className="h-3 bg-slate-200 dark:bg-slate-800 rounded w-2/3" />
                  <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded w-1/3" />
                </div>
              </div>
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-1/2 mb-4" />
              <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded w-full mb-6" />
              <div className="h-8 bg-slate-200 dark:bg-slate-800 rounded w-full" />
            </div>
          ))}
        </div>
      ) : filteredQuotas.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 text-center">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <Layers className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">No Leave Quotas Found</h4>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            No dynamic leave categories match your filter or have been configured in the company directory.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredQuotas.map((q) => {
          const usedPct = q.allocated > 0 ? Math.min(100, Math.round((q.used / q.allocated) * 100)) : 0;
          const pendingPct = q.allocated > 0 ? Math.min(100 - usedPct, Math.round((q.pending / q.allocated) * 100)) : 0;

          const isExhausted = q.key !== 'unpaid' && q.remaining <= 0;
          const isLow = q.key !== 'unpaid' && q.remaining > 0 && q.remaining <= 3;

          return (
            <div
              key={q.key}
              className="group p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-xl hover:border-indigo-300 dark:hover:border-indigo-700 transition-all flex flex-col justify-between relative overflow-hidden"
            >
              {/* Top Accent Gradient Line */}
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${q.colorGradient}`} />

              <div>
                {/* Header Row */}
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-9 h-9 rounded-xl bg-gradient-to-tr ${q.colorGradient} flex items-center justify-center shadow-sm shrink-0`}>
                      {q.icon}
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                        {q.name}
                      </h3>
                      <span className="text-[10px] text-slate-400 font-medium">
                        {q.isPaid ? 'Paid Quota' : 'Loss of Pay'}
                      </span>
                    </div>
                  </div>

                  {/* Status Pill */}
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      isExhausted
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : isLow
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {isExhausted ? 'EXHAUSTED' : isLow ? 'LOW QUOTA' : 'HEALTHY'}
                  </span>
                </div>

                {/* Main Days Figure */}
                <div className="my-3">
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-black text-slate-900 dark:text-slate-100 tracking-tight">
                      {q.key === 'unpaid' ? '∞' : q.remaining}
                    </span>
                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                      Days Available
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 line-clamp-1">
                    {q.description}
                  </p>
                </div>

                {/* Quota Breakdown Matrix */}
                <div className="grid grid-cols-3 gap-1.5 p-2 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/60 dark:border-slate-800 text-center my-3">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Allotted</span>
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                      {q.key === 'unpaid' ? '∞' : `${q.allocated}d`}
                    </span>
                  </div>
                  <div className="border-x border-slate-200 dark:border-slate-700">
                    <span className="text-[10px] text-slate-400 block font-medium">Used</span>
                    <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {q.used}d
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Pending</span>
                    <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
                      {q.pending}d
                    </span>
                  </div>
                </div>

                {/* Multi-tier Progress Bar */}
                {q.key !== 'unpaid' && (
                  <div>
                    <div className="flex justify-between text-[10px] text-slate-400 font-medium mb-1">
                      <span>Consumption</span>
                      <span>{usedPct}%</span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-1.5 overflow-hidden flex">
                      <div
                        className={`h-full bg-gradient-to-r ${q.colorGradient}`}
                        style={{ width: `${usedPct}%` }}
                        title={`Used: ${q.used} days`}
                      />
                      {pendingPct > 0 && (
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${pendingPct}%` }}
                          title={`Pending: ${q.pending} days`}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* 1-Click Action Button */}
              <button
                type="button"
                onClick={() => onApplyCategory?.(q.key)}
                className="mt-4 w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 hover:border-indigo-600 dark:hover:border-indigo-500 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 text-slate-700 dark:text-slate-200 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all shadow-2xs"
              >
                <span>Apply {q.name.split('(')[0].trim()}</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          );
        })}
      </div>
      )}
    </div>
  );
};
