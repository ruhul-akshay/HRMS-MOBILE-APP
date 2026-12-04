import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Sparkles } from 'lucide-react';
import { PlatformSettingsView } from '@/components/superadmin/PlatformSettingsView';

export const SuperAdminSettingsPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-xs">
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-purple-50 dark:bg-purple-950/40 text-purple-700 dark:text-purple-400 text-xs font-semibold mb-1">
          <Shield className="w-3.5 h-3.5" />
          <span>System Environment & Node Controls</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-100">
          Platform Settings & Governance
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
          Configure maintenance mode, security policies, backup schedules, and cluster runtime parameters.
        </p>
      </div>

      <PlatformSettingsView
        onNavigateToPolicies={() => navigate('/super-admin/policies')}
      />
    </div>
  );
};
