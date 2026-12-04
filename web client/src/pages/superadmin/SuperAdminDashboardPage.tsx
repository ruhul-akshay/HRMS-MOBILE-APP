import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  CreditCard,
  ScrollText,
  Settings,
  UserCheck,
  BarChart3,
} from 'lucide-react';
import { SuperAdminOverview } from './SuperAdminOverview';
import { SuperAdminCompaniesPage } from './SuperAdminCompaniesPage';
import { SuperAdminPlansPage } from './SuperAdminPlansPage';
import { SuperAdminPoliciesPage } from './SuperAdminPoliciesPage';
import { SuperAdminSettingsPage } from './SuperAdminSettingsPage';
import { SuperAdminReportsPage } from './SuperAdminReportsPage';
import { SuperAdminProfilePage } from './SuperAdminProfilePage';

interface TabItem {
  id: string;
  path: string;
  label: string;
  icon: React.ReactNode;
}

const TABS: TabItem[] = [
  { id: 'overview', path: '/super-admin', label: 'Console Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'companies', path: '/super-admin/companies', label: 'Client Directory', icon: <Building2 className="w-4 h-4" /> },
  { id: 'reports', path: '/super-admin/reports', label: 'Reports & Analytics', icon: <BarChart3 className="w-4 h-4" /> },
  { id: 'plans', path: '/super-admin/plans', label: 'Subscription Plans', icon: <CreditCard className="w-4 h-4" /> },
  { id: 'policies', path: '/super-admin/policies', label: 'Government Policies', icon: <ScrollText className="w-4 h-4" /> },
  { id: 'settings', path: '/super-admin/settings', label: 'Platform Settings', icon: <Settings className="w-4 h-4" /> },
  { id: 'profile', path: '/super-admin/profile', label: 'My Profile', icon: <UserCheck className="w-4 h-4" /> },
];

export const SuperAdminDashboardPage: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

  const getActiveTab = (): string => {
    const pathname = location.pathname;
    if (pathname.includes('/companies')) return 'companies';
    if (pathname.includes('/reports')) return 'reports';
    if (pathname.includes('/plans')) return 'plans';
    if (pathname.includes('/policies')) return 'policies';
    if (pathname.includes('/settings')) return 'settings';
    if (pathname.includes('/profile')) return 'profile';
    return 'overview';
  };

  const activeTab = getActiveTab();

  const handleTabChange = (tabId: string) => {
    const target = TABS.find((t) => t.id === tabId);
    if (target) {
      navigate(target.path);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Navigation Tabs Header */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 border-b border-slate-200 dark:border-slate-800 scrollbar-none">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/30'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Render Current Active Module */}
      {activeTab === 'overview' && (
        <SuperAdminOverview onNavigateTab={handleTabChange} />
      )}
      {activeTab === 'companies' && <SuperAdminCompaniesPage />}
      {activeTab === 'reports' && <SuperAdminReportsPage />}
      {activeTab === 'plans' && <SuperAdminPlansPage />}
      {activeTab === 'policies' && <SuperAdminPoliciesPage />}
      {activeTab === 'settings' && <SuperAdminSettingsPage />}
      {activeTab === 'profile' && <SuperAdminProfilePage />}
    </div>
  );
};

export default SuperAdminDashboardPage;
