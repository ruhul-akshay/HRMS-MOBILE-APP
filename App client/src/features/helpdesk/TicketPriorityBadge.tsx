import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { TicketPriority } from '@/src/types';
import { TICKET_PRIORITIES } from '@/src/constants/helpdesk';
import { BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

interface TicketPriorityBadgeProps {
  priority: TicketPriority;
}

export default function TicketPriorityBadge({ priority }: TicketPriorityBadgeProps) {
  const config = TICKET_PRIORITIES[priority] || {
    label: (priority || '').toUpperCase(),
    color: '#64748B',
    bg: '#F1F5F9',
  };

  const isUrgent = priority === 'urgent';
  const isHigh = priority === 'high';

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: config.bg, borderColor: config.color + '40' },
      ]}
    >
      {(isUrgent || isHigh) && (
        <Ionicons
          name={isUrgent ? 'flame' : 'alert-circle'}
          size={11}
          color={config.color}
          style={{ marginRight: 3 }}
        />
      )}
      <Text style={[styles.text, { color: config.color }]}>
        {config.label.toUpperCase()}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 7,
    paddingVertical: 2.5,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  text: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
});
