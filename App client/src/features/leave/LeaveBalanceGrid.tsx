import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';

export interface LeaveBalanceItem {
  type: string;
  allocated: number;
  used: number;
  remaining: number;
}

export interface LeaveBalanceGridProps {
  balances: LeaveBalanceItem[];
}

const TYPE_COLORS: Record<string, string> = {
  casual: '#3B82F6', // blue
  sick: '#EF4444', // red
  earned: '#10B981', // green
  wfh: '#8B5CF6', // purple
  unpaid: '#64748B', // gray
};

const getLeaveColor = (type: string) => {
  const normalized = type.toLowerCase();
  for (const key in TYPE_COLORS) {
    if (normalized.includes(key)) {
      return TYPE_COLORS[key];
    }
  }
  return COLORS.primary;
};

export default function LeaveBalanceGrid({ balances }: LeaveBalanceGridProps) {
  if (!Array.isArray(balances) || balances.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No leave balances available.</Text>
      </View>
    );
  }

  return (
    <View style={styles.grid}>
      {balances.map((balance, index) => {
        const color = getLeaveColor(balance.type);
        
        return (
          <View key={index} style={styles.card}>
            <View style={[styles.colorBar, { backgroundColor: color }]} />
            <View style={styles.cardContent}>
              <Text style={styles.typeText} numberOfLines={1}>{balance.type}</Text>
              
              <View style={styles.statsRow}>
                <View style={styles.statBox}>
                  <Text style={[styles.statValue, { color }]}>{balance.remaining}</Text>
                  <Text style={styles.statLabel}>Left</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                  <Text style={styles.statValueSmall}>{balance.allocated}</Text>
                  <Text style={styles.statLabel}>Total</Text>
                </View>
              </View>
              
            </View>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  emptyContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
  },
  card: {
    width: '48%',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    overflow: 'hidden',
  },
  colorBar: {
    height: 4,
    width: '100%',
  },
  cardContent: {
    padding: SPACING.md,
  },
  typeText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
    marginHorizontal: SPACING.xs,
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
  },
  statValueSmall: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  statLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textTertiary,
  },
});
