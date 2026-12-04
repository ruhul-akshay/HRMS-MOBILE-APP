import React, { useState, useEffect, useMemo } from 'react';
import { CreditCard, Plus, Tag, RefreshCw, Search, CheckCircle2, Building2, Layers } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { PlanCard } from '@/components/superadmin/PlanCard';
import { PlanFormModal } from '@/components/superadmin/PlanFormModal';
import { PromoCodeModal } from '@/components/superadmin/PromoCodeModal';
import { useToast } from '@/contexts/ToastContext';
import { planService, promoCodeService } from '@/services/superadmin.service';
import type { SubscriptionPlan, PromoCode } from '@/types';

export const SuperAdminPlansPage: React.FC = () => {
  const { success, error: toastError } = useToast();

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [promoCodes, setPromoCodes] = useState<PromoCode[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'draft'>('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  // Modals
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);
  const [showPromoModal, setShowPromoModal] = useState(false);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [plansRes, promoRes] = await Promise.allSettled([
        planService.getAllPlans(),
        promoCodeService.getAll(),
      ]);

      if (plansRes.status === 'fulfilled' && plansRes.value?.data) {
        const pList = plansRes.value.data;
        if (Array.isArray(pList)) {
          setPlans(pList);
        }
      }

      if (promoRes.status === 'fulfilled' && promoRes.value?.data) {
        const cList = promoRes.value.data;
        if (Array.isArray(cList)) {
          setPromoCodes(cList);
        }
      }
    } catch (err) {
      console.error('Error fetching plans/promos:', err);
      toastError('Failed to load subscription plans.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSavePlan = async (data: Partial<SubscriptionPlan>) => {
    if (editingPlan?._id) {
      await planService.update(editingPlan._id, data);
      success(`Updated plan "${data.name}".`);
    } else {
      await planService.create(data);
      success(`Created plan "${data.name}".`);
    }
    await fetchData();
  };

  const handleTogglePlanStatus = async (plan: any) => {
    try {
      await planService.toggleStatus(plan._id || plan.id);
      success(`Plan "${plan.name}" ${plan.isActive ? 'deactivated' : 'published'}.`);
      await fetchData();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to update plan status.');
    }
  };

  const handleDeletePlan = async (planId: string) => {
    try {
      await planService.delete(planId);
      success('Subscription plan deleted.');
      await fetchData();
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Cannot delete plan.');
    }
  };

  const handleCreatePromo = async (data: Partial<PromoCode>) => {
    await promoCodeService.create(data);
    success(`Promo code "${data.code}" created.`);
    await fetchData();
  };

  const handleTogglePromoStatus = async (id: string) => {
    await promoCodeService.toggleStatus(id);
    await fetchData();
  };

  const handleDeletePromo = async (id: string) => {
    await promoCodeService.delete(id);
    success('Promo code deleted.');
    await fetchData();
  };

  const activePlansCount = plans.filter((p) => p.isActive).length;
  const draftPlansCount = plans.length - activePlansCount;
  const totalSubscribers = plans.reduce((acc, p) => acc + (p.subscribedCompaniesCount || 0), 0);
  const activePromosCount = promoCodes.filter((c) => c.isActive).length;

  const filteredPlans = useMemo(() => {
    const q = search.trim().toLowerCase();
    return plans.filter((p) => {
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active' && p.isActive) ||
        (statusFilter === 'draft' && !p.isActive);
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.code || '').toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q);
      return matchesStatus && matchesSearch;
    });
  }, [plans, statusFilter, search]);

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 text-xs font-semibold mb-1">
            <CreditCard className="w-3.5 h-3.5" />
            <span>SaaS Subscription Pricing & Packaging</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Subscription Plans & Active Tiers
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live MongoDB catalog of pricing tiers, bundled modules, and promotional coupons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={fetchData}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowPromoModal(true)}
            icon={<Tag className="w-4 h-4" />}
          >
            Promo Codes ({promoCodes.length})
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingPlan(null);
              setShowPlanModal(true);
            }}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            Create Plan
          </Button>
        </div>
      </div>

      {/* Live Plan KPI Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Active Published Plans</span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
            {activePlansCount}
            <CheckCircle2 className="w-4 h-4" />
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Available for tenant assignment</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Total Catalog Tiers</span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1 flex items-center gap-1.5">
            {plans.length}
            <Layers className="w-4 h-4 text-indigo-500" />
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{draftPlansCount} draft / inactive</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Subscribed Tenants</span>
          <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1 flex items-center gap-1.5">
            {totalSubscribers}
            <Building2 className="w-4 h-4" />
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Linked organizations</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Active Promo Codes</span>
          <p className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1 flex items-center gap-1.5">
            {activePromosCount}
            <Tag className="w-4 h-4" />
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">{promoCodes.length} total campaigns</p>
        </div>
      </div>

      {/* Controls Bar: Search, Status Filter & Billing Cycle */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plans..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            {(['all', 'active', 'draft'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {st}
              </button>
            ))}
          </div>
        </div>

        {/* Billing Cycle Switcher */}
        <div className="p-1 rounded-2xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 inline-flex items-center self-start md:self-auto">
          <button
            onClick={() => setBillingCycle('monthly')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              billingCycle === 'monthly'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            Monthly
          </button>
          <button
            onClick={() => setBillingCycle('yearly')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer ${
              billingCycle === 'yearly'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
            }`}
          >
            <span>Annual</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400 text-slate-900">
              Save 20%
            </span>
          </button>
        </div>
      </div>

      {/* Plans Catalog Grid */}
      {loading && plans.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 text-xs text-slate-400">
          Loading subscription plans...
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <CreditCard className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No subscription plans match your filter</h4>
          <p className="text-xs text-slate-400 mt-1 mb-4">Create a new tier or adjust your search/status filter.</p>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingPlan(null);
              setShowPlanModal(true);
            }}
            icon={<Plus className="w-4 h-4" />}
          >
            Create Plan
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.map((p) => (
            <PlanCard
              key={p._id || p.id || p.code}
              plan={p}
              billingCycle={billingCycle}
              onEdit={(planToEdit) => {
                setEditingPlan(planToEdit);
                setShowPlanModal(true);
              }}
              onToggleStatus={handleTogglePlanStatus}
              onDelete={handleDeletePlan}
            />
          ))}
        </div>
      )}

      {/* Plan Form Modal */}
      <PlanFormModal
        isOpen={showPlanModal}
        onClose={() => {
          setShowPlanModal(false);
          setEditingPlan(null);
        }}
        plan={editingPlan}
        onSave={handleSavePlan}
      />

      {/* Promo Codes Modal */}
      <PromoCodeModal
        isOpen={showPromoModal}
        onClose={() => setShowPromoModal(false)}
        promoCodes={promoCodes}
        onCreatePromo={handleCreatePromo}
        onToggleStatus={handleTogglePromoStatus}
        onDeletePromo={handleDeletePromo}
      />
    </div>
  );
};
