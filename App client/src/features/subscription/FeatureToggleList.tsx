import React from 'react';
import { View, Text, StyleSheet, Switch } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { FEATURE_LABELS, FEATURE_KEYS } from '@/src/constants/features';

export interface FeatureToggleListProps {
  features: Record<string, boolean>;
  onChange: (key: string, value: boolean) => void;
  disabled?: boolean;
}

export default function FeatureToggleList({
  features,
  onChange,
  disabled = false,
}: FeatureToggleListProps) {
  return (
    <View style={styles.container}>
      {Object.values(FEATURE_KEYS).map((key: string) => {
        const isEnabled = !!features[key as import("@/src/constants/features").FeatureKey];
        return (
          <View key={key} style={styles.row}>
            <Text style={styles.label}>{FEATURE_LABELS[key as import("@/src/constants/features").FeatureKey] || key}</Text>
            <Switch
              value={isEnabled}
              onValueChange={(val) => onChange(key, val)}
              trackColor={{ false: COLORS.border, true: COLORS.primary }}
              thumbColor={COLORS.surface}
              disabled={disabled}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  label: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    flex: 1,
    marginRight: SPACING.md,
  },
});
