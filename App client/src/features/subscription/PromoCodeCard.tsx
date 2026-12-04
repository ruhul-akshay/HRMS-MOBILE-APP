import React from 'react';
import { View, Text, StyleSheet, Switch, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

export interface PromoCode {
  _id: string;
  code: string;
  discountType: 'percent' | 'flat';
  discountValue: number;
  expiresAt?: string;
  maxUses?: number;
  usedCount?: number;
  isActive: boolean;
}

export interface PromoCodeCardProps {
  code: PromoCode;
  onToggleStatus?: (id: string, active: boolean) => void;
  onDelete?: (id: string) => void;
}

export default function PromoCodeCard({
  code,
  onToggleStatus,
  onDelete,
}: PromoCodeCardProps) {
  if (!code) return null;

  const valueDisplay = code.discountType === 'percent' 
    ? `${code.discountValue}% OFF` 
    : `₹${code.discountValue} OFF`;

  const isExpired = code.expiresAt && new Date(code.expiresAt) < new Date();
  
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <View style={styles.codeWrap}>
          <Text style={styles.codeText}>{code.code}</Text>
        </View>
        <Text style={styles.valueText}>{valueDisplay}</Text>
      </View>
      
      <View style={styles.detailsRow}>
        <View style={styles.detailCol}>
          <Text style={styles.detailLabel}>Usage</Text>
          <Text style={styles.detailVal}>
            {code.usedCount || 0} {code.maxUses ? `/ ${code.maxUses}` : ''}
          </Text>
        </View>
        
        <View style={styles.detailCol}>
          <Text style={styles.detailLabel}>Status</Text>
          <Text style={[
            styles.detailVal, 
            { color: isExpired ? COLORS.error : code.isActive ? COLORS.success : COLORS.textSecondary }
          ]}>
            {isExpired ? 'Expired' : code.isActive ? 'Active' : 'Inactive'}
          </Text>
        </View>
      </View>
      
      <View style={styles.footer}>
        <View style={styles.toggleRow}>
          <Text style={styles.toggleLabel}>Active Status</Text>
          <Switch
            value={code.isActive}
            onValueChange={(val) => onToggleStatus?.(code._id, val)}
            trackColor={{ false: COLORS.border, true: COLORS.success }}
            thumbColor={COLORS.surface}
            disabled={!onToggleStatus}
          />
        </View>
        
        {onDelete && (
          <Pressable onPress={() => onDelete(code._id)} style={styles.deleteBtn}>
            <Ionicons name="trash-outline" size={18} color={COLORS.error} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  codeWrap: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.primary,
    borderStyle: 'dashed',
  },
  codeText: {
    fontFamily: 'monospace',
    fontWeight: '700',
    color: COLORS.primary,
    fontSize: 14,
    letterSpacing: 1,
  },
  valueText: {
    ...TYPOGRAPHY.h4,
    color: COLORS.success,
  },
  detailsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  detailCol: {
    flex: 1,
  },
  detailLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  detailVal: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  toggleLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  deleteBtn: {
    padding: SPACING.xs,
  },
});
