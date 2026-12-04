import React, { useState } from 'react';
import {
  ScrollText,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  Save,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { GovernmentPolicy } from '@/types';

interface CompanyComplianceRadarProps {
  policies: GovernmentPolicy[];
  onUpdateCompanyStatus?: (policyId: string, status: string) => Promise<void>;
  onAcknowledgePolicy?: (policyId: string) => Promise<void>;
  className?: string;
}

export const CompanyComplianceRadar: React.FC<CompanyComplianceRadarProps> = ({
  policies,
  onUpdateCompanyStatus,
  onAcknowledgePolicy,
  className = '',
}) => {
  const [selectedCategory, setSelectedCategory] = useState('all');

  const filtered = policies.filter(
    (p) => selectedCategory === 'all' || p.category === selectedCategory
  );

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Category Filter Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {[
          { key: 'all', label: 'All Statutory Acts' },
          { key: 'statutory_benefits', label: 'EPF, ESI & Gratuity' },
          { key: 'labor_code', label: 'Working Hours & OT' },
          { key: 'leave_statutory', label: 'Maternity & Statutory Leaves' },
          { key: 'prevention_harassment', label: 'POSH Act 2013' },
          { key: 'minimum_wages', label: 'Code on Wages' },
        ].map((cat) => (
          <button
            key={cat.key}
            onClick={() => setSelectedCategory(cat.key)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
              selectedCategory === cat.key
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Policies List */}
      <div className="space-y-3">
        {filtered.map((pol) => {
          const control = pol.companyControl;
          const status = control?.complianceStatus || 'compliant';

          return (
            <div
              key={pol._id}
              className="p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                    {pol.policyCode}
                  </span>
                  <Badge variant="indigo" size="sm">
                    {pol.actName}
                  </Badge>
                  {pol.mandatory && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40">
                      Mandatory Enforced
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  {pol.title}
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  {pol.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-slate-400 font-medium">Compliance State:</span>
                  <select
                    value={status}
                    onChange={(e) => onUpdateCompanyStatus && onUpdateCompanyStatus(pol._id, e.target.value)}
                    className="px-2.5 py-1 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="compliant">Compliant (Adhered)</option>
                    <option value="in_progress">Audit In Progress</option>
                    <option value="exempted">Exempted by Headcount</option>
                  </select>
                </div>

                {pol.sourceUrl && (
                  <a
                    href={pol.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 text-slate-400 hover:text-indigo-600 transition-colors"
                    title="View Ministry Gazette"
                  >
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
