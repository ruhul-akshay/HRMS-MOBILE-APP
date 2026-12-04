import React, { useState, useEffect } from 'react';
import { X, Save, Sliders, PlusCircle, MinusCircle, AlertCircle, Sparkles, User as UserIcon } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { adminLeaveBalanceService } from '@/services/admin.service';
import type { EmployeeLeaveBalanceRecord } from '@/types';
import { useToast } from '@/contexts/ToastContext';

interface ManageEmployeeBalanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  balanceRecord: EmployeeLeaveBalanceRecord | null;
  onSaved: () => void;
}

export const ManageEmployeeBalanceModal: React.FC<ManageEmployeeBalanceModalProps> = ({
  isOpen,
  onClose,
  balanceRecord,
  onSaved,
}) => {
  const { success, error: toastError } = useToast();
  const [activeMode, setActiveMode] = useState<'direct' | 'adjust'>('direct');
  const [loading, setLoading] = useState(false);

  // Direct editing state
  const [balances, setBalances] = useState({
    casual: 12,
    sick: 12,
    earned: 15,
    wfh: 24,
    unpaid: 999,
    maternity: 180,
    paternity: 15,
  });
  const [carryForward, setCarryForward] = useState<number>(0);
  const [notes, setNotes] = useState<string>('');

  // Quick adjust state
  const [adjustType, setAdjustType] = useState<string>('earned');
  const [adjustDirection, setAdjustDirection] = useState<1 | -1>(1);
  const [adjustAmount, setAdjustAmount] = useState<number>(1);
  const [adjustReason, setAdjustReason] = useState<string>('');

  useEffect(() => {
    if (balanceRecord) {
      setBalances({
        casual: balanceRecord.balances?.casual?.allocated ?? 12,
        sick: balanceRecord.balances?.sick?.allocated ?? 12,
        earned: balanceRecord.balances?.earned?.allocated ?? 15,
        wfh: balanceRecord.balances?.wfh?.allocated ?? 24,
        unpaid: balanceRecord.balances?.unpaid?.allocated ?? 999,
        maternity: balanceRecord.balances?.maternity?.allocated ?? 180,
        paternity: balanceRecord.balances?.paternity?.allocated ?? 15,
      });
      setCarryForward(balanceRecord.carryForward || 0);
      setNotes(balanceRecord.notes || '');
      setAdjustReason('');
      setAdjustAmount(1);
    }
  }, [balanceRecord]);

  if (!isOpen || !balanceRecord) return null;

  const employeeName = `${balanceRecord.user?.firstName || ''} ${balanceRecord.user?.lastName || ''}`.trim() || 'Employee';
  const employeeId = balanceRecord.user?.employeeId || 'N/A';
  const deptName = typeof balanceRecord.user?.department === 'object' && balanceRecord.user?.department !== null
    ? (balanceRecord.user.department as any)?.name
    : balanceRecord.user?.department || 'General';

  const handleSaveDirect = async () => {
    try {
      setLoading(true);
      const userId = balanceRecord.user?._id || balanceRecord.user?.id || (balanceRecord as any).user;
      
      const formattedBalances: Record<string, { allocated: number }> = {};
      Object.entries(balances).forEach(([k, v]) => {
        formattedBalances[k] = { allocated: Number(v) || 0 };
      });

      await adminLeaveBalanceService.updateUserBalance(userId, {
        year: balanceRecord.year,
        balances: formattedBalances,
        carryForward: Number(carryForward) || 0,
        notes,
        reason: 'Individual balance quota updated by Administrator/HR',
      });

      success(`Leave balance customized successfully for ${employeeName}`);
      onSaved();
      onClose();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update leave balance');
    } finally {
      setLoading(false);
    }
  };

  const handleSaveAdjust = async () => {
    if (!adjustReason.trim()) {
      toastError('Please provide a mandatory reason for balance adjustment');
      return;
    }
    if (adjustAmount <= 0) {
      toastError('Adjustment amount must be greater than 0');
      return;
    }

    try {
      setLoading(true);
      const userId = balanceRecord.user?._id || balanceRecord.user?.id || (balanceRecord as any).user;
      const finalDelta = adjustDirection * adjustAmount;

      await adminLeaveBalanceService.adjustBalance(userId, {
        leaveType: adjustType,
        adjustment: finalDelta,
        reason: adjustReason,
        year: balanceRecord.year,
      });

      success(`Adjusted ${adjustType} leave balance by ${finalDelta > 0 ? '+' : ''}${finalDelta} days`);
      onSaved();
      onClose();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to adjust balance');
    } finally {
      setLoading(false);
    }
  };

  const leaveTypeLabels: Record<string, string> = {
    casual: 'Casual Leave (CL)',
    sick: 'Sick / Medical Leave (SL)',
    earned: 'Earned / Annual Leave (EL)',
    wfh: 'Work From Home (WFH)',
    unpaid: 'Unpaid Leave (LWP)',
    maternity: 'Maternity Leave (ML)',
    paternity: 'Paternity Leave (PL)',
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-sm">
              <UserIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                Manage Quotas: {employeeName}
                <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                  {balanceRecord.year}
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Emp ID: <span className="font-semibold text-slate-700 dark:text-slate-300">{employeeId}</span> &bull; Dept: {deptName}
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

        {/* Mode Selector Tabs */}
        <div className="px-6 pt-4 pb-2 border-b border-slate-100 dark:border-slate-800 flex gap-2">
          <button
            onClick={() => setActiveMode('direct')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeMode === 'direct'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            Direct Annual Quota Override
          </button>
          <button
            onClick={() => setActiveMode('adjust')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
              activeMode === 'adjust'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Delta Adjustment (+ / -)
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {activeMode === 'direct' ? (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 rounded-2xl text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <p>
                  Directly setting an employee's allocated quota overrides default company allocations for year{' '}
                  <strong>{balanceRecord.year}</strong>. Used days remain intact to avoid historical corruption.
                </p>
              </div>

              {/* Grid of leave inputs */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {Object.keys(balances).map((type) => {
                  const currentUsed = balanceRecord.balances?.[type]?.used || 0;
                  const currentVal = (balances as any)[type];
                  const remaining = Math.max(0, currentVal - currentUsed);

                  return (
                    <div
                      key={type}
                      className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-800 flex flex-col justify-between"
                    >
                      <div className="flex items-center justify-between mb-2">
                        <label className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {leaveTypeLabels[type] || type.toUpperCase()}
                        </label>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                          Used: {currentUsed} d
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div className="flex-1">
                          <span className="text-[10px] text-slate-400 block mb-0.5">Allocated Days:</span>
                          <input
                            type="number"
                            min="0"
                            step="0.5"
                            value={(balances as any)[type]}
                            onChange={(e) =>
                              setBalances({ ...balances, [type]: parseFloat(e.target.value) || 0 })
                            }
                            className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-semibold focus:ring-2 focus:ring-indigo-500"
                          />
                        </div>
                        <div className="text-right pl-2">
                          <span className="text-[10px] text-slate-400 block mb-0.5">Remaining:</span>
                          <span
                            className={`text-sm font-bold ${
                              remaining > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                            }`}
                          >
                            {remaining} d
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Carry forward special input */}
              <div className="p-4 rounded-2xl bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-indigo-950 dark:text-indigo-200 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                    Accumulated Carry-Forward Balance
                  </h4>
                  <p className="text-[11px] text-indigo-700 dark:text-indigo-300 mt-0.5">
                    Days rolled over from previous operating years.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={carryForward}
                    onChange={(e) => setCarryForward(parseFloat(e.target.value) || 0)}
                    className="w-24 px-3 py-1.5 rounded-xl border border-indigo-300 dark:border-indigo-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-bold text-center focus:ring-2 focus:ring-indigo-500"
                  />
                  <span className="text-xs font-semibold text-indigo-900 dark:text-indigo-300">Days</span>
                </div>
              </div>

              {/* Admin Notes */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Administrative Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Special management exception approved by VP HR"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800/50 rounded-2xl text-xs text-blue-800 dark:text-blue-300 flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <p>
                  Quickly grant bonus leaves or deduct days from an individual employee. All adjustments are logged
                  in the immutable system audit trail with the required justification note.
                </p>
              </div>

              {/* Target Leave Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Select Leave Category to Adjust
                </label>
                <select
                  value={adjustType}
                  onChange={(e) => setAdjustType(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="earned">Earned / Annual Leave (EL)</option>
                  <option value="casual">Casual Leave (CL)</option>
                  <option value="sick">Sick / Medical Leave (SL)</option>
                  <option value="wfh">Work From Home (WFH)</option>
                  <option value="carryForward">Carry-Forward Days Pool</option>
                  <option value="maternity">Maternity Leave (ML)</option>
                  <option value="paternity">Paternity Leave (PL)</option>
                </select>
              </div>

              {/* Direction & Amount */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Direction
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setAdjustDirection(1)}
                      className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        adjustDirection === 1
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      Add (+)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdjustDirection(-1)}
                      className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        adjustDirection === -1
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      <MinusCircle className="w-3.5 h-3.5" />
                      Deduct (-)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Number of Days
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={adjustAmount}
                    onChange={(e) => setAdjustAmount(Math.max(0.5, parseFloat(e.target.value) || 0))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-bold focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Adjustment Justification (Mandatory for Audit Trail) *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="e.g. Compensatory leave credited for weekend server maintenance shift on Oct 14."
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex items-center justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onClose} disabled={loading}>
            Cancel
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={activeMode === 'direct' ? handleSaveDirect : handleSaveAdjust}
            disabled={loading}
            icon={<Save className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            {loading ? 'Saving...' : activeMode === 'direct' ? 'Save Custom Quotas' : 'Apply Adjustment'}
          </Button>
        </div>

      </div>
    </div>
  );
};
