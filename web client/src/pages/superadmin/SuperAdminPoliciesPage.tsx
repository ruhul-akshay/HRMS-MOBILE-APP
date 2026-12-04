import React, { useState, useEffect, useMemo } from 'react';
import {
  ScrollText,
  ShieldCheck,
  RefreshCw,
  Plus,
  Search,
  CheckCircle2,
  AlertTriangle,
  Building2,
  ExternalLink,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { StatutoryPolicyCard } from '@/components/superadmin/StatutoryPolicyCard';
import { PolicyEditorModal } from '@/components/superadmin/PolicyEditorModal';
import { governmentPolicyService } from '@/services/superadmin.service';
import { useToast } from '@/contexts/ToastContext';
import type { GovernmentPolicy, ComplianceSummary } from '@/types';
import { formatDate } from '@/utils/formatters';

const CATEGORIES = [
  { key: 'all', label: 'All Statutory Policies' },
  { key: 'statutory_benefits', label: 'EPF, ESI & Gratuity' },
  { key: 'labor_code', label: 'Working Hours & OT' },
  { key: 'leave_statutory', label: 'Maternity & Leaves' },
  { key: 'prevention_harassment', label: 'POSH Act 2013' },
  { key: 'minimum_wages', label: 'Code on Wages' },
  { key: 'wfh_remote', label: 'Remote / WFH Rules' },
  { key: 'taxation', label: 'Income Tax TDS' },
];

export const SuperAdminPoliciesPage: React.FC = () => {
  const { success, error: toastError } = useToast();
  const [policies, setPolicies] = useState<GovernmentPolicy[]>([]);
  const [summary, setSummary] = useState<ComplianceSummary | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');

  // Modals
  const [showEditor, setShowEditor] = useState(false);
  const [editingPolicy, setEditingPolicy] = useState<GovernmentPolicy | null>(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [policiesRes, summaryRes] = await Promise.allSettled([
        governmentPolicyService.getPolicies(),
        governmentPolicyService.getSummary(),
      ]);

      if (policiesRes.status === 'fulfilled' && policiesRes.value?.data) {
        setPolicies(policiesRes.value.data);
      }
      if (summaryRes.status === 'fulfilled' && summaryRes.value?.data) {
        setSummary(summaryRes.value.data);
      }
    } catch (err) {
      console.error('Error fetching government policies:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSyncLive = async () => {
    try {
      setSyncing(true);
      const res = await governmentPolicyService.syncLivePolicies();
      setSyncMessage(res?.message || 'Statutory regulations synchronized with live Ministry portals.');
      success('Statutory regulations synchronized!');
      setTimeout(() => setSyncMessage(''), 4000);
      await fetchData();
    } catch (err: any) {
      toastError(err?.response?.data?.message || err?.message || 'Failed to sync with Ministry portals.');
    } finally {
      setSyncing(false);
    }
  };

  const handleSavePolicy = async (data: Partial<GovernmentPolicy>) => {
    if (editingPolicy?._id) {
      await governmentPolicyService.updatePolicy(editingPolicy._id, data);
    } else {
      await governmentPolicyService.createPolicy(data);
    }
    await fetchData();
  };

  const handleDeletePolicy = async (id: string) => {
    await governmentPolicyService.deletePolicy(id);
    await fetchData();
  };

  const filteredPolicies = useMemo(() => {
    return policies.filter((p) => {
      const matchesCategory = selectedCategory === 'all' || p.category === selectedCategory;
      const q = search.toLowerCase();
      const matchesSearch =
        p.title.toLowerCase().includes(q) ||
        p.actName.toLowerCase().includes(q) ||
        p.policyCode.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [policies, selectedCategory, search]);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 text-xs font-semibold mb-1">
            <ScrollText className="w-3.5 h-3.5" />
            <span>Statutory Compliance & Legal Repository</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
            Government Policies & Labor Laws
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Central repository of labor laws, EPF, ESI, Code on Wages, and statutory workplace compliance standards.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={handleSyncLive}
            disabled={syncing}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />}
          >
            {syncing ? 'Syncing...' : 'Sync Ministry Portals'}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              setEditingPolicy(null);
              setShowEditor(true);
            }}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            + Publish Policy
          </Button>
        </div>
      </div>

      {syncMessage && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{syncMessage}</span>
        </div>
      )}

      {/* Summary KPI Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Total Statutory Acts</span>
          <p className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-1">
            {summary?.totalPolicies || policies.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Central Legal Acts</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Mandatory Enforced</span>
          <p className="text-2xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1">
            {summary?.activeEnforced || policies.filter((p) => p.mandatory).length}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Active across all tenants</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Compliance Health</span>
          <p className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400 mt-1">
            {summary?.complianceScore || 98}%
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">Audit-readiness score</p>
        </div>

        <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
          <span className="text-[10px] uppercase font-bold text-slate-400">Portal Authority</span>
          <p className="text-xs font-bold text-slate-800 dark:text-slate-200 mt-2 truncate">
            {summary?.portalAuthority || 'labour.gov.in'}
          </p>
          <p className="text-[10px] text-slate-400 mt-0.5">Ministry of Labour & Employment</p>
        </div>
      </div>

      {/* Category Pills & Search */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search labor codes, acts, policy codes..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <span className="text-xs text-slate-400">
            Showing {filteredPolicies.length} of {policies.length} policies
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.key}
              onClick={() => setSelectedCategory(cat.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors ${
                selectedCategory === cat.key
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Policies Grid */}
      {filteredPolicies.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <ScrollText className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No statutory policies found</h4>
          <p className="text-xs text-slate-400 mt-1">Try switching categories or clearing search keywords.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredPolicies.map((pol) => (
            <StatutoryPolicyCard
              key={pol._id}
              policy={pol}
              onEdit={(p) => {
                setEditingPolicy(p);
                setShowEditor(true);
              }}
              onDelete={handleDeletePolicy}
            />
          ))}
        </div>
      )}

      {/* Policy Editor Modal */}
      <PolicyEditorModal
        isOpen={showEditor}
        onClose={() => {
          setShowEditor(false);
          setEditingPolicy(null);
        }}
        policy={editingPolicy}
        onSave={handleSavePolicy}
      />
    </div>
  );
};
