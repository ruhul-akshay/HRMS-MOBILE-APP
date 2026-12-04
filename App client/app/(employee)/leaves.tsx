import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ScrollView,
  Text,
  Pressable,
  RefreshControl,
  ActivityIndicator,
  TextInput,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import LeaveBalanceCard from '@/src/components/leave/LeaveBalanceCard';
import LeaveCard from '@/src/components/leave/LeaveCard';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import { leaveService } from '@/src/services/leave.service';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { Leave, LeaveBalance } from '@/src/types';

const { width } = Dimensions.get('window');

interface ExtendedLeaveQuota {
  key: string;
  type: string;
  allocated: number;
  used: number;
  pending: number;
  remaining: number;
  isPaid: boolean;
  color?: string;
  description?: string;
}

export default function LeavesScreen() {
  const router = useRouter();
  const { isEnabled } = useFeatureContext();

  // Top Segmented Tab: 'quotas' vs 'requests'
  const [activeTab, setActiveTab] = useState<'quotas' | 'requests'>('quotas');

  // Filter for Quotas Tab
  const [quotaFilter, setQuotaFilter] = useState<'all' | 'paid' | 'low'>('all');

  // Filter & Search for Applications Tab
  const [requestFilter, setRequestFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Data states
  const [quotas, setQuotas] = useState<ExtendedLeaveQuota[]>([]);
  const [carryForwardDays, setCarryForwardDays] = useState<number>(0);
  const [leaves, setLeaves] = useState<Leave[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchLeaveData = useCallback(async () => {
    try {
      setLoading(true);
      const [typesRes, balRes, leavesRes] = await Promise.allSettled([
        leaveService.getLeaveTypes(),
        leaveService.getMyBalance(),
        leaveService.getMyLeaves(),
      ]);

      const backendTypes = typesRes.status === 'fulfilled' && typesRes.value?.data ? typesRes.value.data : [];
      const balData = balRes.status === 'fulfilled' && balRes.value?.data ? balRes.value.data : null;

      if (balData?.carryForward) {
        setCarryForwardDays(Number(balData.carryForward) || 0);
      }

      // Parse Balances dynamically from backend
      let parsedQuotas: ExtendedLeaveQuota[] = [];

      // If backend returned dynamic balances array from computeDynamicEmployeeBalances
      if (balData?.balances && Array.isArray(balData.balances) && balData.balances.length > 0) {
        parsedQuotas = balData.balances.map((b: any) => ({
          key: b.key || b.code || (b.name || b.type || '').toLowerCase(),
          type: b.name || b.type || 'Leave',
          allocated: Number(b.allocated) || 0,
          used: Number(b.used) || 0,
          pending: Number(b.pending) || 0,
          remaining: Number(b.remaining) ?? Math.max(0, (Number(b.allocated) || 0) - (Number(b.used) || 0)),
          isPaid: b.isPaid !== false,
          color: b.color || '#4F46E5',
        }));
      } else if (balData?.balances && typeof balData.balances === 'object') {
        parsedQuotas = Object.entries(balData.balances).map(([k, v]: [string, any]) => {
          const alloc = Number(v?.allocated) || 0;
          const used = Number(v?.used) || 0;
          const pend = Number(v?.pending) || 0;
          const rem = Math.max(0, alloc - used);
          return {
            key: k,
            type: k === 'wfh' ? 'Work From Home' : k.charAt(0).toUpperCase() + k.slice(1) + ' Leave',
            allocated: alloc,
            used,
            pending: pend,
            remaining: rem,
            isPaid: k !== 'unpaid' && k !== 'lop',
            color: '#4F46E5',
          };
        });
      } else if (Array.isArray(backendTypes) && backendTypes.length > 0) {
        parsedQuotas = backendTypes.map((t: any) => {
          const key = (t.code || t.name || '').toLowerCase();
          const cleanKey = key.replace('_leave', '').replace(' leave', '');
          const alloc = Number(t.annualQuota) || 0;
          return {
            key: cleanKey,
            type: t.name,
            allocated: alloc,
            used: 0,
            pending: 0,
            remaining: alloc,
            isPaid: t.isPaid !== false,
            color: t.color || '#4F46E5',
          };
        });
      }

      setQuotas(parsedQuotas);

      // Parse Leaves List dynamically
      if (leavesRes.status === 'fulfilled' && leavesRes.value?.data) {
        const leaveData = leavesRes.value.data;
        const list = Array.isArray(leaveData) ? leaveData : (leaveData as any)?.leaves || [];
        setLeaves(list);
      }
    } catch (err) {
      console.warn('Could not load leave records:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchLeaveData();
  }, [fetchLeaveData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchLeaveData();
  };

  const handleCancelLeave = (id: string) => {
    Alert.alert(
      'Cancel Leave Application',
      'Are you sure you want to withdraw this pending leave request?',
      [
        { text: 'No, Keep', style: 'cancel' },
        {
          text: 'Yes, Cancel',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveService.cancel(id);
              fetchLeaveData();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Could not cancel leave request');
            }
          },
        },
      ]
    );
  };

  // Quota totals & health computation (excluding unlimited unpaid from total count)
  const healthStats = useMemo(() => {
    const paidQuotas = quotas.filter((q) => q.key !== 'unpaid' && q.key !== 'lop');
    const totalAllocated = paidQuotas.reduce((acc, q) => acc + q.allocated, 0);
    const totalUsed = paidQuotas.reduce((acc, q) => acc + q.used, 0);
    const totalPending = paidQuotas.reduce((acc, q) => acc + q.pending, 0);
    const totalRemaining = paidQuotas.reduce((acc, q) => acc + q.remaining, 0);
    const percentUsed = totalAllocated > 0 ? Math.min(100, Math.round((totalUsed / totalAllocated) * 100)) : 0;
    const percentPending = totalAllocated > 0 ? Math.min(100, Math.round((totalPending / totalAllocated) * 100)) : 0;

    return {
      totalAllocated,
      totalUsed,
      totalPending,
      totalRemaining,
      percentUsed,
      percentPending,
    };
  }, [quotas]);

  // Filtered Quotas
  const filteredQuotas = useMemo(() => {
    return quotas.filter((q) => {
      if (quotaFilter === 'paid') return q.isPaid;
      if (quotaFilter === 'low') return q.remaining <= 3 && q.key !== 'unpaid' && q.key !== 'lop';
      return true;
    });
  }, [quotas, quotaFilter]);

  // Filtered Applications
  const filteredLeaves = useMemo(() => {
    return leaves.filter((l) => {
      const s = (l.status || '').toLowerCase();
      if (requestFilter === 'Pending' && !s.includes('pending')) return false;
      if (requestFilter === 'Approved' && s !== 'approved') return false;
      if (requestFilter === 'Rejected' && s !== 'rejected' && s !== 'declined') return false;

      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const typeMatch = (l.type || l.leaveType || '').toLowerCase().includes(query);
        const reasonMatch = (l.reason || '').toLowerCase().includes(query);
        if (!typeMatch && !reasonMatch) return false;
      }

      return true;
    });
  }, [leaves, requestFilter, searchQuery]);

  // Counts for request tabs
  const requestCounts = useMemo(() => {
    return {
      all: leaves.length,
      pending: leaves.filter((l) => (l.status || '').toLowerCase().includes('pending')).length,
      approved: leaves.filter((l) => (l.status || '').toLowerCase() === 'approved').length,
      rejected: leaves.filter((l) => ['rejected', 'declined'].includes((l.status || '').toLowerCase())).length,
    };
  }, [leaves]);

  if (!isEnabled('leave.history')) {
    return <FeatureDisabledNotice title="Leave History" featureName="Leave Records & Balances" />;
  }

  const cardWidth = (width - 32 - 12) / 2;

  return (
    <ScreenWrapper padded={false} backgroundColor="#F8FAFC">
      <Header title="Leaves & Quotas" showBack />

      {/* Modern Top Segmented Navigation Tabs */}
      <View style={styles.segmentContainer}>
        <View style={styles.segmentTrack}>
          <Pressable
            style={[styles.segmentBtn, activeTab === 'quotas' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('quotas')}
          >
            <Ionicons
              name={activeTab === 'quotas' ? 'pie-chart' : 'pie-chart-outline'}
              size={16}
              color={activeTab === 'quotas' ? '#4F46E5' : '#64748B'}
            />
            <Text style={[styles.segmentText, activeTab === 'quotas' && styles.segmentTextActive]}>
              Leave Quotas
            </Text>
            <View style={[styles.countBadge, activeTab === 'quotas' && styles.countBadgeActive]}>
              <Text style={[styles.countText, activeTab === 'quotas' && styles.countTextActive]}>
                {healthStats.totalRemaining}d
              </Text>
            </View>
          </Pressable>

          <Pressable
            style={[styles.segmentBtn, activeTab === 'requests' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('requests')}
          >
            <Ionicons
              name={activeTab === 'requests' ? 'document-text' : 'document-text-outline'}
              size={16}
              color={activeTab === 'requests' ? '#4F46E5' : '#64748B'}
            />
            <Text style={[styles.segmentText, activeTab === 'requests' && styles.segmentTextActive]}>
              My Requests
            </Text>
            {requestCounts.pending > 0 && (
              <View style={styles.pendingDotBadge}>
                <Text style={styles.pendingDotText}>{requestCounts.pending}</Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* VIEW 1: LEAVE QUOTAS TAB */}
      {activeTab === 'quotas' && (
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={styles.contentScrollInner}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Glassmorphic Ambient Quota Health Dashboard Banner */}
          <LinearGradient
            colors={['#4338CA', '#4F46E5', '#6366F1']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroHealthCard}
          >
            {/* Top Bar: Title & Year Badge */}
            <View style={styles.heroTopRow}>
              <View style={styles.heroTitleGroup}>
                <View style={styles.sparkleIconBox}>
                  <Ionicons name="sparkles" size={14} color="#FDE047" />
                </View>
                <Text style={styles.heroTitle}>Annual Quota Health</Text>
              </View>

              <View style={styles.heroYearBadge}>
                <Text style={styles.heroYearText}>{new Date().getFullYear()} Cycle</Text>
              </View>
            </View>

            {/* Main Stats Row */}
            <View style={styles.statsGrid}>
              <View style={styles.statCell}>
                <Text style={styles.statLabel}>Allocated</Text>
                <Text style={styles.statValue}>{healthStats.totalAllocated}d</Text>
                <Text style={styles.statSub}>Full Entitlement</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <Text style={styles.statLabel}>Consumed</Text>
                <Text style={[styles.statValue, { color: '#FCD34D' }]}>{healthStats.totalUsed}d</Text>
                <Text style={styles.statSub}>Used to date</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <Text style={styles.statLabel}>Pending</Text>
                <Text style={[styles.statValue, { color: '#F472B6' }]}>{healthStats.totalPending}d</Text>
                <Text style={styles.statSub}>In Review</Text>
              </View>

              <View style={styles.statDivider} />

              <View style={styles.statCell}>
                <Text style={styles.statLabel}>Available</Text>
                <Text style={[styles.statValue, { color: '#6EE7B7' }]}>{healthStats.totalRemaining}d</Text>
                <Text style={styles.statSub}>Ready to use</Text>
              </View>
            </View>

            {/* Multi-Segmented Utilization Bar */}
            <View style={styles.progressSection}>
              <View style={styles.progressHeader}>
                <Text style={styles.progressLabel}>Quota Utilization</Text>
                <Text style={styles.progressPercent}>{healthStats.percentUsed}% Utilized</Text>
              </View>

              <View style={styles.multiProgressBar}>
                <View style={[styles.progressSegmentUsed, { width: `${healthStats.percentUsed}%` }]} />
                <View style={[styles.progressSegmentPending, { width: `${healthStats.percentPending}%` }]} />
              </View>

              <View style={styles.legendRow}>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#FFFFFF' }]} />
                  <Text style={styles.legendText}>Used ({healthStats.totalUsed}d)</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#F472B6' }]} />
                  <Text style={styles.legendText}>In Review ({healthStats.totalPending}d)</Text>
                </View>
                <View style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: '#6EE7B7' }]} />
                  <Text style={styles.legendText}>Available ({healthStats.totalRemaining}d)</Text>
                </View>
              </View>
            </View>
          </LinearGradient>

          {/* Carry-Forward Rollover Benefit Banner (if active) */}
          {carryForwardDays > 0 && (
            <View style={styles.rolloverCard}>
              <View style={styles.rolloverIconBox}>
                <Ionicons name="repeat" size={18} color="#059669" />
              </View>
              <View style={styles.rolloverContent}>
                <Text style={styles.rolloverTitle}>Annual Rollover Applied</Text>
                <Text style={styles.rolloverSub}>
                  <Text style={styles.rolloverBold}>{carryForwardDays} Days</Text> carried over from previous fiscal cycle. Automatically credited to your balance.
                </Text>
              </View>
              <View style={styles.rolloverPill}>
                <Text style={styles.rolloverPillText}>+{carryForwardDays}d</Text>
              </View>
            </View>
          )}

          {/* Filter Pills for Quotas */}
          <View style={styles.sectionHeaderRow}>
            <View>
              <Text style={styles.sectionTitle}>Category Balances</Text>
              <Text style={styles.sectionSubtitle}>Tap any quota to quickly apply</Text>
            </View>

            <View style={styles.filterPillsRow}>
              <Pressable
                style={[styles.filterPill, quotaFilter === 'all' && styles.filterPillActive]}
                onPress={() => setQuotaFilter('all')}
              >
                <Text style={[styles.filterPillText, quotaFilter === 'all' && styles.filterPillTextActive]}>
                  All
                </Text>
              </Pressable>
              <Pressable
                style={[styles.filterPill, quotaFilter === 'paid' && styles.filterPillActive]}
                onPress={() => setQuotaFilter('paid')}
              >
                <Text style={[styles.filterPillText, quotaFilter === 'paid' && styles.filterPillTextActive]}>
                  Paid
                </Text>
              </Pressable>
              <Pressable
                style={[styles.filterPill, quotaFilter === 'low' && styles.filterPillActive]}
                onPress={() => setQuotaFilter('low')}
              >
                <Text style={[styles.filterPillText, quotaFilter === 'low' && styles.filterPillTextActive]}>
                  Low (≤3d)
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Quotas 2-Column Responsive Grid */}
          {loading && !refreshing ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#4F46E5" />
              <Text style={styles.loadingText}>Loading live leave quotas...</Text>
            </View>
          ) : filteredQuotas.length === 0 ? (
            <View style={styles.emptyContainer}>
              <View style={styles.emptyIconBox}>
                <Ionicons name="pie-chart-outline" size={36} color="#94A3B8" />
              </View>
              <Text style={styles.emptyTitle}>No Leave Quotas Found</Text>
              <Text style={styles.emptyText}>
                No leave categories have been configured by HR yet.
              </Text>
            </View>
          ) : (
            <View style={styles.quotaGrid}>
              {filteredQuotas.map((q) => (
                <View key={q.key} style={{ width: cardWidth, marginBottom: 12 }}>
                  <LeaveBalanceCard
                    balance={{
                      type: q.type,
                      allocated: q.allocated,
                      used: q.used,
                      remaining: q.remaining,
                      color: q.color,
                      isPaid: q.isPaid,
                    }}
                    color={q.color}
                    width={cardWidth}
                    onPress={() => {
                      if (isEnabled('leave.apply')) {
                        router.push({
                          pathname: '/(employee)/apply-leave',
                          params: { category: q.key },
                        });
                      }
                    }}
                  />
                </View>
              ))}
            </View>
          )}

          {/* Primary Quick Apply Action Button */}
          {isEnabled('leave.apply') && (
            <Pressable
              style={({ pressed }) => [styles.applyFloatingBtn, pressed && { transform: [{ scale: 0.98 }] }]}
              onPress={() => router.push('/(employee)/apply-leave')}
            >
              <LinearGradient
                colors={['#4F46E5', '#6366F1']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.applyBtnGradient}
              >
                <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
                <Text style={styles.applyBtnText}>Apply For Leave</Text>
              </LinearGradient>
            </Pressable>
          )}
        </ScrollView>
      )}

      {/* VIEW 2: MY APPLICATIONS TAB */}
      {activeTab === 'requests' && (
        <View style={styles.requestsViewContainer}>
          {/* Search Bar */}
          <View style={styles.searchBarWrapper}>
            <Ionicons name="search-outline" size={18} color="#94A3B8" style={{ marginLeft: 12 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by reason or category..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
          </View>

          {/* Status Filter Chips */}
          <View style={styles.statusFiltersRow}>
            {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((status) => {
              const count =
                status === 'All'
                  ? requestCounts.all
                  : status === 'Pending'
                  ? requestCounts.pending
                  : status === 'Approved'
                  ? requestCounts.approved
                  : requestCounts.rejected;

              const isSelected = requestFilter === status;

              return (
                <Pressable
                  key={status}
                  style={[styles.statusChip, isSelected && styles.statusChipActive]}
                  onPress={() => setRequestFilter(status)}
                >
                  <Text style={[styles.statusChipText, isSelected && styles.statusChipTextActive]}>
                    {status}
                  </Text>
                  <View style={[styles.statusChipBadge, isSelected && styles.statusChipBadgeActive]}>
                    <Text style={[styles.statusChipBadgeText, isSelected && styles.statusChipBadgeTextActive]}>
                      {count}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          {/* Requests List */}
          {loading && !refreshing ? (
            <View style={styles.loadingBox}>
              <ActivityIndicator size="large" color="#4F46E5" />
              <Text style={styles.loadingText}>Loading leave requests...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredLeaves}
              keyExtractor={(item, index) => item.id || (item as any)._id || String(index)}
              renderItem={({ item }) => (
                <LeaveCard
                  leave={item}
                  isOwnLeave
                  onCancel={(id) => handleCancelLeave(id)}
                />
              )}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              ListEmptyComponent={
                <View style={styles.emptyContainer}>
                  <View style={styles.emptyIconBox}>
                    <Ionicons name="calendar-outline" size={36} color="#94A3B8" />
                  </View>
                  <Text style={styles.emptyTitle}>No Applications Found</Text>
                  <Text style={styles.emptyText}>
                    {searchQuery
                      ? 'No applications match your search query.'
                      : `You have no ${requestFilter !== 'All' ? requestFilter.toLowerCase() : ''} leave applications on record.`}
                  </Text>
                  {isEnabled('leave.apply') && (
                    <Pressable
                      style={styles.emptyApplyBtn}
                      onPress={() => router.push('/(employee)/apply-leave')}
                    >
                      <Text style={styles.emptyApplyBtnText}>Submit New Request</Text>
                    </Pressable>
                  )}
                </View>
              }
            />
          )}
        </View>
      )}
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  segmentContainer: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 11,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  countBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  countBadgeActive: {
    backgroundColor: '#EEF2FF',
  },
  countText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
  },
  countTextActive: {
    color: '#4F46E5',
  },
  pendingDotBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 10,
  },
  pendingDotText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  contentScroll: {
    flex: 1,
  },
  contentScrollInner: {
    padding: 16,
    paddingBottom: 40,
  },
  heroHealthCard: {
    borderRadius: 20,
    padding: 16,
    marginBottom: 14,
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  heroTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  sparkleIconBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  heroYearBadge: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 12,
  },
  heroYearText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statsGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginBottom: 14,
  },
  statCell: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: 26,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.8)',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
    marginBottom: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
    lineHeight: 22,
  },
  statSub: {
    fontSize: 9,
    color: 'rgba(255, 255, 255, 0.7)',
    fontWeight: '500',
  },
  progressSection: {
    marginTop: 2,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  progressLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  progressPercent: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  multiProgressBar: {
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    flexDirection: 'row',
    overflow: 'hidden',
    marginBottom: 8,
  },
  progressSegmentUsed: {
    height: '100%',
    backgroundColor: '#FFFFFF',
  },
  progressSegmentPending: {
    height: '100%',
    backgroundColor: '#F472B6',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  legendDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  legendText: {
    fontSize: 10,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  rolloverCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 14,
    padding: 12,
    marginBottom: 16,
    gap: 10,
  },
  rolloverIconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolloverContent: {
    flex: 1,
  },
  rolloverTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#065F46',
    marginBottom: 1,
  },
  rolloverSub: {
    fontSize: 11,
    color: '#047857',
    lineHeight: 15,
  },
  rolloverBold: {
    fontWeight: '800',
  },
  rolloverPill: {
    backgroundColor: '#059669',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  rolloverPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  filterPillsRow: {
    flexDirection: 'row',
    gap: 4,
  },
  filterPill: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 14,
    backgroundColor: '#F1F5F9',
  },
  filterPillActive: {
    backgroundColor: '#4F46E5',
  },
  filterPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  quotaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  applyFloatingBtn: {
    marginTop: 12,
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  applyBtnGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  applyBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  requestsViewContainer: {
    flex: 1,
  },
  searchBarWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  statusFiltersRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 6,
  },
  statusChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 5,
  },
  statusChipActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  statusChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  statusChipTextActive: {
    color: '#FFFFFF',
  },
  statusChipBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 10,
  },
  statusChipBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  statusChipBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
  },
  statusChipBadgeTextActive: {
    color: '#FFFFFF',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 40,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  emptyIconBox: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 6,
  },
  emptyText: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  emptyApplyBtn: {
    backgroundColor: '#EEF2FF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
  },
  emptyApplyBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
});
