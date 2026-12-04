import React, { useState, useEffect, useCallback } from 'react';
import {
  Sparkles,
  CreditCard,
  Plus,
  Settings,
  ChevronRight,
  ShieldCheck,
  ArrowRight,
  BarChart3,
  Activity,
  Users,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { PlatformMetrics } from '@/components/superadmin/PlatformMetrics';
import { SystemHealthWidget } from '@/components/superadmin/SystemHealthWidget';
import { TenantFormModal } from '@/components/superadmin/TenantFormModal';
import { TenantDetailModal } from '@/components/superadmin/TenantDetailModal';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import {
  companyService,
  planService,
  superAdminService,
} from '@/services/superadmin.service';
import type { Company, SubscriptionPlan, SuperAdminDashboard } from '@/types';
import { formatCurrency, formatDate, getInitials } from '@/utils/formatters';

interface SuperAdminOverviewProps {
  onNavigateTab: (tab: string) => void;
}

const PLAN_SEGMENT_COLORS = [
  { bar: 'bg-purple-600', dot: 'bg-purple-600', card: 'bg-purple-50/60 dark:bg-purple-950/20 border-purple-100 dark:border-purple-900/30', text: 'text-purple-700 dark:text-purple-300' },
  { bar: 'bg-indigo-600', dot: 'bg-indigo-600', card: 'bg-indigo-50/60 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900/30', text: 'text-indigo-700 dark:text-indigo-300' },
  { bar: 'bg-emerald-500', dot: 'bg-emerald-500', card: 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-100 dark:border-emerald-900/30', text: 'text-emerald-700 dark:text-emerald-300' },
  { bar: 'bg-amber-500', dot: 'bg-amber-500', card: 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-100 dark:border-amber-900/30', text: 'text-amber-700 dark:text-amber-300' },
  { bar: 'bg-sky-500', dot: 'bg-sky-500', card: 'bg-sky-50/60 dark:bg-sky-950/20 border-sky-100 dark:border-sky-900/30', text: 'text-sky-700 dark:text-sky-300' },
];

export const SuperAdminOverview: React.FC<SuperAdminOverviewProps> = ({ onNavigateTab }) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { success, error: toastError } = useToast();

  const [loading, setLoading] = useState(true);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const [stats, setStats] = useState<SuperAdminDashboard['stats']>({
    totalCompanies: 0,
    activeCompanies: 0,
    inactiveCompanies: 0,
    totalUsers: 0,
    totalAdmins: 0,
    activePlans: 0,
    totalPlans: 0,
    totalMRR: 0,
    totalARR: 0,
    totalProvisionedSeats: 0,
    totalUtilizedSeats: 0,
    seatUtilizationPercent: 0,
    newCompaniesThisMonth: 0,
  });

  const [activePlansList, setActivePlansList] = useState<NonNullable<SuperAdminDashboard['activePlansList']>>([]);
  const [recentCompanies, setRecentCompanies] = useState<Company[]>([]);
  const [recentAuditLogs, setRecentAuditLogs] = useState<any[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);

  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedCompany, setSelectedCompany] = useState<Company | null>(null);

  useEffect(() => {
    setAvatarFailed(false);
  }, [user?.avatar]);

  const fetchOverviewData = useCallback(async () => {
    try {
      setLoading(true);
      const [dashRes, compRes, planRes] = await Promise.allSettled([
        superAdminService.getDashboard(),
        companyService.getAll({ limit: 6 }),
        planService.getAllPlans(),
      ]);

      if (dashRes.status === 'fulfilled' && dashRes.value?.data) {
        const d = dashRes.value.data;
        if (d.stats) {
          setStats((prev) => ({ ...prev, ...d.stats }));
        }
        if (Array.isArray(d.activePlansList)) {
          setActivePlansList(d.activePlansList);
        }
        if (Array.isArray(d.recentCompanies)) {
          setRecentCompanies(d.recentCompanies);
        }
        if (Array.isArray(d.recentAuditLogs)) {
          setRecentAuditLogs(d.recentAuditLogs);
        }
      } else if (compRes.status === 'fulfilled' && compRes.value?.data) {
        const payload = compRes.value.data;
        const list = payload.companies || (Array.isArray(payload) ? payload : []);
        if (Array.isArray(list)) {
          setRecentCompanies(list.slice(0, 6));
        }
      }

      if (planRes.status === 'fulfilled' && planRes.value?.data) {
        const pList = planRes.value.data;
        if (Array.isArray(pList)) setPlans(pList);
      }
    } catch (err) {
      console.error('Failed to load overview state:', err);
      toastError('Failed to refresh dashboard overview.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOverviewData();
  }, [fetchOverviewData]);

  const handleCreateCompany = async (data: any) => {
    await companyService.create(data);
    success(`Provisioned "${data.name}" successfully.`);
    await fetchOverviewData();
  };

  const handleUpdateFeatures = async (id: string, feats: Record<string, boolean>) => {
    await companyService.update(id, { features: feats as any });
    success('Module feature flags saved.');
    await fetchOverviewData();
  };

  const handleUpdatePlan = async (id: string, planCode: string, maxEmployees: number, planId?: string) => {
    const matchedPlan = plans.find((p) => p._id === planId || p.code === planCode || p.name === planCode);
    await companyService.assignPlan(id, {
      planId: matchedPlan?._id || planId,
      planName: matchedPlan?.name || planCode,
      maxEmployees,
      billingModel: matchedPlan?.billingModel,
      price: matchedPlan?.price,
      features: matchedPlan?.features,
    });
    success('Tenant subscription plan updated.');
    await fetchOverviewData();
  };

  const handleToggleStatus = async (comp: any) => {
    await companyService.toggleStatus(comp._id || comp.id);
    success(`Updated "${comp.name}" status.`);
    await fetchOverviewData();
  };

  const handleAddAdmin = async (id: string, data: any) => {
    await companyService.createAdmin(id, data);
    success(`Admin "${data.email}" created.`);
  };

  const handleDeleteCompany = async (id: string) => {
    await companyService.delete(id);
    success('Client organization deleted.');
    setSelectedCompany(null);
    await fetchOverviewData();
  };

  const getPlanBadgeVariant = (p: string): 'purple' | 'indigo' | 'success' | 'neutral' => {
    const s = (p || '').toLowerCase();
    if (s.includes('enterprise')) return 'purple';
    if (s.includes('professional') || s.includes('pro')) return 'indigo';
    if (s.includes('starter') || s.includes('growth')) return 'success';
    return 'neutral';
  };

  const totalPlanShare = activePlansList.reduce((acc, p) => acc + p.companyCount, 0);

  return (
    <div className="space-y-6">
      {/* 1. Personalized Hero Master Banner */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5 bg-gradient-to-br from-purple-950 via-slate-900 to-indigo-950 p-6 sm:p-7 rounded-3xl text-white shadow-xl relative overflow-hidden border border-purple-800/30">
        <div className="absolute -top-20 -right-16 w-72 h-72 rounded-full bg-purple-600/20 blur-3xl pointer-events-none" />
        <div className="relative z-10 flex items-start sm:items-center gap-4 max-w-2xl">
          <button
            type="button"
            onClick={() => navigate('/super-admin/profile')}
            title="Manage Super Admin Profile"
            className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-purple-500 to-indigo-500 border-2 border-white/25 overflow-hidden flex items-center justify-center font-extrabold text-lg shadow-lg shrink-0 hover:scale-105 transition-transform cursor-pointer"
          >
            {user?.avatar && !avatarFailed ? (
              <img
                src={user.avatar}
                alt={user.firstName}
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <span>{getInitials(user?.firstName, user?.lastName) || 'SA'}</span>
            )}
          </button>

          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-400/30 text-purple-200 text-xs font-semibold mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Welcome back, {user?.firstName || 'Super Admin'}</span>
            </div>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight">
              Platform Operations & Global Governance
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1 leading-relaxed">
              Managing {stats.totalCompanies} organizations, {stats.activePlans ?? 0} active pricing tiers, and {stats.totalUsers.toLocaleString()} platform users.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onNavigateTab('plans')}
            icon={<CreditCard className="w-4 h-4" />}
            className="border-purple-400/30 text-purple-100 hover:bg-purple-900/40"
          >
            Active Plans ({stats.activePlans ?? 0})
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowAddModal(true)}
            icon={<Plus className="w-4 h-4" />}
            className="bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-900/40"
          >
            Provision Tenant
          </Button>
        </div>
      </div>

      {/* 2. Platform KPIs */}
      <PlatformMetrics
        stats={stats}
        onNavigateToCompanies={() => onNavigateTab('companies')}
        onNavigateToPlans={() => onNavigateTab('plans')}
        onNavigateToReports={() => onNavigateTab('reports')}
      />

      {/* 3. Live System Diagnostics */}
      <SystemHealthWidget onRefresh={fetchOverviewData} />

      {/* 4. Dynamic Active Plans Breakdown & Quick Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Active Subscription Plans & Tenant Share
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Live breakdown of active pricing plans and recurring revenue contribution
              </p>
            </div>
            <button
              onClick={() => onNavigateTab('plans')}
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 cursor-pointer"
            >
              <span>Manage Tiers</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {loading && activePlansList.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">Loading active plan analytics...</div>
          ) : activePlansList.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-400">
              No active subscription plans found. Create or publish a plan in Subscription Plans.
            </div>
          ) : (
            <>
              {/* Dynamic Multi-Segment Bar */}
              <div className="w-full h-3 rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800 my-4">
                {totalPlanShare > 0 ? (
                  activePlansList
                    .filter((p) => p.companyCount > 0)
                    .map((p, idx) => {
                      const style = PLAN_SEGMENT_COLORS[idx % PLAN_SEGMENT_COLORS.length];
                      return (
                        <div
                          key={p._id}
                          className={`${style.bar} h-full transition-all duration-500`}
                          style={{ width: `${Math.max(p.percentage, 4)}%` }}
                          title={`${p.name}: ${p.companyCount} tenants (${p.percentage}%)`}
                        />
                      );
                    })
                ) : (
                  <div className="bg-slate-300 dark:bg-slate-700 h-full w-full" />
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 pt-2">
                {activePlansList.map((p, idx) => {
                  const style = PLAN_SEGMENT_COLORS[idx % PLAN_SEGMENT_COLORS.length];
                  return (
                    <div
                      key={p._id}
                      onClick={() => onNavigateTab('plans')}
                      className={`p-3.5 rounded-xl border cursor-pointer transition-transform hover:-translate-y-0.5 ${style.card}`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${style.dot}`} />
                          <span className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                            {p.name}
                          </span>
                        </div>
                        <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                          {formatCurrency(p.price)}
                        </span>
                      </div>
                      <p className={`text-lg font-extrabold ${style.text}`}>
                        {p.percentage}%
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {p.companyCount} {p.companyCount === 1 ? 'Tenant' : 'Tenants'} · {formatCurrency(p.mrrContribution)}/mo
                      </p>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        {/* Global Quick Tools + Recent Audit */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs flex flex-col justify-between gap-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1">
              Quick Control Actions
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
              Jump directly to core Super Admin workflows
            </p>

            <div className="space-y-2.5">
              <button
                onClick={() => setShowAddModal(true)}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-indigo-400 hover:bg-indigo-50/50 dark:hover:bg-indigo-950/20 text-left flex items-center justify-between group transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                    <Plus className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Onboard New Tenant
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => onNavigateTab('reports')}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-400 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 text-left flex items-center justify-between group transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
                    <BarChart3 className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Executive Reports & Revenue
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => onNavigateTab('policies')}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:bg-emerald-50/50 dark:hover:bg-emerald-950/20 text-left flex items-center justify-between group transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Statutory Labor Policies
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>

              <button
                onClick={() => onNavigateTab('settings')}
                className="w-full p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-purple-400 hover:bg-purple-50/50 dark:hover:bg-purple-950/20 text-left flex items-center justify-between group transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-7 h-7 rounded-lg bg-purple-100 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400 flex items-center justify-center">
                    <Settings className="w-4 h-4" />
                  </div>
                  <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Platform Settings & Flags
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
              </button>
            </div>
          </div>

          {recentAuditLogs.length > 0 && (
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex items-center gap-1.5 mb-2">
                <Activity className="w-3.5 h-3.5 text-indigo-500" />
                Latest Platform Event
              </p>
              <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                {recentAuditLogs[0].action?.replace(/_/g, ' ')} · {recentAuditLogs[0].targetDescription || recentAuditLogs[0].module}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 5. Recent Tenant Organizations & Global Audit Trail */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Registered Tenant Organizations
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Showing {recentCompanies.length} of {stats.totalCompanies} total client workspaces
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onNavigateTab('companies')}
              icon={<ArrowRight className="w-3.5 h-3.5" />}
            >
              View All ({stats.totalCompanies})
            </Button>
          </div>

          {recentCompanies.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              No client organizations provisioned yet. Click "Provision Tenant" to onboard your first client.
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {recentCompanies.map((comp) => {
                const isActive = comp.status === 'active';
                const empCount = comp.employeeCount ?? (comp.stats?.employeeCount || 0);
                const maxEmps = comp.maxEmployees || comp.subscription?.maxEmployees || 50;

                return (
                  <div
                    key={comp._id || comp.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {comp.name.slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {comp.name}
                          </h4>
                          <span
                            className={`w-2 h-2 rounded-full shrink-0 ${
                              isActive ? 'bg-emerald-500' : 'bg-rose-500'
                            }`}
                          />
                        </div>
                        <p className="text-[11px] text-slate-400 truncate">
                          slug: <span className="font-mono text-slate-500">{comp.slug || comp.name.toLowerCase().slice(0, 8)}</span> · {comp.industry || 'Technology'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="text-right hidden sm:block">
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-1">
                          <Users className="w-3 h-3 text-slate-400" />
                          {empCount} / {maxEmps} Seats
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Added {formatDate(comp.createdAt || new Date().toISOString())}
                        </p>
                      </div>

                      <Badge variant={getPlanBadgeVariant(comp.plan || 'starter')} size="sm">
                        {(comp.plan || 'STARTER').toUpperCase()}
                      </Badge>

                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSelectedCompany(comp)}
                        icon={<Settings className="w-3.5 h-3.5" />}
                      >
                        Manage
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Live Global Audit Trail Card */}
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
                  Global Audit Trail
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Live cross-tenant security & admin events
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/super-admin/reports?tab=audit')}
              >
                Full Trail
              </Button>
            </div>

            {recentAuditLogs.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No audit events recorded yet. Actions taken across tenants and plans appear here automatically.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentAuditLogs.map((log: any, idx: number) => {
                  const actorName =
                    log.actorName ||
                    (log.actor ? `${log.actor.firstName || ''} ${log.actor.lastName || ''}`.trim() : 'System');
                  const isNegative =
                    log.action?.includes('DELETE') ||
                    log.action?.includes('SUSPEND') ||
                    log.action?.includes('DISABLE');
                  return (
                    <div key={log._id || idx} className="py-3 flex items-start gap-3">
                      <span
                        className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
                          isNegative ? 'bg-rose-500' : 'bg-emerald-500'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                            {(log.action || 'EVENT').replace(/_/g, ' ')}
                          </p>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {formatDate(log.createdAt)}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600 dark:text-slate-300 truncate mt-0.5">
                          {log.targetDescription || log.module}
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                          by {actorName} · {log.module || 'system'}
                          {log.companyId?.name ? ` · ${log.companyId.name}` : ''}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <TenantFormModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        onSubmit={handleCreateCompany}
        plans={plans}
      />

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
