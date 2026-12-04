import React, { useState, useEffect } from 'react';
import { Building2, Plus, Sparkles, RefreshCw } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { TenantList } from '@/components/superadmin/TenantList';
import { TenantFormModal } from '@/components/superadmin/TenantFormModal';
import { TenantDetailModal } from '@/components/superadmin/TenantDetailModal';
import { companyService, planService } from '@/services/superadmin.service';
import type { Company, SubscriptionPlan } from '@/types';

export const SuperAdminCompaniesPage: React.FC = () => {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [compRes, plansRes] = await Promise.allSettled([
        companyService.getAll({ limit: 100 }),
        planService.getAllPlans(),
      ]);

      if (compRes.status === 'fulfilled' && compRes.value?.data) {
        const payload = compRes.value.data;
        const list = payload.companies || (Array.isArray(payload) ? payload : []);
        if (Array.isArray(list)) {
          setCompanies(list);
        }
      }

      if (plansRes.status === 'fulfilled' && plansRes.value?.data) {
        const pList = plansRes.value.data;
        if (Array.isArray(pList)) {
          setPlans(pList);
        }
      }
    } catch (err) {
      console.error('Error fetching companies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddCompany = async (data: any) => {
    await companyService.create(data);
    await fetchData();
  };

  const handleToggleStatus = async (comp: Company) => {
    await companyService.toggleStatus(comp._id || comp.id);
    await fetchData();
  };

  const handleUpdateFeatures = async (companyId: string, features: Record<string, boolean>) => {
    await companyService.update(companyId, { features: features as any });
    await fetchData();
    if (selectedCompany && (selectedCompany._id === companyId || selectedCompany.id === companyId)) {
      setSelectedCompany((prev) => prev ? { ...prev, features: features as any } : null);
    }
  };

  const handleUpdatePlan = async (companyId: string, planCode: string, maxEmployees: number, planId?: string) => {
    const matchedPlan = plans.find((p) => p._id === planId || p.code === planCode || p.name === planCode);
    await companyService.assignPlan(companyId, {
      planId: matchedPlan?._id || planId,
      planName: matchedPlan?.name || planCode,
      maxEmployees,
      billingModel: matchedPlan?.billingModel,
      price: matchedPlan?.price,
      features: matchedPlan?.features,
    });
    await fetchData();
    if (selectedCompany && (selectedCompany._id === companyId || selectedCompany.id === companyId)) {
      setSelectedCompany((prev) =>
        prev
          ? {
              ...prev,
              plan: matchedPlan?.name || planCode,
              planId: matchedPlan?._id || planId,
              maxEmployees,
            }
          : null
      );
    }
  };

  const handleAddAdmin = async (companyId: string, adminData: any) => {
    await companyService.createAdmin(companyId, adminData);
  };

  const handleDeleteCompany = async (companyId: string) => {
    await companyService.delete(companyId);
    await fetchData();
    setSelectedCompany(null);
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-400 text-xs font-semibold mb-1">
            <Building2 className="w-3.5 h-3.5" />
            <span>Multi-Tenant Management</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Client Directory
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Manage provisioned client organizations, assign seats, configure feature toggles, and oversee subscription states.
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
            onClick={() => setShowAddModal(true)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            + Add Client
          </Button>
        </div>
      </div>

      {/* Client List Component */}
      <TenantList
        companies={companies}
        plans={plans}
        onAddCompany={() => setShowAddModal(true)}
        onViewDetails={(comp) => setSelectedCompany(comp)}
        onToggleStatus={handleToggleStatus}
      />

      {/* Provision Client Modal */}
      <TenantFormModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleAddCompany}
        plans={plans}
      />

      {/* Tenant Detail Modal */}
      {selectedCompany && (
        <TenantDetailModal
          isOpen={!!selectedCompany}
          onClose={() => setSelectedCompany(null)}
          company={selectedCompany}
          plans={plans}
          onUpdateFeatures={handleUpdateFeatures}
          onUpdatePlan={handleUpdatePlan}
          onToggleStatus={handleToggleStatus}
          onAddAdmin={handleAddAdmin}
          onDeleteCompany={handleDeleteCompany}
        />
      )}
    </div>
  );
};
