import React, { useState, useEffect } from 'react';
import { ScrollText, Save, ExternalLink } from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import type { GovernmentPolicy } from '@/types';

interface PolicyEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  policy?: GovernmentPolicy | null;
  onSave: (data: Partial<GovernmentPolicy>) => Promise<void>;
}

const CATEGORIES = [
  { value: 'statutory_benefits', label: 'EPF, ESI & Gratuity' },
  { value: 'labor_code', label: 'Working Hours & OT' },
  { value: 'leave_statutory', label: 'Maternity & Statutory Leaves' },
  { value: 'prevention_harassment', label: 'POSH Act 2013' },
  { value: 'minimum_wages', label: 'Code on Wages' },
  { value: 'wfh_remote', label: 'Remote / WFH Rules' },
  { value: 'taxation', label: 'Income Tax TDS' },
];

export const PolicyEditorModal: React.FC<PolicyEditorModalProps> = ({
  isOpen,
  onClose,
  policy,
  onSave,
}) => {
  const [policyCode, setPolicyCode] = useState('');
  const [title, setTitle] = useState('');
  const [actName, setActName] = useState('');
  const [category, setCategory] = useState('statutory_benefits');
  const [summary, setSummary] = useState('');
  const [guidelines, setGuidelines] = useState('');
  const [mandatory, setMandatory] = useState(true);
  const [liveStatus, setLiveStatus] = useState<'active' | 'revised' | 'upcoming_amendment'>('active');
  const [sourceUrl, setSourceUrl] = useState('https://labour.gov.in');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (policy) {
      setPolicyCode(policy.policyCode || '');
      setTitle(policy.title || '');
      setActName(policy.actName || '');
      setCategory(policy.category || 'statutory_benefits');
      setSummary(policy.summary || '');
      setGuidelines(
        Array.isArray(policy.fullGuidelines)
          ? policy.fullGuidelines.join('\n')
          : ''
      );
      setMandatory(policy.mandatory !== false);
      setLiveStatus(policy.liveStatus || 'active');
      setSourceUrl(policy.sourceUrl || 'https://labour.gov.in');
    } else {
      setPolicyCode('');
      setTitle('');
      setActName('');
      setCategory('statutory_benefits');
      setSummary('');
      setGuidelines('');
      setMandatory(true);
      setLiveStatus('active');
      setSourceUrl('https://labour.gov.in');
    }
  }, [policy, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!policyCode.trim() || !title.trim() || !actName.trim() || !summary.trim()) {
      setError('Please provide Policy Code, Title, Act Name, and Summary.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const guidelinesList = guidelines
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await onSave({
        policyCode: policyCode.trim().toUpperCase(),
        title: title.trim(),
        actName: actName.trim(),
        category: category as any,
        summary: summary.trim(),
        fullGuidelines: guidelinesList.length > 0 ? guidelinesList : [summary.trim()],
        mandatory,
        liveStatus,
        sourceUrl: sourceUrl.trim() || 'https://labour.gov.in',
      });

      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.message || err?.message || 'Failed to save statutory policy.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={policy ? `Edit Policy: ${policy.title}` : 'Publish New Statutory Policy'}
      description="Update national labor regulations, statutory guidelines, and tenant compliance enforcement."
      size="xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/40 text-xs text-rose-600 dark:text-rose-400 font-medium">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Policy Code <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={policyCode}
              onChange={(e) => setPolicyCode(e.target.value.toUpperCase())}
              placeholder="e.g. PF_SCHEME_1952"
              className="w-full px-3 py-2 text-xs font-mono uppercase rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Regulatory Category <span className="text-rose-500">*</span>
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Policy Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. EPF & EPS Contribution Norms"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Official Act Name <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={actName}
              onChange={(e) => setActName(e.target.value)}
              placeholder="e.g. Employees' Provident Funds Act, 1952"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Executive Summary <span className="text-rose-500">*</span>
          </label>
          <textarea
            rows={2}
            required
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Statutory summary explaining requirements, employee thresholds, and wage wage caps..."
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            Detailed Guidelines & Provisions (one per line)
          </label>
          <textarea
            rows={3}
            value={guidelines}
            onChange={(e) => setGuidelines(e.target.value)}
            placeholder="12% basic wage employee contribution&#10;12% employer matching contribution&#10;Remittance due by 15th of following calendar month"
            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 font-mono"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Live Gazette Status
            </label>
            <select
              value={liveStatus}
              onChange={(e) => setLiveStatus(e.target.value as any)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="active">Active Enforced Standard</option>
              <option value="revised">Revised / Updated Gazette</option>
              <option value="upcoming_amendment">Upcoming Parliamentary Amendment</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Official Ministry Gazette URL
            </label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://labour.gov.in"
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={mandatory}
              onChange={(e) => setMandatory(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300 dark:border-slate-700"
            />
            <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              Mandatory statutory policy (Enforced on all client tenant companies)
            </span>
          </label>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" type="button" onClick={onClose}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              type="submit"
              disabled={loading}
              icon={<Save className="w-4 h-4" />}
            >
              {loading ? 'Saving...' : 'Save Policy'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
