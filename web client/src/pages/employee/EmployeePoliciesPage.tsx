import React, { useState, useEffect, useCallback } from 'react';
import { ScrollText, CheckCircle2, ExternalLink, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { employeePolicyService } from '@/services/employee.service';
import { useToast } from '@/contexts/ToastContext';
import type { GovernmentPolicy } from '@/types';

export const EmployeePoliciesPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [policies, setPolicies] = useState<GovernmentPolicy[]>([]);
  const [loading, setLoading] = useState(true);
  const [ackingId, setAckingId] = useState<string | null>(null);

  const fetchPolicies = useCallback(async () => {
    try {
      setLoading(true);
      const res = await employeePolicyService.getPolicies();
      if (res?.data && Array.isArray(res.data)) {
        setPolicies(res.data);
      }
    } catch {
      toastError('Failed to load statutory policies.');
    } finally {
      setLoading(false);
    }
  }, [toastError]);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  const handleAcknowledge = async (id: string, title: string) => {
    try {
      setAckingId(id);
      await employeePolicyService.acknowledge(id);
      setPolicies((prev) =>
        prev.map((p) =>
          p._id === id
            ? {
                ...p,
                companyControl: {
                  ...(p.companyControl || {}),
                  isEnabled: p.companyControl?.isEnabled ?? true,
                  complianceStatus: p.companyControl?.complianceStatus || 'compliant',
                  acknowledgementRequired: p.companyControl?.acknowledgementRequired ?? p.mandatory,
                  hasAcknowledged: true,
                },
              }
            : p
        )
      );
      success(`Acknowledged: "${title}". Logged in compliance audit.`);
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to record acknowledgement.');
    } finally {
      setAckingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Employee Legal Rights
            </span>
            <span className="text-xs text-slate-500">Ministry of Labour Standards</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-indigo-600" />
            Statutory Policies & Workplace Standards
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Review government labor codes, social security entitlements, POSH anti-harassment policies, and employee rights
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          icon={<RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />}
          onClick={fetchPolicies}
          disabled={loading}
        >
          Refresh
        </Button>
      </div>

      {loading && policies.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-400">
          Loading statutory policies...
        </div>
      ) : policies.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-400">
          No statutory policies published yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {policies.map((pol) => {
            const isAck = Boolean(pol.companyControl?.hasAcknowledged);
            return (
              <div
                key={pol._id}
                className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div>
                      <Badge variant="indigo" size="sm">{pol.actName}</Badge>
                      <h3 className="font-bold text-sm text-slate-900 dark:text-slate-100 mt-2">
                        {pol.title}
                      </h3>
                    </div>
                    <Badge variant={pol.mandatory ? 'danger' : 'neutral'} size="sm">
                      {pol.mandatory ? 'MANDATORY' : 'GUIDELINE'}
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-600 dark:text-slate-300 mb-3">
                    {pol.summary}
                  </p>

                  <div className="space-y-1.5 p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 mb-4">
                    {pol.fullGuidelines?.slice(0, 3).map((g, idx) => (
                      <div key={idx} className="flex items-start gap-1.5">
                        <span className="text-indigo-500 font-bold">•</span>
                        <span>{g}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {pol.sourceUrl ? (
                    <a
                      href={pol.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-indigo-600 hover:text-indigo-500 font-medium flex items-center gap-1"
                    >
                      <span>Gazette Document</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  ) : (
                    <span className="text-xs text-slate-400">{pol.policyCode}</span>
                  )}

                  {isAck ? (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-emerald-600">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Acknowledged</span>
                    </span>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      isLoading={ackingId === pol._id}
                      onClick={() => handleAcknowledge(pol._id, pol.title)}
                    >
                      Acknowledge
                    </Button>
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
