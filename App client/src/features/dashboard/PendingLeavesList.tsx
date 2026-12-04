import React from 'react';
import { View, Text, StyleSheet, Pressable, Image, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

export interface PendingLeave {
  _id: string;
  user?: any;
  leaveType?: string;
  startDate: string;
  endDate: string;
  totalDays?: number;
  reason?: string;
  status: string;
}

export interface PendingLeavesListProps {
  leaves: PendingLeave[];
  onApprove: (id: string) => void;
  onReject: (id: string) => void;
  loading?: boolean;
}

export default function PendingLeavesList({ leaves, onApprove, onReject, loading = false }: PendingLeavesListProps) {
  if (loading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="small" color={COLORS.primary} />
      </View>
    );
  }

  if (!Array.isArray(leaves) || leaves.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Ionicons name="checkmark-done-circle-outline" size={32} color={COLORS.success} />
        <Text style={styles.emptyText}>All leave requests are cleared!</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {leaves.map((leave) => {
        const userName = leave.user ? `${leave.user.firstName || ''} ${leave.user.lastName || ''}`.trim() : 'Employee';
        const userAvatar = leave.user?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150';
        const leaveLabel = (leave.leaveType || 'Casual').toUpperCase();
        
        return (
          <View key={leave._id} style={styles.leaveCard}>
            <Image source={{ uri: userAvatar }} style={styles.avatar} />
            <View style={styles.info}>
              <View style={styles.nameRow}>
                <Text style={styles.name} numberOfLines={1}>{userName}</Text>
                <View style={styles.typeBadge}>
                  <Text style={styles.typeBadgeText}>{leaveLabel}</Text>
                </View>
              </View>
              <View style={styles.dateRow}>
                <Ionicons name="calendar-outline" size={12} color={COLORS.textSecondary} />
                <Text style={styles.dates} numberOfLines={1}>
                  {leave.startDate} {leave.endDate && leave.endDate !== leave.startDate ? `→ ${leave.endDate}` : ''}
                </Text>
                {leave.totalDays ? (
                  <Text style={styles.daysCount}>• {leave.totalDays}d</Text>
                ) : null}
              </View>
            </View>
            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [styles.btn, styles.rejectBtn, pressed && { opacity: 0.7 }]}
                onPress={() => onReject(leave._id)}
                hitSlop={6}
              >
                <Ionicons name="close" size={16} color={COLORS.error} />
              </Pressable>
              <Pressable
                style={({ pressed }) => [styles.btn, styles.approveBtn, pressed && { opacity: 0.7 }]}
                onPress={() => onApprove(leave._id)}
                hitSlop={6}
              >
                <Ionicons name="checkmark" size={16} color={COLORS.success} />
              </Pressable>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 8,
  },
  emptyContainer: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  emptyText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 13,
    fontWeight: '500',
  },
  leaveCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.border,
  },
  info: {
    flex: 1,
    marginLeft: 10,
    marginRight: 8,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  name: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    maxWidth: '70%',
  },
  typeBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  dates: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  daysCount: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  approveBtn: {
    backgroundColor: '#DCFCE7',
  },
  rejectBtn: {
    backgroundColor: '#FEE2E2',
  },
});
