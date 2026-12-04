import React from 'react';
import { Calendar, Trash2, Tag, Flag } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import type { Holiday } from '@/types';
import { formatDate } from '@/utils/formatters';

interface HolidayListProps {
  holidays: Holiday[];
  onDeleteHoliday?: (id: string) => void;
  className?: string;
}

export const HolidayList: React.FC<HolidayListProps> = ({
  holidays,
  onDeleteHoliday,
  className = '',
}) => {
  const getTypeBadge = (type?: string) => {
    switch (type) {
      case 'national':
        return <Badge variant="success" size="sm">NATIONAL GAZETTE</Badge>;
      case 'optional':
        return <Badge variant="warning" size="sm">RESTRICTED / OPTIONAL</Badge>;
      default:
        return <Badge variant="indigo" size="sm">COMPANY HOLIDAY</Badge>;
    }
  };

  const sortedHolidays = [...holidays].sort(
    (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
  );

  return (
    <div className={`space-y-4 ${className}`}>
      {sortedHolidays.length === 0 ? (
        <div className="p-8 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-slate-400 text-xs">
          No holidays listed for this calendar period.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sortedHolidays.map((h) => {
            const dateObj = new Date(h.date);
            const dayName = isNaN(dateObj.getTime())
              ? 'Holiday'
              : dateObj.toLocaleDateString('en-US', { weekday: 'long' });

            return (
              <div
                key={h.id || Math.random().toString()}
                className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 border border-amber-200/60 dark:border-amber-800/40 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] uppercase font-bold leading-none">
                          {isNaN(dateObj.getTime())
                            ? 'DAY'
                            : dateObj.toLocaleDateString('en-US', { month: 'short' })}
                        </span>
                        <span className="text-sm font-extrabold leading-tight">
                          {isNaN(dateObj.getTime()) ? '01' : dateObj.getDate()}
                        </span>
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                          {h.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 font-medium">
                          {dayName} • {formatDate(h.date)}
                        </p>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 line-clamp-2">
                    {h.description || 'Statutory company non-working day.'}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {getTypeBadge(h.type)}

                  {onDeleteHoliday && (
                    <button
                      onClick={() => {
                        if (confirm(`Remove holiday "${h.name}"?`)) {
                          onDeleteHoliday(h.id);
                        }
                      }}
                      className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                      title="Delete Holiday"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
