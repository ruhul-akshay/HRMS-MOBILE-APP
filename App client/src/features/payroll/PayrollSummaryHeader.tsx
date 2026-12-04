import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export interface PayrollSummaryHeaderProps {
  netPay: number;
  month: string;
  year: number;
  currency?: string;
  onPrevMonth?: () => void;
  onNextMonth?: () => void;
}

export default function PayrollSummaryHeader({
  netPay,
  month,
  year,
  currency = '₹',
  onPrevMonth,
  onNextMonth,
}: PayrollSummaryHeaderProps) {
  const insets = useSafeAreaInsets();
  
  const fmt = (n: number) => currency + (n || 0).toLocaleString('en-IN');

  return (
    <LinearGradient
      colors={[COLORS.primary, '#4C1D95', '#4F46E5']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.container, { paddingTop: Math.max(insets.top + 10, 20) }]}
    >
      <View style={styles.monthSelector}>
        <Pressable onPress={onPrevMonth} style={styles.navBtn} hitSlop={10}>
          <Ionicons name="chevron-back" size={24} color={COLORS.surface} />
        </Pressable>
        <Text style={styles.monthText}>{month} {year}</Text>
        <Pressable onPress={onNextMonth} style={styles.navBtn} hitSlop={10}>
          <Ionicons name="chevron-forward" size={24} color={COLORS.surface} />
        </Pressable>
      </View>
      
      <View style={styles.amountContainer}>
        <Text style={styles.amountLabel}>Total Net Pay</Text>
        <Text style={styles.amountValue}>{fmt(netPay)}</Text>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.xl,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  monthSelector: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  navBtn: {
    padding: SPACING.xs,
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: BORDER_RADIUS.full,
  },
  monthText: {
    ...TYPOGRAPHY.h4,
    color: COLORS.surface,
  },
  amountContainer: {
    alignItems: 'center',
  },
  amountLabel: {
    ...TYPOGRAPHY.body,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: SPACING.xs,
  },
  amountValue: {
    fontSize: 40,
    fontWeight: '800',
    color: COLORS.surface,
    letterSpacing: -1,
  },
});
