import React from 'react';
import { useFeatureGate } from '@/src/hooks/useFeatureGate';
import { FeatureKey } from '@/src/constants/features';

interface FeatureGateProps {
  feature: FeatureKey;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

/**
 * Renders children only if the feature is enabled for the current company/tenant.
 * Usage: <FeatureGate feature="payroll">...</FeatureGate>
 */
export default function FeatureGate({ feature, children, fallback = null }: FeatureGateProps) {
  const { enabled } = useFeatureGate(feature);
  return enabled ? <>{children}</> : <>{fallback}</>;
}
