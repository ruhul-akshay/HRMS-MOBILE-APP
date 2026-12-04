import React, { useState, useEffect } from 'react';
import { CalendarCheck2, Clock, Plus, RefreshCw, MapPin } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DailyAttendanceTable } from '@/components/admin/attendance/DailyAttendanceTable';
import { PunchModal } from '@/components/attendance/PunchModal';
import { adminAttendanceService } from '@/services/admin.service';
import type { Attendance } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const AdminAttendancePage: React.FC = () => {
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [isPunchModalOpen, setIsPunchModalOpen] = useState(false);
  const { success } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const res = await adminAttendanceService.getAll();
      if (res?.data && Array.isArray(res.data)) {
        setAttendance(res.data);
      }
    } catch {
      setAttendance([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdjustPunch = async (att: Attendance) => {
    setIsPunchModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-1">
            <CalendarCheck2 className="w-3.5 h-3.5" />
            <span>Real-Time Workforce Attendance</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Attendance Logs & Clock Records
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor daily employee check-ins, biometric verifications, geofence distances, and punch hours.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsPunchModalOpen(true)}
            icon={<Clock className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            Manual Punch Clock
          </Button>
        </div>
      </div>

      {/* Attendance Table */}
      <DailyAttendanceTable
        records={attendance}
        onAdjustPunch={handleAdjustPunch}
      />

      {/* Punch Modal */}
      <PunchModal
        isOpen={isPunchModalOpen}
        onClose={() => setIsPunchModalOpen(false)}
        isCheckedIn={false}
        onPunchToggle={(_newStatus) => {
          success('Manual attendance punch recorded successfully.');
          setIsPunchModalOpen(false);
          fetchData();
        }}
      />
    </div>
  );
};
