import React, { useState, useEffect } from 'react';
import {
  Building2,
  Users,
  ShieldCheck,
  ToggleLeft,
  ToggleRight,
  Settings,
  CreditCard,
  UserPlus,
  AlertTriangle,
  CheckCircle2,
  Save,
  Trash2,
  Wallet,
  FileText,
  UserCheck,
  Star,
  MapPin,
  Fingerprint,
  BarChart,
  Code2,
  Globe,
  Mail,
  Phone,
  ExternalLink,
} from 'lucide-react';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import type { Company, SubscriptionPlan } from '@/types';
import { formatDate } from '@/utils/formatters';

interface TenantDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  company: Company | any | null;
  plans: SubscriptionPlan[];
  onUpdateFeatures: (companyId: string, features: Record<string, boolean>) => Promise<void>;
  onUpdatePlan: (companyId: string, planCode: string, maxEmployees: number, planId?: string) => Promise<void>;
  onToggleStatus: (company: any) => Promise<void>;
  onAddAdmin: (companyId: string, data: { firstName: string; lastName?: string; email: string; password?: string }) => Promise<void>;
  onDeleteCompany?: (companyId: string) => Promise<void>;
}

const FEATURE_DEFINITIONS = [
  { key: 'payroll', label: 'Payroll & Automated Payslips', icon: Wallet, color: 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40' },
  { key: 'documents', label: 'HR Document Vault & Verification', icon: FileText, color: 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40' },
  { key: 'recruitment', label: 'Recruitment & Candidate ATS', icon: UserCheck, color: 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-950/40' },
  { key: 'performance', label: 'Performance Reviews & KPIs', icon: Star, color: 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40' },
  { key: 'geoFencing', label: 'GPS Geo-Fenced Mobile Attendance', icon: MapPin, color: 'text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40' },
  { key: 'biometricSync', label: 'Biometric Scanner Hardware Sync', icon: Fingerprint, color: 'text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-950/40' },
  { key: 'customReports', label: 'Custom Workforce Analytics & Exports', icon: BarChart, color: 'text-violet-600 dark:text-violet-400 bg-violet-50 dark:bg-violet-950/40' },
  { key: 'apiAccess', label: 'Enterprise REST API Access', icon: Code2, color: 'text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800' },
];

export const TenantDetailModal: React.FC<TenantDetailModalProps> = ({
  isOpen,
  onClose,
  company,
  plans,
  onUpdateFeatures,
  onUpdatePlan,
  onToggleStatus,
  onAddAdmin,
  onDeleteCompany,
}) => {
  const [activeTab, setActiveTab] = useState<'features' | 'subscription' | 'admin' | 'overview'>('features');

  // Feature flags state
  const [features, setFeatures] = useState<Record<string, boolean>>({
    payroll: true,
    documents: true,
    recruitment: true,
    performance: true,
    geoFencing: true,
    biometricSync: true,
    customReports: true,
    apiAccess: true,
  });
  const [featuresSaving, setFeaturesSaving] = useState(false);

  // Plan state
  const [selectedPlan, setSelectedPlan] = useState('enterprise');
  const [maxEmployees, setMaxEmployees] = useState(50);
  const [planSaving, setPlanSaving] = useState(false);

  // Admin form state
  const [adminFirstName, setAdminFirstName] = useState('');
  const [adminLastName, setAdminLastName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('123456');
  const [addingAdmin, setAddingAdmin] = useState(false);
  const [adminSuccess, setAdminSuccess] = useState('');

  // Status toggle
  const [statusLoading, setStatusLoading] = useState(false);

  useEffect(() => {
    if (company) {
      if (company.features) {
        setFeatures({
          payroll: true,
          documents: true,
          recruitment: true,
          performance: true,
          geoFencing: true,
          biometricSync: true,
          customReports: true,
          apiAccess: true,
          ...company.features,
        });
      }
      const resolvedPlanId =
        typeof company.planId === 'object' ? company.planId?._id : company.planId;
      const matched = plans.find(
        (p) =>
          (resolvedPlanId && p._id === resolvedPlanId) ||
          p.code?.toLowerCase() === (company.plan || '').toLowerCase() ||
          p.name?.toLowerCase() === (company.plan || '').toLowerCase()
      );
      setSelectedPlan(matched?.code || company.plan || plans[0]?.code || 'enterprise');
      setMaxEmployees(company.maxEmployees || company.subscription?.maxEmployees || matched?.maxEmployees || 50);
      setAdminSuccess('');
    }
  }, [company]);

  if (!company) return null;

  const isActive = company.status === 'active';

  const handleToggleFeature = (key: string) => {
    setFeatures((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSaveFeatures = async () => {
    try {
      setFeaturesSaving(true);
      await onUpdateFeatures(company._id || company.id, features);
    } finally {
      setFeaturesSaving(false);
    }
  };

  const handleSavePlan = async () => {
    try {
      setPlanSaving(true);
      const matched = plans.find(
        (p) => p.code === selectedPlan || p.name === selectedPlan
      );
      await onUpdatePlan(company._id || company.id, selectedPlan, maxEmployees, matched?._id);
    } finally {
      setPlanSaving(false);
    }
  };

  const handleStatusToggle = async () => {
    try {
      setStatusLoading(true);
      await onToggleStatus(company);
    } finally {
      setStatusLoading(false);
    }
  };

  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminFirstName.trim() || !adminEmail.trim()) return;

    try {
      setAddingAdmin(true);
      await onAddAdmin(company._id || company.id, {
        firstName: adminFirstName.trim(),
        lastName: adminLastName.trim(),
        email: adminEmail.trim(),
        password: adminPassword.trim() || '123456',
      });
      setAdminSuccess(`Admin account created for ${adminFirstName} (${adminEmail})`);
      setAdminFirstName('');
      setAdminLastName('');
      setAdminEmail('');
    } catch (err: any) {
      alert(err?.response?.data?.message || err?.message || 'Failed to create admin');
    } finally {
      setAddingAdmin(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={company.name}
      description={`Workspace: ${company.slug || 'astpl'} • Plan: ${(company.plan || 'enterprise').toUpperCase()}`}
      size="2xl"
    >
      <div className="space-y-5">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto scrollbar-none">
          <button
            onClick={() => setActiveTab('features')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'features'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            Module Feature Flags
          </button>

          <button
            onClick={() => setActiveTab('subscription')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'subscription'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" />
            Plan & Seats
          </button>

          <button
            onClick={() => setActiveTab('admin')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'admin'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            Assign Client Admin
          </button>

          <button
            onClick={() => setActiveTab('overview')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
              activeTab === 'overview'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Building2 className="w-3.5 h-3.5" />
            Overview & Status
          </button>
        </div>

        {/* TAB 1: MODULE FEATURE FLAGS */}
        {activeTab === 'features' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  Granular Module Permission Matrix
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Enable or disable HR and enterprise features for this specific organization in real-time.
                </p>
              </div>

              <Button
                variant="primary"
                size="sm"
                onClick={handleSaveFeatures}
                disabled={featuresSaving}
                icon={<Save className="w-3.5 h-3.5" />}
              >
                {featuresSaving ? 'Saving...' : 'Save Flags'}
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {FEATURE_DEFINITIONS.map((feat) => {
                const isEnabled = !!features[feat.key];
                const IconComponent = feat.icon;

                return (
                  <div
                    key={feat.key}
                    onClick={() => handleToggleFeature(feat.key)}
                    className={`p-3 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 ${
                      isEnabled
                        ? 'border-indigo-300 dark:border-indigo-800 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-xs'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${feat.color}`}>
                        <IconComponent className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                          {feat.label}
                        </p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          {isEnabled ? 'Active for all employees' : 'Disabled / Hidden'}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-indigo-600 dark:text-indigo-400">
                      {isEnabled ? (
                        <ToggleRight className="w-6 h-6 text-indigo-600" />
                      ) : (
                        <ToggleLeft className="w-6 h-6 text-slate-400" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: SUBSCRIPTION & SEAT ALLOCATION */}
        {activeTab === 'subscription' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Tenant Subscription Tier & Employee Seats
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Modify pricing tier limits and max employee headcount caps.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Subscription Tier
                </label>
                <select
                  value={selectedPlan}
                  onChange={(e) => {
                    const code = e.target.value;
                    setSelectedPlan(code);
                    const matched = plans.find((p) => p.code === code || p.name === code);
                    if (matched?.maxEmployees) {
                      setMaxEmployees(matched.maxEmployees);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {plans.length > 0 ? (
                    plans.map((p) => (
                      <option key={p._id || p.code} value={p.code || p.name}>
                        {p.name} ({p.maxEmployees ? `${p.maxEmployees} seats` : 'Unlimited'} · ₹{p.price})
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
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Max Employee Seats
                </label>
                <input
                  type="number"
                  min={5}
                  max={5000}
                  value={maxEmployees}
                  onChange={(e) => setMaxEmployees(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <Button
                variant="primary"
                size="sm"
                onClick={handleSavePlan}
                disabled={planSaving}
                icon={<Save className="w-3.5 h-3.5" />}
              >
                {planSaving ? 'Updating...' : 'Update Plan & Limits'}
              </Button>
            </div>
          </div>
        )}

        {/* TAB 3: ASSIGN TENANT ADMIN */}
        {activeTab === 'admin' && (
          <div className="space-y-4">
            <div>
              <h4 className="text-xs font-bold text-slate-900 dark:text-slate-100">
                Initialize Dedicated Tenant Administrator
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Create executive credentials for this client company to manage HR & payroll.
              </p>
            </div>

            {adminSuccess && (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300 font-medium flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{adminSuccess}</span>
              </div>
            )}

            <form onSubmit={handleCreateAdmin} className="space-y-3 p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    First Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={adminFirstName}
                    onChange={(e) => setAdminFirstName(e.target.value)}
                    placeholder="e.g. Rahul"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Last Name
                  </label>
                  <input
                    type="text"
                    value={adminLastName}
                    onChange={(e) => setAdminLastName(e.target.value)}
                    placeholder="e.g. Sharma"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Admin Email Address <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    placeholder="admin@tenant.com"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Temporary Password
                  </label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    placeholder="Defaults to 123456"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <Button
                  variant="primary"
                  size="sm"
                  type="submit"
                  disabled={addingAdmin}
                  icon={<UserPlus className="w-3.5 h-3.5" />}
                >
                  {addingAdmin ? 'Creating...' : 'Register Administrator'}
                </Button>
              </div>
            </form>
          </div>
        )}

        {/* TAB 4: OVERVIEW & STATUS */}
        {activeTab === 'overview' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Organization & Digital Identity */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Client Organization</span>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400">Workspace Slug:</span>
                  <span className="font-mono">{company.slug || 'astpl'}</span>
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400">Industry:</span>
                  <span>{company.industry || 'Technology'}</span>
                </p>
                {company.website && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Globe className="w-3 h-3 text-indigo-500" />
                      Website:
                    </span>
                    <a
                      href={company.website.startsWith('http') ? company.website : `https://${company.website}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-indigo-600 dark:text-indigo-400 hover:underline flex items-center gap-1 font-medium truncate max-w-[170px]"
                    >
                      <span>{company.website.replace(/^https?:\/\//, '')}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                  </p>
                )}
                {(company.address?.city || company.address?.country) && (
                  <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                    <span className="text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-rose-500" />
                      Headquarters:
                    </span>
                    <span>
                      {[company.address?.city, company.address?.country].filter(Boolean).join(', ')}
                    </span>
                  </p>
                )}
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400">Enrolled Since:</span>
                  <span>{formatDate(company.createdAt || new Date().toISOString())}</span>
                </p>
              </div>

              {/* Primary Contact Person */}
              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 space-y-2">
                <span className="text-[10px] text-slate-400 uppercase font-semibold">Primary Contact Person</span>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400">Contact Name:</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {company.contactPerson?.name ||
                      (company.contactPerson?.firstName
                        ? `${company.contactPerson.firstName} ${company.contactPerson.lastName || ''}`.trim()
                        : 'Primary Representative')}
                  </span>
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Mail className="w-3 h-3 text-slate-400" />
                    Official Email:
                  </span>
                  <a
                    href={`mailto:${company.contactPerson?.email || company.email || ''}`}
                    className="text-indigo-600 dark:text-indigo-400 hover:underline truncate max-w-[170px]"
                  >
                    {company.contactPerson?.email || company.email || 'N/A'}
                  </a>
                </p>
                <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center justify-between">
                  <span className="text-slate-400 flex items-center gap-1">
                    <Phone className="w-3 h-3 text-slate-400" />
                    Phone:
                  </span>
                  <span>{company.contactPerson?.phone || company.phone || 'N/A'}</span>
                </p>
                <div className="pt-2 border-t border-slate-200/60 dark:border-slate-700/60 flex items-center justify-between">
                  <span className="text-xs text-slate-400">Account State:</span>
                  <Badge variant={isActive ? 'success' : 'danger'} size="sm">
                    {company.status?.toUpperCase() || 'ACTIVE'}
                  </Badge>
                </div>
              </div>
            </div>

            {/* Operating State & Actions */}
            <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h5 className="text-xs font-bold text-slate-900 dark:text-slate-100">Client Access Control</h5>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isActive
                    ? 'Active client organization. Users and administrators have normal access.'
                    : 'Suspended client organization. Organization users cannot log in.'}
                </p>
              </div>
              <Button
                variant={isActive ? 'danger' : 'primary'}
                size="sm"
                className="text-xs shrink-0"
                onClick={handleStatusToggle}
                disabled={statusLoading}
              >
                {isActive ? 'Suspend Client Access' : 'Reactivate Client'}
              </Button>
            </div>

            {/* Danger Zone */}
            {onDeleteCompany && (
              <div className="p-4 rounded-2xl border border-rose-200 dark:border-rose-900/50 bg-rose-50/40 dark:bg-rose-950/20 flex items-center justify-between gap-3">
                <div>
                  <h5 className="text-xs font-bold text-rose-700 dark:text-rose-400">Danger Zone</h5>
                  <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80">
                    Irrevocably purge this client organization and all associated employee records.
                  </p>
                </div>
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    if (confirm(`Are you absolutely sure you want to permanently delete "${company.name}"?`)) {
                      onDeleteCompany(company._id || company.id);
                      onClose();
                    }
                  }}
                  icon={<Trash2 className="w-3.5 h-3.5" />}
                >
                  Purge Client
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
};
