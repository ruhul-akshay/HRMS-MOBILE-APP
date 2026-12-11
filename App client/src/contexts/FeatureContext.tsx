import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/src/contexts/AuthContext';
import { DEFAULT_FEATURES } from '@/src/constants/features';
import { mobileFeatureService, MobileFeature } from '@/src/services/feature.service';

interface FeatureContextType {
  features: Record<string, boolean>;
  rawFeatures: MobileFeature[];
  loading: boolean;
  isEnabled: (key: string) => boolean;
  refreshFeatures: () => Promise<void>;
  toggleFeature: (key: string, nextState: boolean) => Promise<boolean>;
}

const normalizeKey = (key: string): string => {
  const k = key.toLowerCase().trim();
  if (k === 'leaves' || k === 'leave-history' || k === 'leave.history') return 'leave.history';
  if (k === 'apply-leave' || k === 'leave-apply' || k === 'leave.apply') return 'leave.apply';
  if (k === 'payslip' || k === 'payroll' || k === 'payroll.view') return 'payroll.view';
  if (k === 'outduty' || k === 'out-duty' || k === 'outduty.apply') return 'outduty.apply';
  if (k === 'loan' || k === 'loans' || k === 'loan-apply' || k === 'loans.apply') return 'loans.apply';
  if (k === 'allowance' || k === 'allowances' || k === 'allowance-claim' || k === 'allowance.claim' || k === 'expense' || k === 'expenses.apply') return 'allowance.claim';
  if (k === 'document' || k === 'documents' || k === 'employee.documents') return 'employee.documents';
  if (k === 'helpdesk' || k === 'hr-helpdesk' || k === 'helpdesk.tickets') return 'helpdesk.tickets';
  if (k === 'regularization' || k === 'attendance-reg' || k === 'attendance.regularization') return 'attendance.regularization';
  if (k === 'attendance' || k === 'attendance.checkin') return 'attendance.checkin';
  return k;
};

const FeatureContext = createContext<FeatureContextType>({
  features: DEFAULT_FEATURES,
  rawFeatures: [],
  loading: false,
  isEnabled: () => true,
  refreshFeatures: async () => {},
  toggleFeature: async () => false,
});

export const FeatureProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated } = useAuth();
  const [featureMap, setFeatureMap] = useState<Record<string, boolean>>(DEFAULT_FEATURES);
  const [rawFeatures, setRawFeatures] = useState<MobileFeature[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const rawCompanyId = (user as any)?.companyId;
  const currentCompanyId =
    typeof rawCompanyId === 'string'
      ? rawCompanyId
      : rawCompanyId?._id
      ? String(rawCompanyId._id)
      : null;
  const currentUserId = (user as any)?._id || (user as any)?.id || null;

  const fetchFeatures = useCallback(async () => {
    if (!isAuthenticated) {
      setFeatureMap(DEFAULT_FEATURES);
      setRawFeatures([]);
      return;
    }
    try {
      setLoading(true);
      const res = await mobileFeatureService.getAll();
      const list = res?.data;
      if (Array.isArray(list)) {
        setRawFeatures(list);
        const map: Record<string, boolean> = { ...DEFAULT_FEATURES };
        list.forEach((f) => {
          map[f.key] = f.isEnabled;
        });
        setFeatureMap(map);
      }
    } catch (_) {
      // Keep existing map on network failure
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, currentUserId, currentCompanyId]);

  useEffect(() => {
    if (!isAuthenticated) {
      setFeatureMap(DEFAULT_FEATURES);
      setRawFeatures([]);
      return;
    }
    setFeatureMap(DEFAULT_FEATURES);
    setRawFeatures([]);
    fetchFeatures();
  }, [isAuthenticated, fetchFeatures]);

  const isEnabled = useCallback(
    (key: string): boolean => {
      const canonicalKey = normalizeKey(key);
      if (featureMap[canonicalKey] !== undefined) {
        return featureMap[canonicalKey];
      }
      return DEFAULT_FEATURES[canonicalKey] ?? true;
    },
    [featureMap]
  );

  const toggleFeature = useCallback(
    async (key: string, nextState: boolean): Promise<boolean> => {
      const canonicalKey = normalizeKey(key);
      try {
        await mobileFeatureService.toggle(canonicalKey, nextState);
        setFeatureMap((prev) => ({ ...prev, [canonicalKey]: nextState }));
        setRawFeatures((prev) =>
          prev.map((f) => (f.key === canonicalKey ? { ...f, isEnabled: nextState } : f))
        );
        return true;
      } catch (err) {
        console.warn('Feature toggle error:', err);
        return false;
      }
    },
    []
  );

  const value = useMemo(
    () => ({
      features: featureMap,
      rawFeatures,
      loading,
      isEnabled,
      refreshFeatures: fetchFeatures,
      toggleFeature,
    }),
    [featureMap, rawFeatures, loading, isEnabled, fetchFeatures, toggleFeature]
  );

  return <FeatureContext.Provider value={value}>{children}</FeatureContext.Provider>;
};

export const useFeatureContext = () => useContext(FeatureContext);
