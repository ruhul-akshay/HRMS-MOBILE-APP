import React from 'react';
import { Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';

interface QuickActionCardProps {
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  onPress: () => void;
}

export default function QuickActionCard({ title, icon, color, onPress }: QuickActionCardProps) {
  return (
    <Pressable 
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed
      ]}
      onPress={onPress}
    >
      <Ionicons name={icon} size={28} color={color} style={styles.icon} />
      <Text style={styles.title} numberOfLines={2} textBreakStrategy="balanced">
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    minHeight: 96,
  },
  pressed: {
    backgroundColor: COLORS.background,
    opacity: 0.8,
  },
  icon: {
    marginBottom: SPACING.sm,
  },
  title: {
    ...TYPOGRAPHY.caption,
    fontWeight: '500',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
});
