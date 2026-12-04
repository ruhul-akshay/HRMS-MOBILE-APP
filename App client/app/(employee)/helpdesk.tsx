import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  StatusBar,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HelpdeskTicket, TicketStatus } from '@/src/types';
import { helpdeskService } from '@/src/services/helpdesk.service';
import HelpdeskTicketCard from '@/src/features/helpdesk/HelpdeskTicketCard';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';

const FILTER_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'all', label: 'All Queries' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'waiting_for_employee', label: 'Waiting on Me' },
  { key: 'resolved', label: 'Resolved' },
];

export default function EmployeeHelpdeskScreen() {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { isEnabled } = useFeatureContext();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('index');
    } else {
      router.replace('/(employee)' as any);
    }
  };

  if (!isEnabled('helpdesk.tickets')) {
    return <FeatureDisabledNotice featureName="HR Helpdesk" title="HR Helpdesk" />;
  }

  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchTickets = useCallback(async () => {
    try {
      const params: any = {};
      if (selectedStatus !== 'all') {
        params.status = selectedStatus;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const res = await helpdeskService.getMyTickets(params);
      if (res?.data?.tickets) {
        setTickets(res.data.tickets);
      }
    } catch (err) {
      console.warn('[Helpdesk] Error fetching tickets:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedStatus, searchQuery]);

  useEffect(() => {
    setLoading(true);
    fetchTickets();
  }, [fetchTickets]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTickets();
  };

  // Compute counts
  const openCount = tickets.filter((t) => t.status === 'open').length;
  const inProgressCount = tickets.filter((t) => t.status === 'in_progress').length;
  const waitingCount = tickets.filter((t) => t.status === 'waiting_for_employee').length;
  const resolvedCount = tickets.filter((t) => t.status === 'resolved' || t.status === 'closed').length;

  return (
    <ErrorBoundary>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />

        {/* Top Header */}
        <View style={styles.topHeader}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
            onPress={handleBack}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>HR Helpdesk</Text>
            <Text style={styles.headerSubtitle}>Raise & Track Your HR Queries</Text>
          </View>
          <Pressable
            style={styles.newTicketBtn}
            onPress={() => router.push('/(employee)/create-ticket' as any)}
          >
            <Ionicons name="add" size={18} color="#FFFFFF" />
            <Text style={styles.newTicketBtnText}>New Query</Text>
          </Pressable>
        </View>

        {/* Scrollable Content */}
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Quick Metrics Strip */}
          <View style={styles.metricsRow}>
            <Pressable
              style={[
                styles.metricCard,
                selectedStatus === 'open' && styles.metricCardSelected,
              ]}
              onPress={() => setSelectedStatus(selectedStatus === 'open' ? 'all' : 'open')}
            >
              <Text style={[styles.metricValue, { color: '#2563EB' }]}>{openCount}</Text>
              <Text style={styles.metricLabel}>Open</Text>
            </Pressable>

            <Pressable
              style={[
                styles.metricCard,
                selectedStatus === 'in_progress' && styles.metricCardSelected,
              ]}
              onPress={() =>
                setSelectedStatus(selectedStatus === 'in_progress' ? 'all' : 'in_progress')
              }
            >
              <Text style={[styles.metricValue, { color: '#D97706' }]}>{inProgressCount}</Text>
              <Text style={styles.metricLabel}>In Progress</Text>
            </Pressable>

            <Pressable
              style={[
                styles.metricCard,
                selectedStatus === 'waiting_for_employee' && styles.metricCardSelected,
              ]}
              onPress={() =>
                setSelectedStatus(
                  selectedStatus === 'waiting_for_employee' ? 'all' : 'waiting_for_employee'
                )
              }
            >
              <Text style={[styles.metricValue, { color: '#8B5CF6' }]}>{waitingCount}</Text>
              <Text style={styles.metricLabel}>Action Needed</Text>
            </Pressable>

            <Pressable
              style={[
                styles.metricCard,
                selectedStatus === 'resolved' && styles.metricCardSelected,
              ]}
              onPress={() =>
                setSelectedStatus(selectedStatus === 'resolved' ? 'all' : 'resolved')
              }
            >
              <Text style={[styles.metricValue, { color: '#16A34A' }]}>{resolvedCount}</Text>
              <Text style={styles.metricLabel}>Resolved</Text>
            </Pressable>
          </View>

          {/* Search Box */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={18} color={COLORS.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by ticket # or keyword..."
              placeholderTextColor={COLORS.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color={COLORS.textTertiary} />
              </Pressable>
            )}
          </View>

          {/* Filter Chips Bar */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBar}
          >
            {FILTER_OPTIONS.map((f) => {
              const active = selectedStatus === f.key;
              return (
                <Pressable
                  key={f.key}
                  style={[styles.filterChip, active && styles.filterChipActive]}
                  onPress={() => setSelectedStatus(f.key)}
                >
                  <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Ticket Listing */}
          <View style={styles.listHeaderRow}>
            <Text style={styles.listTitle}>
              My Submitted Queries ({tickets.length})
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Loading queries...</Text>
            </View>
          ) : tickets.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="chatbubbles-outline" size={40} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Queries Found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery || selectedStatus !== 'all'
                  ? 'No tickets match your filter criteria.'
                  : 'You have not raised any HR helpdesk requests yet.'}
              </Text>
              <Pressable
                style={styles.emptyActionBtn}
                onPress={() => router.push('/(employee)/create-ticket' as any)}
              >
                <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
                <Text style={styles.emptyActionBtnText}>Raise a New Query</Text>
              </Pressable>
            </View>
          ) : (
            tickets.map((ticket) => (
              <HelpdeskTicketCard
                key={ticket._id || ticket.ticketNumber}
                ticket={ticket}
                onPress={() => router.push(`/(employee)/ticket/${ticket._id}` as any)}
                isHRView={false}
              />
            ))
          )}
        </ScrollView>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  headerSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  newTicketBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: BORDER_RADIUS.md,
  },
  newTicketBtnText: {
    ...TYPOGRAPHY.labelSmall,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  metricCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: 10,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  metricCardSelected: {
    borderColor: COLORS.primary,
    backgroundColor: '#EEF2FF',
  },
  metricValue: {
    ...TYPOGRAPHY.h4,
    fontWeight: '800',
  },
  metricLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 10.5,
    marginTop: 2,
    textAlign: 'center',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  filterBar: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 14,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  filterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  filterChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  listHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginTop: 4,
  },
  listTitle: {
    ...TYPOGRAPHY.label,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  centerLoading: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  emptyState: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: 28,
    alignItems: 'center',
    marginTop: 10,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyIconCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginBottom: 4,
  },
  emptySubtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 18,
  },
  emptyActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.lg,
  },
  emptyActionBtnText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
