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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { HelpdeskTicket, HelpdeskStats } from '@/src/types';
import { helpdeskService } from '@/src/services/helpdesk.service';
import HelpdeskTicketCard from '@/src/features/helpdesk/HelpdeskTicketCard';
import { HELPDESK_CATEGORIES } from '@/src/constants/helpdesk';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';

const STATUS_FILTERS = [
  { key: 'all', label: 'All Queries' },
  { key: 'open', label: 'Open' },
  { key: 'in_progress', label: 'In Progress' },
  { key: 'waiting_for_employee', label: 'Waiting on Employee' },
  { key: 'resolved', label: 'Resolved' },
];

export default function AdminHelpdeskScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [tickets, setTickets] = useState<HelpdeskTicket[]>([]);
  const [stats, setStats] = useState<HelpdeskStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const fetchData = useCallback(async () => {
    try {
      const params: any = {};
      if (selectedStatus !== 'all') {
        params.status = selectedStatus;
      }
      if (selectedCategory !== 'all') {
        params.category = selectedCategory;
      }
      if (searchQuery.trim()) {
        params.search = searchQuery.trim();
      }

      const [ticketsRes, statsRes] = await Promise.allSettled([
        helpdeskService.getCompanyTickets(params),
        helpdeskService.getStats(),
      ]);

      if (ticketsRes.status === 'fulfilled' && ticketsRes.value?.data?.tickets) {
        setTickets(ticketsRes.value.data.tickets);
      }
      if (statsRes.status === 'fulfilled' && statsRes.value?.data) {
        setStats(statsRes.value.data);
      }
    } catch (err) {
      console.warn('[AdminHelpdesk] Fetch error:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedStatus, selectedCategory, searchQuery]);

  useEffect(() => {
    setLoading(true);
    fetchData();
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
  };

  return (
    <ErrorBoundary>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />

        {/* Top Header */}
        <View style={styles.topHeader}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>HR Helpdesk Oversight</Text>
            <Text style={styles.headerSubtitle}>Manage & Resolve Workforce Inquiries</Text>
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* KPI Analytics Strip */}
          <View style={styles.kpiContainer}>
            <View style={styles.kpiRow}>
              <View style={[styles.kpiCard, { borderLeftColor: '#2563EB' }]}>
                <Text style={styles.kpiValue}>{stats?.open ?? 0}</Text>
                <Text style={styles.kpiLabel}>Open Requests</Text>
              </View>

              <View style={[styles.kpiCard, { borderLeftColor: '#D97706' }]}>
                <Text style={styles.kpiValue}>{stats?.inProgress ?? 0}</Text>
                <Text style={styles.kpiLabel}>In Progress</Text>
              </View>
            </View>

            <View style={styles.kpiRow}>
              <View style={[styles.kpiCard, { borderLeftColor: '#8B5CF6' }]}>
                <Text style={styles.kpiValue}>{stats?.waitingForEmployee ?? 0}</Text>
                <Text style={styles.kpiLabel}>Waiting on Staff</Text>
              </View>

              <View style={[styles.kpiCard, { borderLeftColor: '#16A34A' }]}>
                <Text style={styles.kpiValue}>{stats?.resolved ?? 0}</Text>
                <Text style={styles.kpiLabel}>Resolved</Text>
              </View>
            </View>

            {/* High Priority & Resolution Rate pill */}
            <View style={styles.kpiMetricsFooter}>
              <View style={styles.kpiFooterPill}>
                <Ionicons name="alert-circle" size={14} color="#DC2626" />
                <Text style={styles.kpiFooterText}>
                  Urgent Queries: <Text style={{ fontWeight: '700' }}>{stats?.urgent ?? 0}</Text>
                </Text>
              </View>
              <View style={[styles.kpiFooterPill, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="checkmark-done" size={14} color="#059669" />
                <Text style={[styles.kpiFooterText, { color: '#047857' }]}>
                  Resolution Rate: <Text style={{ fontWeight: '700' }}>{stats?.resolutionRate ?? 0}%</Text>
                </Text>
              </View>
            </View>
          </View>

          {/* Search Box */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={18} color={COLORS.textTertiary} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by ticket #, employee name, subject..."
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

          {/* Status Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterBar}
          >
            {STATUS_FILTERS.map((f) => {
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

          {/* Category Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryBar}
          >
            <Pressable
              style={[
                styles.categoryChip,
                selectedCategory === 'all' && styles.categoryChipActive,
              ]}
              onPress={() => setSelectedCategory('all')}
            >
              <Text
                style={[
                  styles.categoryChipText,
                  selectedCategory === 'all' && styles.categoryChipTextActive,
                ]}
              >
                All Domains
              </Text>
            </Pressable>
            {HELPDESK_CATEGORIES.map((c) => {
              const active = selectedCategory === c.key;
              return (
                <Pressable
                  key={c.key}
                  style={[styles.categoryChip, active && styles.categoryChipActive]}
                  onPress={() => setSelectedCategory(c.key)}
                >
                  <Text style={[styles.categoryChipText, active && styles.categoryChipTextActive]}>
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Ticket Listing Section */}
          <View style={styles.listHeaderRow}>
            <Text style={styles.listTitle}>
              Tickets ({tickets.length})
            </Text>
          </View>

          {loading ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color={COLORS.primary} />
              <Text style={styles.loadingText}>Fetching helpdesk queries...</Text>
            </View>
          ) : tickets.length === 0 ? (
            <View style={styles.emptyState}>
              <View style={styles.emptyIconCircle}>
                <Ionicons name="file-tray-outline" size={40} color={COLORS.primary} />
              </View>
              <Text style={styles.emptyTitle}>No Inquiries Found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery || selectedStatus !== 'all' || selectedCategory !== 'all'
                  ? 'No tickets match the selected filters.'
                  : 'No tickets raised in your organization yet.'}
              </Text>
            </View>
          ) : (
            tickets.map((ticket) => (
              <HelpdeskTicketCard
                key={ticket._id || ticket.ticketNumber}
                ticket={ticket}
                onPress={() => router.push(`/(admin)/ticket/${ticket._id}` as any)}
                isHRView={true}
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
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
  },
  headerSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
  },
  kpiContainer: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.sm,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: 12,
    borderLeftWidth: 3.5,
  },
  kpiValue: {
    ...TYPOGRAPHY.h3,
    fontSize: 20,
    color: COLORS.textPrimary,
    fontWeight: '800',
  },
  kpiLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
  kpiMetricsFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  kpiFooterPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    paddingVertical: 6,
    paddingHorizontal: 8,
    borderRadius: BORDER_RADIUS.full,
  },
  kpiFooterText: {
    ...TYPOGRAPHY.caption,
    color: '#991B1B',
    fontSize: 11,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: COLORS.textPrimary,
    padding: 0,
  },
  filterBar: {
    gap: 8,
    paddingVertical: 6,
    marginBottom: 6,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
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
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  categoryBar: {
    gap: 6,
    paddingVertical: 4,
    marginBottom: SPACING.md,
  },
  categoryChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  categoryChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  categoryChipText: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: COLORS.textTertiary,
  },
  categoryChipTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  listHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  listTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  centerLoading: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 10,
  },
  emptyState: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: 32,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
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
  },
});
