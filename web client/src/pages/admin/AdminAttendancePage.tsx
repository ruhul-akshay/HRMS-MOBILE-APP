import React, { useState, useEffect, useCallback } from 'react';
import { CalendarCheck2, Clock, RefreshCw, CheckCircle2, XCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { DailyAttendanceTable } from '@/components/admin/attendance/DailyAttendanceTable';
import { PunchModal } from '@/components/attendance/PunchModal';
import { adminAttendanceService, adminRegularizationService } from '@/services/admin.service';
import type { Attendance } from '@/types';
import { useToast } from '@/contexts/ToastContext';
import { useAuth } from '@/contexts/AuthContext';
import { formatDate } from '@/utils/formatters';

export const AdminAttendancePage: React.FC = () => {
  const { user, isHR, isAdmin, isSuperAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState<'logs' | 'regularizations'>('logs');
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [regularizations, setRegularizations] = useState<any[]>([]);
  const [regFilter, setRegFilter] = useState<'pending' | 'all' | 'approved' | 'rejected'>('pending');
  const [loading, setLoading] = useState(false);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [isPunchModalOpen, setIsPunchModalOpen] = useState(false);
  const { success, error: toastError } = useToast();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [attRes, regRes] = await Promise.allSettled([
        adminAttendanceService.getAll(),
        adminRegularizationService.getAll({ limit: 100 }),
      ]);

      if (attRes.status === 'fulfilled') {
        const raw = attRes.value?.data;
        const list = Array.isArray(raw) ? raw : raw?.attendance || [];
        setAttendance(Array.isArray(list) ? list : []);
      }

      if (regRes.status === 'fulfilled') {
        const list = (regRes.value as any)?.data?.regularizations || [];
        setRegularizations(Array.isArray(list) ? list : []);
      }
    } catch {
      setAttendance([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAdjustPunch = async (_att: Attendance) => {
    setIsPunchModalOpen(true);
  };

  const handleRegDecision = async (reg: any, action: 'approved' | 'rejected') => {
    try {
      setProcessingId(reg._id);
      const res = await adminRegularizationService.updateStatus(reg._id, { status: action });
      if (res?.success) {
        success(res.message || `Regularization ${action}`);
        await fetchData();
      } else {
        toastError(res?.message || 'Failed to update regularization');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || err?.message || 'Action failed');
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = regularizations.filter((r) =>
    ['pending', 'pending_manager', 'pending_hr'].includes(r.status)
  ).length;

  const filteredRegs = regularizations.filter((r) => {
    if (regFilter === 'all') return true;
    if (regFilter === 'pending') return ['pending', 'pending_manager', 'pending_hr'].includes(r.status);
    return r.status === regFilter;
  });

  const canActOnItem = (reg: any) => {
    const isStage1 = reg.status === 'pending_manager' || reg.status === 'pending';
    const isStage2 = reg.status === 'pending_hr';
    if (isStage2) return isHR || isAdmin || isSuperAdmin;
    if (isStage1) return isAdmin || isSuperAdmin || user?.role === 'manager' || !isHR;
    return false;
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
            Attendance Logs & Regularization Approvals
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Monitor daily employee check-ins and process 2-tier (Manager ➔ HR) attendance correction requests.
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

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-px">
        <button
          onClick={() => setActiveTab('logs')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 -mb-px cursor-pointer ${
            activeTab === 'logs'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <CalendarCheck2 className="w-4 h-4" />
          <span>Daily Logs</span>
        </button>

        <button
          onClick={() => setActiveTab('regularizations')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold rounded-t-xl border-b-2 -mb-px cursor-pointer ${
            activeTab === 'regularizations'
              ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 bg-indigo-50/50 dark:bg-indigo-950/20'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Regularization Approvals (Manager ➔ HR)</span>
          {pendingCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
              {pendingCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'logs' ? (
        <DailyAttendanceTable
          records={attendance}
          onAdjustPunch={handleAdjustPunch}
        />
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 space-y-4">
          <div className="flex items-center gap-2 flex-wrap">
            {(['pending', 'approved', 'rejected', 'all'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setRegFilter(f)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize cursor-pointer ${
                  regFilter === f
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>

          {filteredRegs.length === 0 ? (
            <p className="text-xs text-slate-500 py-8 text-center">No regularization requests found.</p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredRegs.map((reg) => {
                const empName = `${reg.user?.firstName || ''} ${reg.user?.lastName || ''}`.trim() || 'Employee';
                const actionable = canActOnItem(reg);
                const isStage2 = reg.status === 'pending_hr';
                return (
                  <div key={reg._id} className="py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-sm text-slate-900 dark:text-slate-100">{empName}</span>
                        {reg.user?.employeeId && (
                          <span className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold">
                            {reg.user.employeeId}
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            reg.status === 'approved'
                              ? 'bg-emerald-100 text-emerald-700'
                              : reg.status === 'rejected'
                              ? 'bg-rose-100 text-rose-700'
                              : isStage2
                              ? 'bg-blue-100 text-blue-700'
                              : 'bg-amber-100 text-amber-700'
                          }`}
                        >
                          {reg.status === 'pending_manager' || reg.status === 'pending'
                            ? 'Stage 1: Manager Pending'
                            : isStage2
                            ? 'Stage 2: HR Final Pending'
                            : reg.status.toUpperCase()}
                        </span>
                      </div>
                      <p className="text-slate-600 dark:text-slate-300">
                        Date: <span className="font-semibold">{formatDate(reg.date)}</span> •{' '}
                        Original: <span className="uppercase">{reg.originalStatus || 'missing'}</span> ({reg.originalCheckIn || '--'} - {reg.originalCheckOut || '--'}) ➔{' '}
                        Requested: <span className="font-bold text-indigo-600 uppercase">{reg.requestedStatus}</span> ({reg.requestedCheckIn || '09:30'} - {reg.requestedCheckOut || '18:30'})
                      </p>
                      <p className="text-slate-500 italic">&ldquo;{reg.reason}&rdquo;</p>
                      {reg.managerApproval?.status === 'approved' && (
                        <p className="text-emerald-700 font-semibold">
                          ✓ Manager Approved by {reg.managerApproval.approvedByName || 'Manager'}
                        </p>
                      )}
                    </div>

                    {actionable && (
                      <div className="flex items-center gap-2 shrink-0">
                        <Button
                          variant="danger"
                          size="sm"
                          disabled={processingId === reg._id}
                          onClick={() => handleRegDecision(reg, 'rejected')}
                          icon={<XCircle className="w-3.5 h-3.5" />}
                        >
                          Reject
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          disabled={processingId === reg._id}
                          onClick={() => handleRegDecision(reg, 'approved')}
                          icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                          className="bg-emerald-600 hover:bg-emerald-500 text-white"
                        >
                          {isStage2 ? 'HR Final Approve' : 'Manager Approve'}
                        </Button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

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
