import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { useTheme } from '@/src/contexts/ThemeContext';

interface InfoRowProps {
  icon?: keyof typeof Ionicons.glyphMap;
  label: string;
  value?: string | number | null;
  iconColor?: string;
}

export default function InfoRow({ icon, label, value, iconColor }: InfoRowProps) {
  const { colors } = useTheme();
  if (value === null || value === undefined || value === '') return null;

  const resolvedIconColor = iconColor || colors.primary;

  return (
    <View style={[styles.row, { borderBottomColor: colors.border }]}>
      {icon && <Ionicons name={icon} size={16} color={resolvedIconColor} style={styles.icon} />}
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
      <Text style={[styles.value, { color: colors.textPrimary }]} numberOfLines={1}>{String(value)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  icon: {
    marginRight: SPACING.sm,
    width: 20,
  },
  label: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    flex: 1,
  },
  value: {
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    flex: 2,
    textAlign: 'right',
  },
});
