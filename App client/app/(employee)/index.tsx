import React, { useState, useCallback, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  Image,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import { userService } from '@/src/services/user.service';
import { ClimberIllustration } from '@/src/components/dashboard/DashboardGraphics';

const { width } = Dimensions.get('window');

export default function EmployeeHomeScreen() {
  const { user } = useAuth();
  const { isEnabled, refreshFeatures } = useFeatureContext();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [refreshing, setRefreshing] = useState(false);

  const isManager = Boolean(
    user?.role === 'manager' ||
    user?.role === 'admin' ||
    (user?.designation && user.designation.toLowerCase().includes('manager')) ||
    user?.email === 'user.manager@akshay.com'
  );

  const [teamStats, setTeamStats] = useState({
    teamCount: 0,
    presentCount: 0,
    pendingCount: 0,
  });

  const fetchTeamStats = useCallback(async () => {
    if (!isManager) return;
    try {
      const [teamRes, reqRes] = await Promise.all([
        userService.getMyTeam(),
        userService.getMyTeamRequests(),
      ]);
      const members = teamRes.success && teamRes.data
        ? (Array.isArray(teamRes.data) ? teamRes.data : teamRes.data.team || [])
        : [];
      const pending = reqRes.success && reqRes.data ? (Array.isArray(reqRes.data) ? reqRes.data.length : 0) : 0;
      const present = members.filter((m: any) => ['present', 'late', 'half_day', 'wfh'].includes(m.todayAttendance?.status)).length;
      setTeamStats({
        teamCount: members.length,
        presentCount: present,
        pendingCount: pending,
      });
    } catch (_) {}
  }, [isManager]);

  useEffect(() => {
    fetchTeamStats();
  }, [fetchTeamStats]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    refreshFeatures().catch(() => {});
    fetchTeamStats().catch(() => {});
    setTimeout(() => setRefreshing(false), 800);
  }, [refreshFeatures, fetchTeamStats]);

  const employeeName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'Ruhul Amin';
  const employeeId = user?.employeeId || 'ASTPL1024';
  const designation = user?.designation || 'Software Engineer';
  const department = typeof user?.department === 'string' ? user.department : 'Development';

  // Dynamic feature-gated Quick Access Grid items
  const quickAccessItems = useMemo(() => [
    ...(isManager
      ? [
          {
            id: 'team',
            featureKey: 'attendance.checkin',
            title: 'My Team',
            icon: 'people-outline' as const,
            bgColor: '#EEF2FF',
            iconColor: '#4F46E5',
            route: '/(employee)/team',
          },
        ]
      : []),
    {
      id: 'attendance',
      featureKey: 'attendance.checkin',
      title: 'Attendance',
      icon: 'finger-print-outline' as const,
      bgColor: '#DCFCE7',
      iconColor: '#16A34A',
      route: '/(employee)/attendance',
    },
    {
      id: 'leave-apply',
      featureKey: 'leave.apply',
      title: 'Leave Apply',
      icon: 'calendar-outline' as const,
      bgColor: '#F3E8FF',
      iconColor: '#9333EA',
      route: '/(employee)/apply-leave',
    },
    {
      id: 'leave-history',
      featureKey: 'leave.history',
      title: 'Leave History',
      icon: 'document-text-outline' as const,
      bgColor: '#FFEDD5',
      iconColor: '#EA580C',
      route: '/(employee)/leaves',
    },
    {
      id: 'payslip',
      featureKey: 'payroll.view',
      title: 'Payslip',
      icon: 'wallet-outline' as const,
      bgColor: '#E0F2FE',
      iconColor: '#0284C7',
      route: '/(employee)/payslip',
    },
    {
      id: 'out-duty',
      featureKey: 'outduty.apply',
      title: 'Out-Duty',
      icon: 'briefcase-outline' as const,
      bgColor: '#FCE7F3',
      iconColor: '#DB2777',
      route: '/(employee)/out-duty',
    },
    {
      id: 'loan-apply',
      featureKey: 'loans.apply',
      title: 'Loan Apply',
      icon: 'cash-outline' as const,
      bgColor: '#D1FAE5',
      iconColor: '#059669',
      route: '/(employee)/loan-apply',
    },
    {
      id: 'allowance',
      featureKey: 'allowance.claim',
      title: 'Allowance',
      icon: 'receipt-outline' as const,
      bgColor: '#E0F2FE',
      iconColor: '#0284C7',
      route: '/(employee)/allowance',
    },
    {
      id: 'documents',
      featureKey: 'employee.documents',
      title: 'Documents',
      icon: 'folder-outline' as const,
      bgColor: '#E0F2FE',
      iconColor: '#2563EB',
      route: '/(employee)/documents',
    },
    {
      id: 'helpdesk',
      featureKey: 'helpdesk.tickets',
      title: 'HR Helpdesk',
      icon: 'chatbubbles-outline' as const,
      bgColor: '#EFF6FF',
      iconColor: '#2563EB',
      route: '/(employee)/helpdesk',
    },
  ], [isManager]);

  const visibleQuickAccess = useMemo(() => {
    return quickAccessItems.filter((item: any) => !item.featureKey || isEnabled(item.featureKey));
  }, [quickAccessItems, isEnabled]);

  return (
    <View style={styles.screenWrapper}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Top Gradient Header Banner */}
        <LinearGradient
          colors={['#4F46E5', '#6366F1', '#3B82F6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 8, 20) }]}
        >
          {/* Greeting & Profile Avatar Row */}
          <View style={styles.greetingRow}>
            <View style={styles.greetingTextContainer}>
              <Text style={styles.greetingSubtitle}>Good Morning,</Text>
              <Text style={styles.greetingName}>{employeeName} 👋</Text>
              <Text style={styles.greetingWish}>Have a productive day ahead!</Text>
            </View>

            {/* Profile Avatar with Online Dot */}
            <Pressable
              onPress={() => router.push('/(employee)/profile')}
              style={styles.avatarWrapper}
            >
              <View style={styles.avatarBorder}>
                <Image
                  source={{
                    uri:
                      user?.avatar ||
                      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
                  }}
                  style={styles.avatarImage}
                />
              </View>
              <View style={styles.onlineDot} />
            </Pressable>
          </View>
        </LinearGradient>

        {/* Floating Employee Summary Info Card */}
        <View style={styles.floatingInfoCardWrapper}>
          <View style={styles.floatingInfoCard}>
            {/* 1. Employee ID */}
            <View style={styles.infoCol}>
              <View style={[styles.infoIconBox, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="card-outline" size={18} color="#9333EA" />
              </View>
              <Text style={styles.infoColLabel}>Employee ID</Text>
              <Text style={styles.infoColValue} numberOfLines={1}>
                {employeeId}
              </Text>
            </View>

            {/* 2. Department */}
            <View style={styles.infoCol}>
              <View style={[styles.infoIconBox, { backgroundColor: '#E0F2FE' }]}>
                <Ionicons name="briefcase-outline" size={18} color="#0284C7" />
              </View>
              <Text style={styles.infoColLabel}>Department</Text>
              <Text style={styles.infoColValue} numberOfLines={1}>
                {department}
              </Text>
            </View>

            {/* 3. Designation */}
            <View style={styles.infoCol}>
              <View style={[styles.infoIconBox, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="ribbon-outline" size={18} color="#16A34A" />
              </View>
              <Text style={styles.infoColLabel}>Designation</Text>
              <Text style={styles.infoColValue} numberOfLines={1}>
                {designation}
              </Text>
            </View>

            {/* 4. DOJ */}
            <View style={styles.infoCol}>
              <View style={[styles.infoIconBox, { backgroundColor: '#FFEDD5' }]}>
                <Ionicons name="calendar-outline" size={18} color="#EA580C" />
              </View>
              <Text style={styles.infoColLabel}>DOJ</Text>
              <Text style={styles.infoColValue} numberOfLines={1}>
                15 May 2024
              </Text>
            </View>
          </View>
        </View>

        {/* Main Body Content Container */}
        <View style={styles.bodyContent}>
          {/* Manager Team Hub & Approvals Card (for Managers & Leads) */}
          {isManager && (
            <Pressable
              style={({ pressed }) => [
                styles.managerHubCard,
                pressed && { transform: [{ scale: 0.98 }] },
              ]}
              onPress={() => router.push('/(employee)/team')}
            >
              <LinearGradient
                colors={['#1E1B4B', '#312E81', '#4338CA']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.managerHubGradient}
              >
                <View style={styles.managerHubHeader}>
                  <View style={styles.managerBadgePill}>
                    <Ionicons name="shield-checkmark" size={12} color="#A5B4FC" />
                    <Text style={styles.managerBadgeText}>MANAGER TEAM HUB</Text>
                  </View>
                  {teamStats.pendingCount > 0 ? (
                    <View style={styles.managerPendingPill}>
                      <Text style={styles.managerPendingText}>{teamStats.pendingCount} PENDING REVIEW</Text>
                    </View>
                  ) : (
                    <View style={[styles.managerPendingPill, { backgroundColor: 'rgba(16, 185, 129, 0.25)' }]}>
                      <Text style={[styles.managerPendingText, { color: '#34D399' }]}>ALL CLEAR ✓</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.managerHubTitle}>Team Roster & 2-Tier Approvals</Text>
                <Text style={styles.managerHubSubtitle}>
                  View live attendance of direct reports and authorize Stage 1 requests.
                </Text>

                <View style={styles.managerHubFooter}>
                  <View style={styles.managerStatsRow}>
                    <View style={styles.managerStatItem}>
                      <Text style={styles.managerStatNum}>{teamStats.teamCount}</Text>
                      <Text style={styles.managerStatLabel}>Team</Text>
                    </View>
                    <View style={styles.managerStatDivider} />
                    <View style={styles.managerStatItem}>
                      <Text style={[styles.managerStatNum, { color: '#34D399' }]}>{teamStats.presentCount}</Text>
                      <Text style={styles.managerStatLabel}>Present</Text>
                    </View>
                    <View style={styles.managerStatDivider} />
                    <View style={styles.managerStatItem}>
                      <Text style={[styles.managerStatNum, { color: teamStats.pendingCount > 0 ? '#F87171' : '#FBBF24' }]}>
                        {teamStats.pendingCount}
                      </Text>
                      <Text style={styles.managerStatLabel}>Approvals</Text>
                    </View>
                  </View>

                  <View style={styles.managerActionBtn}>
                    <Text style={styles.managerActionText}>Review</Text>
                    <Ionicons name="arrow-forward" size={13} color="#FFFFFF" />
                  </View>
                </View>
              </LinearGradient>
            </Pressable>
          )}

          {/* Quick Access Section Header */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Quick Access</Text>
            <Pressable
              onPress={() => router.push('/(employee)/quick-action')}
              style={styles.viewAllBtn}
            >
              <Text style={styles.viewAllText}>View All</Text>
              <Ionicons name="chevron-forward" size={14} color="#6366F1" />
            </Pressable>
          </View>

          {/* Quick Access Grid (Dynamic feature-gated) */}
          <View style={styles.quickAccessGrid}>
            {visibleQuickAccess.map((item: any) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.quickAccessCard,
                  pressed && { transform: [{ scale: 0.96 }], backgroundColor: '#F8FAFC' },
                ]}
                onPress={() => router.push(item.route as any)}
              >
                <View style={[styles.quickAccessIconBadge, { backgroundColor: item.bgColor }]}>
                  <Ionicons name={item.icon} size={22} color={item.iconColor} />
                </View>
                <Text style={styles.quickAccessTitle} numberOfLines={1}>
                  {item.title}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Today's Overview Section */}
          <View style={[styles.sectionHeaderRow, { marginTop: 22 }]}>
            <View style={styles.titleWithIcon}>
              <Ionicons name="trending-up-outline" size={18} color="#6366F1" style={{ marginRight: 6 }} />
              <Text style={styles.sectionTitle}>Today's Overview</Text>
            </View>
          </View>

          <View style={styles.overviewRow}>
            {/* Check-In */}
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Check-In</Text>
              <Ionicons name="checkmark-circle" size={24} color="#22C55E" style={styles.overviewIcon} />
              <Text style={styles.overviewTime}>09:15</Text>
              <Text style={styles.overviewTimeAm}>AM</Text>
              <Text style={styles.overviewSub}>Today</Text>
            </View>

            {/* Check-Out */}
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Check-Out</Text>
              <Ionicons name="remove-circle" size={24} color="#CBD5E1" style={styles.overviewIcon} />
              <Text style={styles.overviewTime}>--:--</Text>
              <Text style={styles.overviewTimeAm}>--</Text>
              <Text style={styles.overviewSub}>--</Text>
            </View>

            {/* Working Hours */}
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Working Hours</Text>
              <Ionicons name="time" size={24} color="#3B82F6" style={styles.overviewIcon} />
              <Text style={styles.overviewTime}>02h 45m</Text>
              <Text style={styles.overviewSub}>Today</Text>
            </View>

            {/* Weekly Hours */}
            <View style={styles.overviewCard}>
              <Text style={styles.overviewLabel}>Weekly Hours</Text>
              <Ionicons name="time" size={24} color="#8B5CF6" style={styles.overviewIcon} />
              <Text style={styles.overviewTime}>18h 30m</Text>
              <Text style={styles.overviewSub}>This Week</Text>
            </View>
          </View>

          {/* Motivational Quote Banner */}
          <LinearGradient
            colors={['#EEF2FF', '#E0E7FF']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.quoteBanner}
          >
            <View style={styles.quoteLeftContent}>
              <Text style={styles.quoteMarks}>“</Text>
              <Text style={styles.quoteText}>Small progress every day leads to big results.</Text>
              <Text style={styles.quoteAction}>Keep going! 💪</Text>
            </View>
            <View style={styles.quoteRightGraphic}>
              <ClimberIllustration size={90} />
            </View>
          </LinearGradient>

          {/* Upcoming Events Section */}
          <View style={[styles.sectionHeaderRow, { marginTop: 22 }]}>
            <Text style={styles.sectionTitle}>Upcoming</Text>
            <Pressable
              onPress={() => router.push('/(employee)/attendance')}
              style={styles.viewAllBtn}
            >
              <Ionicons name="calendar-outline" size={14} color="#6366F1" style={{ marginRight: 4 }} />
              <Text style={styles.viewAllText}>View Calendar</Text>
            </Pressable>
          </View>

          {/* Team Meeting Card */}
          <View style={styles.eventCard}>
            <View style={styles.eventIconBox}>
              <Ionicons name="calendar" size={22} color="#8B5CF6" />
            </View>
            <View style={styles.eventContent}>
              <Text style={styles.eventTitle}>Team Meeting</Text>
              <Text style={styles.eventSubtitle}>Product Discussion</Text>
            </View>
            <View style={styles.eventTiming}>
              <Text style={styles.eventDate}>16 May 2024</Text>
              <Text style={styles.eventHours}>11:00 AM - 12:00 PM</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },

  // Header Banner
  headerBanner: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 48,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  greetingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  greetingTextContainer: {
    flex: 1,
  },
  greetingSubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },
  greetingName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
    letterSpacing: -0.2,
  },
  greetingWish: {
    fontSize: 12.5,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
  },
  avatarWrapper: {
    position: 'relative',
    marginLeft: 12,
  },
  avatarBorder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: '#EEF2FF',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 13,
    height: 13,
    borderRadius: 6.5,
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },

  // Floating Employee Summary Info Card
  floatingInfoCardWrapper: {
    paddingHorizontal: 16,
    marginTop: -28,
  },
  floatingInfoCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 8,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  infoCol: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 2,
  },
  infoIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  infoColLabel: {
    fontSize: 10,
    color: '#64748B',
    fontWeight: '500',
    marginBottom: 2,
    textAlign: 'center',
  },
  infoColValue: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
    textAlign: 'center',
  },

  // Body content
  bodyContent: {
    paddingHorizontal: 18,
    marginTop: 18,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleWithIcon: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 16.5,
    fontWeight: '700',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6366F1',
    marginRight: 2,
  },

  // Quick Access Grid
  quickAccessGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  quickAccessCard: {
    width: (width - 36 - 30) / 4,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  quickAccessIconBadge: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 7,
  },
  quickAccessTitle: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#334155',
    textAlign: 'center',
  },

  // Today's Overview
  overviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  overviewCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  overviewLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 4,
    textAlign: 'center',
  },
  overviewIcon: {
    marginVertical: 2,
  },
  overviewTime: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
    textAlign: 'center',
  },
  overviewTimeAm: {
    fontSize: 9,
    fontWeight: '700',
    color: '#64748B',
  },
  overviewSub: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 1,
  },

  // Motivational Quote Banner
  quoteBanner: {
    flexDirection: 'row',
    borderRadius: 16,
    padding: 16,
    marginTop: 18,
    alignItems: 'center',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E0E7FF',
  },
  quoteLeftContent: {
    flex: 1,
    paddingRight: 10,
  },
  quoteMarks: {
    fontSize: 24,
    color: '#6366F1',
    fontWeight: '900',
    lineHeight: 22,
  },
  quoteText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1E293B',
    lineHeight: 18,
    marginTop: 2,
  },
  quoteAction: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#4F46E5',
    marginTop: 6,
  },
  quoteRightGraphic: {
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Upcoming Event Card
  eventCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  eventIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  eventContent: {
    flex: 1,
  },
  eventTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  eventSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  eventTiming: {
    alignItems: 'flex-end',
  },
  eventDate: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#6366F1',
  },
  eventHours: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
  },

  // Manager Team Hub Card
  managerHubCard: {
    marginBottom: 20,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 6,
  },
  managerHubGradient: {
    padding: 18,
  },
  managerHubHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  managerBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  managerBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#C7D2FE',
    letterSpacing: 0.5,
  },
  managerPendingPill: {
    backgroundColor: 'rgba(239, 68, 68, 0.25)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  managerPendingText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FCA5A5',
  },
  managerHubTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  managerHubSubtitle: {
    fontSize: 12,
    color: '#C7D2FE',
    marginTop: 4,
    lineHeight: 16,
  },
  managerHubFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
  },
  managerStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  managerStatItem: {
    alignItems: 'flex-start',
  },
  managerStatNum: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  managerStatLabel: {
    fontSize: 10.5,
    color: '#A5B4FC',
    marginTop: 1,
  },
  managerStatDivider: {
    width: 1,
    height: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  managerActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    gap: 4,
  },
  managerActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
