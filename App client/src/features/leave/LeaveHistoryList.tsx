import React from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator } from 'react-native';
import { Leave } from '@/src/types';
import StatusBadge from '@/src/components/common/StatusBadge';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';

export interface LeaveHistoryListProps {
  leaves: Leave[];
  onCancel?: (id: string) => void;
  loading?: boolean;
}

export default function LeaveHistoryList({ leaves, onCancel, loading = false }: LeaveHistoryListProps) {
  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  if (!Array.isArray(leaves) || leaves.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.emptyText}>No leave history found.</Text>
      </View>
    );
  }

  const renderItem = ({ item }: { item: Leave }) => (
    <View style={styles.card}>
      <View style={styles.headerRow}>
        <Text style={styles.leaveType}>{item.leaveType || item.type}</Text>
        <StatusBadge status={item.status} />
      </View>
      
      <View style={styles.dateRow}>
        <Text style={styles.dateText}>
          {new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}
        </Text>
        <View style={styles.daysBadge}>
          <Text style={styles.daysText}>{item.totalDays} Day{item.totalDays > 1 ? 's' : ''}</Text>
        </View>
      </View>

      <Text style={styles.reasonText} numberOfLines={2}>
        {item.reason}
      </Text>
    </View>
  );

  return (
    <View style={styles.listContainer}>
      {leaves.map((item, index) => (
        <View key={item._id || item.id || index.toString()}>
          {renderItem({ item })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  listContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  leaveType: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    textTransform: 'capitalize',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  dateText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    fontSize: 13,
  },
  daysBadge: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  daysText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  reasonText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
  },
});
