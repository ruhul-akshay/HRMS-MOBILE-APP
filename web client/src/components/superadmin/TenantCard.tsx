import React from 'react';
import {
  Building2,
  Users,
  ExternalLink,
  Shield,
  Settings,
  MoreVertical,
  CheckCircle,
  AlertTriangle,
  Clock,
  Sparkles,
  Globe,
  User,
  Phone,
  Mail,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { Company } from '@/types';
import { formatDate } from '@/utils/formatters';

interface TenantCardProps {
  company: Company | any;
  onViewDetails: (company: any) => void;
  onToggleStatus: (company: any) => void;
  className?: string;
}

export const TenantCard: React.FC<TenantCardProps> = ({
  company,
  onViewDetails,
  onToggleStatus,
  className = '',
}) => {
  const plan = (company.plan || 'starter').toLowerCase();
  const isActive = company.status === 'active';
  const employeeCount = company.employeeCount ?? (company.stats?.employeeCount || 10);
  const maxEmployees = company.maxEmployees || (company.subscription?.maxEmployees || 50);
  const usagePercent = Math.min(Math.round((employeeCount / maxEmployees) * 100), 100);

  const getPlanBadgeVariant = (p: string): 'purple' | 'indigo' | 'success' | 'neutral' => {
    if (p.includes('enterprise')) return 'purple';
    if (p.includes('professional') || p.includes('pro')) return 'indigo';
    if (p.includes('starter') || p.includes('growth')) return 'success';
    return 'neutral';
  };

  const getInitials = (name: string) => {
    if (!name) return 'CO';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div
      className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition-all duration-200 flex flex-col justify-between group ${className}`}
    >
      <div>
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-violet-600 text-white flex items-center justify-center font-bold text-sm shadow-md shadow-indigo-600/20 shrink-0">
              {getInitials(company.name)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-bold text-sm sm:text-base text-slate-900 dark:text-slate-100 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors line-clamp-1">
                  {company.name}
                </h4>
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isActive ? 'bg-emerald-500' : 'bg-rose-500'
                  }`}
                  title={isActive ? 'Active Tenant' : 'Inactive / Suspended'}
                />
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                slug: <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">{company.slug || company.name.toLowerCase().slice(0, 8)}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <Badge variant={getPlanBadgeVariant(plan)} size="sm">
              {company.plan ? company.plan.toUpperCase() : 'ENTERPRISE'}
            </Badge>
          </div>
        </div>

        {/* Client Details */}
        <div className="space-y-2.5 mb-4">
          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="text-slate-400 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-indigo-500" /> Contact:
            </span>
            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate max-w-[170px]">
              {company.contactPerson?.name || company.contactName || 'Primary Admin'}
            </span>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="text-slate-400 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-slate-400" /> Email:
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[170px]">
              {company.contactPerson?.email || company.email || company.adminEmail || 'admin@' + (company.slug || 'client.com')}
            </span>
          </div>

          {company.website ? (
            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="text-slate-400 flex items-center gap-1">
                <Globe className="w-3.5 h-3.5 text-blue-500" /> Website:
              </span>
              <a
                href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                target="_blank"
                rel="noreferrer"
                className="font-medium text-blue-600 hover:underline truncate max-w-[170px]"
                onClick={(e) => e.stopPropagation()}
              >
                {company.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          ) : null}

          <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
            <span className="text-slate-400 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-slate-400" /> Industry:
            </span>
            <span className="font-medium text-slate-700 dark:text-slate-300 truncate max-w-[170px]">
              {company.industry || 'Enterprise Technology'}
            </span>
          </div>

          {/* Seat Capacity Bar */}
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="text-slate-400 flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Seat Capacity
              </span>
              <span className="font-semibold text-slate-800 dark:text-slate-200">
                {employeeCount} / {maxEmployees} ({usagePercent}%)
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  usagePercent > 90 ? 'bg-amber-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <span className="text-[11px] text-slate-400">
          Added {formatDate(company.createdAt || new Date().toISOString())}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onToggleStatus(company)}
            className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
              isActive
                ? 'text-amber-600 border-amber-200 hover:bg-amber-50 dark:hover:bg-amber-950/30 dark:border-amber-900/40'
                : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 dark:border-emerald-900/40'
            }`}
          >
            {isActive ? 'Suspend' : 'Activate'}
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => onViewDetails(company)}
            icon={<Settings className="w-3.5 h-3.5" />}
          >
            Manage
          </Button>
        </div>
      </div>
    </div>
  );
};
