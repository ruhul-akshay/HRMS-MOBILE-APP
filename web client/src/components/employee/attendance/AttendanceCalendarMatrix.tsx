import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  ArrowLeftRight,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import type { Attendance } from '@/types';
import type { RegularizationRequest } from '@/services/employee.service';
import type { RegularizationInitialData } from './RegularizationModal';

interface AttendanceCalendarMatrixProps {
  className?: string;
  records?: Attendance[];
  regularizations?: RegularizationRequest[];
  year?: number;
  month?: number; // 0-indexed (0..11)
  onMonthChange?: (year: number, month: number) => void;
  onRequestRegularization?: (prefill: RegularizationInitialData) => void;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

function toDateKey(dateInput: string | Date): string {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function formatTime12(val?: string): string {
  if (!val) return '--:--';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '--:--';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
}

function formatTime24(val?: string): string {
  if (!val) return '';
  const d = new Date(val);
  if (Number.isNaN(d.getTime())) return '';
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export const AttendanceCalendarMatrix: React.FC<AttendanceCalendarMatrixProps> = ({
  className = '',
  records = [],
  regularizations = [],
  year: controlledYear,
  month: controlledMonth,
  onMonthChange,
  onRequestRegularization,
}) => {
  const now = new Date();
  const [internalYear, setInternalYear] = useState(now.getFullYear());
  const [internalMonth, setInternalMonth] = useState(now.getMonth());
  const year = controlledYear ?? internalYear;
  const month = controlledMonth ?? internalMonth;

  const daysInMonth = useMemo(() => new Date(year, month + 1, 0).getDate(), [year, month]);
  const [selectedDay, setSelectedDay] = useState<number>(
    year === now.getFullYear() && month === now.getMonth() ? now.getDate() : 1
  );

  // Swipe gesture tracking (touch & pointer)
  const swipeStartX = useRef<number | null>(null);

  const handleSetMonth = (newYear: number, newMonth: number) => {
    let targetYear = newYear;
    let targetMonth = newMonth;
    if (targetMonth < 0) {
      targetYear -= 1;
      targetMonth = 11;
    } else if (targetMonth > 11) {
      targetYear += 1;
      targetMonth = 0;
    }
    if (onMonthChange) {
      onMonthChange(targetYear, targetMonth);
    } else {
      setInternalYear(targetYear);
      setInternalMonth(targetMonth);
    }
    setSelectedDay(
      targetYear === now.getFullYear() && targetMonth === now.getMonth() ? now.getDate() : 1
    );
  };

  const todayKey = `${now.getFullYear()}-${pad2(now.getMonth() + 1)}-${pad2(now.getDate())}`;

  const recordsByDate = useMemo(() => {
    const map: Record<string, Attendance> = {};
    for (const r of records) {
      if (r?.date) {
        // Use UTC slice if ISO date string YYYY-MM-DD...
        const raw = String(r.date);
        const key = /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : toDateKey(raw);
        if (key) map[key] = r;
      }
    }
    return map;
  }, [records]);

  const regsByDate = useMemo(() => {
    const map: Record<string, RegularizationRequest> = {};
    for (const reg of regularizations) {
      if (reg?.date) {
        const raw = String(reg.date);
        const key = /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : toDateKey(raw);
        if (key && !map[key]) map[key] = reg;
      }
    }
    return map;
  }, [regularizations]);

  const firstDayOffset = useMemo(() => new Date(year, month, 1).getDay(), [year, month]);

  const days = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      const dateObj = new Date(year, month, day);
      const dateKey = `${year}-${pad2(month + 1)}-${pad2(day)}`;
      const dow = dateObj.getDay();
      const isWeekend = dow === 0 || dow === 6;
      const isFuture = dateKey > todayKey;
      const rec = recordsByDate[dateKey] || null;
      const reg = regsByDate[dateKey] || null;

      let status: 'present' | 'wfh' | 'half_day' | 'late' | 'absent' | 'leave' | 'weekend' | 'missing' | 'upcoming' = 'missing';
      if (rec) {
        if (rec.status === 'on_leave') status = 'leave';
        else if (rec.status === 'wfh' || rec.status === 'work_from_home') status = 'wfh';
        else if (rec.status === 'half_day') status = 'half_day';
        else if (rec.status === 'late') status = 'late';
        else if (rec.status === 'absent') status = 'absent';
        else status = 'present';
      } else if (isFuture) {
        status = 'upcoming';
      } else if (isWeekend) {
        status = 'weekend';
      }

      return { day, dateKey, isWeekend, isFuture, status, rec, reg };
    });
  }, [daysInMonth, year, month, recordsByDate, regsByDate, todayKey]);

  const summary = useMemo(() => {
    let present = 0;
    let halfOrLate = 0;
    let leave = 0;
    let missingOrAbsent = 0;
    for (const d of days) {
      if (d.status === 'present' || d.status === 'wfh') present++;
      else if (d.status === 'half_day' || d.status === 'late') halfOrLate++;
      else if (d.status === 'leave') leave++;
      else if (d.status === 'absent' || d.status === 'missing') missingOrAbsent++;
    }
    return { present, halfOrLate, leave, missingOrAbsent };
  }, [days]);

  const clampedSelectedDay = Math.max(1, Math.min(selectedDay, daysInMonth));
  const selectedEntry = days[clampedSelectedDay - 1];

  const stepDay = (delta: number) => {
    const next = clampedSelectedDay + delta;
    if (next >= 1 && next <= daysInMonth) {
      setSelectedDay(next);
    }
  };

  const handleTouchStart = (clientX: number) => {
    swipeStartX.current = clientX;
  };

  const handleTouchEnd = (clientX: number) => {
    if (swipeStartX.current === null) return;
    const diff = clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(diff) > 40) {
      // Swipe left -> next day; swipe right -> previous day
      stepDay(diff < 0 ? 1 : -1);
    }
  };

  const getDayColor = (status: string, isSelected: boolean) => {
    if (isSelected) {
      return 'ring-2 ring-indigo-600 font-bold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-200';
    }
    switch (status) {
      case 'present':
      case 'wfh':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100';
      case 'half_day':
      case 'late':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-amber-100';
      case 'leave':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 hover:bg-blue-100';
      case 'absent':
      case 'missing':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-100';
      case 'weekend':
      case 'upcoming':
        return 'bg-slate-100 text-slate-400 dark:bg-slate-800/50 dark:text-slate-500';
      default:
        return 'text-slate-600 dark:text-slate-300';
    }
  };

  const isPendingReg =
    selectedEntry?.reg &&
    ['pending', 'pending_manager', 'pending_hr'].includes(selectedEntry.reg.status);

  const needsCorrection =
    selectedEntry &&
    !selectedEntry.isFuture &&
    !selectedEntry.isWeekend &&
    (!selectedEntry.rec ||
      !selectedEntry.rec.checkIn ||
      !selectedEntry.rec.checkOut ||
      selectedEntry.status === 'absent' ||
      selectedEntry.status === 'missing' ||
      selectedEntry.status === 'half_day' ||
      selectedEntry.status === 'late');

  const handleOpenUpdate = () => {
    if (!selectedEntry || !onRequestRegularization) return;
    const rec = selectedEntry.rec;
    const currentSummary = rec
      ? `${rec.status?.toUpperCase()} • In: ${formatTime12(rec.checkIn)} • Out: ${formatTime12(rec.checkOut)}`
      : 'Missing / No punch recorded';

    onRequestRegularization({
      date: selectedEntry.dateKey,
      checkIn: formatTime24(rec?.checkIn) || '09:30',
      checkOut: formatTime24(rec?.checkOut) || '18:30',
      status:
        rec?.status === 'half_day' || rec?.status === 'wfh' || rec?.status === 'late'
          ? rec.status
          : 'present',
      workType: rec?.workMode === 'wfh' || rec?.workMode === 'client_visit' ? rec.workMode : 'office',
      currentSummary,
    });
  };

  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      {/* Month Navigator Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {MONTH_NAMES[month]} {year}
          </h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => handleSetMonth(year, month - 1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            title="Previous Month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleSetMonth(year, month + 1)}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500 cursor-pointer"
            title="Next Month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend Pills */}
      <div className="flex items-center gap-3 text-xs flex-wrap mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
        <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Present/WFH ({summary.present})
        </span>
        <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Half/Late ({summary.halfOrLate})
        </span>
        <span className="flex items-center gap-1.5 text-rose-700 dark:text-rose-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" /> Missing/Absent ({summary.missingOrAbsent})
        </span>
        <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Leave ({summary.leave})
        </span>
      </div>

      {/* Weekday Labels */}
      <div className="grid grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">
        <span>Sun</span>
        <span>Mon</span>
        <span>Tue</span>
        <span>Wed</span>
        <span>Thu</span>
        <span>Fri</span>
        <span>Sat</span>
      </div>

      {/* Calendar Matrix Grid */}
      <div className="grid grid-cols-7 gap-2">
        {Array.from({ length: firstDayOffset }).map((_, idx) => (
          <div key={`empty-${idx}`} className="p-2" />
        ))}

        {days.map((d) => {
          const isSelected = d.day === clampedSelectedDay;
          const hasPending = d.reg && ['pending', 'pending_manager', 'pending_hr'].includes(d.reg.status);
          return (
            <button
              key={d.day}
              type="button"
              onClick={() => setSelectedDay(d.day)}
              className={`p-2.5 rounded-xl text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[48px] relative ${getDayColor(
                d.status,
                isSelected
              )}`}
            >
              <span className="text-xs font-semibold">{d.day}</span>
              <div className="flex items-center gap-1 mt-1">
                {(d.status === 'present' || d.status === 'wfh') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                )}
                {(d.status === 'half_day' || d.status === 'late') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                )}
                {d.status === 'leave' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />}
                {(d.status === 'absent' || d.status === 'missing') && (
                  <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                )}
                {hasPending && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" title="Approval Pending" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Swipeable Selected Day Detail & Update Box */}
      {selectedEntry && (
        <div
          onTouchStart={(e) => handleTouchStart(e.touches[0].clientX)}
          onTouchEnd={(e) => handleTouchEnd(e.changedTouches[0].clientX)}
          onMouseDown={(e) => handleTouchStart(e.clientX)}
          onMouseUp={(e) => handleTouchEnd(e.clientX)}
          className="mt-6 p-4 rounded-2xl bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 space-y-3 select-none"
        >
          {/* Swipe Navigation Bar */}
          <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-700/70 pb-2.5">
            <div className="flex items-center gap-2 text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swipe or step between days ({clampedSelectedDay}/{daysInMonth})</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={clampedSelectedDay <= 1}
                onClick={() => stepDay(-1)}
                className="p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                title="Previous Day"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                disabled={clampedSelectedDay >= daysInMonth}
                onClick={() => stepDay(1)}
                className="p-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 disabled:opacity-40 cursor-pointer"
                title="Next Day"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-sm text-slate-900 dark:text-slate-100">
                  {new Date(year, month, selectedEntry.day).toLocaleDateString(undefined, {
                    weekday: 'short',
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
                <Badge
                  variant={
                    selectedEntry.status === 'present' || selectedEntry.status === 'wfh'
                      ? 'success'
                      : selectedEntry.status === 'half_day' || selectedEntry.status === 'late'
                      ? 'warning'
                      : selectedEntry.status === 'absent' || selectedEntry.status === 'missing'
                      ? 'danger'
                      : 'neutral'
                  }
                  size="sm"
                >
                  {selectedEntry.status === 'missing'
                    ? 'MISSING / NOT MARKED'
                    : selectedEntry.status.toUpperCase()}
                </Badge>
                {selectedEntry.rec?.isRegularized && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    <CheckCircle2 className="w-3 h-3" /> Regularized
                  </span>
                )}
              </div>
              <p className="text-slate-500 mt-1">
                {selectedEntry.rec
                  ? `Mode: ${(selectedEntry.rec.workMode || 'Office').toUpperCase()}`
                  : selectedEntry.isWeekend
                  ? 'Scheduled weekly off'
                  : selectedEntry.isFuture
                  ? 'Upcoming workday'
                  : 'No check-in or check-out punch found for this date'}
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs font-mono">
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">In</span>
                <span className="font-semibold text-emerald-600">{formatTime12(selectedEntry.rec?.checkIn)}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Out</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {formatTime12(selectedEntry.rec?.checkOut)}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Duration</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {selectedEntry.rec?.workHours ? `${Number(selectedEntry.rec.workHours).toFixed(1)} hrs` : '--'}
                </span>
              </div>
            </div>
          </div>

          {/* Existing 2-Tier Regularization Status */}
          {selectedEntry.reg && (
            <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-indigo-100 dark:border-indigo-900/50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <span className="font-bold text-slate-800 dark:text-slate-200">
                  Regularization: {selectedEntry.reg.requestedStatus?.toUpperCase()} ({selectedEntry.reg.requestedCheckIn || '09:30'} - {selectedEntry.reg.requestedCheckOut || '18:30'})
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  &ldquo;{selectedEntry.reg.reason}&rdquo;
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="px-2 py-1 rounded-lg text-[10px] font-bold bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {selectedEntry.reg.status === 'pending_manager' || selectedEntry.reg.status === 'pending'
                    ? 'Step 1: Pending Manager'
                    : selectedEntry.reg.status === 'pending_hr'
                    ? 'Step 2: Manager Approved ➔ Pending HR'
                    : selectedEntry.reg.status === 'approved'
                    ? '✓ Approved by Manager & HR'
                    : '✕ Rejected'}
                </span>
              </div>
            </div>
          )}

          {/* Action button to update / regularize selected day */}
          {!selectedEntry.isFuture && onRequestRegularization && (
            <div className="flex items-center justify-between gap-3 pt-1">
              {needsCorrection && !isPendingReg ? (
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-400">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  Missing or incomplete attendance detected for this day
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-[11px] text-slate-500">
                  <Clock className="w-3.5 h-3.5" />
                  Changes go to Reporting Manager ➔ HR for approval
                </span>
              )}

              <button
                type="button"
                disabled={Boolean(isPendingReg)}
                onClick={handleOpenUpdate}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  needsCorrection
                    ? 'bg-amber-600 hover:bg-amber-500 text-white'
                    : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                }`}
              >
                <Edit3 className="w-3.5 h-3.5" />
                {isPendingReg
                  ? 'Approval In Progress'
                  : !selectedEntry.rec
                  ? 'Fix Missing Attendance'
                  : 'Change / Update Day'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
