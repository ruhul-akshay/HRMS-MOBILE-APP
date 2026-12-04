import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { HelpdeskTicket } from '@/src/types';
import { getCategoryMeta } from '@/src/constants/helpdesk';
import TicketStatusBadge from './TicketStatusBadge';
import TicketPriorityBadge from './TicketPriorityBadge';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';

dayjs.extend(relativeTime);

interface HelpdeskTicketCardProps {
  ticket: HelpdeskTicket;
  onPress: () => void;
  isHRView?: boolean;
}

export default function HelpdeskTicketCard({
  ticket,
  onPress,
  isHRView = false,
}: HelpdeskTicketCardProps) {
  const categoryMeta = getCategoryMeta(ticket.category);
  const employeeName =
    ticket.employee && typeof ticket.employee === 'object'
      ? `${ticket.employee.firstName || ''} ${ticket.employee.lastName || ''}`.trim() || 'Employee'
      : 'Employee';

  const employeeAvatar =
    ticket.employee && typeof ticket.employee === 'object' ? ticket.employee.avatar : undefined;

  const employeeDept =
    ticket.employee && typeof ticket.employee === 'object'
      ? ticket.employee.department?.name || ticket.employee.department || ticket.employee.designation
      : '';

  const employeeId =
    ticket.employee && typeof ticket.employee === 'object' ? ticket.employee.employeeId : '';

  const assignedName =
    ticket.assignedTo && typeof ticket.assignedTo === 'object'
      ? `${ticket.assignedTo.firstName || ''} ${ticket.assignedTo.lastName || ''}`.trim()
      : null;

  const responsesCount = Array.isArray(ticket.responses) ? ticket.responses.length : 0;
  const timeAgo = ticket.createdAt ? dayjs(ticket.createdAt).fromNow() : '';

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && styles.cardPressed]}
      onPress={onPress}
    >
      {/* Top Header Row */}
      <View style={styles.topRow}>
        <View style={styles.topLeft}>
          <View style={styles.ticketNumberPill}>
            <Text style={styles.ticketNumberText}>#{ticket.ticketNumber || 'TKT'}</Text>
          </View>
          <View style={[styles.categoryPill, { backgroundColor: categoryMeta.bg }]}>
            <Ionicons name={categoryMeta.icon as any} size={12} color={categoryMeta.color} />
            <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
              {categoryMeta.label}
            </Text>
          </View>
        </View>

        <TicketPriorityBadge priority={ticket.priority} />
      </View>

      {/* HR View: Employee Info Strip */}
      {isHRView && (
        <View style={styles.employeeStrip}>
          {employeeAvatar ? (
            <Image source={{ uri: employeeAvatar }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarFallback}>
              <Text style={styles.avatarInitial}>{employeeName.charAt(0)}</Text>
            </View>
          )}
          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.employeeName} numberOfLines={1}>
              {employeeName}
            </Text>
            <Text style={styles.employeeSub} numberOfLines={1}>
              {employeeId ? `${employeeId} • ` : ''}
              {employeeDept || 'Staff'}
            </Text>
          </View>
        </View>
      )}

      {/* Subject & Description */}
      <Text style={styles.subject} numberOfLines={2}>
        {ticket.subject}
      </Text>
      <Text style={styles.description} numberOfLines={2}>
        {ticket.description}
      </Text>

      {/* Attachments Indicator */}
      {Array.isArray(ticket.attachments) && ticket.attachments.length > 0 && (
        <View style={styles.attachmentStrip}>
          <Ionicons name="attach" size={13} color={COLORS.textTertiary} />
          <Text style={styles.attachmentText}>
            {ticket.attachments.length} attachment{ticket.attachments.length > 1 ? 's' : ''}
          </Text>
        </View>
      )}

      {/* Bottom Status & Metadata Row */}
      <View style={styles.footerRow}>
        <TicketStatusBadge status={ticket.status} />

        <View style={styles.footerRight}>
          {/* Replies count */}
          <View style={styles.metaItem}>
            <Ionicons name="chatbubbles-outline" size={13} color={COLORS.textSecondary} />
            <Text style={styles.metaText}>{responsesCount}</Text>
          </View>

          {/* Assigned HR or Time */}
          {assignedName ? (
            <View style={styles.metaItem}>
              <Ionicons name="person-circle-outline" size={14} color={COLORS.primary} />
              <Text style={[styles.metaText, { color: COLORS.primary }]} numberOfLines={1}>
                {assignedName}
              </Text>
            </View>
          ) : (
            <Text style={styles.timeText}>{timeAgo}</Text>
          )}

          <Ionicons name="chevron-forward" size={14} color={COLORS.textTertiary} />
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  cardPressed: {
    opacity: 0.92,
    backgroundColor: '#F8FAFC',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  topLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  ticketNumberPill: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  ticketNumberText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textPrimary,
    fontFamily: 'monospace',
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: BORDER_RADIUS.full,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '700',
  },
  employeeStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 6,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatar: {
    width: 28,
    height: 28,
    borderRadius: 14,
  },
  avatarFallback: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  employeeName: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  employeeSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 10.5,
  },
  subject: {
    ...TYPOGRAPHY.label,
    fontSize: 14.5,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: 4,
  },
  description: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    lineHeight: 18,
    marginBottom: 8,
  },
  attachmentStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    marginBottom: 8,
  },
  attachmentText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  footerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  metaText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  timeText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
  },
});
