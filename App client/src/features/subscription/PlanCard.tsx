import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { SubscriptionPlan } from '@/src/types';

export interface PlanCardProps {
  plan: SubscriptionPlan;
  isSelected?: boolean;
  onSelect?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  showActions?: boolean;
}

export default function PlanCard({
  plan,
  isSelected,
  onSelect,
  onEdit,
  onDelete,
  showActions = false
}: PlanCardProps) {
  if (!plan) return null;

  const isYearly = plan.billingCycle === 'yearly' || plan.billingModel?.includes('yearly');
  const priceDisplay = plan.price === 0 ? 'Free' : `${plan.currency || '₹'}${plan.price}`;
  const period = isYearly ? '/yr' : '/mo';
  
  const featureCount = plan.features ? Object.values(plan.features).filter(Boolean).length : 0;

  return (
    <Pressable
      style={[
        styles.card,
        isSelected && styles.cardSelected
      ]}
      onPress={onSelect}
      disabled={!onSelect}
    >
      {plan.badge ? (
        <View style={styles.badgeWrap}>
          <Text style={styles.badgeText}>{plan.badge}</Text>
        </View>
      ) : null}

      <View style={styles.header}>
        <View style={styles.titleInfo}>
          <Text style={styles.name}>{plan.name}</Text>
          <Text style={styles.desc} numberOfLines={2}>{plan.description}</Text>
        </View>
        <View style={styles.priceInfo}>
          <Text style={styles.price}>{priceDisplay}</Text>
          {plan.price > 0 && <Text style={styles.period}>{period}</Text>}
        </View>
      </View>

      <View style={styles.detailsRow}>
        <View style={styles.detailItem}>
          <Ionicons name="people" size={16} color={COLORS.textSecondary} />
          <Text style={styles.detailText}>Up to {plan.maxEmployees} users</Text>
        </View>
        <View style={styles.detailItem}>
          <Ionicons name="list" size={16} color={COLORS.textSecondary} />
          <Text style={styles.detailText}>{featureCount} features</Text>
        </View>
      </View>

      {showActions && (
        <View style={styles.actions}>
          <Pressable style={[styles.actionBtn, styles.editBtn]} onPress={onEdit}>
            <Ionicons name="pencil" size={16} color={COLORS.primary} />
            <Text style={styles.editText}>Edit</Text>
          </Pressable>
          <Pressable style={[styles.actionBtn, styles.deleteBtn]} onPress={onDelete}>
            <Ionicons name="trash" size={16} color={COLORS.error} />
            <Text style={styles.deleteText}>Delete</Text>
          </Pressable>
        </View>
      )}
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
    marginBottom: SPACING.md,
    position: 'relative',
    overflow: 'hidden',
  },
  cardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  badgeWrap: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: COLORS.warning,
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderBottomLeftRadius: BORDER_RADIUS.md,
  },
  badgeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.surface,
    textTransform: 'uppercase',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
    paddingRight: SPACING.xl,
  },
  titleInfo: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  desc: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  priceInfo: {
    alignItems: 'flex-end',
  },
  price: {
    ...TYPOGRAPHY.h3,
    color: COLORS.primary,
  },
  period: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  detailsRow: {
    flexDirection: 'row',
    gap: SPACING.lg,
    marginBottom: SPACING.sm,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  detailText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  actions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    gap: SPACING.xs,
    borderWidth: 1,
  },
  editBtn: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  deleteBtn: {
    borderColor: COLORS.errorLight,
    backgroundColor: COLORS.errorLight,
  },
  editText: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
  },
  deleteText: {
    ...TYPOGRAPHY.label,
    color: COLORS.error,
  },
});
