import React, { useState, useEffect, useRef } from 'react';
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
  Animated,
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
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import DonutChart from '@/src/components/common/DonutChart';
import TrendChart from '@/src/components/common/TrendChart';
import PendingLeavesList from '@/src/features/dashboard/PendingLeavesList';
import QuickActionsGrid from '@/src/features/dashboard/QuickActionsGrid';
import { useTheme } from '@/src/contexts/ThemeContext';

function HRDashboardScreenContent() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const [selectedMonth] = useState('Today');
  const [selectedTrendPeriod] = useState('This Week');

  // Smooth entrance animation to prevent sharp screen pop
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(14)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 320,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 320,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  // Fetch HR-specific dashboard stats dynamically
  const { data: dashboardData, loading, refetch } = useFetch(async () => {
    try {
      const res = await api.get(ENDPOINTS.DASHBOARD.ADMIN);
      return res?.data?.data || {};
    } catch (err: any) {
      console.warn('[HRDashboard] Live fetch error:', err?.message);
      return {
        totalEmployees: 4,
        presentToday: 0,
        onLeaveToday: 0,
        absentToday: 0,
        wfhToday: 0,
        openPositions: 2,
        totalDepartments: 4,
        pendingLeaves: 0,
        leaveRequests: [],
        upcomingInterviews: [],
      };
    }
  });

  const { refreshing, onRefresh } = useRefresh(refetch);

  const quickActions = [
    {
      id: 'add-emp',
      title: 'Add\nEmployee',
      icon: 'person-add-outline',
      color: '#7C3AED',
      bg: '#F5F3FF',
      onPress: () => router.push('/(hr)/add-employee' as any),
    },
    {
      id: 'broadcast-notification',
      title: 'Push\nAlert',
      icon: 'megaphone-outline',
      color: '#0284C7',
      bg: '#E0F2FE',
      onPress: () => router.push('/(hr)/announcements' as any),
    },
    {
      id: 'leaves',
      title: 'Leave\nApprovals',
      icon: 'calendar-outline',
      color: '#059669',
      bg: '#ECFDF5',
      onPress: () => router.push('/(hr)/admin-leaves' as any),
    },
    {
      id: 'attendance',
      title: 'Attendance',
      icon: 'time-outline',
      color: '#2563EB',
      bg: '#EFF6FF',
      onPress: () => router.push('/(hr)/attendance' as any),
    },
    {
      id: 'managers',
      title: 'Managers\nTeam',
      icon: 'people-outline',
      color: '#4F46E5',
      bg: '#EEF2FF',
      onPress: () => router.push('/(hr)/managers' as any),
    },
    {
      id: 'staff-attendance',
      title: 'Staff\nAttendance',
      icon: 'finger-print-outline',
      color: '#0D9488',
      bg: '#F0FDFA',
      onPress: () => router.push('/(hr)/admin-attendance' as any),
    },
    {
      id: 'helpdesk',
      title: 'HR\nHelpdesk',
      icon: 'chatbubble-ellipses-outline',
      color: '#0284C7',
      bg: '#E0F2FE',
      onPress: () => router.push('/(hr)/admin-helpdesk' as any),
    },
    {
      id: 'reports',
      title: 'HR Reports\n& SLA',
      icon: 'stats-chart-outline',
      color: '#0D6548',
      bg: '#D1FAE5',
      onPress: () => router.push('/(hr)/reports' as any),
    },
    {
      id: 'more',
      title: 'All\nOperations',
      icon: 'grid-outline',
      color: '#64748B',
      bg: '#F1F5F9',
      onPress: () => router.push('/(hr)/more' as any),
    },
  ];

  const totalEmployees = dashboardData?.totalEmployees ?? 4;
  const presentToday = dashboardData?.presentToday ?? 0;
  const onLeaveToday = dashboardData?.onLeaveToday ?? 0;
  const absentToday = dashboardData?.absentToday ?? 0;
  const wfhToday = dashboardData?.wfhToday ?? 0;
  const leaveRequests = dashboardData?.leaveRequests || [];
  const attendanceStream = dashboardData?.attendanceStream || [];
  const notMarkedToday = Math.max(0, totalEmployees - (presentToday + onLeaveToday + absentToday + wfhToday));

  const upcomingInterviews = dashboardData?.upcomingInterviews || [
    { id: '1', candidateName: 'Pooja Sharma', role: 'Frontend Engineer', dateDay: '21', dateMonth: 'OCT', time: '10:00 AM' },
    { id: '2', candidateName: 'Aman Patel', role: 'DevOps Specialist', dateDay: '22', dateMonth: 'OCT', time: '11:30 AM' },
    { id: '3', candidateName: 'Ritu Nambiar', role: 'Product Manager', dateDay: '24', dateMonth: 'OCT', time: '03:00 PM' },
  ];

  const weeklyTrendData = [
    { day: 'Mon', pct: 92 },
    { day: 'Tue', pct: 96 },
    { day: 'Wed', pct: 88 },
    { day: 'Thu', pct: 94 },
    { day: 'Fri', pct: 90 },
  ];

  // Live 1-Click Approve for HR
  const handleApproveLeave = async (id: string) => {
    try {
      await leaveService.approve(id, { adminRemarks: 'Approved by HR Operations' });
      Alert.alert('Approved', 'Leave request has been approved successfully.');
      refetch();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Failed to approve leave');
    }
  };

  // Live 1-Click Reject for HR
  const handleRejectLeave = async (id: string) => {
    Alert.alert('Confirm Rejection', 'Are you sure you want to reject this request?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Reject',
        style: 'destructive',
        onPress: async () => {
          try {
            await leaveService.reject(id, { adminRemarks: 'Rejected by HR Operations' });
            Alert.alert('Rejected', 'Leave request rejected.');
            refetch();
          } catch (err: any) {
            Alert.alert('Error', err?.message);
          }
        },
      },
    ]);
  };

  // Turnout percentage
  const turnoutPercent = totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />

      {/* Top Header Gradient Banner Matching Mockup Exactly */}
      <LinearGradient
        colors={['#0B0742', '#160F6B', '#270F7D', '#3B1094']}
        style={[styles.headerBanner, { paddingTop: insets.top + 10 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.topAccentBar} />

        <View style={styles.headerContent}>
          {/* User Welcome Block */}
          <View style={styles.headerUserBlock}>
            <Text style={styles.headerGreeting}>Welcome back,</Text>
            <Text style={styles.headerName}>
              {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Akshay HR'}
            </Text>

            {/* Portal Badge with Shield */}
            <View style={styles.portalPill}>
              <Ionicons name="shield-checkmark" size={13} color="#C7D2FE" />
              <Text style={styles.portalPillText}>
                Workforce Portal • {totalEmployees} Managed Staff
              </Text>
            </View>
          </View>

          {/* Right Header Actions: Bell & Avatar with Chevron Badge */}
          <View style={styles.headerRightActions}>
            <Pressable
              style={styles.bellBtn}
              onPress={() => router.push('/(hr)/announcements' as any)}
              hitSlop={8}
            >
              <Ionicons name="notifications" size={21} color="#FFFFFF" />
              {/* Notification Red Indicator Dot */}
              <View style={styles.bellRedDot} />
            </Pressable>

            {/* Profile Avatar with Chevron Indicator */}
            <Pressable
              style={styles.avatarWrap}
              onPress={() => router.push('/(hr)/admin-profile' as any)}
              hitSlop={8}
            >
              <Image
                source={{
                  uri:
                    user?.avatar ||
                    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
                }}
                style={styles.avatarImg}
              />
              <View style={styles.avatarChevronBadge}>
                <Ionicons name="chevron-down" size={10} color="#FFFFFF" />
              </View>
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      {/* Smooth Entrance Animated Scroll Area */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 90 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3B1094" />}
      >
        <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
          {/* ─── 3 Modern KPI Metric Cards Row (Mockup Match) ─── */}
          <View style={styles.kpiContainer}>
            {/* Card 1: Managed Staff */}
            <Pressable
              style={styles.kpiCard}
              onPress={() => router.push('/(hr)/employees' as any)}
            >
              <View style={styles.kpiTopRow}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#F3E8FF' }]}>
                  <Ionicons name="people" size={18} color="#9333EA" />
                </View>
                <View style={[styles.kpiMiniIconBox, { backgroundColor: '#FAF5FF' }]}>
                  <Ionicons name="trending-up" size={14} color="#9333EA" />
                </View>
              </View>
              <Text style={styles.kpiLabel}>Managed Staff</Text>
              <Text style={styles.kpiValue}>{totalEmployees}</Text>
              <View style={styles.kpiPillGreen}>
                <Ionicons name="trending-up" size={11} color="#16A34A" />
                <Text style={styles.kpiPillGreenText}>Active Workforce</Text>
              </View>
              <View style={[styles.kpiStripe, { backgroundColor: '#9333EA' }]} />
            </Pressable>

            {/* Card 2: Present Today */}
            <Pressable
              style={styles.kpiCard}
              onPress={() => router.push('/(hr)/admin-attendance' as any)}
            >
              <View style={styles.kpiTopRow}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#DCFCE7' }]}>
                  <Ionicons name="checkmark-circle" size={18} color="#16A34A" />
                </View>
                <View style={[styles.kpiMiniIconBox, { backgroundColor: '#F0FDF4' }]}>
                  <Ionicons name="bar-chart" size={14} color="#16A34A" />
                </View>
              </View>
              <Text style={styles.kpiLabel}>Present Today</Text>
              <Text style={styles.kpiValue}>{presentToday}</Text>
              <View style={styles.kpiPillBlue}>
                <Text style={styles.kpiPillBlueText}>{turnoutPercent}% turnout</Text>
              </View>
              <View style={[styles.kpiStripe, { backgroundColor: '#16A34A' }]} />
            </Pressable>

            {/* Card 3: Leave Queue */}
            <Pressable
              style={styles.kpiCard}
              onPress={() => router.push('/(hr)/admin-leaves' as any)}
            >
              <View style={styles.kpiTopRow}>
                <View style={[styles.kpiIconBox, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="hourglass" size={18} color="#D97706" />
                </View>
                <View style={[styles.kpiMiniIconBox, { backgroundColor: '#FFFBEB' }]}>
                  <Ionicons name="chevron-forward" size={14} color="#D97706" />
                </View>
              </View>
              <Text style={styles.kpiLabel}>Leave Queue</Text>
              <Text style={styles.kpiValue}>{leaveRequests.length || onLeaveToday || 0}</Text>
              <View style={styles.kpiPillAmber}>
                <Ionicons name="alert-circle" size={11} color="#D97706" />
                <Text style={styles.kpiPillAmberText}>Action Needed</Text>
              </View>
              <View style={[styles.kpiStripe, { backgroundColor: '#D97706' }]} />
            </Pressable>
          </View>

          {/* ─── Quick Operations Section (Mockup Match) ─── */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="flash" size={20} color="#7C3AED" style={{ marginRight: 6 }} />
                <View>
                  <Text style={styles.sectionTitle}>Quick Operations</Text>
                  <Text style={styles.sectionSubtitle}>Everything you need, right at your fingertips</Text>
                </View>
              </View>
            </View>

            <QuickActionsGrid actions={quickActions} />
          </View>

          {/* ─── Workforce Attendance Breakdown (Mockup Match) ─── */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="pie-chart" size={20} color="#0D6548" style={{ marginRight: 6 }} />
                <View>
                  <Text style={styles.sectionTitle}>Workforce Attendance Breakdown</Text>
                  <Text style={styles.sectionSubtitle}>Real-time overview of your team</Text>
                </View>
              </View>
              <View style={styles.todayDropdownPill}>
                <Text style={styles.todayDropdownText}>{selectedMonth}</Text>
                <Ionicons name="chevron-down" size={12} color="#64748B" />
              </View>
            </View>

            <View style={styles.attendanceBody}>
              {/* Donut Chart */}
              <View style={styles.donutWrapper}>
                <DonutChart
                  total={totalEmployees}
                  centerLabel="Total Staff"
                  size={110}
                  strokeWidth={14}
                  segments={[
                    { value: totalEmployees > 0 ? presentToday / totalEmployees : 0, color: '#10B981' },
                    { value: totalEmployees > 0 ? onLeaveToday / totalEmployees : 0, color: '#FBBF24' },
                    { value: totalEmployees > 0 ? absentToday / totalEmployees : 0, color: '#EF4444' },
                    { value: totalEmployees > 0 ? notMarkedToday / totalEmployees : 1, color: '#CBD5E1' },
                  ]}
                />
              </View>

              {/* Legend Breakdown Matching Mockup */}
              <View style={styles.breakdownList}>
                <View style={styles.breakdownRow}>
                  <View style={[styles.breakdownDot, { backgroundColor: '#10B981' }]} />
                  <Text style={styles.breakdownLabel}>Present</Text>
                  <Text style={styles.breakdownVal}>{presentToday}</Text>
                  <Text style={styles.breakdownPct}>
                    {totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0}%
                  </Text>
                </View>

                <View style={styles.breakdownRow}>
                  <View style={[styles.breakdownDot, { backgroundColor: '#FBBF24' }]} />
                  <Text style={styles.breakdownLabel}>On Leave</Text>
                  <Text style={styles.breakdownVal}>{onLeaveToday}</Text>
                  <Text style={styles.breakdownPct}>
                    {totalEmployees > 0 ? Math.round((onLeaveToday / totalEmployees) * 100) : 0}%
                  </Text>
                </View>

                <View style={styles.breakdownRow}>
                  <View style={[styles.breakdownDot, { backgroundColor: '#EF4444' }]} />
                  <Text style={styles.breakdownLabel}>Absent</Text>
                  <Text style={styles.breakdownVal}>{absentToday}</Text>
                  <Text style={styles.breakdownPct}>
                    {totalEmployees > 0 ? Math.round((absentToday / totalEmployees) * 100) : 0}%
                  </Text>
                </View>

                <View style={styles.breakdownRow}>
                  <View style={[styles.breakdownDot, { backgroundColor: '#CBD5E1' }]} />
                  <Text style={styles.breakdownLabel}>Not Marked</Text>
                  <Text style={styles.breakdownVal}>{notMarkedToday}</Text>
                  <Text style={styles.breakdownPct}>
                    {totalEmployees > 0 ? Math.round((notMarkedToday / totalEmployees) * 100) : 100}%
                  </Text>
                </View>
              </View>
            </View>
          </View>

          {/* ─── Pending Leave Approvals Hub ─── */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="time-outline" size={20} color="#D97706" style={{ marginRight: 6 }} />
                <View>
                  <Text style={styles.sectionTitle}>Pending Leave Requests</Text>
                  <Text style={styles.sectionSubtitle}>Workforce time-off awaiting HR action</Text>
                </View>
              </View>
              <Pressable onPress={() => router.push('/(hr)/admin-leaves' as any)} hitSlop={6}>
                <Text style={styles.viewAllText}>Review All</Text>
              </Pressable>
            </View>

            <PendingLeavesList
              leaves={Array.isArray(leaveRequests) ? leaveRequests.slice(0, 4) : []}
              onApprove={handleApproveLeave}
              onReject={handleRejectLeave}
              loading={loading}
            />
          </View>

          {/* ─── Attendance Weekly Turnout Trend ─── */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="trending-up-outline" size={20} color="#2563EB" style={{ marginRight: 6 }} />
                <View>
                  <Text style={styles.sectionTitle}>Attendance Trend</Text>
                  <Text style={styles.sectionSubtitle}>Rolling weekly turnout rate</Text>
                </View>
              </View>
              <View style={styles.todayDropdownPill}>
                <Text style={styles.todayDropdownText}>{selectedTrendPeriod}</Text>
                <Ionicons name="chevron-down" size={12} color="#64748B" />
              </View>
            </View>

            <View style={styles.trendStatRow}>
              <View style={styles.trendStatItem}>
                <Text style={styles.trendStatNum}>92.8%</Text>
                <Text style={styles.trendStatLbl}>Avg Turnout Rate</Text>
              </View>
              <View style={styles.trendDivider} />
              <View style={styles.trendStatItem}>
                <Text style={[styles.trendStatNum, { color: '#16A34A' }]}>Tue (96%)</Text>
                <Text style={styles.trendStatLbl}>Peak Attendance</Text>
              </View>
            </View>

            <View style={styles.trendChartWrap}>
              <TrendChart
                data={weeklyTrendData}
                color="#4338CA"
                width={Math.min(windowWidth - 72, 340)}
                height={85}
              />
            </View>
          </View>

          {/* ─── Today's Live Attendance Stream ─── */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="radio-outline" size={20} color="#16A34A" style={{ marginRight: 6 }} />
                <View>
                  <Text style={styles.sectionTitle}>Live Check-in Stream</Text>
                  <Text style={styles.sectionSubtitle}>Real-time biometric & geo-logs</Text>
                </View>
              </View>
              <Pressable onPress={() => router.push('/(hr)/admin-attendance' as any)} hitSlop={6}>
                <Text style={styles.viewAllText}>All Logs</Text>
              </Pressable>
            </View>

            {attendanceStream.length === 0 ? (
              <View style={styles.emptyFeedBox}>
                <Ionicons name="time-outline" size={32} color="#94A3B8" />
                <Text style={styles.emptyFeedText}>
                  No check-in records recorded yet today.
                </Text>
              </View>
            ) : (
              attendanceStream.slice(0, 5).map((att: any, idx: number) => (
                <View key={att._id || idx} style={styles.feedItem}>
                  <Image
                    source={{
                      uri: att.user?.avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
                    }}
                    style={styles.feedAvatar}
                  />
                  <View style={styles.feedInfo}>
                    <Text style={styles.feedName}>
                      {att.user ? `${att.user.firstName || ''} ${att.user.lastName || ''}`.trim() : 'Staff Member'}
                    </Text>
                    <Text style={styles.feedTime}>
                      Check-in at {att.checkIn ? new Date(att.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      {
                        backgroundColor:
                          att.status === 'present' ? '#DCFCE7' : att.status === 'late' ? '#FEF3C7' : '#EFF6FF',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusPillText,
                        {
                          color:
                            att.status === 'present' ? '#16A34A' : att.status === 'late' ? '#D97706' : '#2563EB',
                        },
                      ]}
                    >
                      {(att.status || 'present').toUpperCase()}
                    </Text>
                  </View>
                </View>
              ))
            )}
          </View>

          {/* ─── Upcoming Interviews / Recruitment ─── */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="calendar-outline" size={20} color="#7C3AED" style={{ marginRight: 6 }} />
                <View>
                  <Text style={styles.sectionTitle}>Upcoming Interviews</Text>
                  <Text style={styles.sectionSubtitle}>Scheduled applicant candidate slots</Text>
                </View>
              </View>
              <View style={styles.counterBadge}>
                <Text style={styles.counterBadgeText}>{upcomingInterviews.length}</Text>
              </View>
            </View>

            <View style={styles.interviewsList}>
              {upcomingInterviews.map((item: any) => (
                <View key={item.id} style={styles.interviewRow}>
                  <View style={styles.dateBadge}>
                    <Text style={styles.dateDay}>{item.dateDay}</Text>
                    <Text style={styles.dateMonth}>{item.dateMonth}</Text>
                  </View>
                  <View style={styles.interviewInfo}>
                    <Text style={styles.candidateName}>{item.candidateName}</Text>
                    <Text style={styles.candidateRole}>{item.role}</Text>
                  </View>
                  <View style={styles.timeBadge}>
                    <Ionicons name="time-outline" size={12} color="#64748B" />
                    <Text style={styles.timeText}>{item.time}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

export default function HRDashboardScreen() {
  return (
    <ErrorBoundary>
      <HRDashboardScreenContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBanner: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  topAccentBar: {
    width: 28,
    height: 3.5,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.35)',
    marginBottom: 12,
  },
  headerContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerUserBlock: {
    flex: 1,
  },
  headerGreeting: {
    fontSize: 15,
    color: '#C7D2FE',
    fontWeight: '400',
    letterSpacing: 0.2,
  },
  headerName: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    marginTop: 2,
  },
  portalPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    alignSelf: 'flex-start',
    marginTop: 12,
    gap: 6,
  },
  portalPillText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  bellBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellRedDot: {
    position: 'absolute',
    top: 9,
    right: 11,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  avatarWrap: {
    position: 'relative',
  },
  avatarImg: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarChevronBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#2563EB',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  // ─── 3 Top Metric Cards Styles ───
  kpiContainer: {
    flexDirection: 'row',
    gap: 10,
    marginTop: -2,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
    overflow: 'hidden',
    position: 'relative',
  },
  kpiTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  kpiIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiMiniIconBox: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 2,
  },
  kpiValue: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0F172A',
    marginBottom: 8,
    letterSpacing: -0.5,
  },
  kpiPillGreen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  kpiPillGreenText: {
    color: '#16A34A',
    fontSize: 10,
    fontWeight: '700',
  },
  kpiPillBlue: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  kpiPillBlueText: {
    color: '#2563EB',
    fontSize: 10,
    fontWeight: '700',
  },
  kpiPillAmber: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  kpiPillAmberText: {
    color: '#D97706',
    fontSize: 10,
    fontWeight: '700',
  },
  kpiStripe: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 3,
  },
  // ─── Section Card Wrapper ───
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    padding: 18,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  viewAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 2,
  },
  viewAllPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  viewAllText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  todayDropdownPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  todayDropdownText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  // ─── Attendance Breakdown ───
  attendanceBody: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 18,
    marginTop: 6,
  },
  donutWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownList: {
    flex: 1,
    gap: 10,
  },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breakdownDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  breakdownLabel: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    color: '#475569',
  },
  breakdownVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginRight: 10,
  },
  breakdownPct: {
    fontSize: 11,
    fontWeight: '500',
    color: '#94A3B8',
    width: 32,
    textAlign: 'right',
  },
  // ─── Other Components ───
  counterBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  counterBadgeText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
  },
  trendStatRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 10,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
  },
  trendStatItem: {
    alignItems: 'center',
  },
  trendStatNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  trendStatLbl: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  trendDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  trendChartWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  emptyFeedBox: {
    alignItems: 'center',
    paddingVertical: 20,
    gap: 6,
  },
  emptyFeedText: {
    fontSize: 13,
    color: '#64748B',
  },
  feedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  feedAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  feedInfo: {
    flex: 1,
  },
  feedName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  feedTime: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statusPillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  interviewsList: {
    gap: 10,
  },
  interviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    gap: 12,
  },
  dateBadge: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateDay: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4F46E5',
    lineHeight: 16,
  },
  dateMonth: {
    fontSize: 9,
    fontWeight: '800',
    color: '#818CF8',
  },
  interviewInfo: {
    flex: 1,
  },
  candidateName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  candidateRole: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  timeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
});
