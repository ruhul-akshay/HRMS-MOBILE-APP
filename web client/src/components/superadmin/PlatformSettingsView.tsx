import React, { useState, useEffect } from 'react';
import {
  Wrench,
  UserPlus,
  Mail,
  Shield,
  KeyRound,
  CloudUpload,
  Server,
  ToggleLeft,
  ToggleRight,
  Sliders,
  Save,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { Modal } from '@/components/common/Modal';
import { useToast } from '@/contexts/ToastContext';
import { superAdminService } from '@/services/superadmin.service';

interface PlatformSettingsViewProps {
  onNavigateToPolicies?: () => void;
  className?: string;
}

interface PlatformSettingsState {
  maintenance: boolean;
  newRegistrations: boolean;
  emailNotifications: boolean;
  auditLog: boolean;
  twoFactor: boolean;
  autoBackup: boolean;
  platformName: string;
  supportEmail: string;
}

export const PlatformSettingsView: React.FC<PlatformSettingsViewProps> = ({
  onNavigateToPolicies,
  className = '',
}) => {
  const { success, error: toastError } = useToast();

  const [loading, setLoading] = useState(true);
  const [savingIdentity, setSavingIdentity] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [confirmMaintenanceOpen, setConfirmMaintenanceOpen] = useState(false);

  const [settings, setSettings] = useState<PlatformSettingsState>({
    maintenance: false,
    newRegistrations: true,
    emailNotifications: true,
    auditLog: true,
    twoFactor: false,
    autoBackup: true,
    platformName: 'Akshay HRMS Suite',
    supportEmail: 'support@akshay.com',
  });

  // Global Feature Flags from MongoDB
  const [features, setFeatures] = useState<any[]>([]);
  const [featuresLoading, setFeaturesLoading] = useState(true);
  const [togglingFeatureKey, setTogglingFeatureKey] = useState<string | null>(null);

  const loadSettingsAndFeatures = async () => {
    try {
      setLoading(true);
      setFeaturesLoading(true);
      const [settingsRes, featuresRes] = await Promise.allSettled([
        superAdminService.getSettings(),
        superAdminService.getFeatures(),
      ]);

      if (settingsRes.status === 'fulfilled' && settingsRes.value?.data) {
        const d = settingsRes.value.data;
        setSettings({
          maintenance: !!d.maintenance,
          newRegistrations: d.newRegistrations !== false,
          emailNotifications: d.emailNotifications !== false,
          auditLog: d.auditLog !== false,
          twoFactor: !!d.twoFactor,
          autoBackup: d.autoBackup !== false,
          platformName: d.platformName || 'Akshay HRMS Suite',
          supportEmail: d.supportEmail || 'support@akshay.com',
        });
      }

      if (featuresRes.status === 'fulfilled' && Array.isArray(featuresRes.value?.data)) {
        setFeatures(featuresRes.value.data);
      }
    } catch (err) {
      console.error('Failed to load platform settings:', err);
    } finally {
      setLoading(false);
      setFeaturesLoading(false);
    }
  };

  useEffect(() => {
    loadSettingsAndFeatures();
  }, []);

  const persistSettingToggle = async (
    key: 'maintenance' | 'newRegistrations' | 'emailNotifications' | 'auditLog' | 'twoFactor' | 'autoBackup'
  ) => {
    const nextValue = !settings[key];
    setSettings((prev) => ({ ...prev, [key]: nextValue }));
    setTogglingKey(key);

    try {
      await superAdminService.updateSettings({ [key]: nextValue });
      success(`Saved "${key}" setting.`);
    } catch (err: any) {
      setSettings((prev) => ({ ...prev, [key]: !nextValue }));
      toastError(err?.response?.data?.message || 'Failed to persist platform setting.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleToggleClick = (
    key: 'maintenance' | 'newRegistrations' | 'emailNotifications' | 'auditLog' | 'twoFactor' | 'autoBackup'
  ) => {
    if (key === 'maintenance') {
      setConfirmMaintenanceOpen(true);
      return;
    }
    void persistSettingToggle(key);
  };

  const handleSaveIdentity = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingIdentity(true);
      await superAdminService.updateSettings({
        platformName: settings.platformName.trim() || 'Akshay HRMS Suite',
        supportEmail: settings.supportEmail.trim() || 'support@akshay.com',
      });
      success('Platform identity updated and persisted!');
    } catch (err: any) {
      toastError(err?.response?.data?.message || 'Failed to save platform identity.');
    } finally {
      setSavingIdentity(false);
    }
  };

  const handleToggleGlobalFeature = async (feat: any) => {
    const nextState = !feat.isEnabled;
    setTogglingFeatureKey(feat.key);
    setFeatures((prev) =>
      prev.map((f) => (f.key === feat.key ? { ...f, isEnabled: nextState } : f))
    );

    try {
      await superAdminService.toggleFeature(feat.key, nextState, 'Super Admin global platform toggle');
      success(`${feat.name} ${nextState ? 'enabled' : 'disabled'} globally.`);
    } catch (err: any) {
      setFeatures((prev) =>
        prev.map((f) => (f.key === feat.key ? { ...f, isEnabled: !nextState } : f))
      );
      toastError(err?.response?.data?.message || 'Failed to update global feature flag.');
    } finally {
      setTogglingFeatureKey(null);
    }
  };

  const systemSpecs = [
    { label: 'Platform Engine', value: 'ASTPL Multi-Tenant SaaS v1.0.0' },
    { label: 'API Gateway', value: 'Express.js REST v1' },
    { label: 'Database Cluster', value: 'MongoDB Atlas (Mongoose 8)' },
    { label: 'Authentication', value: 'Dual JWT + Rolling Refresh Tokens' },
    { label: 'Tenant Isolation', value: 'Strict companyId Middleware Scope' },
    { label: 'Compliance Standard', value: 'Ministry of Labour & Employment' },
  ];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Platform Identity Form */}
      <form
        onSubmit={handleSaveIdentity}
        className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Server className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Platform Branding & Support Contact
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Persisted across the header and Super Admin workspace.
            </p>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={savingIdentity}
            icon={<Save className="w-3.5 h-3.5" />}
          >
            Save Identity
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Platform Display Name
            </label>
            <input
              type="text"
              value={settings.platformName}
              onChange={(e) => setSettings((p) => ({ ...p, platformName: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Global Support Email
            </label>
            <input
              type="email"
              value={settings.supportEmail}
              onChange={(e) => setSettings((p) => ({ ...p, supportEmail: e.target.value }))}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>
      </form>

      {/* Platform Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Wrench className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              Platform Runtime Controls
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Global runtime flags stored in MongoDB and audited automatically.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadSettingsAndFeatures}
            icon={<RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />}
          >
            Sync
          </Button>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {[
            {
              key: 'maintenance' as const,
              title: 'Maintenance Mode',
              desc: settings.maintenance
                ? 'Platform is in maintenance mode. Tenant access restricted.'
                : 'Platform is operational across all client clusters.',
              icon: Wrench,
              iconClass: settings.maintenance
                ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400'
                : 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
              activeColor: 'text-rose-600',
            },
            {
              key: 'newRegistrations' as const,
              title: 'Allow Tenant Self-Registration',
              desc: 'Permit prospective companies to register from onboarding portal.',
              icon: UserPlus,
              iconClass: 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400',
              activeColor: 'text-indigo-600',
            },
            {
              key: 'emailNotifications' as const,
              title: 'System-Wide Email Notifications',
              desc: 'Trigger SMTP alerts for approvals, leave requests, and payroll.',
              icon: Mail,
              iconClass: 'bg-amber-100 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400',
              activeColor: 'text-indigo-600',
            },
            {
              key: 'auditLog' as const,
              title: 'Comprehensive Audit Logging',
              desc: 'Record Super Admin and Tenant Admin actions to audit store.',
              icon: Shield,
              iconClass: 'bg-purple-100 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400',
              activeColor: 'text-indigo-600',
            },
            {
              key: 'twoFactor' as const,
              title: 'Enforce Two-Factor Authentication (2FA)',
              desc: 'Require OTP verification for Tenant Administrators upon login.',
              icon: KeyRound,
              iconClass: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400',
              activeColor: 'text-indigo-600',
            },
            {
              key: 'autoBackup' as const,
              title: 'Automated Nightly Database Backup',
              desc: 'Scheduled incremental database snapshot at 02:00 AM IST.',
              icon: CloudUpload,
              iconClass: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-950/60 dark:text-cyan-400',
              activeColor: 'text-indigo-600',
            },
          ].map((item) => {
            const IconComp = item.icon;
            const val = settings[item.key];
            return (
              <div key={item.key} className="py-3.5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconClass}`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100">{item.title}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.desc}</p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={togglingKey === item.key}
                  onClick={() => handleToggleClick(item.key)}
                  className="shrink-0 cursor-pointer disabled:opacity-50"
                  aria-label={`Toggle ${item.title}`}
                >
                  {val ? (
                    <ToggleRight className={`w-8 h-8 ${item.activeColor}`} />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-400" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Global Feature Matrix */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-600 dark:text-purple-400" />
              Global Default Feature Flags
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enable or disable HRMS capabilities platform-wide ({features.filter((f) => f.isEnabled).length}/{features.length} enabled).
            </p>
          </div>
          {onNavigateToPolicies && (
            <Button variant="outline" size="sm" onClick={onNavigateToPolicies}>
              Statutory Policies
            </Button>
          )}
        </div>

        {featuresLoading ? (
          <div className="py-8 text-center text-xs text-slate-400">Loading global feature registry...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {features.map((feat) => (
              <div
                key={feat.key}
                className="p-3.5 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/30 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                      {feat.name}
                    </p>
                    <Badge variant="neutral" size="sm">{feat.category}</Badge>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                    {feat.description}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={togglingFeatureKey === feat.key}
                  onClick={() => handleToggleGlobalFeature(feat)}
                  className="shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {feat.isEnabled ? (
                    <ToggleRight className="w-7 h-7 text-indigo-600" />
                  ) : (
                    <ToggleLeft className="w-7 h-7 text-slate-400" />
                  )}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Cluster Specifications */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-6 shadow-xs">
        <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-1 flex items-center gap-2">
          <Server className="w-4 h-4 text-slate-700 dark:text-slate-300" />
          Cluster Specifications & Node Topology
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Environment architecture powering the HRMS multi-tenant engine.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {systemSpecs.map((spec, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3"
            >
              <span className="text-xs text-slate-500 dark:text-slate-400">{spec.label}</span>
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 font-mono text-right">
                {spec.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Maintenance Confirmation Modal */}
      <Modal
        isOpen={confirmMaintenanceOpen}
        onClose={() => setConfirmMaintenanceOpen(false)}
        title={settings.maintenance ? 'Disable Maintenance Mode?' : 'Enable Maintenance Mode?'}
        description={
          settings.maintenance
            ? 'This will restore normal platform access for all tenant organizations.'
            : 'CAUTION: Enabling Maintenance Mode restricts access for non-superadmin users across tenant organizations.'
        }
        size="sm"
      >
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={() => setConfirmMaintenanceOpen(false)}>
            Cancel
          </Button>
          <Button
            variant={settings.maintenance ? 'primary' : 'danger'}
            size="sm"
            onClick={() => {
              setConfirmMaintenanceOpen(false);
              void persistSettingToggle('maintenance');
            }}
          >
            {settings.maintenance ? 'Restore Access' : 'Enable Maintenance'}
          </Button>
        </div>
      </Modal>
    </div>
  );
};
