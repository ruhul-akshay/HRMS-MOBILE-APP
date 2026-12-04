import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';

interface DividerProps {
  label?: string;
  spacing?: number;
}

export default function Divider({ label, spacing = SPACING.lg }: DividerProps) {
  if (label) {
    return (
      <View style={[styles.containerWithLabel, { marginVertical: spacing }]}>
        <View style={styles.line} />
        <Text style={styles.label}>{label}</Text>
        <View style={styles.line} />
      </View>
    );
  }

  return <View style={[styles.line, { marginVertical: spacing }]} />;
}

const styles = StyleSheet.create({
  containerWithLabel: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  line: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  label: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    paddingHorizontal: SPACING.md,
  },
});
