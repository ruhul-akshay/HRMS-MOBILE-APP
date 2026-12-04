import React from 'react';
import { ScrollView, Pressable, Text, StyleSheet, View } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { useTheme } from '@/src/contexts/ThemeContext';

export interface FilterChipOption {
  key: string;
  label: string;
}

interface FilterChipBarProps {
  options: FilterChipOption[];
  selected: string;
  onSelect: (key: string) => void;
}

export default function FilterChipBar({ options, selected, onSelect }: FilterChipBarProps) {
  const { colors } = useTheme();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.container}
    >
      {options.map((opt) => {
        const isActive = opt.key === selected;
        return (
          <Pressable
            key={opt.key}
            style={[
              styles.chip,
              { backgroundColor: colors.surface, borderColor: colors.border },
              isActive && { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={() => onSelect(opt.key)}
          >
            <Text style={[styles.label, { color: colors.textSecondary }, isActive && styles.labelActive]}>
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm,
    gap: SPACING.sm,
    flexDirection: 'row',
  },
  chip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  label: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textSecondary,
  },
  labelActive: {
    color: COLORS.textInverse,
  },
});
