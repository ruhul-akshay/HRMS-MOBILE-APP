import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFeatureContext } from '@/src/contexts/FeatureContext';

export default function MyRequestsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isEnabled } = useFeatureContext();
  const [activeTab, setActiveTab] = useState<'All' | 'Leave' | 'Loan' | 'Out-Duty' | 'Others'>('All');

  const tabs = useMemo(() => {
    const list: ('All' | 'Leave' | 'Loan' | 'Out-Duty' | 'Others')[] = ['All'];
    if (isEnabled('leave.apply') || isEnabled('leave.history')) list.push('Leave');
    if (isEnabled('loans.apply')) list.push('Loan');
    if (isEnabled('outduty.apply')) list.push('Out-Duty');
    list.push('Others');
    return list;
  }, [isEnabled]);

  const requestsList = [
    {
      id: '1',
      type: 'Leave Request',
      dates: '17 May 2024 - 20 May 2024',
      reason: 'Personal Leave',
      status: 'Pending' as const,
      category: 'Leave',
      icon: 'calendar-outline' as const,
      iconColor: '#16A34A',
      iconBg: '#DCFCE7',
    },
    {
      id: '2',
      type: 'Leave Request',
      dates: '04 Apr 2024 - 05 Apr 2024',
      reason: 'Sick Leave',
      status: 'Approved' as const,
      category: 'Leave',
      icon: 'calendar-outline' as const,
      iconColor: '#16A34A',
      iconBg: '#DCFCE7',
    },
    {
      id: '3',
      type: 'Loan Request',
      dates: '10 Apr 2024',
      reason: 'Personal Loan',
      amount: '₹ 30,000',
      status: 'Approved' as const,
      category: 'Loan',
      icon: 'cash-outline' as const,
      iconColor: '#0284C7',
      iconBg: '#E0F2FE',
    },
    {
      id: '4',
      type: 'Out-Duty Request',
      dates: '22 Mar 2024',
      reason: 'Client Visit - Bangalore',
      status: 'Rejected' as const,
      category: 'Out-Duty',
      icon: 'briefcase-outline' as const,
      iconColor: '#EA580C',
      iconBg: '#FFEDD5',
    },
    {
      id: '5',
      type: 'Leave Request',
      dates: '15 Feb 2024',
      reason: 'Casual Leave',
      status: 'Approved' as const,
      category: 'Leave',
      icon: 'calendar-outline' as const,
      iconColor: '#16A34A',
      iconBg: '#DCFCE7',
    },
  ];

  const filteredRequests =
    activeTab === 'All'
      ? requestsList
      : requestsList.filter((r) => r.category === activeTab);

  const getStatusStyle = (status: 'Pending' | 'Approved' | 'Rejected') => {
    switch (status) {
      case 'Pending':
        return { bg: '#FEF3C7', text: '#D97706' };
      case 'Approved':
        return { bg: '#DCFCE7', text: '#16A34A' };
      case 'Rejected':
        return { bg: '#FEE2E2', text: '#DC2626' };
    }
  };

  return (
    <View style={[styles.screenWrapper, { paddingTop: Math.max(insets.top, 16) }]}>
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </Pressable>

        <Text style={styles.headerTitle}>My Requests</Text>

        <Pressable
          onPress={() => Alert.alert('Filter', 'Filter requests by status and date.')}
          style={styles.filterBtn}
          hitSlop={8}
        >
          <Ionicons name="filter-outline" size={20} color="#0F172A" />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Category Filter Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tabsScroll}
          contentContainerStyle={styles.tabsContent}
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab;
            return (
              <Pressable
                key={tab}
                onPress={() => setActiveTab(tab)}
                style={[styles.tabItem, isActive && styles.tabItemActive]}
              >
                <Text style={[styles.tabText, isActive && styles.tabTextActive]}>{tab}</Text>
                {isActive && <View style={styles.activeTabIndicator} />}
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 4 Summary Metric Cards */}
        <View style={styles.metricCardsRow}>
          {/* Total */}
          <View style={[styles.metricCard, { backgroundColor: '#F5F3FF', borderColor: '#DDD6FE' }]}>
            <Text style={[styles.metricLabel, { color: '#7C3AED' }]}>Total</Text>
            <Text style={[styles.metricCount, { color: '#7C3AED' }]}>12</Text>
          </View>

          {/* Pending */}
          <View style={[styles.metricCard, { backgroundColor: '#FFFBEB', borderColor: '#FDE68A' }]}>
            <Text style={[styles.metricLabel, { color: '#D97706' }]}>Pending</Text>
            <Text style={[styles.metricCount, { color: '#D97706' }]}>05</Text>
          </View>

          {/* Approved */}
          <View style={[styles.metricCard, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}>
            <Text style={[styles.metricLabel, { color: '#16A34A' }]}>Approved</Text>
            <Text style={[styles.metricCount, { color: '#16A34A' }]}>06</Text>
          </View>

          {/* Rejected */}
          <View style={[styles.metricCard, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}>
            <Text style={[styles.metricLabel, { color: '#DC2626' }]}>Rejected</Text>
            <Text style={[styles.metricCount, { color: '#DC2626' }]}>01</Text>
          </View>
        </View>

        {/* Recent Requests Title */}
        <Text style={styles.sectionHeader}>Recent Requests</Text>

        {/* Requests List Cards */}
        <View style={styles.requestsList}>
          {filteredRequests.map((item) => {
            const statusStyle = getStatusStyle(item.status);
            return (
              <View key={item.id} style={styles.requestCard}>
                <View style={[styles.requestIconBadge, { backgroundColor: item.iconBg }]}>
                  <Ionicons name={item.icon} size={20} color={item.iconColor} />
                </View>

                <View style={styles.requestContent}>
                  <Text style={styles.requestType}>{item.type}</Text>
                  <Text style={styles.requestDates}>{item.dates}</Text>
                  <Text style={styles.requestReason}>{item.reason}</Text>
                </View>

                <View style={styles.requestRightCol}>
                  <View style={[styles.statusBadge, { backgroundColor: statusStyle.bg }]}>
                    <Text style={[styles.statusText, { color: statusStyle.text }]}>
                      {item.status}
                    </Text>
                  </View>
                  {item.amount && <Text style={styles.amountText}>{item.amount}</Text>}
                </View>
              </View>
            );
          })}
        </View>

        {/* View All Requests Button */}
        <Pressable
          style={styles.viewAllRequestsBtn}
          onPress={() => Alert.alert('All Requests', 'Showing all past and active requests.')}
        >
          <Text style={styles.viewAllRequestsText}>View All Requests</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  filterBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingBottom: 36,
  },

  // Category Tabs
  tabsScroll: {
    marginTop: 14,
    marginBottom: 16,
  },
  tabsContent: {
    flexDirection: 'row',
    gap: 8,
  },
  tabItem: {
    paddingVertical: 6,
    paddingHorizontal: 16,
    position: 'relative',
    alignItems: 'center',
  },
  tabItemActive: {},
  tabText: {
    fontSize: 13.5,
    fontWeight: '500',
    color: '#64748B',
  },
  tabTextActive: {
    fontWeight: '700',
    color: '#4F46E5',
  },
  activeTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 16,
    right: 16,
    height: 2.5,
    backgroundColor: '#4F46E5',
    borderRadius: 2,
  },

  // Metric Cards
  metricCardsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 22,
  },
  metricCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    marginBottom: 4,
  },
  metricCount: {
    fontSize: 18,
    fontWeight: '900',
  },

  // Section Header
  sectionHeader: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 12,
  },

  // Requests List
  requestsList: {
    gap: 10,
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  requestIconBadge: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  requestContent: {
    flex: 1,
  },
  requestType: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  requestDates: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  requestReason: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  requestRightCol: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3.5,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 10.5,
    fontWeight: '700',
  },
  amountText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 4,
  },

  // View All Button
  viewAllRequestsBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 18,
    paddingVertical: 12,
  },
  viewAllRequestsText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#6366F1',
  },
});
