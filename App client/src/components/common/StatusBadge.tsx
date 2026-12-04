import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

type StatusType =
  | 'present' | 'absent' | 'late' | 'half_day' | 'on_leave' | 'wfh' | 'work_from_home'
  | 'pending' | 'approved' | 'rejected' | 'cancelled'
  | 'active' | 'inactive' | 'suspended' | 'trial'
  | string;

const STATUS_CONFIG: Record<string, { label: string; bg: string; text: string }> = {
  present:      { label: 'Present',     bg: '#DCFCE7', text: '#16A34A' },
  absent:       { label: 'Absent',      bg: '#FEE2E2', text: '#DC2626' },
  late:         { label: 'Late',        bg: '#FFEDD5', text: '#EA580C' },
  half_day:     { label: 'Half Day',    bg: '#FEF3C7', text: '#D97706' },
  on_leave:     { label: 'On Leave',    bg: '#FEF3C7', text: '#D97706' },
  wfh:          { label: 'WFH',         bg: '#F5F3FF', text: '#8B5CF6' },
  work_from_home:{ label: 'WFH',        bg: '#F5F3FF', text: '#8B5CF6' },
  pending:      { label: 'Pending',     bg: '#FEF3C7', text: '#D97706' },
  approved:     { label: 'Approved',    bg: '#DCFCE7', text: '#16A34A' },
  rejected:     { label: 'Rejected',    bg: '#FEE2E2', text: '#DC2626' },
  cancelled:    { label: 'Cancelled',   bg: '#F1F5F9', text: '#64748B' },
  active:       { label: 'Active',      bg: '#DCFCE7', text: '#16A34A' },
  inactive:     { label: 'Inactive',    bg: '#F1F5F9', text: '#64748B' },
  suspended:    { label: 'Suspended',   bg: '#FEE2E2', text: '#DC2626' },
  trial:        { label: 'Trial',       bg: '#E0F2FE', text: '#0284C7' },
  published:    { label: 'Published',   bg: '#DCFCE7', text: '#16A34A' },
  paid:         { label: 'Paid',        bg: '#DCFCE7', text: '#059669' },
  draft:        { label: 'Draft',       bg: '#F1F5F9', text: '#64748B' },
};

interface StatusBadgeProps {
  status: StatusType;
  size?: 'sm' | 'md';
  customLabel?: string;
}

export default function StatusBadge({ status, size = 'sm', customLabel }: StatusBadgeProps) {
  const normalized = (status || '').toLowerCase().replace(/ /g, '_');
  const config = STATUS_CONFIG[normalized] ?? { label: status, bg: '#F1F5F9', text: '#64748B' };
  const label = customLabel ?? config.label;

  return (
    <View style={[styles.badge, { backgroundColor: config.bg }, size === 'md' && styles.badgeMd]}>
      <Text style={[styles.text, { color: config.text }, size === 'md' && styles.textMd]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
  },
  badgeMd: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  text: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  textMd: {
    ...TYPOGRAPHY.labelSmall,
  },
});
