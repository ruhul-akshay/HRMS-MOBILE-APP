import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { useTheme } from '@/src/contexts/ThemeContext';

interface SectionHeaderProps {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  marginTop?: number;
}

export default function SectionHeader({ title, actionLabel, onAction, marginTop = 0 }: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.row, marginTop ? { marginTop } : undefined]}>
      <Text style={[styles.title, { color: colors.textPrimary }]}>{title}</Text>
      {actionLabel && onAction && (
        <Pressable onPress={onAction}>
          <Text style={[styles.action, { color: colors.primary }]}>{actionLabel}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  title: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  action: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.primary,
  },
});
