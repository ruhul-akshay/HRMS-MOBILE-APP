import { useFeatureContext } from '@/src/contexts/FeatureContext';
import { FeatureKey } from '@/src/constants/features';

/**
 * Returns whether a given feature is enabled for the current company/tenant.
 * Usage: const { enabled } = useFeatureGate('payroll');
 */
export function useFeatureGate(feature: FeatureKey): { enabled: boolean } {
  const { features } = useFeatureContext();
  const enabled = features?.[feature] ?? false;
  return { enabled };
}
