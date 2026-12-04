import React, { useState, useEffect, useCallback } from 'react';
import { ScrollText, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { CompanyComplianceRadar } from '@/components/admin/policies/CompanyComplianceRadar';
import { governmentPolicyService } from '@/services/superadmin.service';
import api from '@/services/api';
import type { GovernmentPolicy } from '@/types';
import { useToast } from '@/contexts/ToastContext';

export const AdminPoliciesPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [policies, setPolicies] = useState<GovernmentPolicy[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchPolicies = useCallback(async () => {
    try {
      setLoading(true);
      const res = await governmentPolicyService.getPolicies();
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

  const handleUpdateCompanyStatus = async (policyId: string, status: string) => {
    try {
      await governmentPolicyService.updateCompanyControl(policyId, { complianceStatus: status });
      setPolicies((prev) =>
        prev.map((p) => {
          const id = p._id || (p as any).id;
          if (id === policyId) {
            return {
              ...p,
              companyControl: {
                ...(p.companyControl || { isEnabled: true, acknowledgementRequired: p.mandatory }),
                complianceStatus: status as any,
              },
            };
          }
          return p;
        })
      );
      success(`Statutory adherence status recorded as "${status.toUpperCase()}".`);
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update compliance status.');
    }
  };

  const handleAcknowledgePolicy = async (policyId: string) => {
    try {
      await api.post(`/government-policies/${policyId}/acknowledge`);
      success('Compliance guidelines acknowledged and logged in the company audit trail.');
      await fetchPolicies();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to acknowledge policy.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 uppercase tracking-wider">
              Legal & Labor Standards
            </span>
            <span className="text-xs text-slate-500">Ministry of Labour & Employment Gazette</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-2">
            <ScrollText className="w-6 h-6 text-indigo-600" />
            Statutory Policies & Labor Code Adherence
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Monitor compliance with Indian statutory frameworks including EPF, ESIC, POSH Act, and Code on Wages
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

      <CompanyComplianceRadar
        policies={policies}
        onUpdateCompanyStatus={handleUpdateCompanyStatus}
        onAcknowledgePolicy={handleAcknowledgePolicy}
      />
    </div>
  );
};
