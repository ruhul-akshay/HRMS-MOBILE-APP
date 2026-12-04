import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import StatusBadge from '@/src/components/common/StatusBadge';
import { PaySlip } from '@/src/types';

export interface PayslipCardProps {
  payslip: PaySlip;
  onPress?: () => void;
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export default function PayslipCard({ payslip, onPress }: PayslipCardProps) {
  if (!payslip) return null;
  
  const monthName = MONTHS[payslip.month - 1] || 'Unknown';
  
  const fmt = (n: number) => '₹' + (n || 0).toLocaleString('en-IN');

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.header}>
        <View style={styles.monthBox}>
          <Text style={styles.monthText}>{monthName} {payslip.year}</Text>
          <Text style={styles.dateText}>Generated on {new Date(payslip.createdAt).toLocaleDateString()}</Text>
        </View>
        <StatusBadge status={payslip.status === 'paid' ? 'approved' : payslip.status === 'published' ? 'pending' : 'default'} customLabel={payslip.status.toUpperCase()} 
        />
      </View>
      
      <View style={styles.netPayRow}>
        <View>
          <Text style={styles.netPayLabel}>Net Pay</Text>
          <Text style={styles.netPayAmount}>{fmt(payslip.netPay)}</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
      </View>
      
      <View style={styles.divider} />
      
      <View style={styles.summaryRow}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Gross</Text>
          <Text style={[styles.summaryValue, { color: COLORS.success }]}>{fmt(payslip.grossSalary)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Deductions</Text>
          <Text style={[styles.summaryValue, { color: COLORS.error }]}>{fmt(payslip.totalDeductions)}</Text>
        </View>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryLabel}>Working Days</Text>
          <Text style={[styles.summaryValue, { color: COLORS.textPrimary }]}>{payslip.attendance?.workingDays || 0}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1.5,
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
  },
  monthBox: {
    flex: 1,
  },
  monthText: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  dateText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  netPayRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  netPayLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  netPayAmount: {
    ...TYPOGRAPHY.h2,
    color: COLORS.primary,
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  summaryItem: {
    flex: 1,
  },
  summaryLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  summaryValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    marginTop: 4,
  },
});
