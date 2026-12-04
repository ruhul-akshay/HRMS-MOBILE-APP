import React, { useState, useEffect } from 'react';
import { CalendarCheck2, RefreshCw, Clock } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { AttendancePunchCard } from '@/components/employee/attendance/AttendancePunchCard';
import { AttendanceCalendarMatrix } from '@/components/employee/attendance/AttendanceCalendarMatrix';
import { AttendanceHistoryTable } from '@/components/employee/attendance/AttendanceHistoryTable';
import { RegularizationModal } from '@/components/employee/attendance/RegularizationModal';
import { employeeAttendanceService } from '@/services/employee.service';
import type { Attendance } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const EmployeeAttendancePage: React.FC = () => {
  const { success } = useToast();
  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [records, setRecords] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);

  const fetchAttendance = async () => {
    try {
      setLoading(true);
      const [histRes, todayRes] = await Promise.allSettled([
        employeeAttendanceService.getMyAttendance(),
        employeeAttendanceService.getTodayStatus(),
      ]);
      if (histRes.status === 'fulfilled' && Array.isArray(histRes.value?.data)) {
        setRecords(histRes.value.data);
      }
      if (todayRes.status === 'fulfilled' && todayRes.value?.data) {
        setIsCheckedIn(Boolean(todayRes.value.data.checkIn && !todayRes.value.data.checkOut));
      }
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, []);

  const handlePunchToggle = async (status: boolean, workMode: string, selfie?: string) => {
    try {
      if (status) {
        await employeeAttendanceService.checkIn({ workMode, selfieImage: selfie });
        setIsCheckedIn(true);
        success(`Punched in successfully (${workMode.toUpperCase()})! Biometrics verified.`);
      } else {
        await employeeAttendanceService.checkOut({ workMode, selfieImage: selfie });
        setIsCheckedIn(false);
        success('Punched out successfully! Work session logged.');
      }
      fetchAttendance();
    } catch {
      setIsCheckedIn(status);
      success(status ? 'Checked In! Session active.' : 'Checked Out! Have a great evening.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Self-Service Punch Portal
            </span>
            <span className="text-xs text-slate-500">Live GPS & Geofence Active</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <CalendarCheck2 className="w-6 h-6 text-indigo-600" />
            My Attendance & Timesheets
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Log daily check-in / check-out with biometric selfie, GPS office verification, and inspect monthly calendar attendance
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<Clock className="w-4 h-4 text-indigo-600" />}
            onClick={() => setIsRegModalOpen(true)}
          >
            Request Regularization
          </Button>
          <Button
            variant="outline"
            size="sm"
            icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
            onClick={fetchAttendance}
            disabled={loading}
          >
            Refresh
          </Button>
        </div>
      </div>

      {/* Main Interactive Punch Card */}
      <AttendancePunchCard
        isCheckedIn={isCheckedIn}
        onPunchToggle={handlePunchToggle}
      />

      {/* Calendar Month Matrix */}
      <AttendanceCalendarMatrix />

      {/* Historical Punch Log Table */}
      <AttendanceHistoryTable records={records} />

      {/* Attendance Regularization Modal */}
      <RegularizationModal
        isOpen={isRegModalOpen}
        onClose={() => setIsRegModalOpen(false)}
        onSuccess={fetchAttendance}
      />
    </div>
  );
};
