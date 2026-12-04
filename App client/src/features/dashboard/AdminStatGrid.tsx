import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

export interface AdminStatItem {
  id?: string;
  label: string;
  value: string | number;
  icon: string;
  color: string;
  bg: string;
  subtitle?: string;
  onPress?: () => void;
}

export interface AdminStatGridProps {
  stats: AdminStatItem[];
}

export default function AdminStatGrid({ stats }: AdminStatGridProps) {
  if (!Array.isArray(stats) || stats.length === 0) return null;

  return (
    <View style={styles.grid}>
      {stats.map((stat, idx) => (
        <Pressable 
          key={stat.id || idx.toString()} 
          style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}
          onPress={stat.onPress}
          disabled={!stat.onPress}
        >
          <View style={[styles.iconWrap, { backgroundColor: stat.bg }]}>
            <Ionicons name={stat.icon as any} size={18} color={stat.color} />
          </View>
          <Text style={styles.value}>{stat.value}</Text>
          <Text style={styles.label}>{stat.label}</Text>
          {stat.subtitle && <Text style={[styles.subtitle, { color: stat.color }]}>{stat.subtitle}</Text>}
          <View style={[styles.bottomBar, { backgroundColor: stat.color }]} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  card: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  iconWrap: {
    width: 28,
    height: 28,
    borderRadius: BORDER_RADIUS.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
  },
  value: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  label: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  subtitle: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    marginTop: 2,
    textAlign: 'center',
  },
  bottomBar: {
    height: 3,
    width: '40%',
    borderRadius: BORDER_RADIUS.sm,
    position: 'absolute',
    bottom: 0,
  }
});
