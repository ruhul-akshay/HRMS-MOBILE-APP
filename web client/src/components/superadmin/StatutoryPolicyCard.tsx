import React from 'react';
import {
  ScrollText,
  ShieldCheck,
  ExternalLink,
  Edit2,
  Trash2,
  AlertCircle,
  FileCheck2,
  Calendar,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import type { GovernmentPolicy } from '@/types';
import { formatDate } from '@/utils/formatters';

interface StatutoryPolicyCardProps {
  policy: GovernmentPolicy;
  onEdit: (policy: GovernmentPolicy) => void;
  onDelete?: (policyId: string) => void;
  className?: string;
}

export const StatutoryPolicyCard: React.FC<StatutoryPolicyCardProps> = ({
  policy,
  onEdit,
  onDelete,
  className = '',
}) => {
  const getStatusBadgeVariant = (status: string): 'success' | 'warning' | 'indigo' | 'neutral' => {
    switch (status) {
      case 'active':
        return 'success';
      case 'revised':
        return 'warning';
      case 'upcoming_amendment':
        return 'indigo';
      default:
        return 'neutral';
    }
  };

  return (
    <div
      className={`rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between ${className}`}
    >
      <div>
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-2.5">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                {policy.policyCode}
              </span>
              <Badge variant={getStatusBadgeVariant(policy.liveStatus)} size="sm">
                {policy.liveStatus ? policy.liveStatus.replace('_', ' ').toUpperCase() : 'ACTIVE'}
              </Badge>
              {policy.mandatory && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400 border border-rose-200/60 dark:border-rose-900/40">
                  Mandatory Enforced
                </span>
              )}
            </div>

            <h4 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {policy.title}
            </h4>
            <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400 mt-0.5">
              {policy.actName}
            </p>
          </div>
        </div>

        {/* Summary Description */}
        <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-3 mb-3 mt-1 leading-relaxed">
          {policy.summary}
        </p>

        {/* Guidelines bullets if present */}
        {policy.fullGuidelines && policy.fullGuidelines.length > 0 && (
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 mb-4 space-y-1">
            <span className="text-[10px] uppercase tracking-wider font-bold text-slate-400">
              Statutory Key Provisions:
            </span>
            {policy.fullGuidelines.slice(0, 2).map((g, idx) => (
              <p key={idx} className="text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-1.5">
                <span className="text-indigo-500 font-bold">•</span>
                <span className="line-clamp-1">{g}</span>
              </p>
            ))}
          </div>
        )}
      </div>

      {/* Footer controls */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
        {policy.sourceUrl ? (
          <a
            href={policy.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[11px] font-medium text-slate-500 hover:text-indigo-600 flex items-center gap-1 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Ministry Gazette</span>
          </a>
        ) : (
          <span className="text-[11px] text-slate-400">Enforced globally</span>
        )}

        <div className="flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => onEdit(policy)}
            icon={<Edit2 className="w-3.5 h-3.5" />}
          >
            Edit
          </Button>

          {onDelete && (
            <button
              onClick={() => {
                if (confirm(`Unpublish and delete statutory policy "${policy.title}"?`)) {
                  onDelete(policy._id);
                }
              }}
              className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
              title="Delete Policy"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
