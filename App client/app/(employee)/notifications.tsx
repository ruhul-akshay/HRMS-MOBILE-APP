import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNotifications } from '@/src/contexts/NotificationContext';
import { Notification } from '@/src/types';

type TabCategory = 'All' | 'Unread' | 'Leave' | 'Approvals' | 'System';

export default function NotificationsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    notifications,
    unreadCount,
    loading,
    refreshNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  const [activeTab, setActiveTab] = useState<TabCategory>('All');

  // Dynamic filter
  const filteredNotifications = useMemo(() => {
    return notifications.filter((item) => {
      const isUnread = !(item.read ?? item.isRead);
      if (activeTab === 'Unread') return isUnread;
      if (activeTab === 'Leave') {
        const cat = (item.category || item.type || '').toLowerCase();
        return cat.includes('leave') || item.relatedModel === 'Leave';
      }
      if (activeTab === 'Approvals') {
        const cat = (item.category || item.type || '').toLowerCase();
        return cat.includes('approval') || cat.includes('request') || item.relatedModel === 'ApprovalRequest';
      }
      if (activeTab === 'System') {
        const cat = (item.category || item.type || '').toLowerCase();
        return cat.includes('system') || cat.includes('announcement') || cat.includes('policy');
      }
      return true;
    });
  }, [notifications, activeTab]);

  // Relative time helper
  const formatRelativeTime = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Group into Today vs Earlier
  const { todayList, earlierList } = useMemo(() => {
    const today: Notification[] = [];
    const earlier: Notification[] = [];
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

    filteredNotifications.forEach((item) => {
      const itemTime = new Date(item.createdAt).getTime();
      if (itemTime >= startOfToday) {
        today.push(item);
      } else {
        earlier.push(item);
      }
    });

    return { todayList: today, earlierList: earlier };
  }, [filteredNotifications]);

  const getVisualConfig = (item: Notification) => {
    const typeStr = (item.category || item.type || '').toLowerCase();
    if (typeStr.includes('leave')) {
      return { icon: 'calendar-outline' as const, color: '#059669', bg: '#D1FAE5' };
    }
    if (typeStr.includes('loan')) {
      return { icon: 'cash-outline' as const, color: '#DC2626', bg: '#FEE2E2' };
    }
    if (typeStr.includes('approval') || typeStr.includes('manager')) {
      return { icon: 'checkbox-outline' as const, color: '#4F46E5', bg: '#EEF2FF' };
    }
    if (typeStr.includes('attendance') || typeStr.includes('checkin')) {
      return { icon: 'finger-print-outline' as const, color: '#2563EB', bg: '#DBEAFE' };
    }
    if (typeStr.includes('payslip') || typeStr.includes('payroll')) {
      return { icon: 'receipt-outline' as const, color: '#7C3AED', bg: '#EDE9FE' };
    }
    return { icon: 'notifications-outline' as const, color: '#4F46E5', bg: '#EEF2FF' };
  };

  const handleNotificationPress = async (item: Notification) => {
    if (!(item.read ?? item.isRead)) {
      await markAsRead(item._id);
    }

    // Contextual routing
    if (item.link) {
      try {
        router.push(item.link as any);
        return;
      } catch {
        // fallback
      }
    }

    if (item.relatedModel === 'Leave') {
      router.push('/(employee)/leaves');
    } else if (item.relatedModel === 'Attendance') {
      router.push('/(employee)/attendance');
    } else if (item.relatedModel === 'Document') {
      router.push('/(employee)/documents');
    } else if (item.category === 'approval') {
      router.push('/(employee)/team');
    }
  };

  const handleConfirmClearAll = () => {
    Alert.alert(
      'Mark All As Read',
      'Are you sure you want to mark all notifications as read?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Mark All Read',
          onPress: async () => {
            await markAllAsRead();
          },
        },
      ]
    );
  };

  const handleDeleteItem = (item: Notification) => {
    Alert.alert('Delete Notification', 'Remove this notification?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          await deleteNotification(item._id);
        },
      },
    ]);
  };

  const renderCard = (item: Notification) => {
    const visual = getVisualConfig(item);
    const isUnread = !(item.read ?? item.isRead);

    return (
      <Pressable
        key={item._id}
        onPress={() => handleNotificationPress(item)}
        style={({ pressed }) => [
          styles.notificationCard,
          isUnread && styles.unreadCard,
          pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
        ]}
      >
        <View style={styles.cardHeader}>
          <View style={[styles.iconContainer, { backgroundColor: visual.bg }]}>
            <Ionicons name={visual.icon} size={20} color={visual.color} />
          </View>
          <View style={styles.headerText}>
            <View style={styles.titleRow}>
              <Text
                style={[styles.notificationTitle, isUnread && styles.unreadTitle]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              {isUnread && <View style={styles.unreadDot} />}
            </View>
            <Text style={styles.timeText}>{formatRelativeTime(item.createdAt)}</Text>
          </View>
          <Pressable
            hitSlop={8}
            onPress={() => handleDeleteItem(item)}
            style={styles.deleteButton}
          >
            <Ionicons name="trash-outline" size={16} color="#94A3B8" />
          </Pressable>
        </View>

        <Text style={styles.notificationMessage} numberOfLines={3}>
          {item.message}
        </Text>

        {item.link ? (
          <View style={styles.linkRow}>
            <Text style={styles.linkText}>View Details</Text>
            <Ionicons name="arrow-forward" size={12} color="#4F46E5" />
          </View>
        ) : null}
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.backButton, pressed && { opacity: 0.7 }]}
          >
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
          </Pressable>
          <View>
            <Text style={styles.headerTitle}>Notifications</Text>
            <Text style={styles.headerSubtitle}>
              {unreadCount > 0 ? `${unreadCount} unread update${unreadCount > 1 ? 's' : ''}` : 'All caught up!'}
            </Text>
          </View>
        </View>

        {unreadCount > 0 && (
          <Pressable
            onPress={handleConfirmClearAll}
            style={({ pressed }) => [styles.markAllButton, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="checkmark-done" size={16} color="#4F46E5" />
            <Text style={styles.markAllText}>Mark Read</Text>
          </Pressable>
        )}
      </View>

      {/* Tabs */}
      <View style={styles.tabBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabScroll}>
          {(['All', 'Unread', 'Leave', 'Approvals', 'System'] as TabCategory[]).map((tab) => {
            const isActive = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabItem, isActive && styles.tabItemActive]}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab}</Text>
                {tab === 'Unread' && unreadCount > 0 && (
                  <View style={[styles.badge, isActive && styles.badgeActive]}>
                    <Text style={[styles.badgeText, isActive && styles.badgeTextActive]}>
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content List */}
      <ScrollView
        style={styles.content}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + 24 }]}
        refreshControl={
          <RefreshControl
            refreshing={loading}
            onRefresh={refreshNotifications}
            colors={['#4F46E5']}
            tintColor="#4F46E5"
          />
        }
      >
        {loading && notifications.length === 0 ? (
          <View style={styles.loadingState}>
            <ActivityIndicator size="large" color="#4F46E5" />
            <Text style={styles.loadingText}>Fetching notifications...</Text>
          </View>
        ) : filteredNotifications.length === 0 ? (
          <View style={styles.emptyState}>
            <View style={styles.emptyIconBg}>
              <Ionicons name="notifications-off-outline" size={38} color="#94A3B8" />
            </View>
            <Text style={styles.emptyTitle}>
              {activeTab === 'Unread' ? 'No unread notifications' : 'No notifications found'}
            </Text>
            <Text style={styles.emptyMessage}>
              {activeTab === 'Unread'
                ? "You're completely caught up! We'll notify you as soon as there's something new."
                : `No notifications recorded under the "${activeTab}" category yet.`}
            </Text>
          </View>
        ) : (
          <>
            {todayList.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>TODAY</Text>
                {todayList.map((item) => renderCard(item))}
              </View>
            )}

            {earlierList.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionHeader}>EARLIER</Text>
                {earlierList.map((item) => renderCard(item))}
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#0F172A',
  },
  headerSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 1,
  },
  markAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  markAllText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4F46E5',
  },
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  tabScroll: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
  },
  tabItemActive: {
    backgroundColor: '#4F46E5',
  },
  tabText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  badge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  badgeActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  badgeTextActive: {
    color: '#FFFFFF',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
    gap: 16,
  },
  section: {
    gap: 10,
  },
  sectionHeader: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#94A3B8',
    marginBottom: 2,
    paddingLeft: 4,
  },
  notificationCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  unreadCard: {
    borderColor: '#C7D2FE',
    backgroundColor: '#FAF5FF',
    borderLeftWidth: 4,
    borderLeftColor: '#4F46E5',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E293B',
    flexShrink: 1,
  },
  unreadTitle: {
    fontWeight: '700',
    color: '#0F172A',
  },
  unreadDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#4F46E5',
  },
  timeText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  deleteButton: {
    padding: 6,
  },
  notificationMessage: {
    fontSize: 13,
    lineHeight: 18,
    color: '#475569',
    marginTop: 8,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  linkText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#4F46E5',
  },
  loadingState: {
    paddingVertical: 60,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
  },
  emptyState: {
    paddingVertical: 60,
    alignItems: 'center',
    paddingHorizontal: 24,
  },
  emptyIconBg: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 6,
  },
  emptyMessage: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
});
