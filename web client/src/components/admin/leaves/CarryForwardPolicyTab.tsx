import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Save,
  RefreshCw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Play,
  Calendar,
  Layers,
  ArrowRight,
  Info,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { adminLeaveBalanceService } from '@/services/admin.service';
import type { LeavePolicyConfig } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const CarryForwardPolicyTab: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [loading, setLoading] = useState(false);
  const [policy, setPolicy] = useState<LeavePolicyConfig | null>(null);

  // Policy Form State
  const [enabled, setEnabled] = useState(true);
  const [maxTotalDays, setMaxTotalDays] = useState(15);
  const [eligibleTypes, setEligibleTypes] = useState<string[]>(['earned']);
  const [maxDaysPerType, setMaxDaysPerType] = useState<Record<string, number>>({
    earned: 15,
    casual: 0,
    sick: 0,
    wfh: 0,
  });
  const [expiryMonths, setExpiryMonths] = useState(12);
  const [allowEncashment, setAllowEncashment] = useState(false);
  const [maxEncashmentDays, setMaxEncashmentDays] = useState(0);

  // Default allocations state
  const [defaultAllocations, setDefaultAllocations] = useState<Record<string, number>>({
    casual: 12,
    sick: 12,
    earned: 15,
    wfh: 24,
    unpaid: 999,
    maternity: 180,
    paternity: 15,
  });

  // Rollover Tool State
  const currentYear = new Date().getFullYear();
  const [fromYear, setFromYear] = useState<number>(currentYear - 1);
  const [toYear, setToYear] = useState<number>(currentYear);
  const [previewData, setPreviewData] = useState<any | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [executeLoading, setExecuteLoading] = useState(false);

  const fetchPolicy = async () => {
    try {
      setLoading(true);
      const res = await adminLeaveBalanceService.getPolicy();
      if (res?.success && res.data) {
        setPolicy(res.data);
        const cf = res.data.carryForward || {};
        setEnabled(cf.enabled ?? true);
        setMaxTotalDays(cf.maxTotalDays ?? 15);
        setEligibleTypes(cf.eligibleTypes || ['earned']);
        setMaxDaysPerType(cf.maxDaysPerType || { earned: 15, casual: 0, sick: 0, wfh: 0 });
        setExpiryMonths(cf.expiryMonths ?? 12);
        setAllowEncashment(cf.allowEncashment ?? false);
        setMaxEncashmentDays(cf.maxEncashmentDays ?? 0);
        if (res.data.defaultAllocations) {
          setDefaultAllocations(res.data.defaultAllocations);
        }
      }
    } catch {
      // Fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPolicy();
  }, []);

  const handleToggleEligibleType = (typeKey: string) => {
    if (eligibleTypes.includes(typeKey)) {
      setEligibleTypes(eligibleTypes.filter((t) => t !== typeKey));
    } else {
      setEligibleTypes([...eligibleTypes, typeKey]);
    }
  };

  const handleSavePolicy = async () => {
    try {
      setLoading(true);
      const payload = {
        carryForward: {
          enabled,
          maxTotalDays: Number(maxTotalDays) || 0,
          eligibleTypes,
          maxDaysPerType,
          expiryMonths: Number(expiryMonths) || 0,
          allowEncashment,
          maxEncashmentDays: Number(maxEncashmentDays) || 0,
        },
        defaultAllocations,
      };

      const res = await adminLeaveBalanceService.updatePolicy(payload);
      if (res?.success) {
        success('Leave carry-forward policy updated successfully!');
        setPolicy(res.data);
      } else {
        toastError(res?.message || 'Failed to save policy');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Error saving carry forward policy');
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewRollover = async () => {
    try {
      setPreviewLoading(true);
      const res = await adminLeaveBalanceService.previewCarryForward({
        fromYear,
        toYear,
      });
      if (res?.success) {
        setPreviewData(res.data);
        success(`Generated carry-forward preview for ${res.data.employees?.length || 0} employees.`);
      } else {
        toastError(res?.message || 'Failed to generate preview');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Error generating carry-forward preview');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleExecuteRollover = async () => {
    if (!window.confirm(`Are you sure you want to execute carry-forward rollover from ${fromYear} to ${toYear}? This will update the leave balances for all eligible employees in ${toYear}.`)) {
      return;
    }

    try {
      setExecuteLoading(true);
      const res = await adminLeaveBalanceService.executeCarryForward({
        fromYear,
        toYear,
      });
      if (res?.success) {
        success(res.message || `Carry-forward successfully executed for ${toYear}!`);
        setPreviewData(null);
      } else {
        toastError(res?.message || 'Failed to execute carry-forward');
      }
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Error executing carry-forward');
    } finally {
      setExecuteLoading(false);
    }
  };

  const availableLeaveTypes = [
    { key: 'earned', label: 'Earned / Annual Leave (EL)' },
    { key: 'casual', label: 'Casual Leave (CL)' },
    { key: 'sick', label: 'Sick / Medical Leave (SL)' },
    { key: 'wfh', label: 'Work From Home (WFH)' },
  ];

  return (
    <div className="space-y-8">
      {/* Policy Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Statutory & Organizational Rules</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Leave Carry-Forward Policy Customization
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Configure organizational rules governing unused leave rollover, maximum annual limits, and encashment terms.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={fetchPolicy}
              disabled={loading}
              icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
            >
              Reload
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleSavePolicy}
              disabled={loading}
              icon={<Save className="w-4 h-4" />}
              className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
            >
              {loading ? 'Saving...' : 'Save Policy Settings'}
            </Button>
          </div>
        </div>

        {/* Enable / Disable Switch */}
        <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700">
          <div className="space-y-0.5">
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <span>Enable Leave Carry-Forward</span>
              {enabled ? (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                  Active
                </span>
              ) : (
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300">
                  Disabled
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              When enabled, employees can carry forward eligible unutilized leave days into the next calendar year.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEnabled(!enabled)}
            className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden ${
              enabled ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                enabled ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Carry Forward Settings */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Max Days & Expiry */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Accumulation Limits & Validity
            </h3>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Maximum Total Carry-Forward Cap (All Leave Types Combined)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={maxTotalDays}
                  onChange={(e) => setMaxTotalDays(parseInt(e.target.value, 10) || 0)}
                  disabled={!enabled}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-sm font-semibold focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
                />
                <span className="absolute right-3 top-2.5 text-xs text-slate-400 font-medium">Days / Year</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">
                Maximum number of total days an employee can accumulate across years.
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Carried-Over Leave Validity Period
              </label>
              <select
                value={expiryMonths}
                onChange={(e) => setExpiryMonths(parseInt(e.target.value, 10) || 0)}
                disabled={!enabled}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-medium focus:ring-2 focus:ring-emerald-500 disabled:opacity-50"
              >
                <option value={12}>12 Months (Valid entire following year)</option>
                <option value={6}>6 Months (Expires June 30th)</option>
                <option value={3}>3 Months (First Quarter - March 31st)</option>
                <option value={0}>No Expiry (Carried forward perpetually until retirement/exit)</option>
              </select>
            </div>

            {/* Encashment */}
            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-700 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200">
                    Allow Encashment of Surplus Leaves
                  </h4>
                  <p className="text-[11px] text-slate-400">
                    Employees can encash unutilized leave balance beyond the carry-forward cap.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={allowEncashment}
                  onChange={(e) => setAllowEncashment(e.target.checked)}
                  disabled={!enabled}
                  className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer disabled:opacity-50"
                />
              </div>

              {allowEncashment && (
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                    Maximum Days Eligible for Encashment
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={maxEncashmentDays}
                    onChange={(e) => setMaxEncashmentDays(parseInt(e.target.value, 10) || 0)}
                    className="w-full px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:ring-2 focus:ring-emerald-500"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Eligible Leave Types & Per-Type Caps */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
              Eligible Leave Types & Quota Caps
            </h3>

            <div className="space-y-3">
              {availableLeaveTypes.map(({ key, label }) => {
                const isSelected = eligibleTypes.includes(key);
                const typeCap = maxDaysPerType[key] ?? (key === 'earned' ? 15 : 0);

                return (
                  <div
                    key={key}
                    className={`p-3.5 rounded-2xl border transition-all ${
                      isSelected
                        ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/40 dark:bg-emerald-950/20'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 opacity-70'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleEligibleType(key)}
                          disabled={!enabled}
                          className="w-4 h-4 rounded text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                          {label}
                        </span>
                      </label>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
                        {isSelected ? 'Carry-Forward Eligible' : 'Lapses at Year-End'}
                      </span>
                    </div>

                    {isSelected && (
                      <div className="flex items-center gap-2 mt-2 pt-2 border-t border-emerald-200/60 dark:border-emerald-800/40">
                        <span className="text-[11px] text-slate-500">Max carry forward limit for this type:</span>
                        <input
                          type="number"
                          min="0"
                          max="60"
                          value={typeCap}
                          onChange={(e) =>
                            setMaxDaysPerType({
                              ...maxDaysPerType,
                              [key]: parseInt(e.target.value, 10) || 0,
                            })
                          }
                          className="w-20 px-2 py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold text-center focus:ring-2 focus:ring-emerald-500"
                        />
                        <span className="text-[11px] text-slate-500">days</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Company Default Annual Quotas */}
        <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
            <Sliders className="w-3.5 h-3.5" />
            Standard Company Annual Quotas (Applied to new employees / resets)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {[
              { key: 'casual', label: 'Casual (CL)' },
              { key: 'sick', label: 'Sick (SL)' },
              { key: 'earned', label: 'Earned (EL)' },
              { key: 'wfh', label: 'WFH' },
              { key: 'unpaid', label: 'Unpaid' },
              { key: 'maternity', label: 'Maternity' },
              { key: 'paternity', label: 'Paternity' },
            ].map(({ key, label }) => (
              <div key={key} className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-center">
                <span className="text-[10px] text-slate-400 block font-medium mb-1">{label}</span>
                <input
                  type="number"
                  min="0"
                  value={defaultAllocations[key] ?? 12}
                  onChange={(e) =>
                    setDefaultAllocations({
                      ...defaultAllocations,
                      [key]: parseFloat(e.target.value) || 0,
                    })
                  }
                  className="w-full text-center py-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-bold focus:ring-1 focus:ring-emerald-500"
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Rollover Execution Card */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-2">
              <Play className="w-3.5 h-3.5" />
              <span>Year-End Rollover Tool</span>
            </div>
            <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
              Execute Annual Leave Carry-Forward Rollover
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Calculate unutilized balances from source year, apply carry-forward caps, and credit them into the target year for all employees.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl">
              <span className="text-xs text-slate-500 pl-2">From:</span>
              <input
                type="number"
                value={fromYear}
                onChange={(e) => setFromYear(parseInt(e.target.value, 10) || currentYear - 1)}
                className="w-20 px-2 py-1 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-center border border-slate-200 dark:border-slate-700"
              />
              <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              <span className="text-xs text-slate-500">To:</span>
              <input
                type="number"
                value={toYear}
                onChange={(e) => setToYear(parseInt(e.target.value, 10) || currentYear)}
                className="w-20 px-2 py-1 rounded-xl bg-white dark:bg-slate-900 text-xs font-bold text-center border border-slate-200 dark:border-slate-700"
              />
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePreviewRollover}
              disabled={previewLoading || !enabled}
              icon={<Info className="w-3.5 h-3.5" />}
            >
              {previewLoading ? 'Evaluating...' : 'Preview Rollover'}
            </Button>

            <Button
              variant="primary"
              size="sm"
              onClick={handleExecuteRollover}
              disabled={executeLoading || !enabled}
              icon={<Play className="w-3.5 h-3.5" />}
              className="bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              {executeLoading ? 'Executing...' : 'Run Rollover'}
            </Button>
          </div>
        </div>

        {/* Rollover Preview Section */}
        {previewData && (
          <div className="space-y-4 animate-in fade-in duration-200">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800">
                <span className="text-xs text-indigo-700 dark:text-indigo-300 font-semibold">Employees Evaluated</span>
                <p className="text-2xl font-black text-indigo-950 dark:text-indigo-100 mt-1">
                  {previewData.employees?.length || 0}
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-xs text-emerald-700 dark:text-emerald-300 font-semibold">Total Days Carried Forward</span>
                <p className="text-2xl font-black text-emerald-950 dark:text-emerald-100 mt-1">
                  {previewData.totalCarriedOverall || 0} Days
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-purple-50 dark:bg-purple-950/40 border border-purple-200 dark:border-purple-800">
                <span className="text-xs text-purple-700 dark:text-purple-300 font-semibold">Applied Policy Cap</span>
                <p className="text-2xl font-black text-purple-950 dark:text-purple-100 mt-1">
                  Max {previewData.policy?.maxTotalDays ?? 15} d / emp
                </p>
              </div>
            </div>

            {/* Preview Table */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 font-semibold border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Employee</th>
                      <th className="py-3 px-4">Unused in {fromYear}</th>
                      <th className="py-3 px-4">Eligible Breakdown</th>
                      <th className="py-3 px-4 text-center">Carried Over to {toYear}</th>
                      <th className="py-3 px-4 text-center">Surplus / Lapsed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {previewData.employees?.map((emp: any, idx: number) => {
                      const name = `${emp.user?.firstName || ''} ${emp.user?.lastName || ''}`.trim() || 'Employee';
                      const empId = emp.user?.employeeId || 'N/A';

                      return (
                        <tr key={idx} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 dark:text-slate-100 block">{name}</span>
                            <span className="text-[10px] text-slate-400">ID: {empId}</span>
                          </td>
                          <td className="py-3 px-4">
                            {Object.entries(emp.unusedBreakdown || {}).map(([t, val]: any) => (
                              <span key={t} className="inline-block mr-2 text-[11px] text-slate-600 dark:text-slate-400">
                                {t.toUpperCase()}: <strong>{val}</strong>d
                              </span>
                            ))}
                          </td>
                          <td className="py-3 px-4">
                            {Object.entries(emp.typeBreakdown || {}).map(([t, val]: any) => (
                              <span key={t} className="inline-block mr-2 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                                {t.toUpperCase()}: +{val}d
                              </span>
                            ))}
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 font-bold text-xs">
                              +{emp.finalCarried} Days
                            </span>
                          </td>
                          <td className="py-3 px-4 text-center">
                            <span className="text-[11px] text-slate-400">
                              {emp.surplusDays > 0 ? `${emp.surplusDays} days lapsed` : 'None'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900">
              <span className="text-xs text-indigo-900 dark:text-indigo-200">
                Ready to commit rollover? Click <strong>Execute Carry-Forward</strong> to apply into {toYear} records.
              </span>
              <Button
                variant="primary"
                size="sm"
                onClick={handleExecuteRollover}
                disabled={executeLoading}
                className="bg-indigo-600 hover:bg-indigo-500 text-white font-bold"
              >
                {executeLoading ? 'Executing...' : `Commit Rollover to ${toYear}`}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
