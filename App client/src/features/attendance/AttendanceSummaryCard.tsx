import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';

export interface AttendanceSummaryCardProps {
  present: number;
  absent: number;
  late: number;
  wfh?: number;
  workingDays?: number;
}

export default function AttendanceSummaryCard({
  present = 0,
  absent = 0,
  late = 0,
  wfh = 0,
  workingDays = 0,
}: AttendanceSummaryCardProps) {
  return (
    <View style={styles.summaryContainer}>
      <View style={styles.summaryBox}>
        <Text style={[styles.summaryValue, { color: COLORS.success }]}>{present}</Text>
        <Text style={styles.summaryLabel}>In-Office</Text>
      </View>
      <View style={styles.summaryBox}>
        <Text style={[styles.summaryValue, { color: '#7C3AED' }]}>{wfh}</Text>
        <Text style={styles.summaryLabel}>🏠 WFH</Text>
      </View>
      <View style={styles.summaryBox}>
        <Text style={[styles.summaryValue, { color: COLORS.warning }]}>{late}</Text>
        <Text style={styles.summaryLabel}>Late</Text>
      </View>
      <View style={styles.summaryBox}>
        <Text style={[styles.summaryValue, { color: COLORS.error }]}>{absent}</Text>
        <Text style={styles.summaryLabel}>Absent</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  summaryContainer: {
    flexDirection: 'row',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  summaryBox: {
    flex: 1,
    alignItems: 'center',
  },
  summaryValue: {
    ...TYPOGRAPHY.h3,
    fontWeight: '800',
  },
  summaryLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
    fontWeight: '600',
  },
});
