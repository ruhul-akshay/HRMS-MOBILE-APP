import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { LeaveBalance } from '@/src/types';

interface LeaveBalanceCardProps {
  balance: LeaveBalance & { color?: string; pending?: number; isPaid?: boolean };
  onPress?: () => void;
  width?: number | string;
  color?: string;
}

export default function LeaveBalanceCard({ balance, onPress, width = 175, color }: LeaveBalanceCardProps) {
  const norm = (balance.type || '').toLowerCase();
  const isSick = norm.includes('sick') || norm.includes('medical');
  const isEarned = norm.includes('earned') || norm.includes('annual');
  const isWfh = norm.includes('wfh') || norm.includes('home');
  const isUnpaid = norm.includes('unpaid') || norm.includes('lop') || balance.isPaid === false;

  let themeColor = color || balance.color || '#4F46E5';
  let themeBg = '#EEF2FF';
  let iconName: any = 'calendar-outline';

  if (isSick) {
    if (!color && !balance.color) themeColor = '#059669';
    themeBg = '#ECFDF5';
    iconName = 'medkit-outline';
  } else if (isEarned) {
    if (!color && !balance.color) themeColor = '#D97706';
    themeBg = '#FEF3C7';
    iconName = 'airplane-outline';
  } else if (isWfh) {
    if (!color && !balance.color) themeColor = '#7C3AED';
    themeBg = '#F5F3FF';
    iconName = 'home-outline';
  } else if (isUnpaid) {
    if (!color && !balance.color) themeColor = '#64748B';
    themeBg = '#F1F5F9';
    iconName = 'alert-circle-outline';
  }

  const allocated = Number(balance.allocated) || 0;
  const used = Number(balance.used) || 0;
  const remaining = Number(balance.remaining) ?? Math.max(0, allocated - used);
  const progress = allocated > 0 ? Math.min(100, Math.round((used / allocated) * 100)) : 0;

  const isExhausted = !isUnpaid && remaining <= 0;
  const isLow = !isUnpaid && remaining > 0 && remaining <= 3;

  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        { width: typeof width === 'number' ? width : undefined },
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      {/* Top Accent Strip */}
      <View style={[styles.accentStrip, { backgroundColor: themeColor }]} />

      <View style={styles.cardBody}>
        {/* Header: Icon & Status Tag */}
        <View style={styles.headerRow}>
          <View style={[styles.iconBox, { backgroundColor: themeBg }]}>
            <Ionicons name={iconName} size={16} color={themeColor} />
          </View>
          <View
            style={[
              styles.statusPill,
              isExhausted
                ? styles.statusPillExhausted
                : isLow
                ? styles.statusPillLow
                : styles.statusPillHealthy,
            ]}
          >
            <Text
              style={[
                styles.statusPillText,
                isExhausted
                  ? styles.statusPillTextExhausted
                  : isLow
                  ? styles.statusPillTextLow
                  : styles.statusPillTextHealthy,
              ]}
            >
              {isExhausted ? 'EXHAUSTED' : isLow ? 'LOW' : 'AVAILABLE'}
            </Text>
          </View>
        </View>

        {/* Category Name */}
        <Text style={styles.categoryName} numberOfLines={1}>
          {balance.type}
        </Text>

        {/* Big Remaining Days Figure */}
        <View style={styles.daysRow}>
          <Text style={[styles.daysFigure, { color: themeColor }]}>
            {isUnpaid ? '∞' : remaining}
          </Text>
          <Text style={styles.daysUnit}>Days Left</Text>
        </View>

        {/* Progress Bar & Breakdown */}
        {!isUnpaid && (
          <View style={styles.progressContainer}>
            <View style={styles.progressLabels}>
              <Text style={styles.progressLabelText}>Used: {used}d</Text>
              <Text style={styles.progressLabelText}>Total: {allocated}d</Text>
            </View>
            <View style={styles.progressBarBg}>
              <View
                style={[
                  styles.progressBarFill,
                  { width: `${progress}%`, backgroundColor: themeColor },
                ]}
              />
            </View>
          </View>
        )}

        {/* Apply CTA footer */}
        <View style={styles.footerRow}>
          <Text style={[styles.applyText, { color: themeColor }]}>Apply Quota</Text>
          <Ionicons name="arrow-forward" size={12} color={themeColor} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginRight: SPACING.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.985 }],
  },
  accentStrip: {
    height: 3,
    width: '100%',
  },
  cardBody: {
    padding: 13,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  statusPillHealthy: {
    backgroundColor: '#DCFCE7',
  },
  statusPillLow: {
    backgroundColor: '#FEF3C7',
  },
  statusPillExhausted: {
    backgroundColor: '#FEE2E2',
  },
  statusPillText: {
    fontSize: 9,
    fontWeight: '700',
  },
  statusPillTextHealthy: {
    color: '#15803D',
  },
  statusPillTextLow: {
    color: '#B45309',
  },
  statusPillTextExhausted: {
    color: '#B91C1C',
  },
  categoryName: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  daysRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginBottom: 10,
  },
  daysFigure: {
    fontSize: 26,
    fontWeight: '900',
    lineHeight: 30,
  },
  daysUnit: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  progressContainer: {
    marginBottom: 8,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  progressLabelText: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
  },
  progressBarBg: {
    height: 5,
    backgroundColor: '#F1F5F9',
    borderRadius: BORDER_RADIUS.full,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    borderRadius: BORDER_RADIUS.full,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 3,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  applyText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
