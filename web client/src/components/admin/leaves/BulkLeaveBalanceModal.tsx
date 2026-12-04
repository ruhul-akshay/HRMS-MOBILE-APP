import React, { useState, useEffect } from 'react';
import { X, Layers, AlertCircle, CheckCircle, Users, Briefcase } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { adminLeaveBalanceService } from '@/services/admin.service';
import api from '@/services/api';
import type { Department } from '@/types';
import { useToast } from '@/contexts/ToastContext';

interface BulkLeaveBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  departments: Department[];
  totalEmployeesCount: number;
  year: number;
  onSuccess: () => void;
}

export const BulkLeaveBalanceModal: React.FC<BulkLeaveBalanceModalProps> = ({
  isOpen,
  onClose,
  departments,
  totalEmployeesCount,
  year,
  onSuccess,
}) => {
  const { success, error: toastError } = useToast();
  const [loading, setLoading] = useState(false);

  // Form state
  const [targetScope, setTargetScope] = useState<'all' | 'department' | 'designation'>('all');
  const [selectedDeptId, setSelectedDeptId] = useState<string>('');
  const [selectedDesignation, setSelectedDesignation] = useState<string>('');
  const [designations, setDesignations] = useState<any[]>([]);

  const [actionType, setActionType] = useState<'adjust' | 'set' | 'reset'>('adjust');
  const [leaveType, setLeaveType] = useState<string>('earned');
  const [value, setValue] = useState<number>(1);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [reason, setReason] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      api.get('/designations')
        .then((res) => {
          if (res.data?.success && Array.isArray(res.data.data)) {
            setDesignations(res.data.data);
          }
        })
        .catch(() => {});
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!reason.trim()) {
      toastError('Please provide a mandatory justification for the bulk operation audit trail');
      return;
    }

    if (actionType !== 'reset' && (value === undefined || isNaN(value))) {
      toastError('Please specify a valid numeric value');
      return;
    }

    if (targetScope === 'department' && !selectedDeptId) {
      toastError('Please select a department');
      return;
    }

    if (targetScope === 'designation' && !selectedDesignation) {
      toastError('Please select or specify a designation/role');
      return;
    }

    try {
      setLoading(true);
      const computedValue = actionType === 'adjust' ? direction * Math.abs(value) : value;

      const payload = {
        all: targetScope === 'all',
        departmentId: targetScope === 'department' ? selectedDeptId : undefined,
        designation: targetScope === 'designation' ? selectedDesignation : undefined,
        action: actionType,
        leaveType,
        value: computedValue,
        year,
        reason,
      };

      const res = await adminLeaveBalanceService.bulkAdjust(payload);
      if (res?.success) {
        success(res.message || 'Bulk leave balances updated successfully!');
        onSuccess();
        onClose();
      } else {
        toastError(res?.message || 'Failed to execute bulk operation');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Error executing bulk operation');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold text-sm">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Bulk Leave Balance Operations
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300">
                  {year}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure bulk rules based on Leave Type or Designation/Role across staff
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Target Scope */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-indigo-500" />
              Target Audience
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setTargetScope('all')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  targetScope === 'all'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                All Staff ({totalEmployeesCount})
              </button>
              <button
                type="button"
                onClick={() => setTargetScope('department')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  targetScope === 'department'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                By Department
              </button>
              <button
                type="button"
                onClick={() => setTargetScope('designation')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  targetScope === 'designation'
                    ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                By Designation/Role
              </button>
            </div>

            {targetScope === 'department' && (
              <div className="mt-2.5">
                <select
                  value={selectedDeptId}
                  onChange={(e) => setSelectedDeptId(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Choose Department --</option>
                  {departments.map((d) => (
                    <option key={d._id || d.id} value={d._id || d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {targetScope === 'designation' && (
              <div className="mt-2.5 space-y-2">
                <select
                  value={selectedDesignation}
                  onChange={(e) => setSelectedDesignation(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">-- Choose Designation or Role --</option>
                  {designations.length > 0 ? (
                    designations.map((d: any) => (
                      <option key={d._id || d.title} value={d.title || d.name}>
                        {d.title || d.name} ({d.department || 'All'})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Software Engineer">Software Engineer</option>
                      <option value="Senior Software Engineer">Senior Software Engineer</option>
                      <option value="Technical Team Lead">Technical Team Lead</option>
                      <option value="Engineering Manager">Engineering Manager</option>
                      <option value="HR Executive">HR Executive</option>
                      <option value="Product Manager">Product Manager</option>
                      <option value="QA Engineer">QA Engineer</option>
                    </>
                  )}
                </select>
                <div className="text-[11px] text-slate-400">
                  Or enter custom designation title:
                </div>
                <input
                  type="text"
                  placeholder="e.g. Lead Architect, Intern, VP Operations"
                  value={selectedDesignation}
                  onChange={(e) => setSelectedDesignation(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            )}
          </div>

          {/* Action Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              Operation Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setActionType('adjust')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  actionType === 'adjust'
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Add / Deduct (+/-)
              </button>
              <button
                type="button"
                onClick={() => setActionType('set')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  actionType === 'set'
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Set Quota (=)
              </button>
              <button
                type="button"
                onClick={() => setActionType('reset')}
                className={`py-2 px-2.5 rounded-xl border text-xs font-semibold text-center transition-all ${
                  actionType === 'reset'
                    ? 'border-purple-600 bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-300 font-bold'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                Reset to Policy
              </button>
            </div>
          </div>

          {/* Leave Type */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Leave Category / Type
            </label>
            <select
              value={leaveType}
              onChange={(e) => setLeaveType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
            >
              <option value="earned">Earned / Annual Leave (EL)</option>
              <option value="casual">Casual Leave (CL)</option>
              <option value="sick">Sick / Medical Leave (SL)</option>
              <option value="wfh">Work From Home (WFH)</option>
              <option value="unpaid">Unpaid Leave (LWP)</option>
              <option value="maternity">Maternity Leave</option>
              <option value="paternity">Paternity Leave</option>
              {actionType === 'reset' && <option value="all">All Leave Types Simultaneously</option>}
            </select>
          </div>

          {/* Value Inputs if not reset */}
          {actionType === 'adjust' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Delta Direction
                </label>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setDirection(1)}
                    className={`py-1 rounded-lg text-xs font-bold ${
                      direction === 1 ? 'bg-emerald-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    + Add
                  </button>
                  <button
                    type="button"
                    onClick={() => setDirection(-1)}
                    className={`py-1 rounded-lg text-xs font-bold ${
                      direction === -1 ? 'bg-rose-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    - Deduct
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Days
                </label>
                <input
                  type="number"
                  min="0.5"
                  step="0.5"
                  value={value}
                  onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-bold focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}

          {actionType === 'set' && (
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                New Allocated Days For Target
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={value}
                onChange={(e) => setValue(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-bold focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          )}

          {actionType === 'reset' && (
            <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <p>
                Reset will restore the selected leave quotas to the company's configured default policy for all
                targeted employees.
              </p>
            </div>
          )}

          {/* Reason */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Administrative Reason (Mandatory Audit Log) *
            </label>
            <textarea
              rows={2}
              required
              placeholder="e.g. Allocation rule update for Engineering leads as per revised policy."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-500 text-white font-bold py-2.5 rounded-xl"
            >
              {loading ? 'Processing Bulk Operation...' : 'Execute Bulk Allocation Rule'}
            </Button>
          </div>
        </form>

      </div>
    </div>
  );
};
