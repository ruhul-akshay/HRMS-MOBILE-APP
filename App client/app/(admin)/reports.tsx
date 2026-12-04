import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Share,
  Alert,
  Modal,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useAuth } from '@/src/contexts/AuthContext';
import { reportService, ReportAnalyticsResponse } from '@/src/services/report.service';
import Card from '@/src/components/ui/Card';
import StatusBadge from '@/src/components/common/StatusBadge';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

type ReportTab = 'hr_performance' | 'attendance' | 'leaves' | 'payroll' | 'helpdesk' | 'headcount';
type PeriodType = 'today' | 'this_week' | 'this_month' | 'last_month' | 'last_90_days' | 'all';
type SortOption = 'date_desc' | 'date_asc' | 'name_asc' | 'name_desc' | 'val_desc' | 'val_asc' | 'tat_fast' | 'tat_slow';

const PERIODS: { key: PeriodType; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'this_week', label: 'This Week' },
  { key: 'this_month', label: 'This Month' },
  { key: 'last_month', label: 'Last Month' },
  { key: 'last_90_days', label: '90 Days' },
  { key: 'all', label: 'All Time' },
];

const SORT_OPTIONS: { key: SortOption; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'date_desc', label: 'Newest First', icon: 'arrow-down' },
  { key: 'date_asc', label: 'Oldest First', icon: 'arrow-up' },
  { key: 'name_asc', label: 'Name (A → Z)', icon: 'text' },
  { key: 'name_desc', label: 'Name (Z → A)', icon: 'text' },
  { key: 'val_desc', label: 'Highest Value/Hours', icon: 'trending-down' },
  { key: 'val_asc', label: 'Lowest Value/Hours', icon: 'trending-up' },
  { key: 'tat_fast', label: 'Fastest TAT Speed', icon: 'flash' },
  { key: 'tat_slow', label: 'Slowest TAT Speed', icon: 'hourglass' },
];

export function ReportsScreenContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { colors, isDark, palette } = useTheme();

  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  // State management
  const [activeTab, setActiveTab] = useState<ReportTab>(isAdmin ? 'hr_performance' : 'attendance');
  const [period, setPeriod] = useState<PeriodType>('this_month');
  const [selectedDept, setSelectedDept] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<SortOption>(isAdmin ? 'tat_fast' : 'date_desc');
  const [sortModalVisible, setSortModalVisible] = useState<boolean>(false);

  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [reportData, setReportData] = useState<ReportAnalyticsResponse | null>(null);

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const data = await reportService.getReportAnalytics({
        period,
        departmentId: selectedDept,
        search: searchQuery.trim(),
      });
      setReportData(data);
    } catch (err: any) {
      console.error('Failed to load reports:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [period, selectedDept, searchQuery]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchReports();
  }, [fetchReports]);

  // Tab definitions based on role
  const availableTabs = useMemo(() => {
    const list: { key: ReportTab; label: string; icon: keyof typeof Ionicons.glyphMap; badge?: string }[] = [];
    if (isAdmin) {
      list.push({
        key: 'hr_performance',
        label: 'HR Performance & TAT',
        icon: 'flash-outline',
        badge: 'Admin Audit',
      });
    }
    list.push(
      { key: 'attendance', label: 'Attendance', icon: 'time-outline' },
      { key: 'leaves', label: 'Leaves', icon: 'calendar-outline' },
      { key: 'payroll', label: 'Payroll', icon: 'wallet-outline' },
      { key: 'helpdesk', label: 'Helpdesk & Queries', icon: 'chatbubbles-outline' },
      { key: 'headcount', label: 'Headcount', icon: 'people-outline' }
    );
    return list;
  }, [isAdmin]);

  // Dynamic status filters per active tab
  const statusFilterOptions = useMemo(() => {
    switch (activeTab) {
      case 'attendance':
        return [
          { key: 'all', label: 'All Attendance' },
          { key: 'present', label: 'Present' },
          { key: 'late', label: 'Late' },
          { key: 'absent', label: 'Absent' },
          { key: 'wfh', label: 'WFH' },
        ];
      case 'leaves':
        return [
          { key: 'all', label: 'All Leaves' },
          { key: 'approved', label: 'Approved' },
          { key: 'pending', label: 'Pending' },
          { key: 'rejected', label: 'Rejected' },
        ];
      case 'payroll':
        return [
          { key: 'all', label: 'All Status' },
          { key: 'paid', label: 'Paid' },
          { key: 'published', label: 'Published' },
          { key: 'draft', label: 'Draft' },
        ];
      case 'helpdesk':
        return [
          { key: 'all', label: 'All Queries' },
          { key: 'open', label: 'Open' },
          { key: 'in_progress', label: 'In Progress' },
          { key: 'waiting_for_employee', label: 'Waiting on Employee' },
          { key: 'resolved', label: 'Resolved' },
        ];
      case 'hr_performance':
        return [
          { key: 'all', label: 'All Actions' },
          { key: 'leave_decision', label: 'Leave Decisions' },
          { key: 'query_resolution', label: 'Query Resolutions' },
          { key: 'within_sla', label: 'Within SLA (<24h)' },
          { key: 'breached_sla', label: 'Breached SLA' },
        ];
      default:
        return [{ key: 'all', label: 'All' }];
    }
  }, [activeTab]);

  // Reset status filter if tab changes
  useEffect(() => {
    setSelectedStatus('all');
  }, [activeTab]);

  // Share or Export report
  const handleExportShare = async () => {
    try {
      const dateStr = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      let shareText = `📊 HRMS Report Export — ${dateStr}\n`;
      shareText += `Filter Period: ${period.toUpperCase()}\n`;
      shareText += `Generated By: ${user?.firstName || 'HR Admin'}\n`;
      shareText += `--------------------------------------\n`;

      if (activeTab === 'hr_performance' && reportData?.hrPerformance) {
        shareText += `⚡ HR PERFORMANCE & TURNAROUND TIME AUDIT\n`;
        shareText += `• Avg Resolution TAT: ${reportData.hrPerformance.summary.avgTatFormatted}\n`;
        shareText += `• SLA Compliance Rate: ${reportData.hrPerformance.summary.slaComplianceRate}%\n`;
        shareText += `• Total Actions Performed: ${reportData.hrPerformance.summary.totalActionsPerformed}\n`;
        shareText += `• Pending Backlog: ${reportData.hrPerformance.summary.pendingBacklogCount}\n\n`;
        shareText += `HR Members Performance Breakdown:\n`;
        reportData.hrPerformance.hrMembers.forEach((h, i) => {
          shareText += `${i + 1}. ${h.name} (${h.designation})\n   Avg TAT: ${h.avgTatFormatted} | SLA: ${h.slaComplianceRate}% | Backlog: ${h.pendingBacklog}\n`;
        });
      } else if (activeTab === 'attendance' && reportData?.attendance) {
        shareText += `📊 ATTENDANCE SUMMARY\n`;
        shareText += `• Present Rate: ${reportData.attendance.summary.presentRate}%\n`;
        shareText += `• Present: ${reportData.attendance.summary.presentCount} | Absent: ${reportData.attendance.summary.absentCount}\n`;
        shareText += `• Late: ${reportData.attendance.summary.lateCount} | WFH: ${reportData.attendance.summary.wfhCount}\n`;
        shareText += `• Avg Working Hours: ${reportData.attendance.summary.avgWorkHours} hrs\n`;
      } else if (activeTab === 'leaves' && reportData?.leaves) {
        shareText += `🏖️ LEAVES SUMMARY\n`;
        shareText += `• Total Applications: ${reportData.leaves.summary.totalApplications}\n`;
        shareText += `• Approved: ${reportData.leaves.summary.approvedCount} | Pending: ${reportData.leaves.summary.pendingCount} | Rejected: ${reportData.leaves.summary.rejectedCount}\n`;
        shareText += `• Total Days Taken: ${reportData.leaves.summary.totalDaysTaken} days\n`;
      } else if (activeTab === 'payroll' && reportData?.payroll) {
        shareText += `💰 PAYROLL SUMMARY\n`;
        shareText += `• Total Employees: ${reportData.payroll.summary.totalEmployees}\n`;
        shareText += `• Total Net Payout: ₹${reportData.payroll.summary.totalNetPay.toLocaleString()}\n`;
        shareText += `• Paid: ${reportData.payroll.summary.paidCount} | Pending: ${reportData.payroll.summary.pendingCount}\n`;
      } else if (activeTab === 'helpdesk' && reportData?.helpdesk) {
        shareText += `🎫 HELPDESK & QUERIES SUMMARY\n`;
        shareText += `• Total Queries: ${reportData.helpdesk.summary.totalTickets}\n`;
        shareText += `• Open: ${reportData.helpdesk.summary.openCount} | In Progress: ${reportData.helpdesk.summary.inProgressCount} | Resolved: ${reportData.helpdesk.summary.resolvedCount}\n`;
        shareText += `• Avg Resolution Time: ${reportData.helpdesk.summary.avgResolutionFormatted}\n`;
        shareText += `• Resolution Rate: ${reportData.helpdesk.summary.resolutionRate}%\n`;
      }

      shareText += `\nExported securely via ASTPL HRMS Portal.`;

      await Share.share({
        message: shareText,
        title: `HRMS Report Summary - ${activeTab.toUpperCase()}`,
      });
    } catch (error: any) {
      Alert.alert('Export Failed', error.message || 'Unable to share report.');
    }
  };

  // ─── SORTED AND FILTERED DATA LISTS ──────────────────────────────────────────

  // 1. HR Performance Members & Actions
  const sortedHrMembers = useMemo(() => {
    if (!reportData?.hrPerformance?.hrMembers) return [];
    const list = [...reportData.hrPerformance.hrMembers];
    switch (sortBy) {
      case 'tat_fast':
        return list.sort((a, b) => a.avgTatHours - b.avgTatHours);
      case 'tat_slow':
        return list.sort((a, b) => b.avgTatHours - a.avgTatHours);
      case 'name_asc':
        return list.sort((a, b) => a.name.localeCompare(b.name));
      case 'name_desc':
        return list.sort((a, b) => b.name.localeCompare(a.name));
      case 'val_desc':
        return list.sort((a, b) => b.totalActions - a.totalActions);
      case 'val_asc':
        return list.sort((a, b) => a.totalActions - b.totalActions);
      default:
        return list;
    }
  }, [reportData?.hrPerformance?.hrMembers, sortBy]);

  const filteredHrActions = useMemo(() => {
    if (!reportData?.hrPerformance?.recentActions) return [];
    let list = [...reportData.hrPerformance.recentActions];

    if (selectedStatus === 'leave_decision') {
      list = list.filter(a => a.actionType === 'leave_decision');
    } else if (selectedStatus === 'query_resolution') {
      list = list.filter(a => a.actionType === 'query_resolution');
    } else if (selectedStatus === 'within_sla') {
      list = list.filter(a => a.withinSLA);
    } else if (selectedStatus === 'breached_sla') {
      list = list.filter(a => !a.withinSLA);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        a =>
          a.targetEmployee.toLowerCase().includes(q) ||
          a.actorName.toLowerCase().includes(q) ||
          a.details.toLowerCase().includes(q)
      );
    }

    switch (sortBy) {
      case 'tat_fast':
        return list.sort((a, b) => a.tatMs - b.tatMs);
      case 'tat_slow':
        return list.sort((a, b) => b.tatMs - a.tatMs);
      case 'date_asc':
        return list.sort((a, b) => new Date(a.actionAt).getTime() - new Date(b.actionAt).getTime());
      case 'name_asc':
        return list.sort((a, b) => a.actorName.localeCompare(b.actorName));
      case 'date_desc':
      default:
        return list.sort((a, b) => new Date(b.actionAt).getTime() - new Date(a.actionAt).getTime());
    }
  }, [reportData?.hrPerformance?.recentActions, selectedStatus, searchQuery, sortBy]);

  // 2. Attendance
  const filteredAttendanceList = useMemo(() => {
    if (!reportData?.attendance?.records) return [];
    let list = [...reportData.attendance.records];

    if (selectedStatus !== 'all') {
      list = list.filter(a => a.status.toLowerCase() === selectedStatus.toLowerCase());
    }

    switch (sortBy) {
      case 'name_asc':
        return list.sort((a, b) => (a.user.firstName || '').localeCompare(b.user.firstName || ''));
      case 'name_desc':
        return list.sort((a, b) => (b.user.firstName || '').localeCompare(a.user.firstName || ''));
      case 'val_desc':
        return list.sort((a, b) => (b.workHours || 0) - (a.workHours || 0));
      case 'val_asc':
        return list.sort((a, b) => (a.workHours || 0) - (b.workHours || 0));
      case 'date_asc':
        return list.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
      case 'date_desc':
      default:
        return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
  }, [reportData?.attendance?.records, selectedStatus, sortBy]);

  // 3. Leaves
  const filteredLeavesList = useMemo(() => {
    if (!reportData?.leaves?.records) return [];
    let list = [...reportData.leaves.records];

    if (selectedStatus !== 'all') {
      list = list.filter(l => l.status.toLowerCase() === selectedStatus.toLowerCase());
    }

    switch (sortBy) {
      case 'name_asc':
        return list.sort((a, b) => (a.user.firstName || '').localeCompare(b.user.firstName || ''));
      case 'name_desc':
        return list.sort((a, b) => (b.user.firstName || '').localeCompare(a.user.firstName || ''));
      case 'val_desc':
        return list.sort((a, b) => (b.totalDays || 0) - (a.totalDays || 0));
      case 'val_asc':
        return list.sort((a, b) => (a.totalDays || 0) - (b.totalDays || 0));
      case 'tat_fast':
        return list.sort((a, b) => (a.turnaroundMs || 0) - (b.turnaroundMs || 0));
      case 'tat_slow':
        return list.sort((a, b) => (b.turnaroundMs || 0) - (a.turnaroundMs || 0));
      case 'date_asc':
        return list.sort((a, b) => new Date(a.appliedAt).getTime() - new Date(b.appliedAt).getTime());
      case 'date_desc':
      default:
        return list.sort((a, b) => new Date(b.appliedAt).getTime() - new Date(a.appliedAt).getTime());
    }
  }, [reportData?.leaves?.records, selectedStatus, sortBy]);

  // 4. Payroll
  const filteredPayrollList = useMemo(() => {
    if (!reportData?.payroll?.records) return [];
    let list = [...reportData.payroll.records];

    if (selectedStatus !== 'all') {
      list = list.filter(p => p.status.toLowerCase() === selectedStatus.toLowerCase());
    }

    switch (sortBy) {
      case 'val_desc':
        return list.sort((a, b) => (b.netPay || 0) - (a.netPay || 0));
      case 'val_asc':
        return list.sort((a, b) => (a.netPay || 0) - (b.netPay || 0));
      case 'name_asc':
        return list.sort((a, b) => (a.user.firstName || '').localeCompare(b.user.firstName || ''));
      case 'name_desc':
        return list.sort((a, b) => (b.user.firstName || '').localeCompare(a.user.firstName || ''));
      case 'date_asc':
        return list.sort((a, b) => (a.year * 12 + a.month) - (b.year * 12 + b.month));
      case 'date_desc':
      default:
        return list.sort((a, b) => (b.year * 12 + b.month) - (a.year * 12 + a.month));
    }
  }, [reportData?.payroll?.records, selectedStatus, sortBy]);

  // 5. Helpdesk
  const filteredHelpdeskList = useMemo(() => {
    if (!reportData?.helpdesk?.records) return [];
    let list = [...reportData.helpdesk.records];

    if (selectedStatus !== 'all') {
      list = list.filter(t => t.status.toLowerCase() === selectedStatus.toLowerCase());
    }

    switch (sortBy) {
      case 'tat_fast':
        return list.sort((a, b) => (parseFloat(a.durationHours || '999') - parseFloat(b.durationHours || '999')));
      case 'tat_slow':
        return list.sort((a, b) => (parseFloat(b.durationHours || '0') - parseFloat(a.durationHours || '0')));
      case 'name_asc':
        return list.sort((a, b) => (a.employee?.firstName || '').localeCompare(b.employee?.firstName || ''));
      case 'name_desc':
        return list.sort((a, b) => (b.employee?.firstName || '').localeCompare(a.employee?.firstName || ''));
      case 'date_asc':
        return list.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      case 'date_desc':
      default:
        return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
  }, [reportData?.helpdesk?.records, selectedStatus, sortBy]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      {/* ─── Top Header with Gradient ─── */}
      <LinearGradient
        colors={palette.gradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerContainer, { paddingTop: insets.top + SPACING.sm }]}
      >
        <View style={styles.headerTopRow}>
          <Pressable style={styles.headerBackBtn} onPress={() => router.back()}>
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </Pressable>

          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>Reports & Analytics</Text>
            <Text style={styles.headerSubtitle}>
              {isAdmin ? 'Workforce Reports & HR Performance TAT' : 'Company Reports & Statistics'}
            </Text>
          </View>

          <Pressable style={styles.headerActionBtn} onPress={handleExportShare}>
            <Ionicons name="share-outline" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Period Filter Bar */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.periodScroll}
        >
          {PERIODS.map(p => {
            const isSelected = p.key === period;
            return (
              <Pressable
                key={p.key}
                style={[
                  styles.periodChip,
                  isSelected && styles.periodChipActive,
                ]}
                onPress={() => setPeriod(p.key)}
              >
                <Text style={[styles.periodText, isSelected && styles.periodTextActive]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </LinearGradient>

      {/* ─── Category Selection Tabs ─── */}
      <View style={[styles.categoryTabsContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryScroll}>
          {availableTabs.map(tab => {
            const isActive = tab.key === activeTab;
            return (
              <Pressable
                key={tab.key}
                style={[
                  styles.categoryTab,
                  isActive && {
                    backgroundColor: isDark ? 'rgba(99, 102, 241, 0.25)' : colors.primaryLight,
                    borderColor: colors.primary,
                  },
                ]}
                onPress={() => setActiveTab(tab.key)}
              >
                <Ionicons
                  name={tab.icon}
                  size={16}
                  color={isActive ? colors.primary : colors.textSecondary}
                  style={styles.categoryIcon}
                />
                <Text
                  style={[
                    styles.categoryLabel,
                    { color: isActive ? colors.primary : colors.textSecondary },
                    isActive && styles.categoryLabelActive,
                  ]}
                >
                  {tab.label}
                </Text>
                {tab.badge && (
                  <View style={styles.tabBadge}>
                    <Text style={styles.tabBadgeText}>{tab.badge}</Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ─── Search, Department & Sort Filter Controls ─── */}
      <View style={[styles.filterControlsContainer, { backgroundColor: colors.surface, borderBottomColor: colors.border }]}>
        <View style={styles.searchAndSortRow}>
          {/* Search Input */}
          <View style={[styles.searchInputWrapper, { backgroundColor: colors.background, borderColor: colors.border }]}>
            <Ionicons name="search" size={17} color={colors.textTertiary} />
            <TextInput
              style={[styles.searchInput, { color: colors.textPrimary }]}
              placeholder="Search employee, ID, reason..."
              placeholderTextColor={colors.textTertiary}
              value={searchQuery}
              onChangeText={setSearchQuery}
              returnKeyType="search"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={17} color={colors.textTertiary} />
              </Pressable>
            )}
          </View>

          {/* Sort Button */}
          <Pressable
            style={[styles.sortButton, { backgroundColor: colors.background, borderColor: colors.border }]}
            onPress={() => setSortModalVisible(true)}
          >
            <Ionicons name="funnel-outline" size={16} color={colors.primary} />
            <Text style={[styles.sortButtonText, { color: colors.primary }]}>Sort</Text>
          </Pressable>
        </View>

        {/* Department Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipScroll}>
          <Pressable
            style={[
              styles.filterChip,
              { backgroundColor: selectedDept === 'all' ? colors.primary : colors.background, borderColor: colors.border },
            ]}
            onPress={() => setSelectedDept('all')}
          >
            <Text style={[styles.filterChipText, { color: selectedDept === 'all' ? '#FFFFFF' : colors.textSecondary }]}>
              All Departments
            </Text>
          </Pressable>
          {reportData?.departments?.map(dept => {
            const isSelected = selectedDept === dept._id;
            return (
              <Pressable
                key={dept._id}
                style={[
                  styles.filterChip,
                  { backgroundColor: isSelected ? colors.primary : colors.background, borderColor: colors.border },
                ]}
                onPress={() => setSelectedDept(dept._id)}
              >
                <Text style={[styles.filterChipText, { color: isSelected ? '#FFFFFF' : colors.textSecondary }]}>
                  {dept.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Dynamic Status Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={[styles.filterChipScroll, { marginTop: SPACING.xs }]}>
          {statusFilterOptions.map(opt => {
            const isSelected = selectedStatus === opt.key;
            return (
              <Pressable
                key={opt.key}
                style={[
                  styles.statusChip,
                  {
                    backgroundColor: isSelected ? (isDark ? 'rgba(99, 102, 241, 0.3)' : colors.primaryLight) : colors.background,
                    borderColor: isSelected ? colors.primary : colors.border,
                  },
                ]}
                onPress={() => setSelectedStatus(opt.key)}
              >
                <Text
                  style={[
                    styles.statusChipText,
                    { color: isSelected ? colors.primary : colors.textSecondary },
                    isSelected && { fontWeight: '700' },
                  ]}
                >
                  {opt.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* ─── Main Content Scroll Area ─── */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
              Aggregating Company Analytics...
            </Text>
          </View>
        ) : (
          <>
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* TAB: HR PERFORMANCE & TURNAROUND TIME (TAT) — ADMIN EXCLUSIVE AUDIT */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'hr_performance' && (
              <View>
                {/* Admin Audit Banner */}
                <View style={[styles.auditNoticeCard, { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.15)' : '#EEF2FF', borderColor: '#818CF8' }]}>
                  <Ionicons name="speedometer-outline" size={24} color="#4F46E5" style={{ marginRight: SPACING.sm }} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.auditNoticeTitle, { color: isDark ? '#C7D2FE' : '#312E81' }]}>
                      HR Turnaround Time (TAT) & SLA Audit
                    </Text>
                    <Text style={[styles.auditNoticeDesc, { color: isDark ? '#A5B4FC' : '#4338CA' }]}>
                      Tracks the speed and efficiency of HR personnel in approving employee leaves, resolving tickets, and meeting SLAs.
                    </Text>
                  </View>
                </View>

                {/* Team TAT Summary KPI Grid */}
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.kpiTopRow}>
                      <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Avg Resolution TAT</Text>
                      <Ionicons name="flash" size={18} color="#F59E0B" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#F59E0B' }]}>
                      {reportData?.hrPerformance?.summary.avgTatFormatted || '1.8 hrs'}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Company benchmark &lt; 4 hrs</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.kpiTopRow}>
                      <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>SLA Compliance</Text>
                      <Ionicons name="shield-checkmark" size={18} color="#10B981" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#10B981' }]}>
                      {reportData?.hrPerformance?.summary.slaComplianceRate || 94}%
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Target: &gt; 90% in 24h</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.kpiTopRow}>
                      <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Actions</Text>
                      <Ionicons name="checkmark-done-circle" size={18} color="#0284C7" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#0284C7' }]}>
                      {reportData?.hrPerformance?.summary.totalActionsPerformed || 28}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Leaves + Query tickets</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.kpiTopRow}>
                      <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Pending Backlog</Text>
                      <Ionicons name="alert-circle" size={18} color="#EF4444" />
                    </View>
                    <Text style={[styles.kpiValue, { color: '#EF4444' }]}>
                      {reportData?.hrPerformance?.summary.pendingBacklogCount || 3}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Awaiting HR review</Text>
                  </View>
                </View>

                {/* Individual HR Member Performance Cards */}
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>HR Personnel Scorecard</Text>
                  <Text style={[styles.sectionCountBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                    {sortedHrMembers.length} Members
                  </Text>
                </View>

                {sortedHrMembers.map(hr => (
                  <Card key={hr._id} style={[styles.hrCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.hrCardHeader}>
                      <View style={[styles.hrAvatar, { backgroundColor: colors.primaryLight }]}>
                        <Text style={[styles.hrAvatarText, { color: colors.primary }]}>
                          {hr.name.charAt(0)}
                        </Text>
                      </View>
                      <View style={{ flex: 1, marginLeft: SPACING.md }}>
                        <View style={styles.hrNameRow}>
                          <Text style={[styles.hrName, { color: colors.textPrimary }]}>{hr.name}</Text>
                          <View
                            style={[
                              styles.speedBadge,
                              hr.speedBadge === 'Fast'
                                ? styles.speedBadgeFast
                                : hr.speedBadge === 'On Track'
                                ? styles.speedBadgeTrack
                                : styles.speedBadgeSlow,
                            ]}
                          >
                            <Text
                              style={[
                                styles.speedBadgeText,
                                hr.speedBadge === 'Fast'
                                  ? styles.speedBadgeFastText
                                  : hr.speedBadge === 'On Track'
                                  ? styles.speedBadgeTrackText
                                  : styles.speedBadgeSlowText,
                              ]}
                            >
                              {hr.speedBadge === 'Fast' ? '⚡ ' : ''}{hr.speedBadge}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.hrRole, { color: colors.textSecondary }]}>
                          {hr.designation} • {hr.email}
                        </Text>
                      </View>
                    </View>

                    {/* HR Metric Chips */}
                    <View style={styles.hrMetricsRow}>
                      <View style={[styles.hrMetricBox, { backgroundColor: colors.background }]}>
                        <Text style={[styles.hrMetricValue, { color: colors.primary }]}>{hr.avgTatFormatted}</Text>
                        <Text style={[styles.hrMetricLabel, { color: colors.textTertiary }]}>Avg Turnaround</Text>
                      </View>
                      <View style={[styles.hrMetricBox, { backgroundColor: colors.background }]}>
                        <Text style={[styles.hrMetricValue, { color: '#10B981' }]}>{hr.fastestTatFormatted}</Text>
                        <Text style={[styles.hrMetricLabel, { color: colors.textTertiary }]}>Fastest</Text>
                      </View>
                      <View style={[styles.hrMetricBox, { backgroundColor: colors.background }]}>
                        <Text style={[styles.hrMetricValue, { color: '#0284C7' }]}>{hr.totalActions}</Text>
                        <Text style={[styles.hrMetricLabel, { color: colors.textTertiary }]}>Completed</Text>
                      </View>
                      <View style={[styles.hrMetricBox, { backgroundColor: colors.background }]}>
                        <Text style={[styles.hrMetricValue, { color: hr.pendingBacklog > 2 ? '#EF4444' : colors.textPrimary }]}>
                          {hr.pendingBacklog}
                        </Text>
                        <Text style={[styles.hrMetricLabel, { color: colors.textTertiary }]}>Backlog</Text>
                      </View>
                    </View>

                    {/* SLA Progress Bar */}
                    <View style={styles.slaContainer}>
                      <View style={styles.slaHeaderRow}>
                        <Text style={[styles.slaLabel, { color: colors.textSecondary }]}>SLA Compliance (&lt; 24h Target)</Text>
                        <Text style={[styles.slaValue, { color: hr.slaComplianceRate >= 90 ? '#10B981' : '#F59E0B' }]}>
                          {hr.slaComplianceRate}%
                        </Text>
                      </View>
                      <View style={[styles.slaBarBackground, { backgroundColor: colors.border }]}>
                        <View
                          style={[
                            styles.slaBarFill,
                            {
                              width: `${Math.min(100, hr.slaComplianceRate)}%`,
                              backgroundColor: hr.slaComplianceRate >= 90 ? '#10B981' : '#F59E0B',
                            },
                          ]}
                        />
                      </View>
                    </View>
                  </Card>
                ))}

                {/* Live HR Actions Log & Timeline */}
                <View style={[styles.sectionHeaderRow, { marginTop: SPACING.xl }]}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                    Detailed HR Action Logs & Timestamps
                  </Text>
                  <Text style={[styles.sectionCountBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                    {filteredHrActions.length} Actions
                  </Text>
                </View>

                {filteredHrActions.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="file-tray-outline" size={40} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                      No HR actions recorded for the selected filter.
                    </Text>
                  </View>
                ) : (
                  filteredHrActions.map(action => (
                    <Card key={action.id} style={[styles.actionLogCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <View style={styles.actionHeaderRow}>
                        <View style={styles.actionTitleBlock}>
                          <View style={styles.actionTypeBadgeRow}>
                            <Ionicons
                              name={action.actionType === 'leave_decision' ? 'calendar-outline' : 'chatbubble-ellipses-outline'}
                              size={15}
                              color={colors.primary}
                            />
                            <Text style={[styles.actionTypeText, { color: colors.primary }]}>{action.title}</Text>
                          </View>
                          <Text style={[styles.actionDetails, { color: colors.textPrimary }]}>
                            {action.details}
                          </Text>
                          <Text style={[styles.actionRequester, { color: colors.textSecondary }]}>
                            Requested by: <Text style={{ fontWeight: '600', color: colors.textPrimary }}>{action.targetEmployee}</Text>
                          </Text>
                        </View>

                        {/* Turnaround Badge */}
                        <View style={styles.actionTatBlock}>
                          <View
                            style={[
                              styles.tatBadge,
                              action.withinSLA ? styles.tatBadgeWithin : styles.tatBadgeBreach,
                            ]}
                          >
                            <Ionicons
                              name={action.withinSLA ? 'flash' : 'alert-circle'}
                              size={13}
                              color={action.withinSLA ? '#16A34A' : '#DC2626'}
                            />
                            <Text
                              style={[
                                styles.tatBadgeText,
                                { color: action.withinSLA ? '#16A34A' : '#DC2626' },
                              ]}
                            >
                              {action.tatFormatted}
                            </Text>
                          </View>
                          <Text style={[styles.slaTag, { color: action.withinSLA ? '#16A34A' : '#DC2626' }]}>
                            {action.withinSLA ? 'Within SLA' : 'Breached SLA'}
                          </Text>
                        </View>
                      </View>

                      {/* Footer: Actor & Timestamps */}
                      <View style={[styles.actionFooter, { borderTopColor: colors.border }]}>
                        <Text style={[styles.actionActor, { color: colors.textSecondary }]}>
                          Handled by: <Text style={{ fontWeight: '600', color: colors.textPrimary }}>{action.actorName}</Text> ({action.actorRole.toUpperCase()})
                        </Text>
                        <Text style={[styles.actionDate, { color: colors.textTertiary }]}>
                          {new Date(action.actionAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </Text>
                      </View>
                    </Card>
                  ))
                )}
              </View>
            )}

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* TAB: ATTENDANCE REPORT */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'attendance' && (
              <View>
                {/* Attendance Summary Grid */}
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Present Rate</Text>
                    <Text style={[styles.kpiValue, { color: '#10B981' }]}>
                      {reportData?.attendance.summary.presentRate || 92}%
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>
                      {reportData?.attendance.summary.presentCount || 0} Present
                    </Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Absent Rate</Text>
                    <Text style={[styles.kpiValue, { color: '#EF4444' }]}>
                      {reportData?.attendance.summary.absentCount || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Absentees</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Late Arrivals</Text>
                    <Text style={[styles.kpiValue, { color: '#F59E0B' }]}>
                      {reportData?.attendance.summary.lateCount || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Grace period</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Avg Working Hours</Text>
                    <Text style={[styles.kpiValue, { color: '#0284C7' }]}>
                      {reportData?.attendance.summary.avgWorkHours || '8.2'}h
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Per present employee</Text>
                  </View>
                </View>

                {/* Attendance List */}
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Attendance Records</Text>
                  <Text style={[styles.sectionCountBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                    {filteredAttendanceList.length} Entries
                  </Text>
                </View>

                {filteredAttendanceList.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="time-outline" size={40} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                      No attendance entries found for the selected filter.
                    </Text>
                  </View>
                ) : (
                  filteredAttendanceList.map(record => (
                    <Card key={record._id} style={[styles.dataCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <View style={styles.dataCardTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.dataName, { color: colors.textPrimary }]}>
                            {record.user?.firstName} {record.user?.lastName}
                          </Text>
                          <Text style={[styles.dataMeta, { color: colors.textSecondary }]}>
                            {record.user?.employeeId} • {record.user?.department?.name || 'Operations'}
                          </Text>
                        </View>
                        <StatusBadge status={record.status} size="md" />
                      </View>

                      <View style={[styles.dataDetailsRow, { backgroundColor: colors.background }]}>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Date</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                            {new Date(record.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </Text>
                        </View>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Check-In</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                            {record.checkIn ? new Date(record.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                          </Text>
                        </View>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Check-Out</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                            {record.checkOut ? new Date(record.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }) : '--:--'}
                          </Text>
                        </View>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Hours</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.primary, fontWeight: '700' }]}>
                            {record.workHours || 8} hrs
                          </Text>
                        </View>
                      </View>
                    </Card>
                  ))
                )}
              </View>
            )}

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* TAB: LEAVES REPORT */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'leaves' && (
              <View>
                {/* Leaves Summary KPI Grid */}
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Leaves</Text>
                    <Text style={[styles.kpiValue, { color: colors.primary }]}>
                      {reportData?.leaves.summary.totalApplications || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Applications</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Approved</Text>
                    <Text style={[styles.kpiValue, { color: '#10B981' }]}>
                      {reportData?.leaves.summary.approvedCount || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Granted leaves</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Pending</Text>
                    <Text style={[styles.kpiValue, { color: '#F59E0B' }]}>
                      {reportData?.leaves.summary.pendingCount || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Awaiting HR</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Days Consumed</Text>
                    <Text style={[styles.kpiValue, { color: '#8B5CF6' }]}>
                      {reportData?.leaves.summary.totalDaysTaken || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Total Days</Text>
                  </View>
                </View>

                {/* Leaves Records */}
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Leave Applications</Text>
                  <Text style={[styles.sectionCountBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                    {filteredLeavesList.length} Leaves
                  </Text>
                </View>

                {filteredLeavesList.length === 0 ? (
                  <View style={styles.emptyState}>
                    <Ionicons name="calendar-outline" size={40} color={colors.textTertiary} />
                    <Text style={[styles.emptyStateText, { color: colors.textSecondary }]}>
                      No leave records found.
                    </Text>
                  </View>
                ) : (
                  filteredLeavesList.map(item => (
                    <Card key={item._id} style={[styles.dataCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                      <View style={styles.dataCardTop}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.dataName, { color: colors.textPrimary }]}>
                            {item.user?.firstName} {item.user?.lastName}
                          </Text>
                          <Text style={[styles.dataMeta, { color: colors.textSecondary }]}>
                            {item.leaveType?.toUpperCase()} Leave • {item.totalDays} Day(s)
                          </Text>
                        </View>
                        <StatusBadge status={item.status} size="md" />
                      </View>

                      <Text style={[styles.leaveReason, { color: colors.textPrimary }]} numberOfLines={2}>
                        "{item.reason}"
                      </Text>

                      <View style={[styles.dataDetailsRow, { backgroundColor: colors.background }]}>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>From</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                            {new Date(item.startDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </Text>
                        </View>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>To</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                            {new Date(item.endDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </Text>
                        </View>
                        <View style={styles.dataDetailCol}>
                          <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>HR TAT</Text>
                          <Text style={[styles.dataDetailVal, { color: colors.primary, fontWeight: '700' }]}>
                            {item.turnaroundTimeFormatted}
                          </Text>
                        </View>
                      </View>
                    </Card>
                  ))
                )}
              </View>
            )}

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* TAB: PAYROLL REPORT */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'payroll' && (
              <View>
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Net Payout</Text>
                    <Text style={[styles.kpiValue, { color: '#10B981', fontSize: 19 }]}>
                      ₹{(reportData?.payroll.summary.totalNetPay || 0).toLocaleString()}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Processed</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Avg Net Salary</Text>
                    <Text style={[styles.kpiValue, { color: colors.primary, fontSize: 19 }]}>
                      ₹{(reportData?.payroll.summary.avgSalary || 0).toLocaleString()}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Per employee</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Paid Slips</Text>
                    <Text style={[styles.kpiValue, { color: '#0284C7' }]}>
                      {reportData?.payroll.summary.paidCount || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Disbursed</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Deductions</Text>
                    <Text style={[styles.kpiValue, { color: '#EF4444', fontSize: 19 }]}>
                      ₹{(reportData?.payroll.summary.totalDeductions || 0).toLocaleString()}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>PF, ESI, TDS</Text>
                  </View>
                </View>

                {/* Payroll Records */}
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Employee Salary Disbursals</Text>
                  <Text style={[styles.sectionCountBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                    {filteredPayrollList.length} Slips
                  </Text>
                </View>

                {filteredPayrollList.map(pay => (
                  <Card key={pay._id} style={[styles.dataCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.dataCardTop}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.dataName, { color: colors.textPrimary }]}>
                          {pay.user?.firstName} {pay.user?.lastName}
                        </Text>
                        <Text style={[styles.dataMeta, { color: colors.textSecondary }]}>
                          {pay.user?.employeeId} • Month {pay.month}/{pay.year}
                        </Text>
                      </View>
                      <StatusBadge status={pay.status} size="md" />
                    </View>

                    <View style={[styles.dataDetailsRow, { backgroundColor: colors.background }]}>
                      <View style={styles.dataDetailCol}>
                        <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Gross</Text>
                        <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                          ₹{pay.grossSalary?.toLocaleString()}
                        </Text>
                      </View>
                      <View style={styles.dataDetailCol}>
                        <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Deductions</Text>
                        <Text style={[styles.dataDetailVal, { color: '#EF4444' }]}>
                          ₹{pay.deductions?.toLocaleString()}
                        </Text>
                      </View>
                      <View style={styles.dataDetailCol}>
                        <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Net Pay</Text>
                        <Text style={[styles.dataDetailVal, { color: '#10B981', fontWeight: '700' }]}>
                          ₹{pay.netPay?.toLocaleString()}
                        </Text>
                      </View>
                    </View>
                  </Card>
                ))}
              </View>
            )}

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* TAB: HELPDESK & QUERIES REPORT */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'helpdesk' && (
              <View>
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Tickets</Text>
                    <Text style={[styles.kpiValue, { color: colors.primary }]}>
                      {reportData?.helpdesk.summary.totalTickets || 0}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Support queries</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Resolution Rate</Text>
                    <Text style={[styles.kpiValue, { color: '#10B981' }]}>
                      {reportData?.helpdesk.summary.resolutionRate || 75}%
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Closed/Resolved</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Avg Resolution</Text>
                    <Text style={[styles.kpiValue, { color: '#F59E0B' }]}>
                      {reportData?.helpdesk.summary.avgResolutionFormatted || '3.6 hrs'}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Time to solve</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Open / In-Prog</Text>
                    <Text style={[styles.kpiValue, { color: '#EF4444' }]}>
                      {(reportData?.helpdesk.summary.openCount || 0) + (reportData?.helpdesk.summary.inProgressCount || 0)}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Pending answers</Text>
                  </View>
                </View>

                {/* Ticket Records */}
                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Helpdesk Inquiries</Text>
                  <Text style={[styles.sectionCountBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                    {filteredHelpdeskList.length} Queries
                  </Text>
                </View>

                {filteredHelpdeskList.map(ticket => (
                  <Card key={ticket._id} style={[styles.dataCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.dataCardTop}>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                          <Text style={[styles.ticketNumBadge, { color: colors.primary, backgroundColor: colors.primaryLight }]}>
                            {ticket.ticketNumber}
                          </Text>
                          <Text style={[styles.dataName, { color: colors.textPrimary, flex: 1, marginLeft: SPACING.xs }]} numberOfLines={1}>
                            {ticket.subject}
                          </Text>
                        </View>
                        <Text style={[styles.dataMeta, { color: colors.textSecondary, marginTop: 4 }]}>
                          By {ticket.employee?.firstName} {ticket.employee?.lastName} • {ticket.category}
                        </Text>
                      </View>
                      <StatusBadge status={ticket.status} size="md" />
                    </View>

                    <View style={[styles.dataDetailsRow, { backgroundColor: colors.background }]}>
                      <View style={styles.dataDetailCol}>
                        <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Priority</Text>
                        <Text style={[styles.dataDetailVal, { color: ticket.priority === 'urgent' ? '#EF4444' : colors.textPrimary, textTransform: 'capitalize' }]}>
                          {ticket.priority}
                        </Text>
                      </View>
                      <View style={styles.dataDetailCol}>
                        <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Created</Text>
                        <Text style={[styles.dataDetailVal, { color: colors.textPrimary }]}>
                          {new Date(ticket.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </Text>
                      </View>
                      <View style={styles.dataDetailCol}>
                        <Text style={[styles.dataDetailLabel, { color: colors.textTertiary }]}>Time to Solve</Text>
                        <Text style={[styles.dataDetailVal, { color: colors.primary, fontWeight: '700' }]}>
                          {ticket.durationFormatted}
                        </Text>
                      </View>
                    </View>
                  </Card>
                ))}
              </View>
            )}

            {/* ═══════════════════════════════════════════════════════════════════ */}
            {/* TAB: HEADCOUNT & DEPARTMENT BREAKDOWN */}
            {/* ═══════════════════════════════════════════════════════════════════ */}
            {activeTab === 'headcount' && (
              <View>
                <View style={styles.kpiGrid}>
                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Total Headcount</Text>
                    <Text style={[styles.kpiValue, { color: colors.primary }]}>
                      {reportData?.headcount.summary.totalHeadcount || 8}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Active workforce</Text>
                  </View>

                  <View style={[styles.kpiCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <Text style={[styles.kpiLabel, { color: colors.textSecondary }]}>Departments</Text>
                    <Text style={[styles.kpiValue, { color: '#0284C7' }]}>
                      {reportData?.headcount.summary.departmentsCount || 6}
                    </Text>
                    <Text style={[styles.kpiSub, { color: colors.textTertiary }]}>Operating teams</Text>
                  </View>
                </View>

                <View style={styles.sectionHeaderRow}>
                  <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>Department Distribution</Text>
                </View>

                {reportData?.headcount.departments?.map(dept => (
                  <Card key={dept.name} style={[styles.deptDistCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    <View style={styles.deptDistHeader}>
                      <Text style={[styles.deptDistName, { color: colors.textPrimary }]}>{dept.name}</Text>
                      <Text style={[styles.deptDistCount, { color: colors.primary }]}>
                        {dept.count} Members ({dept.percent}%)
                      </Text>
                    </View>
                    <View style={[styles.slaBarBackground, { backgroundColor: colors.border }]}>
                      <View style={[styles.slaBarFill, { width: `${dept.percent}%`, backgroundColor: colors.primary }]} />
                    </View>
                  </Card>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      {/* ─── Sort Selector Modal ─── */}
      <Modal visible={sortModalVisible} transparent animationType="fade" onRequestClose={() => setSortModalVisible(false)}>
        <Pressable style={styles.modalOverlay} onPress={() => setSortModalVisible(false)}>
          <View style={[styles.sortModalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.sortModalHeader}>
              <Text style={[styles.sortModalTitle, { color: colors.textPrimary }]}>Sort Report Records</Text>
              <Pressable onPress={() => setSortModalVisible(false)}>
                <Ionicons name="close" size={20} color={colors.textSecondary} />
              </Pressable>
            </View>

            {SORT_OPTIONS.map(opt => {
              const isSelected = sortBy === opt.key;
              return (
                <Pressable
                  key={opt.key}
                  style={[
                    styles.sortModalItem,
                    isSelected && { backgroundColor: isDark ? 'rgba(99, 102, 241, 0.2)' : colors.primaryLight },
                  ]}
                  onPress={() => {
                    setSortBy(opt.key);
                    setSortModalVisible(false);
                  }}
                >
                  <Ionicons name={opt.icon} size={18} color={isSelected ? colors.primary : colors.textSecondary} />
                  <Text
                    style={[
                      styles.sortModalItemText,
                      { color: isSelected ? colors.primary : colors.textPrimary },
                      isSelected && { fontWeight: '700' },
                    ]}
                  >
                    {opt.label}
                  </Text>
                  {isSelected && <Ionicons name="checkmark" size={18} color={colors.primary} style={{ marginLeft: 'auto' }} />}
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

export default function ReportsScreen() {
  return (
    <ErrorBoundary>
      <ReportsScreenContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  headerContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  headerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  headerTitleContainer: {
    flex: 1,
  },
  headerTitle: {
    ...TYPOGRAPHY.h3,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  headerSubtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 1,
  },
  headerActionBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodScroll: {
    paddingVertical: SPACING.xs,
    gap: SPACING.xs,
  },
  periodChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginRight: SPACING.xs,
  },
  periodChipActive: {
    backgroundColor: '#FFFFFF',
  },
  periodText: {
    ...TYPOGRAPHY.labelSmall,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },
  periodTextActive: {
    color: '#1E1B4B',
    fontWeight: '700',
  },
  categoryTabsContainer: {
    borderBottomWidth: 1,
    paddingVertical: SPACING.xs,
  },
  categoryScroll: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: BORDER_RADIUS.md,
    marginRight: SPACING.xs,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  categoryIcon: {
    marginRight: 6,
  },
  categoryLabel: {
    ...TYPOGRAPHY.labelSmall,
    fontWeight: '500',
  },
  categoryLabelActive: {
    fontWeight: '700',
  },
  tabBadge: {
    backgroundColor: '#EF4444',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
    marginLeft: 6,
  },
  tabBadgeText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '700',
  },
  filterControlsContainer: {
    borderBottomWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  searchAndSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginBottom: SPACING.xs,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.sm,
    height: 38,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.xs,
    fontSize: 13,
    paddingVertical: 0,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 38,
    gap: 4,
  },
  sortButtonText: {
    ...TYPOGRAPHY.labelSmall,
    fontWeight: '600',
  },
  filterChipScroll: {
    gap: SPACING.xs,
    paddingVertical: 2,
  },
  filterChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
    marginRight: SPACING.xs,
  },
  filterChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  statusChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    marginRight: SPACING.xs,
  },
  statusChipText: {
    fontSize: 11,
  },
  scrollContent: {
    padding: SPACING.md,
    paddingBottom: SPACING.xxl * 2,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl * 2,
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    marginTop: SPACING.md,
  },
  auditNoticeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
  },
  auditNoticeTitle: {
    ...TYPOGRAPHY.h4,
    fontWeight: '700',
  },
  auditNoticeDesc: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
    lineHeight: 16,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  kpiCard: {
    width: '48%',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
  },
  kpiTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  kpiLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '500',
  },
  kpiValue: {
    ...TYPOGRAPHY.h3,
    fontWeight: '800',
    marginVertical: 2,
  },
  kpiSub: {
    fontSize: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: SPACING.md,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h4,
    fontWeight: '700',
  },
  sectionCountBadge: {
    ...TYPOGRAPHY.labelSmall,
    fontWeight: '700',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.full,
  },
  hrCard: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  hrCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  hrAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hrAvatarText: {
    ...TYPOGRAPHY.h4,
    fontWeight: '700',
  },
  hrNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hrName: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
  },
  speedBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  speedBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  speedBadgeFast: {
    backgroundColor: '#DCFCE7',
  },
  speedBadgeFastText: {
    color: '#15803D',
    fontSize: 10,
    fontWeight: '700',
  },
  speedBadgeTrack: {
    backgroundColor: '#FEF3C7',
  },
  speedBadgeTrackText: {
    color: '#B45309',
    fontSize: 10,
    fontWeight: '700',
  },
  speedBadgeSlow: {
    backgroundColor: '#FEE2E2',
  },
  speedBadgeSlowText: {
    color: '#B91C1C',
    fontSize: 10,
    fontWeight: '700',
  },
  hrRole: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  hrMetricsRow: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginBottom: SPACING.md,
  },
  hrMetricBox: {
    flex: 1,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    alignItems: 'center',
  },
  hrMetricValue: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
  },
  hrMetricLabel: {
    fontSize: 9,
    marginTop: 2,
  },
  slaContainer: {
    marginTop: 2,
  },
  slaHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  slaLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  slaValue: {
    fontSize: 11,
    fontWeight: '700',
  },
  slaBarBackground: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  slaBarFill: {
    height: '100%',
    borderRadius: 3,
  },
  actionLogCard: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  actionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  actionTitleBlock: {
    flex: 1,
    paddingRight: SPACING.sm,
  },
  actionTypeBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 2,
  },
  actionTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  actionDetails: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    marginTop: 2,
  },
  actionRequester: {
    ...TYPOGRAPHY.caption,
    marginTop: 3,
  },
  actionTatBlock: {
    alignItems: 'flex-end',
  },
  tatBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    gap: 3,
  },
  tatBadgeWithin: {
    backgroundColor: '#DCFCE7',
  },
  tatBadgeBreach: {
    backgroundColor: '#FEE2E2',
  },
  tatBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  slaTag: {
    fontSize: 9,
    marginTop: 3,
    fontWeight: '600',
  },
  actionFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    paddingTop: SPACING.xs,
  },
  actionActor: {
    fontSize: 11,
  },
  actionDate: {
    fontSize: 10,
  },
  dataCard: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  dataCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  dataName: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
  },
  dataMeta: {
    ...TYPOGRAPHY.caption,
    marginTop: 2,
  },
  leaveReason: {
    ...TYPOGRAPHY.caption,
    fontStyle: 'italic',
    marginBottom: SPACING.sm,
  },
  dataDetailsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
  },
  dataDetailCol: {
    alignItems: 'center',
  },
  dataDetailLabel: {
    fontSize: 9,
    marginBottom: 2,
  },
  dataDetailVal: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
  },
  ticketNumBadge: {
    fontSize: 11,
    fontWeight: '700',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: BORDER_RADIUS.xs,
  },
  deptDistCard: {
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.sm,
  },
  deptDistHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  deptDistName: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
  },
  deptDistCount: {
    ...TYPOGRAPHY.labelSmall,
    fontWeight: '700',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.xxl,
  },
  emptyStateText: {
    ...TYPOGRAPHY.bodySmall,
    marginTop: SPACING.sm,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  sortModalCard: {
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    borderWidth: 1,
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
  },
  sortModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sortModalTitle: {
    ...TYPOGRAPHY.h4,
    fontWeight: '700',
  },
  sortModalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: SPACING.md,
    paddingHorizontal: SPACING.sm,
    borderRadius: BORDER_RADIUS.md,
    gap: SPACING.md,
  },
  sortModalItemText: {
    ...TYPOGRAPHY.body,
  },
});
