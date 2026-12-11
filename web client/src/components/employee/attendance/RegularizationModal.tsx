import React, { useState, useEffect } from 'react';
import { X, Clock, Calendar, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { employeeRegularizationService } from '@/services/employee.service';
import { useToast } from '@/contexts/ToastContext';

export interface RegularizationInitialData {
  date?: string;
  checkIn?: string;
  checkOut?: string;
  status?: string;
  workType?: string;
  currentSummary?: string;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: RegularizationInitialData | null;
}

export const RegularizationModal: React.FC<Props> = ({ isOpen, onClose, onSuccess, initialData }) => {
  const { success, error: toastError } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [requestedCheckIn, setRequestedCheckIn] = useState('09:30');
  const [requestedCheckOut, setRequestedCheckOut] = useState('18:30');
  const [requestedStatus, setRequestedStatus] = useState<'present' | 'half_day' | 'wfh' | 'late'>('present');
  const [workType, setWorkType] = useState<'office' | 'wfh' | 'remote' | 'client_visit' | 'on_duty'>('office');
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setDate(initialData?.date || new Date().toISOString().split('T')[0]);
    setRequestedCheckIn(initialData?.checkIn || '09:30');
    setRequestedCheckOut(initialData?.checkOut || '18:30');
    const validStatuses = ['present', 'half_day', 'wfh', 'late'];
    setRequestedStatus(
      (initialData?.status && validStatuses.includes(initialData.status)
        ? initialData.status
        : 'present') as any
    );
    const validWorkTypes = ['office', 'wfh', 'remote', 'client_visit', 'on_duty'];
    setWorkType(
      (initialData?.workType && validWorkTypes.includes(initialData.workType)
        ? initialData.workType
        : 'office') as any
    );
    setReason('');
  }, [isOpen, initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!date || !reason.trim()) {
      toastError('Please provide both the date and reason for regularization');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await employeeRegularizationService.submit({
        date,
        requestedCheckIn,
        requestedCheckOut,
        requestedStatus,
        workType,
        reason: reason.trim(),
      });

      if (res?.success) {
        success('Attendance update sent to Reporting Manager (Step 1) and then HR (Step 2)!');
        setReason('');
        onSuccess();
        onClose();
      } else {
        toastError(res?.message || 'Failed to submit regularization request');
      }
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        (err instanceof Error ? err.message : 'Error submitting regularization');
      toastError(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 rounded-xl">
              <Clock className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div>
              <h2 className="font-semibold text-slate-900 dark:text-slate-100">
                Update / Regularize Attendance
              </h2>
              <p className="text-xs text-slate-500">Correct missing punch or wrong timings</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {initialData?.currentSummary && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-xs">
              <span className="text-[10px] font-bold uppercase text-slate-400 block">
                Current Recorded Attendance
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {initialData.currentSummary}
              </span>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Date to Regularize <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="date"
                value={date}
                max={new Date().toISOString().split('T')[0]}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Check-In Time
              </label>
              <input
                type="time"
                value={requestedCheckIn}
                onChange={(e) => setRequestedCheckIn(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Check-Out Time
              </label>
              <input
                type="time"
                value={requestedCheckOut}
                onChange={(e) => setRequestedCheckOut(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Requested Status
              </label>
              <select
                value={requestedStatus}
                onChange={(e) => setRequestedStatus(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="present">Present (Full Day)</option>
                <option value="half_day">Half Day</option>
                <option value="wfh">Work From Home</option>
                <option value="late">Late Arrival</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Work Mode
              </label>
              <select
                value={workType}
                onChange={(e) => setWorkType(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              >
                <option value="office">Office</option>
                <option value="wfh">WFH</option>
                <option value="remote">Remote</option>
                <option value="client_visit">Client Visit</option>
                <option value="on_duty">On Duty</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Reason for Adjustment <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Missed punch due to biometric machine offline / external client meeting"
              required
              className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 resize-none"
            />
          </div>

          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl text-[11px] text-amber-700 dark:text-amber-300 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
            <span>
              Regularizations require 2-tier approval (Reporting Manager ➔ HR). Once approved, the attendance record is updated automatically.
            </span>
          </div>

          <div className="flex items-center gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !reason.trim()}
              className="flex-1 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-xs font-semibold text-white transition-colors flex items-center justify-center gap-1.5 shadow-sm shadow-indigo-600/30"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Submitting...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5" /> Submit Request
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RegularizationModal;
