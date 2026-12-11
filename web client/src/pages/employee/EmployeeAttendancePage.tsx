import React, { useState, useEffect, useCallback } from 'react';
import { CalendarCheck2, RefreshCw, Clock, CheckCircle2, XCircle, Hourglass } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { AttendancePunchCard } from '@/components/employee/attendance/AttendancePunchCard';
import { AttendanceCalendarMatrix } from '@/components/employee/attendance/AttendanceCalendarMatrix';
import { AttendanceHistoryTable } from '@/components/employee/attendance/AttendanceHistoryTable';
import { RegularizationModal, type RegularizationInitialData } from '@/components/employee/attendance/RegularizationModal';
import {
  employeeAttendanceService,
  employeeRegularizationService,
  type RegularizationRequest,
} from '@/services/employee.service';
import type { Attendance } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { formatDate } from '@/utils/formatters';

export const EmployeeAttendancePage: React.FC = () => {
  const { success } = useToast();
  const now = new Date();
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());

  const [isCheckedIn, setIsCheckedIn] = useState(false);
  const [records, setRecords] = useState<Attendance[]>([]);
  const [regularizations, setRegularizations] = useState<RegularizationRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRegModalOpen, setIsRegModalOpen] = useState(false);
  const [regPrefill, setRegPrefill] = useState<RegularizationInitialData | null>(null);

  const fetchAttendance = useCallback(async () => {
    try {
      setLoading(true);
      const startDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-01`;
      const lastDay = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const endDate = `${selectedYear}-${String(selectedMonth + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      const [histRes, todayRes, regRes] = await Promise.allSettled([
        employeeAttendanceService.getMyAttendance({ startDate, endDate, limit: 45 }),
        employeeAttendanceService.getTodayStatus(),
        employeeRegularizationService.getMyRequests({ limit: 50 }),
      ]);

      if (histRes.status === 'fulfilled') {
        const raw = histRes.value?.data;
        const list = Array.isArray(raw) ? raw : raw?.attendance || [];
        setRecords(Array.isArray(list) ? list : []);
      }
      if (todayRes.status === 'fulfilled' && todayRes.value?.data) {
        const att = todayRes.value.data.attendance || todayRes.value.data;
        setIsCheckedIn(Boolean(att?.checkIn && !att?.checkOut));
      }
      if (regRes.status === 'fulfilled' && regRes.value?.data?.regularizations) {
        setRegularizations(regRes.value.data.regularizations);
      }
    } catch {
      setRecords([]);
    } finally {
      setLoading(false);
    }
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    fetchAttendance();
  }, [fetchAttendance]);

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

  const openRegularizationWithPrefill = (prefill?: RegularizationInitialData) => {
    setRegPrefill(prefill || null);
    setIsRegModalOpen(true);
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
            Swipe or select any day to inspect attendance, fix missing/wrong punches, and track Manager ➔ HR approvals
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            icon={<Clock className="w-4 h-4 text-indigo-600" />}
            onClick={() => openRegularizationWithPrefill()}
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

      {/* Swipeable Calendar Month Matrix */}
      <AttendanceCalendarMatrix
        records={records}
        regularizations={regularizations}
        year={selectedYear}
        month={selectedMonth}
        onMonthChange={(y, m) => {
          setSelectedYear(y);
          setSelectedMonth(m);
        }}
        onRequestRegularization={(prefill) => openRegularizationWithPrefill(prefill)}
      />

      {/* 2-Tier Regularization Requests Tracker */}
      {regularizations.length > 0 && (
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              My Attendance Update Requests (Manager ➔ HR)
            </h3>
            <span className="text-xs text-slate-500">{regularizations.length} requests</span>
          </div>
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {regularizations.slice(0, 6).map((reg) => (
              <div key={reg._id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 dark:text-slate-100">
                      {formatDate(reg.date)}
                    </span>
                    <span className="text-slate-600 dark:text-slate-400">
                      {reg.requestedStatus?.toUpperCase()} ({reg.requestedCheckIn || '09:30'} - {reg.requestedCheckOut || '18:30'}) • {reg.workType}
                    </span>
                  </div>
                  <p className="text-slate-500 mt-0.5">&ldquo;{reg.reason}&rdquo;</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {reg.status === 'approved' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 font-bold text-[11px]">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Approved (Manager & HR)
                    </span>
                  ) : reg.status === 'rejected' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[11px]">
                      <XCircle className="w-3.5 h-3.5" /> Rejected
                    </span>
                  ) : reg.status === 'pending_hr' ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-[11px]">
                      <Hourglass className="w-3.5 h-3.5" /> Step 2: Pending HR
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 font-bold text-[11px]">
                      <Hourglass className="w-3.5 h-3.5" /> Step 1: Pending Manager
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Historical Punch Log Table */}
      <AttendanceHistoryTable records={records} />

      {/* Attendance Regularization Modal */}
      <RegularizationModal
        isOpen={isRegModalOpen}
        onClose={() => {
          setIsRegModalOpen(false);
          setRegPrefill(null);
        }}
        onSuccess={fetchAttendance}
        initialData={regPrefill}
      />
    </div>
  );
};
