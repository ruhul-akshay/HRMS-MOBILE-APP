import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, CheckCircle2, Clock, MapPin } from 'lucide-react';
import { Badge } from '@/components/common/Badge';

interface CalendarDayRecord {
  day: number;
  status: 'present' | 'half_day' | 'absent' | 'leave' | 'weekend';
  checkIn?: string;
  checkOut?: string;
  hours?: number;
  workMode?: string;
}

interface AttendanceCalendarMatrixProps {
  className?: string;
}

export const AttendanceCalendarMatrix: React.FC<AttendanceCalendarMatrixProps> = ({ className = '' }) => {
  const [selectedDay, setSelectedDay] = useState<number>(20);
  const [currentMonth, setCurrentMonth] = useState('October 2026');

  // Days matrix for current month (31 days)
  const days: CalendarDayRecord[] = Array.from({ length: 31 }, (_, i) => {
    const day = i + 1;
    // Determine weekday: Oct 1 2026 is Thursday
    const dayOfWeek = (day + 3) % 7; // 0=Sun, 6=Sat
    if (dayOfWeek === 0 || dayOfWeek === 6) {
      return { day, status: 'weekend' };
    }
    if (day === 12) {
      return { day, status: 'half_day', checkIn: '09:30 AM', checkOut: '02:00 PM', hours: 4.5, workMode: 'office' };
    }
    if (day === 18) {
      return { day, status: 'leave', workMode: 'casual' };
    }
    if (day > 20) {
      return { day, status: dayOfWeek === 0 || dayOfWeek === 6 ? 'weekend' : 'present' };
    }
    return {
      day,
      status: 'present',
      checkIn: '09:15 AM',
      checkOut: '06:30 PM',
      hours: 9.25,
      workMode: day % 3 === 0 ? 'wfh' : 'office',
    };
  });

  const selectedRecord = days.find((d) => d.day === selectedDay);

  const getDayColor = (status: CalendarDayRecord['status'], isSelected: boolean) => {
    if (isSelected) return 'ring-2 ring-indigo-600 font-bold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-200';
    switch (status) {
      case 'present':
        return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300 hover:bg-emerald-100';
      case 'half_day':
        return 'bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300 hover:bg-amber-100';
      case 'leave':
        return 'bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300 hover:bg-blue-100';
      case 'absent':
        return 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 hover:bg-rose-100';
      case 'weekend':
        return 'bg-slate-100 text-slate-400 dark:bg-slate-800/50 dark:text-slate-500';
      default:
        return 'text-slate-600 dark:text-slate-300';
    }
  };

  return (
    <div className={`p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs ${className}`}>
      {/* Month Navigator Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-indigo-600" />
          <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{currentMonth}</h3>
        </div>

        <div className="flex items-center gap-1.5">
          <button className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500">
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500">
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Legend Pills */}
      <div className="flex items-center gap-3 text-xs flex-wrap mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
        <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> Present (18)
        </span>
        <span className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> Half Day (1)
        </span>
        <span className="flex items-center gap-1.5 text-blue-700 dark:text-blue-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Approved Leave (1)
        </span>
        <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400 font-medium">
          <span className="w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-700" /> Weekend (8)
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
        {/* Empty slots for Thu start (4 slots) */}
        <div className="p-2" />
        <div className="p-2" />
        <div className="p-2" />
        <div className="p-2" />

        {days.map((d) => {
          const isSelected = d.day === selectedDay;
          return (
            <button
              key={d.day}
              onClick={() => setSelectedDay(d.day)}
              className={`p-2.5 rounded-xl text-center transition-all cursor-pointer flex flex-col items-center justify-center min-h-[48px] ${getDayColor(
                d.status,
                isSelected
              )}`}
            >
              <span className="text-xs font-semibold">{d.day}</span>
              {d.status === 'present' && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mt-1" />}
              {d.status === 'half_day' && <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mt-1" />}
              {d.status === 'leave' && <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1" />}
            </button>
          );
        })}
      </div>

      {/* Selected Day Punch Detail Box */}
      {selectedRecord && (
        <div className="mt-6 p-4 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 dark:text-slate-100">
                October {selectedRecord.day}, 2026
              </span>
              <Badge variant={selectedRecord.status === 'present' ? 'success' : selectedRecord.status === 'half_day' ? 'warning' : 'neutral'} size="sm">
                {selectedRecord.status.toUpperCase()}
              </Badge>
            </div>
            <p className="text-slate-500 mt-1">
              Mode: <span className="font-semibold text-slate-800 dark:text-slate-200 uppercase">{selectedRecord.workMode || 'Office'}</span> • Biometric Verification: GPS Matched (18m)
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-mono">
            {selectedRecord.checkIn && (
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">In</span>
                <span className="font-semibold text-emerald-600">{selectedRecord.checkIn}</span>
              </div>
            )}
            {selectedRecord.checkOut && (
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Out</span>
                <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedRecord.checkOut}</span>
              </div>
            )}
            {selectedRecord.hours && (
              <div>
                <span className="text-slate-400 block text-[10px] uppercase font-sans">Duration</span>
                <span className="font-bold text-indigo-600 dark:text-indigo-400">{selectedRecord.hours} hrs</span>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
