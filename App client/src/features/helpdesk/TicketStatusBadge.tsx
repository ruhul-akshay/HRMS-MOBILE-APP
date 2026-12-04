import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TicketStatus } from '@/src/types';
import { TICKET_STATUS_CONFIG } from '@/src/constants/helpdesk';
import { BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

interface TicketStatusBadgeProps {
  status: TicketStatus;
  size?: 'sm' | 'md';
}

export default function TicketStatusBadge({ status, size = 'sm' }: TicketStatusBadgeProps) {
  const config = TICKET_STATUS_CONFIG[status] || {
    label: (status || '').replace(/_/g, ' ').toUpperCase(),
    color: '#64748B',
    bg: '#F1F5F9',
    icon: 'ellipse',
  };

  const isMd = size === 'md';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.bg, borderColor: config.color + '40' },
        isMd && styles.badgeMd,
      ]}
    >
      <Ionicons
        name={config.icon as any}
        size={isMd ? 13 : 11}
        color={config.color}
        style={{ marginRight: 4 }}
      />
      <Text style={[styles.text, { color: config.color }, isMd && styles.textMd]}>
        {config.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeMd: {
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  text: {
    ...TYPOGRAPHY.caption,
    fontSize: 10.5,
    fontWeight: '700',
  },
  textMd: {
    fontSize: 12,
  },
});
