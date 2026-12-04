import React, { useState, useMemo } from 'react';
import {
  Building2,
  Search,
  Filter,
  Plus,
  LayoutGrid,
  List,
  ArrowUpDown,
  Users,
  Settings,
  Shield,
} from 'lucide-react';
import { TenantCard } from './TenantCard';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { Company, SubscriptionPlan } from '@/types';
import { formatDate } from '@/utils/formatters';

interface TenantListProps {
  companies: Company[];
  plans?: SubscriptionPlan[];
  onAddCompany: () => void;
  onViewDetails: (company: Company) => void;
  onToggleStatus: (company: Company) => void;
  className?: string;
}

export const TenantList: React.FC<TenantListProps> = ({
  companies,
  plans = [],
  onAddCompany,
  onViewDetails,
  onToggleStatus,
  className = '',
}) => {
  const [search, setSearch] = useState('');
  const [filterPlan, setFilterPlan] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'employees' | 'date'>('name');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const filteredCompanies = useMemo(() => {
    return companies
      .filter((c) => {
        const query = search.toLowerCase();
        const matchesSearch =
          c.name.toLowerCase().includes(query) ||
          (c.email || '').toLowerCase().includes(query) ||
          (c.slug || '').toLowerCase().includes(query) ||
          (c.industry || '').toLowerCase().includes(query);

        const planStr = (c.plan || '').toLowerCase();
        const matchesPlan = filterPlan === 'all' || planStr.includes(filterPlan.toLowerCase());

        const statusStr = (c.status || '').toLowerCase();
        const matchesStatus = filterStatus === 'all' || statusStr === filterStatus.toLowerCase();

        return matchesSearch && matchesPlan && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'employees') {
          const aCount = a.employeeCount ?? (a.stats?.employeeCount || 0);
          const bCount = b.employeeCount ?? (b.stats?.employeeCount || 0);
          return bCount - aCount;
        }
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [companies, search, filterPlan, filterStatus, sortBy]);

  const getPlanBadgeVariant = (p: string): 'purple' | 'indigo' | 'success' | 'neutral' => {
    const s = (p || '').toLowerCase();
    if (s.includes('enterprise')) return 'purple';
    if (s.includes('professional') || s.includes('pro')) return 'indigo';
    if (s.includes('starter')) return 'success';
    return 'neutral';
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Top Filter & Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        {/* Left: Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search organizations by name, domain, email..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        {/* Right: Filters, Views & Action */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Plan Filter */}
          <select
            value={filterPlan}
            onChange={(e) => setFilterPlan(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Plans</option>
            {plans.length > 0 ? (
              plans.map((p) => (
                <option key={p._id || p.code} value={p.name}>
                  {p.name}
                </option>
              ))
            ) : (
              <>
                <option value="enterprise">Enterprise</option>
                <option value="professional">Professional</option>
                <option value="starter">Starter</option>
              </>
            )}
          </select>

          {/* Status Filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive / Trial</option>
            <option value="suspended">Suspended</option>
          </select>

          {/* Sort By */}
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <option value="name">Sort: Name (A-Z)</option>
            <option value="employees">Sort: Member Count</option>
            <option value="date">Sort: Recently Added</option>
          </select>

          {/* View mode toggle */}
          <div className="flex items-center p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'grid'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Grid View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs transition-colors ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-700 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-400 hover:text-slate-600'
              }`}
              title="Table View"
            >
              <List className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Add Client Button */}
          <Button
            variant="primary"
            size="sm"
            onClick={onAddCompany}
            icon={<Plus className="w-4 h-4" />}
            className="bg-indigo-600 hover:bg-indigo-500 text-white"
          >
            Add Client
          </Button>
        </div>
      </div>

      {/* Content Rendering: Grid vs Table */}
      {filteredCompanies.length === 0 ? (
        <div className="p-12 text-center bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800">
          <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <h4 className="text-sm font-bold text-slate-700 dark:text-slate-300">No organizations found</h4>
          <p className="text-xs text-slate-400 mt-1">Try adjusting your filters or search keywords.</p>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredCompanies.map((comp) => (
            <TenantCard
              key={comp._id || comp.id}
              company={comp}
              onViewDetails={onViewDetails}
              onToggleStatus={onToggleStatus}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-x-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 uppercase tracking-wider font-semibold">
                <th className="py-3 px-4">Organization</th>
                <th className="py-3 px-4">Domain / Slug</th>
                <th className="py-3 px-4">Plan Tier</th>
                <th className="py-3 px-4">Seat Utilization</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {filteredCompanies.map((comp) => {
                const isActive = comp.status === 'active';
                const employeeCount = comp.employeeCount ?? (comp.stats?.employeeCount || 10);
                const maxEmployees = comp.maxEmployees || (comp.subscription?.maxEmployees || 50);

                return (
                  <tr
                    key={comp._id || comp.id}
                    className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                          {comp.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">{comp.name}</p>
                          <p className="text-[11px] text-slate-400">{comp.industry || 'Technology'}</p>
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-400">
                      {comp.slug || comp.name.toLowerCase().slice(0, 8)}
                    </td>

                    <td className="py-3 px-4">
                      <Badge variant={getPlanBadgeVariant(comp.plan || 'starter')} size="sm">
                        {(comp.plan || 'STARTER').toUpperCase()}
                      </Badge>
                    </td>

                    <td className="py-3 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-slate-800 dark:text-slate-200">
                          {employeeCount} / {maxEmployees}
                        </span>
                        <div className="w-16 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full"
                            style={{ width: `${Math.min((employeeCount / maxEmployees) * 100, 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    <td className="py-3 px-4">
                      <Badge variant={isActive ? 'success' : 'danger'} size="sm">
                        {isActive ? 'ACTIVE' : 'INACTIVE'}
                      </Badge>
                    </td>

                    <td className="py-3 px-4 text-slate-500">
                      {formatDate(comp.createdAt || new Date().toISOString())}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => onToggleStatus(comp)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium border ${
                            isActive
                              ? 'text-amber-600 border-amber-200 hover:bg-amber-50'
                              : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
                          }`}
                        >
                          {isActive ? 'Suspend' : 'Activate'}
                        </button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => onViewDetails(comp)}
                          icon={<Settings className="w-3.5 h-3.5" />}
                        >
                          Manage
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
