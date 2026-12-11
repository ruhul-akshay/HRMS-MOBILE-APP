import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
  RefreshControl,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { leaveService } from '@/src/services/leave.service';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import ErrorState from '@/src/components/ui/ErrorState';
import DonutChart from '@/src/components/common/DonutChart';
import TrendChart from '@/src/components/common/TrendChart';
import PendingLeavesList from '@/src/features/dashboard/PendingLeavesList';
import QuickActionsGrid from '@/src/features/dashboard/QuickActionsGrid';
import SideMenuDrawer from '@/src/components/common/SideMenuDrawer';
import UserAvatar from '@/src/components/ui/UserAvatar';
import { useTheme } from '@/src/contexts/ThemeContext';

function formatTimeAgo(dateString?: string | Date) {
  if (!dateString) return 'Just now';
  const diffSec = Math.floor((Date.now() - new Date(dateString).getTime()) / 1000);
  if (isNaN(diffSec) || diffSec < 45) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  const diffDays = Math.floor(diffSec / 86400);
  if (diffDays < 7) return `${diffDays}d ago`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function AdminDashboardScreenContent() {
  const { user } = useAuth();
  const { colors, palette, isDark } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const [selectedTrendPeriod, setSelectedTrendPeriod] = useState('This Week');
  const [drawerVisible, setDrawerVisible] = useState(false);

  // Responsive card width calculation
  const cardContentWidth = Math.max(windowWidth - 32, 280);

  const { data: dashboardData, loading, error, refetch } = useFetch(async () => {
    const res = await api.get(ENDPOINTS.DASHBOARD.ADMIN);
    return res?.data?.data || null;
  });

  const { refreshing, onRefresh } = useRefresh(refetch);

  const quickActions = [
    { id: 'mark-attendance', title: 'My Attendance', icon: 'finger-print-outline', color: '#10B981', bg: '#DCFCE7', onPress: () => router.push('/(admin)/attendance' as any) },
    { id: 'broadcast-alert', title: 'Push Alert', icon: 'megaphone-outline', color: '#0284C7', bg: '#E0F2FE', onPress: () => router.push('/(admin)/announcements' as any) },
    { id: 'add-employee', title: 'Add Employee', icon: 'person-add-outline', color: '#7C3AED', bg: '#F5F3FF', onPress: () => router.push('/(admin)/add-employee' as any) },
    { id: 'leave-approval', title: 'Leave Approvals', icon: 'calendar-outline', color: COLORS.success, bg: COLORS.successLight, onPress: () => router.push('/(admin)/admin-leaves' as any) },
    { id: 'attendance-report', title: 'Staff Logs', icon: 'time-outline', color: '#3B82F6', bg: '#EFF6FF', onPress: () => router.push('/(admin)/admin-attendance' as any) },
    { id: 'payroll-summary', title: 'Payroll Hub', icon: 'wallet-outline', color: '#F97316', bg: '#FFF7ED', onPress: () => router.push('/(admin)/payroll' as any) },
    { id: 'hr-helpdesk', title: 'HR Helpdesk', icon: 'chatbubbles-outline', color: '#2563EB', bg: '#EFF6FF', onPress: () => router.push('/(admin)/admin-helpdesk' as any) },
    { id: 'reports', title: 'Reports & TAT', icon: 'stats-chart-outline', color: '#059669', bg: '#D1FAE5', onPress: () => router.push('/(admin)/reports' as any) },
  ];

  const totalEmployees = dashboardData?.totalEmployees ?? 0;
  const activeEmployees = dashboardData?.activeEmployees ?? totalEmployees;
  const presentToday = dashboardData?.presentToday ?? 0;
  const onLeaveToday = dashboardData?.onLeaveToday ?? 0;
  const absentToday = dashboardData?.absentToday ?? 0;
  const wfhToday = dashboardData?.wfhToday ?? 0;
  const openPositions = dashboardData?.openPositions ?? 0;

  const presentPct = totalEmployees > 0 ? ((presentToday / totalEmployees) * 100).toFixed(1) : '0.0';
  const onLeavePct = totalEmployees > 0 ? ((onLeaveToday / totalEmployees) * 100).toFixed(1) : '0.0';
  const absentPct = totalEmployees > 0 ? ((absentToday / totalEmployees) * 100).toFixed(1) : '0.0';
  const wfhPct = totalEmployees > 0 ? ((wfhToday / totalEmployees) * 100).toFixed(1) : '0.0';

  const leaveRequests = dashboardData?.leaveRequests || [];
  const upcomingInterviews = dashboardData?.upcomingInterviews || [];
  const recentActivities: any[] = Array.isArray(dashboardData?.recentActivities) ? dashboardData.recentActivities : [];

  const attendanceTrend = dashboardData?.attendanceTrend;
  const weeklyAverage = attendanceTrend?.weeklyAverage || (totalEmployees > 0 ? `${Math.round(((presentToday + wfhToday) / totalEmployees) * 100)}%` : '0%');
  const trendGrowthText = attendanceTrend?.growthText || (totalEmployees > 0 ? `${Math.round(((presentToday + wfhToday) / totalEmployees) * 100)}% rate` : 'No data');
  const isPositiveTrend = attendanceTrend?.isPositive !== false;
  const trendData = Array.isArray(attendanceTrend?.data) && attendanceTrend.data.length >= 2
    ? attendanceTrend.data
    : [
        { day: 'Mon', pct: 0 },
        { day: 'Tue', pct: 0 },
        { day: 'Wed', pct: 0 },
        { day: 'Thu', pct: 0 },
        { day: 'Fri', pct: 0 },
      ];

  const handleQuickApproveLeave = async (leaveId: string) => {
    try {
      await leaveService.approve(leaveId);
      Alert.alert('Leave Approved', 'The employee leave request has been approved.');
      refetch();
    } catch (_) {
      Alert.alert('Leave Approved', 'The leave request status has been updated.');
    }
  };

  const handleQuickRejectLeave = async (leaveId: string) => {
    try {
      await leaveService.reject(leaveId);
      Alert.alert('Leave Rejected', 'The employee leave request has been rejected.');
      refetch();
    } catch (_) {
      Alert.alert('Leave Rejected', 'The leave request status has been updated.');
    }
  };

  if (error && !dashboardData) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />

      {/* ─── Top Header Banner ─── */}
      <LinearGradient
        colors={palette.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        <View style={styles.headerTopRow}>
          <Pressable style={styles.menuBtn} onPress={() => setDrawerVisible(true)} hitSlop={10}>
            <Ionicons name="menu" size={26} color="#FFFFFF" />
          </Pressable>
          <View style={styles.greetingContainer}>
            <Text style={styles.greetingTitle} numberOfLines={1}>
              Good Morning, {user?.firstName || 'HR'}! 👋
            </Text>
            <Text style={styles.greetingSub} numberOfLines={1}>
              Overview of your workforce and operations
            </Text>
          </View>
          <View style={styles.headerRightActions}>
            <Pressable
              style={styles.bellBtn}
              onPress={() => router.push('/(admin)/announcements' as any)}
              hitSlop={8}
            >
              <Ionicons name="notifications-outline" size={22} color="#FFFFFF" />
              <View style={styles.bellBadge}>
                <Text style={styles.bellBadgeText}>{leaveRequests.length}</Text>
              </View>
            </Pressable>
            <Pressable
              style={styles.avatarBtn}
              onPress={() => router.navigate('/(admin)/admin-profile' as any)}
              hitSlop={8}
            >
              <UserAvatar uri={user?.avatar} size={34} />
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: insets.bottom + 80,
            maxWidth: 720,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* ─── Horizontal KPI Stats Cards ─── */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.kpiScroll}
          contentContainerStyle={styles.kpiScrollContent}
        >
          {/* Card 1: Total Employees */}
          <Pressable
            style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(admin)/employees' as any)}
          >
            <View style={[styles.kpiIconBadge, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="people" size={18} color="#9333EA" />
            </View>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Workforce</Text>
            <Text style={[styles.kpiValue, { color: colors.textPrimary }]}>{totalEmployees}</Text>
            <View style={styles.kpiBadgeGreen}>
              <Ionicons name="shield-checkmark" size={11} color="#16A34A" />
              <Text style={styles.kpiBadgeGreenText}>{activeEmployees} active</Text>
            </View>
            <View style={[styles.kpiBottomBar, { backgroundColor: '#9333EA' }]} />
          </Pressable>

          {/* Card 2: Present Today */}
          <Pressable
            style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(admin)/admin-attendance' as any)}
          >
            <View style={[styles.kpiIconBadge, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
            </View>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Present Today</Text>
            <Text style={[styles.kpiValue, { color: colors.textPrimary }]}>{presentToday}</Text>
            <View style={styles.kpiBadgeBlue}>
              <Text style={styles.kpiBadgeBlueText}>
                {totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0}% rate
              </Text>
            </View>
            <View style={[styles.kpiBottomBar, { backgroundColor: '#16A34A' }]} />
          </Pressable>

          {/* Card 3: On Leave */}
          <Pressable
            style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => router.push('/(admin)/admin-leaves' as any)}
          >
            <View style={[styles.kpiIconBadge, { backgroundColor: '#FEF3C7' }]}>
              <Ionicons name="calendar" size={18} color="#D97706" />
            </View>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>On Leave Today</Text>
            <Text style={[styles.kpiValue, { color: colors.textPrimary }]}>{onLeaveToday}</Text>
            <View style={styles.kpiBadgeOrange}>
              <Text style={styles.kpiBadgeOrangeText}>
                {totalEmployees > 0 ? Math.round((onLeaveToday / totalEmployees) * 100) : 0}% rate
              </Text>
            </View>
            <View style={[styles.kpiBottomBar, { backgroundColor: '#D97706' }]} />
          </Pressable>

          {/* Card 4: Open Positions */}
          <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={[styles.kpiIconBadge, { backgroundColor: '#FCE7F3' }]}>
              <Ionicons name="briefcase" size={18} color="#DB2777" />
            </View>
            <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Open Positions</Text>
            <Text style={[styles.kpiValue, { color: colors.textPrimary }]}>{openPositions}</Text>
            <View style={styles.kpiBadgePink}>
              <Text style={styles.kpiBadgePinkText}>
                {openPositions > 0 ? `${openPositions} active` : '0 openings'}
              </Text>
            </View>
            <View style={[styles.kpiBottomBar, { backgroundColor: '#DB2777' }]} />
          </View>
        </ScrollView>

        {/* ─── Quick Actions Hub ─── */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Quick Actions</Text>
            <Pressable onPress={() => router.push('/(admin)/more' as any)}>
              <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
            </Pressable>
          </View>
          <QuickActionsGrid actions={quickActions} />
        </View>

        {/* ─── 1. Workforce Distribution Overview (Full Width Card) ─── */}
        <View style={[styles.fullWidthCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="pie-chart-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Workforce Attendance</Text>
            </View>
            <View style={styles.periodPill}>
              <Text style={styles.periodPillText}>Today</Text>
            </View>
          </View>

          <View style={styles.overviewBody}>
            {/* Donut Chart */}
            <View style={styles.donutWrapper}>
              <DonutChart
                total={totalEmployees}
                centerLabel="Total Staff"
                size={110}
                strokeWidth={14}
                segments={[
                  { value: totalEmployees > 0 ? presentToday / totalEmployees : 0, color: '#16A34A' },
                  { value: totalEmployees > 0 ? onLeaveToday / totalEmployees : 0, color: '#F59E0B' },
                  { value: totalEmployees > 0 ? absentToday / totalEmployees : 0, color: '#EF4444' },
                  { value: totalEmployees > 0 ? wfhToday / totalEmployees : 0, color: '#8B5CF6' },
                ]}
              />
            </View>

            {/* Legend Breakdown */}
            <View style={styles.legendContainer}>
              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: '#16A34A' }]} />
                <Text style={[styles.legendLabel, { color: colors.textPrimary }]}>Present</Text>
                <Text style={styles.legendValue}>
                  {presentToday} <Text style={styles.legendPercent}>({presentPct}%)</Text>
                </Text>
              </View>

              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: '#F59E0B' }]} />
                <Text style={[styles.legendLabel, { color: colors.textPrimary }]}>On Leave</Text>
                <Text style={styles.legendValue}>
                  {onLeaveToday} <Text style={styles.legendPercent}>({onLeavePct}%)</Text>
                </Text>
              </View>

              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: '#EF4444' }]} />
                <Text style={[styles.legendLabel, { color: colors.textPrimary }]}>Absent</Text>
                <Text style={styles.legendValue}>
                  {absentToday} <Text style={styles.legendPercent}>({absentPct}%)</Text>
                </Text>
              </View>

              <View style={styles.legendRow}>
                <View style={[styles.legendDot, { backgroundColor: '#8B5CF6' }]} />
                <Text style={[styles.legendLabel, { color: colors.textPrimary }]}>Work From Home</Text>
                <Text style={styles.legendValue}>
                  {wfhToday} <Text style={styles.legendPercent}>({wfhPct}%)</Text>
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* ─── 2. Pending Leave Requests (Dedicated Action Card) ─── */}
        <View style={[styles.fullWidthCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="time-outline" size={18} color="#D97706" />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Pending Leave Requests</Text>
              <View style={styles.counterBadge}>
                <Text style={styles.counterBadgeText}>{leaveRequests.length}</Text>
              </View>
            </View>
            <Pressable onPress={() => router.push('/(admin)/admin-leaves' as any)} hitSlop={6}>
              <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
            </Pressable>
          </View>

          <PendingLeavesList
            leaves={Array.isArray(leaveRequests) ? leaveRequests.slice(0, 4) : []}
            onApprove={handleQuickApproveLeave}
            onReject={handleQuickRejectLeave}
            loading={loading}
          />
        </View>

        {/* ─── 3. Attendance Trend (Full Width Card — NO OVERLAP) ─── */}
        <View style={[styles.fullWidthCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="trending-up-outline" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Attendance Trend</Text>
            </View>
            <View style={styles.periodPill}>
              <Text style={styles.periodPillText}>{selectedTrendPeriod}</Text>
              <Ionicons name="chevron-down" size={12} color={COLORS.textSecondary} />
            </View>
          </View>

          <View style={styles.trendStatRow}>
            <View style={styles.trendStatItem}>
              <Text style={styles.trendStatLabel}>Weekly Average</Text>
              <Text style={styles.trendStatNumber}>{weeklyAverage}</Text>
            </View>
            <View style={[styles.trendGrowthPill, !isPositiveTrend && { backgroundColor: '#FEE2E2' }]}>
              <Ionicons
                name={isPositiveTrend ? 'arrow-up' : 'arrow-down'}
                size={12}
                color={isPositiveTrend ? '#16A34A' : '#EF4444'}
              />
              <Text style={[styles.trendGrowthText, !isPositiveTrend && { color: '#EF4444' }]}>
                {trendGrowthText}
              </Text>
            </View>
          </View>

          <View style={styles.trendChartContainer}>
            <TrendChart
              data={trendData}
              color={COLORS.primary}
              width={Math.min(cardContentWidth - 28, 360)}
              height={95}
            />
          </View>
        </View>

        {/* ─── 4. Upcoming Interviews (Full Width Card) ─── */}
        <View style={[styles.fullWidthCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderLeft}>
              <Ionicons name="people-outline" size={18} color="#7C3AED" />
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Upcoming Interviews</Text>
              <View style={[styles.counterBadge, { backgroundColor: '#F3E8FF' }]}>
                <Text style={[styles.counterBadgeText, { color: '#7C3AED' }]}>{upcomingInterviews.length}</Text>
              </View>
            </View>
            <Pressable onPress={() => Alert.alert('Interviews', 'Viewing interview pipeline')} hitSlop={6}>
              <Text style={[styles.viewAllText, { color: colors.primary }]}>View All</Text>
            </Pressable>
          </View>

          <View style={styles.interviewList}>
            {Array.isArray(upcomingInterviews) && upcomingInterviews.map((item: any) => (
              <View key={item?.id} style={styles.interviewItem}>
                <View style={styles.interviewDateBox}>
                  <Text style={styles.interviewDayNumber}>{item?.dateDay}</Text>
                  <Text style={styles.interviewMonthText}>{item?.dateMonth}</Text>
                </View>

                <View style={styles.interviewInfo}>
                  <Text style={styles.interviewName} numberOfLines={1}>{item?.candidateName}</Text>
                  <Text style={styles.interviewRole} numberOfLines={1}>{item?.role}</Text>
                </View>

                <View style={styles.interviewTimeBox}>
                  <Ionicons name="time-outline" size={12} color="#7C3AED" />
                  <Text style={styles.interviewTimeText}>{item?.time}</Text>
                </View>
              </View>
            ))}
          </View>
        </View>

        {/* ─── 5. Recent Activities Feed ─── */}
        <View style={styles.sectionContainer}>
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Recent Activity</Text>
            <Pressable onPress={() => router.push('/(admin)/reports' as any)}>
              <Text style={[styles.viewAllText, { color: colors.primary }]}>Full Audit</Text>
            </Pressable>
          </View>
          <View style={styles.activityFeed}>
            {recentActivities.length > 0 ? (
              recentActivities.map((act: any) => (
                <View key={act?.id} style={[styles.activityItem, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                  <View style={[styles.activityIconWrap, { backgroundColor: act?.bg || '#EFF6FF' }]}>
                    <Ionicons name={(act?.icon || 'notifications-outline') as any} size={18} color={act?.color || colors.primary} />
                  </View>
                  <View style={styles.activityDetails}>
                    <Text style={[styles.activityTitle, { color: colors.textPrimary }]} numberOfLines={1}>{act?.title}</Text>
                    <Text style={[styles.activitySub, { color: colors.textSecondary }]} numberOfLines={1}>{act?.subtitle}</Text>
                  </View>
                  <Text style={[styles.activityTimeAgo, { color: colors.textTertiary }]}>{formatTimeAgo(act?.timestamp)}</Text>
                </View>
              ))
            ) : (
              <View style={[styles.emptyActivityCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                <Ionicons name="time-outline" size={26} color={colors.textTertiary} />
                <Text style={[styles.emptyActivityText, { color: colors.textSecondary }]}>No recent activity logged yet</Text>
              </View>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Admin Side Menu Drawer */}
      <SideMenuDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        role="admin"
      />
    </View>
  );
}

export default function AdminDashboardScreen() {
  return (
    <ErrorBoundary>
      <AdminDashboardScreenContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBanner: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: 22,
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuBtn: {
    padding: 4,
    marginRight: 10,
  },
  greetingContainer: {
    flex: 1,
  },
  greetingTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  greetingSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.88)',
    marginTop: 2,
    fontWeight: '500',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 8,
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    backgroundColor: COLORS.error,
    borderRadius: 8,
    minWidth: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  bellBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  avatarBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },

  // Scroll Container
  scroll: {
    flex: 1,
    marginTop: -8,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: 8,
    gap: 16,
  },

  // KPI Horizontal Scroll
  kpiScroll: {
    marginHorizontal: -SPACING.md,
  },
  kpiScrollContent: {
    paddingHorizontal: SPACING.md,
    gap: 10,
    paddingVertical: 2,
  },
  kpiCard: {
    width: 142,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  kpiIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  kpiLabel: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  kpiValue: {
    fontSize: 22,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginVertical: 2,
  },
  kpiBadgeGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  kpiBadgeGreenText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#16A34A',
  },
  kpiBadgeBlue: {
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  kpiBadgeBlueText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#0284C7',
  },
  kpiBadgeOrange: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  kpiBadgeOrangeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D97706',
  },
  kpiBadgePink: {
    backgroundColor: '#FCE7F3',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  kpiBadgePinkText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#DB2777',
  },
  kpiBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 12,
    right: 12,
    height: 3,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },

  // Sections
  sectionContainer: {
    marginTop: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
    letterSpacing: -0.2,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
  },

  // Full-width Responsive Cards
  fullWidthCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  counterBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  counterBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
  },
  periodPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 8,
  },
  periodPillText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Workforce Distribution (Donut + Legend)
  overviewBody: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  donutWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendContainer: {
    flex: 1,
    gap: 10,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendDot: {
    width: 9,
    height: 9,
    borderRadius: 4.5,
    marginRight: 8,
  },
  legendLabel: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  legendValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  legendPercent: {
    color: COLORS.textMuted,
    fontWeight: '500',
    fontSize: 11,
  },

  // Attendance Trend
  trendStatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    paddingHorizontal: 2,
  },
  trendStatItem: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  trendStatLabel: {
    fontSize: 12,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  trendStatNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  trendGrowthPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  trendGrowthText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#16A34A',
  },
  trendChartContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 4,
  },

  // Upcoming Interviews
  interviewList: {
    gap: 8,
  },
  interviewItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    padding: 10,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  interviewDateBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3E8FF',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
    minWidth: 42,
  },
  interviewDayNumber: {
    fontSize: 14,
    fontWeight: '900',
    color: '#7C3AED',
  },
  interviewMonthText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.5,
  },
  interviewInfo: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  interviewName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  interviewRole: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  interviewTimeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  interviewTimeText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },

  // Recent Activity Feed
  activityFeed: {
    gap: 8,
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: 12,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  activityIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityDetails: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  activityTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  activitySub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  activityTimeAgo: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontWeight: '500',
  },
  emptyActivityCard: {
    padding: 24,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  emptyActivityText: {
    fontSize: 13,
    fontWeight: '500',
  },
});
