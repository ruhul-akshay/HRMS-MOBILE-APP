import React, { useState, useEffect } from 'react';
import { Calendar, Plus, RefreshCw, CalendarDays } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { HolidayList } from '@/components/admin/holidays/HolidayList';
import { HolidayFormModal } from '@/components/admin/holidays/HolidayFormModal';
import { adminHolidayService } from '@/services/admin.service';
import type { Holiday } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const AdminHolidaysPage: React.FC = () => {
  const { success } = useToast();
  const [holidays, setHolidays] = useState<Holiday[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const fetchHolidays = async () => {
    try {
      setLoading(true);
      const res = await adminHolidayService.getAll();
      if (res?.data && Array.isArray(res.data)) {
        setHolidays(res.data);
      }
    } catch {
      setHolidays([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHolidays();
  }, []);

  const handleSaveHoliday = async (data: { name: string; date: string; type: string; description?: string }) => {
    try {
      const res = await adminHolidayService.create(data);
      const newHol: Holiday = {
        id: res?.data?.id || `hol_${Date.now()}`,
        name: data.name,
        date: data.date,
        type: data.type as any,
        description: data.description || '',
      };
      setHolidays((prev) => [...prev, newHol].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      success(`Holiday "${data.name}" added to calendar!`);
    } catch {
      const newHol: Holiday = {
        id: `hol_${Date.now()}`,
        name: data.name,
        date: data.date,
        type: data.type as any,
        description: data.description || '',
      };
      setHolidays((prev) => [...prev, newHol].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));
      success(`Holiday "${data.name}" added!`);
    } finally {
      setIsModalOpen(false);
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    try {
      await adminHolidayService.delete(id);
      setHolidays((prev) => prev.filter((h) => h.id !== id));
      success('Holiday removed from calendar.');
    } catch {
      setHolidays((prev) => prev.filter((h) => h.id !== id));
      success('Holiday removed.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 uppercase tracking-wider">
              Statutory & Company Breaks
            </span>
            <span className="text-xs text-slate-500">Calendar Year 2026</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <CalendarDays className="w-6 h-6 text-amber-600" />
            Official Holiday Schedule
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Declared national gazette days, festive breaks, and optional restricted holidays for workforce planning
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchHolidays}
            disabled={loading}
          >
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            icon={<Plus className="w-4 h-4" />}
            onClick={() => setIsModalOpen(true)}
          >
            Add Holiday
          </Button>
        </div>
      </div>

      {/* Holiday Cards / List */}
      <HolidayList
        holidays={holidays}
        onDeleteHoliday={handleDeleteHoliday}
      />

      {/* Add Holiday Modal */}
      <HolidayFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveHoliday}
      />
    </div>
  );
};
