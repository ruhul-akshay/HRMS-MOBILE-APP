import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarRange,
  HeartPulse,
  Sparkles,
  Home,
  AlertCircle,
  Clock,
  UserCheck,
  Phone,
  Paperclip,
  Check,
  Sun,
  Moon,
  X,
  FileText,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { useToast } from '@/contexts/ToastContext';
import api from '@/services/api';
import type { Leave } from '@/types';

interface LeaveCategoryOption {
  key: string;
  name: string;
  remaining: number;
  allocated: number;
  isPaid: boolean;
  color: string;
  bgColor: string;
  icon: React.ReactNode;
  description: string;
}

interface ApplyLeaveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (leave: Partial<Leave>) => Promise<void> | void;
  initialCategory?: string;
}

export const ApplyLeaveModal: React.FC<ApplyLeaveModalProps> = ({
  isOpen,
  onClose,
  onApply,
  initialCategory,
}) => {
  const { error } = useToast();
  const [categories, setCategories] = useState<LeaveCategoryOption[]>([]);
  const [selectedType, setSelectedType] = useState(initialCategory || 'casual');

  useEffect(() => {
    if (initialCategory) {
      setSelectedType(initialCategory);
    }
  }, [initialCategory, isOpen]);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDayType, setHalfDayType] = useState<'first_half' | 'second_half'>('first_half');
  const [reason, setReason] = useState('');
  const [workHandover, setWorkHandover] = useState('');
  const [contactDuringLeave, setContactDuringLeave] = useState('');
  const [attachmentFile, setAttachmentFile] = useState<{ name: string; url: string; size?: number } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch real-time categories and live quotas from backend when modal opens
  useEffect(() => {
    if (!isOpen) return;

    const fetchLiveBalances = async () => {
      try {
        const [typesRes, balanceRes] = await Promise.allSettled([
          api.get('/leave-types'),
          api.get('/leave-balances/my'),
        ]);

        const rawTypes = typesRes.status === 'fulfilled' && typesRes.value?.data?.data ? typesRes.value.data.data : [];
        const rawBalance = balanceRes.status === 'fulfilled' && balanceRes.value?.data?.data ? balanceRes.value.data.data : null;

        // If backend dynamic balances array is provided
        if (rawBalance?.balances && Array.isArray(rawBalance.balances) && rawBalance.balances.length > 0) {
          const mapped: LeaveCategoryOption[] = rawBalance.balances.map((b: any) => {
            const code = (b.key || b.code || b.name || '').toLowerCase();
            const isSick = code.includes('sick') || code.includes('medical');
            const isEarned = code.includes('earned') || code.includes('annual');
            const isWfh = code.includes('wfh') || code.includes('home');
            const isUnpaid = code.includes('unpaid') || code.includes('lop') || b.isPaid === false;

            let color = 'text-indigo-600 dark:text-indigo-400';
            let bgColor = 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800';
            let icon = <CalendarRange className="w-4 h-4" />;

            if (isSick) {
              color = 'text-emerald-600 dark:text-emerald-400';
              bgColor = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800';
              icon = <HeartPulse className="w-4 h-4" />;
            } else if (isEarned) {
              color = 'text-amber-600 dark:text-amber-400';
              bgColor = 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800';
              icon = <Sparkles className="w-4 h-4" />;
            } else if (isWfh) {
              color = 'text-purple-600 dark:text-purple-400';
              bgColor = 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800';
              icon = <Home className="w-4 h-4" />;
            } else if (isUnpaid) {
              color = 'text-slate-600 dark:text-slate-400';
              bgColor = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
              icon = <AlertCircle className="w-4 h-4" />;
            }

            const allocated = Number(b.allocated) || 0;
            const remaining = Number(b.remaining) ?? Math.max(0, allocated - (Number(b.used) || 0));

            return {
              key: code,
              name: b.name || b.type || 'Leave',
              remaining,
              allocated,
              isPaid: b.isPaid !== false,
              color,
              bgColor,
              icon,
              description: b.description || `${b.isPaid ? 'Paid' : 'Unpaid'} leave category`,
            };
          });

          setCategories(mapped);
          if (mapped.length > 0 && !mapped.some((m) => m.key === selectedType)) {
            setSelectedType(mapped[0]?.key);
          }
        } else if (Array.isArray(rawTypes) && rawTypes.length > 0) {
          const mapped: LeaveCategoryOption[] = rawTypes.map((t: any) => {
            const code = (t.code || t.name).toLowerCase();
            const isSick = code.includes('sick') || code.includes('medical');
            const isEarned = code.includes('earned') || code.includes('annual');
            const isWfh = code.includes('wfh') || code.includes('home');
            const isUnpaid = code.includes('unpaid') || code.includes('lop') || t.isPaid === false;

            let color = 'text-indigo-600 dark:text-indigo-400';
            let bgColor = 'bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-800';
            let icon = <CalendarRange className="w-4 h-4" />;

            if (isSick) {
              color = 'text-emerald-600 dark:text-emerald-400';
              bgColor = 'bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800';
              icon = <HeartPulse className="w-4 h-4" />;
            } else if (isEarned) {
              color = 'text-amber-600 dark:text-amber-400';
              bgColor = 'bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800';
              icon = <Sparkles className="w-4 h-4" />;
            } else if (isWfh) {
              color = 'text-purple-600 dark:text-purple-400';
              bgColor = 'bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-800';
              icon = <Home className="w-4 h-4" />;
            } else if (isUnpaid) {
              color = 'text-slate-600 dark:text-slate-400';
              bgColor = 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700';
              icon = <AlertCircle className="w-4 h-4" />;
            }

            const allocated = Number(t.annualQuota) || 0;
            return {
              key: code,
              name: t.name,
              remaining: allocated,
              allocated,
              isPaid: t.isPaid !== false,
              color,
              bgColor,
              icon,
              description: t.description || `${t.isPaid ? 'Paid' : 'Unpaid'} leave category`,
            };
          });

          setCategories(mapped);
          if (mapped.length > 0 && !mapped.some((m) => m.key === selectedType)) {
            setSelectedType(mapped[0]?.key);
          }
        } else {
          setCategories([]);
        }
      } catch (err) {
        console.warn('Could not load dynamic leave categories in modal:', err);
        setCategories([]);
      }
    };

    fetchLiveBalances();
  }, [isOpen]);

  // Calculate actual working days excluding weekends
  const calculatedWorkDays = useMemo(() => {
    if (!startDate) return 0;
    if (isHalfDay) return 0.5;

    const s = new Date(startDate);
    const e = new Date(endDate || startDate);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || e < s) return 0;

    let count = 0;
    const cur = new Date(s);
    while (cur <= e) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) {
        count++;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return Math.max(1, count);
  }, [startDate, endDate, isHalfDay]);

  const activeCategory = useMemo(() => {
    return categories.find((c) => c.key === selectedType) || categories[0];
  }, [categories, selectedType]);

  const isOverQuota =
    activeCategory &&
    activeCategory.remaining !== undefined &&
    activeCategory.key !== 'unpaid' &&
    calculatedWorkDays > activeCategory.remaining;

  // Preset handlers
  const handleApplyPreset = (preset: 'today' | 'tomorrow' | 'next2' | 'next3') => {
    const now = new Date();
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === 'today') {
      const d = toYMD(now);
      setStartDate(d);
      setEndDate(d);
    } else if (preset === 'tomorrow') {
      const tom = new Date(now);
      tom.setDate(tom.getDate() + 1);
      const d = toYMD(tom);
      setStartDate(d);
      setEndDate(d);
    } else if (preset === 'next2') {
      const s = toYMD(now);
      const e = new Date(now);
      let added = 0;
      while (added < 1) {
        e.setDate(e.getDate() + 1);
        if (e.getDay() !== 0 && e.getDay() !== 6) added++;
      }
      setStartDate(s);
      setEndDate(toYMD(e));
    } else if (preset === 'next3') {
      const s = toYMD(now);
      const e = new Date(now);
      let added = 0;
      while (added < 2) {
        e.setDate(e.getDate() + 1);
        if (e.getDay() !== 0 && e.getDay() !== 6) added++;
      }
      setStartDate(s);
      setEndDate(toYMD(e));
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setAttachmentFile({
          name: file.name,
          url: reader.result as string,
          size: file.size,
        });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate) {
      error('Please select a start date');
      return;
    }
    const finalEnd = endDate || startDate;
    if (new Date(finalEnd) < new Date(startDate)) {
      error('End date cannot be prior to start date');
      return;
    }
    if (!reason.trim()) {
      error('Please provide a reason for the leave');
      return;
    }

    try {
      setIsSubmitting(true);
      await onApply({
        leaveType: selectedType,
        startDate,
        endDate: finalEnd,
        isHalfDay,
        halfDayType: isHalfDay ? halfDayType : undefined,
        totalDays: calculatedWorkDays,
        reason: reason.trim(),
        workHandover: workHandover.trim(),
        contactDuringLeave: contactDuringLeave.trim(),
        attachments: attachmentFile ? [attachmentFile] : [],
        status: 'pending_manager',
      });
      onClose();
    } catch (err: any) {
      error(err?.response?.data?.message || err?.message || 'Failed to submit leave request');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Apply for Leave"
      description="Dynamic leave application with quota tracking & 2-tier approval"
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {/* 1. Category Selection Cards */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              1. Select Leave Category
            </label>
            <span className="text-[11px] text-slate-500 font-medium">
              Live Balance Synchronized
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {categories.map((cat) => {
              const isSelected = selectedType === cat.key;
              return (
                <button
                  type="button"
                  key={cat.key}
                  onClick={() => setSelectedType(cat.key)}
                  className={`p-3 rounded-2xl border text-left transition-all relative flex flex-col justify-between ${
                    isSelected
                      ? 'border-indigo-600 dark:border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/40 ring-2 ring-indigo-500/20 shadow-xs'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className={`p-1.5 rounded-lg ${cat.bgColor} ${cat.color}`}>
                      {cat.icon}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        cat.isPaid
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {cat.isPaid ? 'PAID' : 'UNPAID'}
                    </span>
                  </div>

                  <div>
                    <div className="font-semibold text-xs text-slate-900 dark:text-slate-100 line-clamp-1">
                      {cat.name}
                    </div>
                    <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                      {cat.key === 'unpaid' ? 'No Quota Limit' : `${cat.remaining} days remaining`}
                    </div>
                  </div>

                  {isSelected && (
                    <div className="absolute top-2 right-2 text-indigo-600 dark:text-indigo-400">
                      <Check className="w-3.5 h-3.5" />
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Dates & Presets */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wider">
              2. Dates & Schedule
            </label>
            {calculatedWorkDays > 0 && (
              <span className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/50 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
                {calculatedWorkDays} {calculatedWorkDays === 1 ? 'Working Day' : 'Working Days'}
              </span>
            )}
          </div>

          {/* Quick Presets */}
          <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-1">
            <span className="text-[11px] text-slate-400 font-medium shrink-0">Presets:</span>
            <button
              type="button"
              onClick={() => handleApplyPreset('today')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950 transition-colors shrink-0"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('tomorrow')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950 transition-colors shrink-0"
            >
              Tomorrow
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('next2')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950 transition-colors shrink-0"
            >
              Next 2 Days
            </button>
            <button
              type="button"
              onClick={() => handleApplyPreset('next3')}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-950 transition-colors shrink-0"
            >
              Next 3 Days
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                Start Date *
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (!endDate || e.target.value > endDate) {
                    setEndDate(e.target.value);
                  }
                }}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1">
                End Date *
              </label>
              <input
                type="date"
                value={endDate || startDate}
                onChange={(e) => setEndDate(e.target.value)}
                min={startDate}
                required
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          {/* Half Day Section */}
          <div className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="halfDay"
                  checked={isHalfDay}
                  onChange={(e) => setIsHalfDay(e.target.checked)}
                  className="w-4 h-4 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
                />
                <label
                  htmlFor="halfDay"
                  className="text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
                >
                  Half-Day Leave
                </label>
              </div>
              <span className="text-[11px] text-slate-500">
                {isHalfDay ? '0.5 day deduction' : 'Full working day'}
              </span>
            </div>

            {isHalfDay && (
              <div className="grid grid-cols-2 gap-2 mt-2.5 pt-2.5 border-t border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setHalfDayType('first_half')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    halfDayType === 'first_half'
                      ? 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-700'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Sun className="w-3.5 h-3.5" />
                  <span>First Half (Morning)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setHalfDayType('second_half')}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                    halfDayType === 'second_half'
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 border-indigo-300 dark:border-indigo-700'
                      : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  <Moon className="w-3.5 h-3.5" />
                  <span>Second Half (Afternoon)</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 3. Quota Depletion Forecast */}
        {activeCategory && calculatedWorkDays > 0 && (
          <div
            className={`p-3.5 rounded-2xl border ${
              isOverQuota
                ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                : 'bg-indigo-50/50 dark:bg-indigo-950/30 border-indigo-100 dark:border-indigo-900'
            }`}
          >
            <div className="flex items-center justify-between text-xs font-semibold mb-2">
              <span className={isOverQuota ? 'text-rose-700 dark:text-rose-300' : 'text-indigo-700 dark:text-indigo-300'}>
                {isOverQuota ? 'Quota Depletion Warning' : 'Quota Impact Forecast'}
              </span>
              <span className="text-slate-500 font-normal">
                Category: {activeCategory.name}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200/80 dark:border-slate-800">
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Available</div>
                <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {activeCategory.key === 'unpaid' ? '∞' : `${activeCategory.remaining}d`}
                </div>
              </div>
              <div className="border-x border-slate-200 dark:border-slate-800">
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Requesting</div>
                <div className="text-sm font-bold text-indigo-600 dark:text-indigo-400">
                  {calculatedWorkDays}d
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-500 uppercase font-semibold">Remaining After</div>
                <div
                  className={`text-sm font-bold ${
                    isOverQuota
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {activeCategory.key === 'unpaid'
                    ? '∞'
                    : `${Math.max(0, Number((activeCategory.remaining - calculatedWorkDays).toFixed(1)))}d`}
                </div>
              </div>
            </div>

            {isOverQuota && (
              <p className="text-[11px] text-rose-600 dark:text-rose-400 mt-2 font-medium">
                You have {activeCategory.remaining} days remaining in this quota. The extra{' '}
                {(calculatedWorkDays - activeCategory.remaining).toFixed(1)} day(s) will be logged as Loss of Pay (LOP) if approved.
              </p>
            )}
          </div>
        )}

        {/* 4. Reason */}
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 block mb-1.5">
            Reason for Leave *
          </label>
          <textarea
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please detail the reason or circumstances for taking leave..."
            required
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* 5. Operational Continuity (Handover & Emergency Contact) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-1.5">
              <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
              <span>Backup / Handover Colleague</span>
            </label>
            <input
              type="text"
              value={workHandover}
              onChange={(e) => setWorkHandover(e.target.value)}
              placeholder="e.g. Alex Morgan (Software Engineer)"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-1.5">
              <Phone className="w-3.5 h-3.5 text-indigo-600" />
              <span>Emergency Contact During Leave</span>
            </label>
            <input
              type="text"
              value={contactDuringLeave}
              onChange={(e) => setContactDuringLeave(e.target.value)}
              placeholder="+91 98765 43210 or emergency email"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
        </div>

        {/* 6. Document / Supporting Proof Attachment */}
        <div>
          <label className="text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-1.5 mb-1.5">
            <Paperclip className="w-3.5 h-3.5 text-indigo-600" />
            <span>Supporting Documents / Medical Slip (Optional)</span>
          </label>

          {attachmentFile ? (
            <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs">
              <div className="flex items-center gap-2 truncate">
                <FileText className="w-4 h-4 text-indigo-600 shrink-0" />
                <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                  {attachmentFile.name}
                </span>
                {attachmentFile.size && (
                  <span className="text-[10px] text-slate-400">
                    ({Math.round(attachmentFile.size / 1024)} KB)
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setAttachmentFile(null)}
                className="p-1 text-slate-400 hover:text-rose-500 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 hover:border-indigo-500 bg-slate-50/50 dark:bg-slate-900/50 cursor-pointer transition-colors text-xs text-slate-600 dark:text-slate-400">
              <Paperclip className="w-4 h-4 text-slate-400" />
              <span>Attach medical certificate, flight ticket or prescription</span>
              <input
                type="file"
                className="hidden"
                accept="image/*,application/pdf"
                onChange={handleFileUpload}
              />
            </label>
          )}
        </div>

        {/* Action Buttons */}
        <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-200 dark:border-slate-800">
          <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={isSubmitting}>
            Submit Application ({calculatedWorkDays}d)
          </Button>
        </div>
      </form>
    </Modal>
  );
};
