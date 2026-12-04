import React, { useState, useEffect, useCallback } from 'react';
import {
  Settings,
  Users,
  Clock,
  FileText,
  DollarSign,
  CreditCard,
  BarChart2,
  Bell,
  CheckSquare,
  Search,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  Shield,
} from 'lucide-react';
import { adminFeatureService, type Feature } from '@/services/admin.service';
import { useAuth } from '@/contexts/AuthContext';

// ─── Category Configuration ───────────────────────────────────────────────────

const CATEGORIES: Record<string, { label: string; icon: React.ElementType; color: string }> = {
  employee: { label: 'Employee Management', icon: Users, color: 'text-blue-600 bg-blue-50' },
  attendance: { label: 'Attendance', icon: Clock, color: 'text-green-600 bg-green-50' },
  leave: { label: 'Leave Management', icon: FileText, color: 'text-amber-600 bg-amber-50' },
  payroll: { label: 'Payroll', icon: DollarSign, color: 'text-emerald-600 bg-emerald-50' },
  loans: { label: 'Loans & Expenses', icon: CreditCard, color: 'text-purple-600 bg-purple-50' },
  reports: { label: 'Reports & Analytics', icon: BarChart2, color: 'text-indigo-600 bg-indigo-50' },
  notifications: { label: 'Notifications', icon: Bell, color: 'text-pink-600 bg-pink-50' },
  approvals: { label: 'Approvals', icon: CheckSquare, color: 'text-orange-600 bg-orange-50' },
  recruitment: { label: 'Recruitment', icon: Users, color: 'text-cyan-600 bg-cyan-50' },
  system: { label: 'System', icon: Settings, color: 'text-gray-600 bg-gray-50' },
};

// ─── Feature Row Component ────────────────────────────────────────────────────

interface FeatureRowProps {
  feature: Feature;
  onToggle: (key: string, currentState: boolean) => void;
  userRole: string;
  isToggling: boolean;
}

const FeatureRow: React.FC<FeatureRowProps> = ({ feature, onToggle, userRole, isToggling }) => {
  const canToggle = !feature.isCritical && feature.canBeDisabledBy.includes(userRole);

  return (
    <div className={`flex items-center justify-between py-3 px-4 rounded-lg border transition-all ${feature.isEnabled ? 'bg-white border-gray-100' : 'bg-gray-50 border-gray-200 opacity-75'}`}>
      <div className="flex items-start gap-3 flex-1 min-w-0">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-sm font-medium ${feature.isEnabled ? 'text-gray-900' : 'text-gray-500'}`}>
              {feature.name}
            </span>
            {feature.isCritical && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-700">
                <Shield className="w-3 h-3" /> Critical
              </span>
            )}
            {!feature.isEnabled && (
              <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-600">Disabled</span>
            )}
          </div>
          {feature.description && (
            <p className="text-xs text-gray-500 mt-0.5 truncate">{feature.description}</p>
          )}
          <p className="text-xs text-gray-400 mt-0.5 font-mono">{feature.key}</p>
        </div>
      </div>

      <div className="flex items-center gap-3 ml-4 flex-shrink-0">
        {feature.isCritical && (
          <span className="text-xs text-gray-400 hidden sm:block">Always on</span>
        )}
        {!canToggle && !feature.isCritical && (
          <span className="text-xs text-gray-400 hidden sm:block">No permission</span>
        )}
        <button
          onClick={() => canToggle && onToggle(feature.key, feature.isEnabled)}
          disabled={!canToggle || isToggling}
          className={`flex items-center gap-1.5 transition-all ${
            canToggle
              ? 'cursor-pointer hover:opacity-80'
              : 'cursor-not-allowed opacity-40'
          } ${isToggling ? 'opacity-50' : ''}`}
          title={
            feature.isCritical
              ? 'This feature cannot be disabled'
              : !canToggle
              ? 'You do not have permission to toggle this feature'
              : feature.isEnabled
              ? 'Click to disable'
              : 'Click to enable'
          }
        >
          {feature.isEnabled ? (
            <ToggleRight className="w-8 h-8 text-green-500" />
          ) : (
            <ToggleLeft className="w-8 h-8 text-gray-400" />
          )}
        </button>
      </div>
    </div>
  );
};

// ─── Category Section Component ───────────────────────────────────────────────

interface CategorySectionProps {
  category: string;
  features: Feature[];
  onToggle: (key: string, currentState: boolean) => void;
  userRole: string;
  togglingKey: string | null;
}

const CategorySection: React.FC<CategorySectionProps> = ({ category, features, onToggle, userRole, togglingKey }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const catConfig = CATEGORIES[category] || { label: category, icon: Settings, color: 'text-gray-600 bg-gray-50' };
  const IconComponent = catConfig.icon;
  const enabledCount = features.filter(f => f.isEnabled).length;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className={`p-2 rounded-lg ${catConfig.color}`}>
            <IconComponent className="w-4 h-4" />
          </div>
          <div className="text-left">
            <h3 className="text-sm font-semibold text-gray-900">{catConfig.label}</h3>
            <p className="text-xs text-gray-500">{enabledCount}/{features.length} features enabled</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {features.slice(0, 4).map(f => (
              <div key={f.key} className={`w-2 h-2 rounded-full ${f.isEnabled ? 'bg-green-400' : 'bg-gray-300'}`} />
            ))}
            {features.length > 4 && <span className="text-xs text-gray-400 ml-1">+{features.length - 4}</span>}
          </div>
          {isExpanded ? <ChevronDown className="w-4 h-4 text-gray-400" /> : <ChevronRight className="w-4 h-4 text-gray-400" />}
        </div>
      </button>

      {isExpanded && (
        <div className="px-5 pb-4 space-y-2 border-t border-gray-100 pt-4">
          {features.map(feature => (
            <FeatureRow
              key={feature.key}
              feature={feature}
              onToggle={onToggle}
              userRole={userRole}
              isToggling={togglingKey === feature.key}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// ─── Toggle Confirmation Modal ────────────────────────────────────────────────

interface ConfirmModalProps {
  feature: Feature | null;
  action: 'enable' | 'disable';
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  isLoading: boolean;
}

const ConfirmModal: React.FC<ConfirmModalProps> = ({ feature, action, onConfirm, onCancel, isLoading }) => {
  const [reason, setReason] = useState('');

  if (!feature) return null;

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="p-6">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-4 ${action === 'disable' ? 'bg-red-100' : 'bg-green-100'}`}>
            <AlertTriangle className={`w-6 h-6 ${action === 'disable' ? 'text-red-600' : 'text-green-600'}`} />
          </div>
          <h2 className="text-lg font-bold text-gray-900 mb-1">
            {action === 'disable' ? 'Disable' : 'Enable'} Feature?
          </h2>
          <p className="text-sm text-gray-600 mb-1">
            <strong>{feature.name}</strong> (<code className="bg-gray-100 px-1 rounded text-xs">{feature.key}</code>)
          </p>
          {action === 'disable' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-4 text-xs text-amber-800">
              <strong>⚠ Warning:</strong> Disabling this feature will hide related navigation, block new requests, and prevent API access. Existing records and historical data will be preserved.
            </div>
          )}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Reason {action === 'disable' ? '(required)' : '(optional)'}
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={`Why are you ${action === 'disable' ? 'disabling' : 'enabling'} this feature?`}
              rows={3}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={onCancel}
              disabled={isLoading}
              className="flex-1 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={() => onConfirm(reason)}
              disabled={isLoading || (action === 'disable' && !reason.trim())}
              className={`flex-1 px-4 py-2.5 rounded-xl text-sm font-medium text-white transition-colors disabled:opacity-50 ${
                action === 'disable' ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'
              }`}
            >
              {isLoading ? 'Processing...' : `Yes, ${action === 'disable' ? 'Disable' : 'Enable'}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ─── Main Feature Management Page ─────────────────────────────────────────────

export const AdminFeatureManagementPage: React.FC = () => {
  const { user } = useAuth();
  const [features, setFeatures] = useState<Feature[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSeeding, setIsSeeding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    feature: Feature;
    action: 'enable' | 'disable';
  } | null>(null);
  const [isConfirmLoading, setIsConfirmLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const loadFeatures = useCallback(async () => {
    setIsLoading(true);
    const res = await adminFeatureService.getAll();
    if (res.success) {
      setFeatures(res.data || []);
    } else {
      showToast('Failed to load features. Please try seeding defaults first.', 'error');
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    loadFeatures();
  }, [loadFeatures]);

  const handleSeedDefaults = async () => {
    setIsSeeding(true);
    try {
      const res = await adminFeatureService.seedDefaults();
      if (res.success) {
        showToast('Default features seeded successfully', 'success');
        await loadFeatures();
      }
    } catch {
      showToast('Failed to seed features', 'error');
    }
    setIsSeeding(false);
  };

  const handleToggleRequest = (key: string, currentEnabled: boolean) => {
    const feature = features.find(f => f.key === key);
    if (!feature) return;
    setConfirmModal({ feature, action: currentEnabled ? 'disable' : 'enable' });
  };

  const handleConfirmToggle = async (reason: string) => {
    if (!confirmModal) return;
    const { feature, action } = confirmModal;
    const newState = action === 'enable';

    setIsConfirmLoading(true);
    setTogglingKey(feature.key);
    try {
      const res = await adminFeatureService.toggle(feature.key, newState, reason);
      if (res.success) {
        setFeatures(prev => prev.map(f => f.key === feature.key ? { ...f, isEnabled: newState } : f));
        showToast(`"${feature.name}" ${action === 'enable' ? 'enabled' : 'disabled'} successfully`, 'success');
      } else {
        showToast((res as { message?: string }).message || 'Failed to update feature', 'error');
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error. Please try again.';
      showToast(message, 'error');
    }
    setIsConfirmLoading(false);
    setTogglingKey(null);
    setConfirmModal(null);
  };

  // Filter and group features
  const filtered = features.filter(f => {
    const matchesSearch = !searchQuery || 
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.key.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || f.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const grouped = filtered.reduce<Record<string, Feature[]>>((acc, f) => {
    if (!acc[f.category]) acc[f.category] = [];
    acc[f.category].push(f);
    return acc;
  }, {});

  const allCategories = [...new Set(features.map(f => f.category))];
  const enabledCount = features.filter(f => f.isEnabled).length;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition-all ${
          toast.type === 'success' ? 'bg-green-600' : 'bg-red-600'
        }`}>
          {toast.message}
        </div>
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        feature={confirmModal?.feature || null}
        action={confirmModal?.action || 'enable'}
        onConfirm={handleConfirmToggle}
        onCancel={() => setConfirmModal(null)}
        isLoading={isConfirmLoading}
      />

      <div className="max-w-5xl mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-start justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <Settings className="w-7 h-7 text-blue-600" />
                Feature Management
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Enable or disable HRMS modules and features for your organization
              </p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={loadFeatures}
                disabled={isLoading}
                className="flex items-center gap-2 px-4 py-2 border border-gray-200 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
              >
                <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              {user?.role === 'super_admin' && features.length === 0 && (
                <button
                  onClick={handleSeedDefaults}
                  disabled={isSeeding}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 rounded-xl text-sm font-medium text-white hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                  {isSeeding ? 'Seeding...' : 'Seed Default Features'}
                </button>
              )}
            </div>
          </div>

          {/* Stats */}
          {features.length > 0 && (
            <div className="grid grid-cols-3 sm:grid-cols-3 gap-4 mt-6">
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-gray-900">{features.length}</p>
                <p className="text-xs text-gray-500 mt-1">Total Features</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-green-600">{enabledCount}</p>
                <p className="text-xs text-gray-500 mt-1">Enabled</p>
              </div>
              <div className="bg-white rounded-xl border border-gray-200 p-4 text-center">
                <p className="text-2xl font-bold text-gray-400">{features.length - enabledCount}</p>
                <p className="text-xs text-gray-500 mt-1">Disabled</p>
              </div>
            </div>
          )}
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search features by name, key, or description..."
              className="w-full pl-9 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
          >
            <option value="all">All Categories</option>
            {allCategories.map(cat => (
              <option key={cat} value={cat}>{CATEGORIES[cat]?.label || cat}</option>
            ))}
          </select>
        </div>

        {/* Permission notice */}
        {user?.role !== 'super_admin' && (
          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <Shield className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-blue-900">Limited Access</p>
              <p className="text-xs text-blue-700 mt-0.5">
                You can only toggle features explicitly delegated to your role ({user?.role}). Critical features and super-admin-only features are read-only.
              </p>
            </div>
          </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-gray-200 rounded-lg" />
                  <div>
                    <div className="h-4 w-32 bg-gray-200 rounded mb-1" />
                    <div className="h-3 w-20 bg-gray-100 rounded" />
                  </div>
                </div>
                <div className="space-y-2">
                  {[1, 2].map(j => <div key={j} className="h-14 bg-gray-50 rounded-lg" />)}
                </div>
              </div>
            ))}
          </div>
        ) : features.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
            <Settings className="w-12 h-12 text-gray-300 mx-auto mb-4" />
            <h3 className="text-lg font-semibold text-gray-700 mb-2">No Features Configured</h3>
            <p className="text-sm text-gray-500 mb-6">
              Feature definitions need to be seeded into the database first.
            </p>
            {user?.role === 'super_admin' && (
              <button
                onClick={handleSeedDefaults}
                disabled={isSeeding}
                className="px-6 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-medium hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isSeeding ? 'Seeding...' : 'Initialize Default Features'}
              </button>
            )}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
            <Search className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500">No features match your search.</p>
            <button onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }} className="text-sm text-blue-600 mt-2 hover:underline">
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {Object.entries(grouped).map(([category, categoryFeatures]) => (
              <CategorySection
                key={category}
                category={category}
                features={categoryFeatures}
                onToggle={handleToggleRequest}
                userRole={user?.role || 'employee'}
                togglingKey={togglingKey}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminFeatureManagementPage;
