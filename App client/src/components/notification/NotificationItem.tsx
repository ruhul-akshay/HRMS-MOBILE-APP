import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { Notification } from '@/src/types';

dayjs.extend(relativeTime);

interface NotificationItemProps {
  notification: Notification;
  onPress?: (id: string) => void;
}

export default function NotificationItem({ notification, onPress }: NotificationItemProps) {
  return (
    <Pressable 
      style={({ pressed }) => [
        styles.container,
        !notification.isRead && styles.unreadContainer,
        pressed && styles.pressed
      ]}
      onPress={() => onPress && onPress(notification.id || notification._id)}
    >
      <View style={[
        styles.iconContainer,
        !notification.isRead && styles.unreadIconContainer
      ]}>
        <Ionicons 
          name="notifications" 
          size={20} 
          color={!notification.isRead ? COLORS.primary : COLORS.textTertiary} 
        />
      </View>
      
      <View style={styles.contentContainer}>
        <View style={styles.headerRow}>
          <Text 
            style={[styles.title, !notification.isRead && styles.unreadText]} 
            numberOfLines={1}
          >
            {notification.title}
          </Text>
          <Text style={styles.timeText}>
            {dayjs(notification.createdAt).fromNow(true)}
          </Text>
        </View>
        <Text style={styles.message} numberOfLines={2}>
          {notification.message}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  unreadContainer: {
    backgroundColor: COLORS.primaryBg,
  },
  pressed: {
    opacity: 0.7,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  unreadIconContainer: {
    backgroundColor: COLORS.primaryLight,
  },
  contentContainer: {
    flex: 1,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  title: {
    ...TYPOGRAPHY.body,
    flex: 1,
    color: COLORS.textSecondary,
    marginRight: SPACING.sm,
  },
  unreadText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  timeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textTertiary,
  },
  message: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
  },
});
