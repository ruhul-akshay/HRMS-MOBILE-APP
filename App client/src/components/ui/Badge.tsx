import React from 'react';
import { View, Text, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, BORDER_RADIUS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';

interface BadgeProps {
  text: string;
  variant?: 'success' | 'warning' | 'error' | 'info' | 'default' | 'primary';
  size?: 'sm' | 'md';
  style?: ViewStyle;
}

export default function Badge({ text, variant = 'default', size = 'md', style }: BadgeProps) {
  const getColors = () => {
    switch (variant) {
      case 'success': return { bg: COLORS.successLight, text: COLORS.success };
      case 'warning': return { bg: COLORS.warningLight, text: COLORS.warning };
      case 'error': return { bg: COLORS.errorLight, text: COLORS.error };
      case 'info': return { bg: COLORS.infoLight, text: COLORS.info };
      case 'primary': return { bg: COLORS.primaryLight, text: COLORS.primaryDark };
      case 'default':
      default: return { bg: COLORS.border, text: COLORS.textSecondary };
    }
  };

  const { bg, text: textColor } = getColors();

  return (
    <View style={[
      styles.container,
      { backgroundColor: bg },
      size === 'sm' ? styles.sizeSm : styles.sizeMd,
      style
    ]}>
      <Text style={[
        size === 'sm' ? TYPOGRAPHY.caption : TYPOGRAPHY.labelSmall,
        { color: textColor }
      ]}>
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignSelf: 'flex-start',
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sizeSm: {
    paddingVertical: 2,
    paddingHorizontal: SPACING.sm,
  },
  sizeMd: {
    paddingVertical: 4,
    paddingHorizontal: SPACING.md,
  },
});
