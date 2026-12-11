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
  Alert,
  Modal,
  Linking,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { userService } from '@/src/services/user.service';
import { leaveService } from '@/src/services/leave.service';
import { outdutyService } from '@/src/services/outduty.service';
import { regularizationService } from '@/src/services/regularization.service';
import api from '@/src/services/api';

interface TeamMember {
  _id: string;
  firstName: string;
  lastName?: string;
  employeeId?: string;
  email?: string;
  phone?: string;
  designation?: string;
  department?: any;
  avatar?: string;
  todayAttendance?: {
    status: string;
    checkIn?: string;
    checkOut?: string;
    workMode?: string;
  };
  isOnLeave?: boolean;
  pendingRequestsCount?: number;
}

interface TeamSummary {
  totalMembers: number;
  presentToday: number;
  onLeaveToday: number;
  pendingApprovals: number;
}

interface PendingRequest {
  _id: string;
  requestType: 'leave' | 'out_duty' | 'regularization' | 'expense' | 'loan';
  title: string;
  user?: any;
  dates?: string;
  totalDays?: number;
  amount?: number;
  requestedCheckIn?: string;
  requestedCheckOut?: string;
  requestedStatus?: string;
  workType?: string;
  originalStatus?: string;
  originalCheckIn?: string;
  originalCheckOut?: string;
  reason?: string;
  status: string;
  approvalStage?: string;
  createdAt: string;
}

export default function ManagerTeamScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<'team' | 'approvals'>('team');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [team, setTeam] = useState<TeamMember[]>([]);
  const [summary, setSummary] = useState<TeamSummary>({
    totalMembers: 0,
    presentToday: 0,
    onLeaveToday: 0,
    pendingApprovals: 0,
  });
  const [requests, setRequests] = useState<PendingRequest[]>([]);

  // Search & Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'present' | 'on_leave' | 'absent'>('all');
  const [requestTypeFilter, setRequestTypeFilter] = useState<string>('all');

  // Modal State for Approve / Reject
  const [selectedRequest, setSelectedRequest] = useState<PendingRequest | null>(null);
  const [decisionAction, setDecisionAction] = useState<'approved' | 'rejected' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const [teamRes, reqRes] = await Promise.all([
        userService.getMyTeam(),
        userService.getMyTeamRequests(),
      ]);

      if (teamRes.success && teamRes.data) {
        const teamData = Array.isArray(teamRes.data) ? teamRes.data : teamRes.data.team || [];
        setTeam(teamData);
        if (!Array.isArray(teamRes.data) && teamRes.data.summary) {
          setSummary(teamRes.data.summary);
        } else {
          setSummary({
            totalMembers: teamData.length,
            presentToday: teamData.filter((m: any) => ['present', 'late', 'half_day', 'wfh'].includes(m.todayAttendance?.status)).length,
            onLeaveToday: teamData.filter((m: any) => m.isOnLeave || m.todayAttendance?.status === 'on_leave').length,
            pendingApprovals: 0,
          });
        }
      }

      if (reqRes.success && reqRes.data) {
        setRequests(Array.isArray(reqRes.data) ? reqRes.data : []);
        setSummary((prev) => ({
          ...prev,
          pendingApprovals: Array.isArray(reqRes.data) ? reqRes.data.length : prev.pendingApprovals,
        }));
      }
    } catch (err: any) {
      console.error('Error fetching manager team data:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  // Filtered Team Members
  const filteredTeam = useMemo(() => {
    return team.filter((m) => {
      const fullName = `${m.firstName || ''} ${m.lastName || ''}`.toLowerCase();
      const empId = (m.employeeId || '').toLowerCase();
      const desig = (m.designation || '').toLowerCase();
      const email = (m.email || '').toLowerCase();
      const matchesSearch =
        fullName.includes(searchQuery.toLowerCase()) ||
        empId.includes(searchQuery.toLowerCase()) ||
        desig.includes(searchQuery.toLowerCase()) ||
        email.includes(searchQuery.toLowerCase());

      if (!matchesSearch) return false;

      if (statusFilter === 'all') return true;
      const status = m.todayAttendance?.status || (m.isOnLeave ? 'on_leave' : 'absent');
      if (statusFilter === 'present') return ['present', 'late', 'half_day', 'wfh'].includes(status);
      if (statusFilter === 'on_leave') return status === 'on_leave' || m.isOnLeave;
      if (statusFilter === 'absent') return status === 'absent' || status === 'not_marked';
      return true;
    });
  }, [team, searchQuery, statusFilter]);

  // Filtered Pending Requests
  const filteredRequests = useMemo(() => {
    return requests.filter((r) => {
      if (requestTypeFilter === 'all') return true;
      return r.requestType === requestTypeFilter;
    });
  }, [requests, requestTypeFilter]);

  // Handle Approve / Reject
  const handleOpenDecisionModal = (req: PendingRequest, action: 'approved' | 'rejected') => {
    setSelectedRequest(req);
    setDecisionAction(action);
    setRemarks('');
  };

  const handleConfirmDecision = async () => {
    if (!selectedRequest || !decisionAction) return;

    setActionLoading(true);
    try {
      const id = selectedRequest._id;
      const adminRemarks = remarks.trim() || (decisionAction === 'approved' ? 'Stage 1 Approved by Manager' : 'Stage 1 Rejected by Manager');

      if (selectedRequest.requestType === 'leave') {
        if (decisionAction === 'approved') {
          await leaveService.approve(id, { adminRemarks, approvalStage: 'manager' });
        } else {
          await leaveService.reject(id, { adminRemarks, approvalStage: 'manager' });
        }
      } else if (selectedRequest.requestType === 'out_duty') {
        await outdutyService.updateStatus(id, { status: decisionAction, adminRemarks });
      } else if (selectedRequest.requestType === 'regularization') {
        await regularizationService.updateStatus(id, { status: decisionAction, adminRemarks });
      } else if (selectedRequest.requestType === 'expense') {
        await api.patch(`/expenses/${id}/status`, { status: decisionAction, adminRemarks });
      } else if (selectedRequest.requestType === 'loan') {
        await api.patch(`/loans/${id}/status`, { status: decisionAction, adminRemarks });
      }

      Alert.alert(
        decisionAction === 'approved' ? 'Approved (Stage 1) ✓' : 'Rejected',
        `The ${selectedRequest.requestType.replace('_', ' ')} request has been ${decisionAction === 'approved' ? 'endorsed and forwarded to HR' : 'rejected'}.`
      );

      setSelectedRequest(null);
      setDecisionAction(null);
      setRemarks('');
      loadData();
    } catch (err: any) {
      Alert.alert('Action Failed', err?.response?.data?.message || err?.message || 'Could not process request');
    } finally {
      setActionLoading(false);
    }
  };

  const renderAttendanceBadge = (m: TeamMember) => {
    const status = m.todayAttendance?.status || (m.isOnLeave ? 'on_leave' : 'not_marked');
    const checkIn = m.todayAttendance?.checkIn;

    if (m.isOnLeave || status === 'on_leave') {
      return (
        <View style={[styles.badge, styles.badgeLeave]}>
          <View style={[styles.dot, { backgroundColor: '#3B82F6' }]} />
          <Text style={[styles.badgeText, { color: '#1D4ED8' }]}>On Leave</Text>
        </View>
      );
    }
    if (['present', 'wfh'].includes(status)) {
      return (
        <View style={[styles.badge, styles.badgePresent]}>
          <View style={[styles.dot, { backgroundColor: '#10B981' }]} />
          <Text style={[styles.badgeText, { color: '#047857' }]}>
            {status === 'wfh' ? 'WFH' : 'Present'}
            {checkIn ? ` • ${new Date(checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}
          </Text>
        </View>
      );
    }
    if (status === 'late') {
      return (
        <View style={[styles.badge, styles.badgeLate]}>
          <View style={[styles.dot, { backgroundColor: '#F59E0B' }]} />
          <Text style={[styles.badgeText, { color: '#B45309' }]}>
            Late • {checkIn ? new Date(checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
          </Text>
        </View>
      );
    }
    return (
      <View style={[styles.badge, styles.badgeAbsent]}>
        <View style={[styles.dot, { backgroundColor: '#94A3B8' }]} />
        <Text style={[styles.badgeText, { color: '#64748B' }]}>Not Checked In</Text>
      </View>
    );
  };

  const getRequestBadgeStyle = (type: string) => {
    switch (type) {
      case 'leave':
        return { bg: '#F3E8FF', text: '#7E22CE', label: 'Leave' };
      case 'out_duty':
        return { bg: '#FFEDD5', text: '#C2410C', label: 'Out-Duty' };
      case 'regularization':
        return { bg: '#EFF6FF', text: '#1D4ED8', label: 'Regularization' };
      case 'expense':
        return { bg: '#ECFDF5', text: '#047857', label: 'Expense' };
      default:
        return { bg: '#F1F5F9', text: '#475569', label: type };
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* ── HEADER ────────────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={22} color="#1E293B" />
        </Pressable>
        <View style={styles.headerTitleContainer}>
          <Text style={styles.headerTitle}>Team & Approvals</Text>
          <Text style={styles.headerSubtitle}>
            {summary.totalMembers} Direct Reports • {summary.pendingApprovals} Pending
          </Text>
        </View>
        <Pressable onPress={onRefresh} style={styles.iconButton}>
          <Ionicons name="refresh" size={20} color="#4F46E5" />
        </Pressable>
      </View>

      {/* ── KPI STATS CARDS ───────────────────────────────────────────────── */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { borderLeftColor: '#4F46E5' }]}>
          <Text style={styles.statNumber}>{summary.totalMembers}</Text>
          <Text style={styles.statLabel}>Team Size</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#10B981' }]}>
          <Text style={[styles.statNumber, { color: '#047857' }]}>{summary.presentToday}</Text>
          <Text style={styles.statLabel}>Present</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#3B82F6' }]}>
          <Text style={[styles.statNumber, { color: '#1D4ED8' }]}>{summary.onLeaveToday}</Text>
          <Text style={styles.statLabel}>On Leave</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#F59E0B' }]}>
          <Text style={[styles.statNumber, { color: summary.pendingApprovals > 0 ? '#DC2626' : '#D97706' }]}>
            {summary.pendingApprovals}
          </Text>
          <Text style={styles.statLabel}>Review</Text>
        </View>
      </View>

      {/* ── SEGMENTED TAB SELECTOR ────────────────────────────────────────── */}
      <View style={styles.tabSelector}>
        <Pressable
          style={[styles.tabButton, activeTab === 'team' && styles.tabButtonActive]}
          onPress={() => setActiveTab('team')}
        >
          <Ionicons
            name="people-outline"
            size={18}
            color={activeTab === 'team' ? '#4F46E5' : '#64748B'}
          />
          <Text style={[styles.tabButtonText, activeTab === 'team' && styles.tabButtonTextActive]}>
            Team Members ({team.length})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.tabButton, activeTab === 'approvals' && styles.tabButtonActive]}
          onPress={() => setActiveTab('approvals')}
        >
          <Ionicons
            name="shield-checkmark-outline"
            size={18}
            color={activeTab === 'approvals' ? '#4F46E5' : '#64748B'}
          />
          <Text style={[styles.tabButtonText, activeTab === 'approvals' && styles.tabButtonTextActive]}>
            Approvals Hub ({requests.length})
          </Text>
          {requests.length > 0 && (
            <View style={styles.tabBadge}>
              <Text style={styles.tabBadgeText}>{requests.length}</Text>
            </View>
          )}
        </Pressable>
      </View>

      {/* ── TAB CONTENT ───────────────────────────────────────────────────── */}
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Syncing dynamic team status...</Text>
        </View>
      ) : activeTab === 'team' ? (
        /* ─── TAB 1: TEAM MEMBERS ROSTER ──────────────────────────────────── */
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={styles.contentContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
        >
          {/* Search Box */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={18} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by name, ID, or designation..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </Pressable>
            )}
          </View>

          {/* Status Filters */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            {(['all', 'present', 'on_leave', 'absent'] as const).map((key) => {
              const active = statusFilter === key;
              const labels = {
                all: 'All Members',
                present: 'Present Today',
                on_leave: 'On Leave',
                absent: 'Not Checked In',
              };
              return (
                <Pressable
                  key={key}
                  onPress={() => setStatusFilter(key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {labels[key]}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* Members List */}
          {filteredTeam.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="people-outline" size={48} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No Team Members Found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery ? 'Try adjusting your search filter' : 'No direct reports assigned to your management line.'}
              </Text>
            </View>
          ) : (
            filteredTeam.map((member) => {
              const initials = `${member.firstName?.[0] || 'E'}${member.lastName?.[0] || ''}`.toUpperCase();
              return (
                <View key={member._id} style={styles.memberCard}>
                  <View style={styles.memberTopRow}>
                    <View style={styles.avatarWrap}>
                      <LinearGradient
                        colors={['#6366F1', '#4F46E5']}
                        style={styles.avatarGradient}
                      >
                        <Text style={styles.avatarText}>{initials}</Text>
                      </LinearGradient>
                    </View>

                    <View style={styles.memberInfo}>
                      <View style={styles.memberNameRow}>
                        <Text style={styles.memberName}>
                          {member.firstName} {member.lastName || ''}
                        </Text>
                        {member.employeeId && (
                          <View style={styles.empIdBadge}>
                            <Text style={styles.empIdText}>{member.employeeId}</Text>
                          </View>
                        )}
                      </View>
                      <Text style={styles.memberRole}>
                        {member.designation || 'Team Member'}
                        {member.department?.name ? ` • ${member.department.name}` : ''}
                      </Text>
                      <View style={styles.badgeRow}>{renderAttendanceBadge(member)}</View>
                    </View>

                    {/* Quick Contact Actions */}
                    <View style={styles.contactActions}>
                      {member.phone && (
                        <Pressable
                          onPress={() => Linking.openURL(`tel:${member.phone}`)}
                          style={styles.contactBtn}
                        >
                          <Ionicons name="call-outline" size={16} color="#4F46E5" />
                        </Pressable>
                      )}
                      {member.email && (
                        <Pressable
                          onPress={() => Linking.openURL(`mailto:${member.email}`)}
                          style={styles.contactBtn}
                        >
                          <Ionicons name="mail-outline" size={16} color="#4F46E5" />
                        </Pressable>
                      )}
                    </View>
                  </View>

                  {/* Pending approvals alert badge for this user */}
                  {!!member.pendingRequestsCount && member.pendingRequestsCount > 0 && (
                    <Pressable
                      style={styles.memberPendingBanner}
                      onPress={() => {
                        setActiveTab('approvals');
                        setSearchQuery(member.firstName);
                      }}
                    >
                      <Ionicons name="alert-circle" size={15} color="#D97706" />
                      <Text style={styles.memberPendingText}>
                        {member.pendingRequestsCount} request(s) awaiting your approval
                      </Text>
                      <Text style={styles.memberPendingAction}>Review ➔</Text>
                    </Pressable>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      ) : (
        /* ─── TAB 2: PENDING APPROVALS HUB ───────────────────────────────── */
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={styles.contentContainer}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#4F46E5']} />}
        >
          {/* Request Type Filter Chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.filterScroll}>
            {[
              { id: 'all', label: 'All Requests' },
              { id: 'leave', label: 'Leaves' },
              { id: 'out_duty', label: 'Out-Duty' },
              { id: 'regularization', label: 'Regularization' },
              { id: 'expense', label: 'Expenses' },
            ].map((f) => {
              const active = requestTypeFilter === f.id;
              return (
                <Pressable
                  key={f.id}
                  onPress={() => setRequestTypeFilter(f.id)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {f.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {filteredRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="checkmark-done-circle" size={56} color="#10B981" />
              <Text style={styles.emptyTitle}>All Caught Up!</Text>
              <Text style={styles.emptySubtitle}>
                No pending requests awaiting your manager sign-off.
              </Text>
            </View>
          ) : (
            filteredRequests.map((req) => {
              const badge = getRequestBadgeStyle(req.requestType);
              const employeeName = req.user
                ? `${req.user.firstName || ''} ${req.user.lastName || ''}`.trim()
                : 'Team Member';
              const designation = req.user?.designation || 'Employee';

              return (
                <View key={req._id} style={styles.requestCard}>
                  {/* Top Bar: Requester & Type */}
                  <View style={styles.requestCardHeader}>
                    <View style={styles.requesterInfo}>
                      <Text style={styles.requesterName}>{employeeName}</Text>
                      <Text style={styles.requesterRole}>
                        {designation}
                        {req.user?.employeeId ? ` • ${req.user.employeeId}` : ''}
                      </Text>
                    </View>
                    <View style={[styles.reqTypeBadge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.reqTypeText, { color: badge.text }]}>
                        {badge.label}
                      </Text>
                    </View>
                  </View>

                  {/* Title & Dates */}
                  <Text style={styles.requestTitle}>{req.title}</Text>
                  {req.dates && (
                    <View style={styles.requestDetailRow}>
                      <Ionicons name="calendar-outline" size={14} color="#64748B" />
                      <Text style={styles.requestDetailText}>{req.dates}</Text>
                      {req.totalDays && (
                        <Text style={styles.requestDetailSub}>({req.totalDays} day{req.totalDays > 1 ? 's' : ''})</Text>
                      )}
                    </View>
                  )}

                  {req.amount && (
                    <View style={styles.requestDetailRow}>
                      <Ionicons name="cash-outline" size={14} color="#059669" />
                      <Text style={[styles.requestDetailText, { color: '#047857', fontWeight: '700' }]}>
                        ₹{req.amount.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  )}

                  {req.requestType === 'regularization' && (
                    <View style={styles.requestDetailRow}>
                      <Ionicons name="time-outline" size={14} color="#2563EB" />
                      <Text style={[styles.requestDetailText, { color: '#1E40AF', fontWeight: '600' }]}>
                        {req.originalStatus ? `${req.originalStatus.toUpperCase()} (${req.originalCheckIn || '--'} - ${req.originalCheckOut || '--'}) ➔ ` : ''}
                        {(req.requestedStatus || 'present').toUpperCase()} ({req.requestedCheckIn || '09:30'} - {req.requestedCheckOut || '18:30'})
                      </Text>
                    </View>
                  )}

                  {/* Reason bubble */}
                  {req.reason && (
                    <View style={styles.reasonBubble}>
                      <Text style={styles.reasonText}>"{req.reason}"</Text>
                    </View>
                  )}

                  {/* Stage Status */}
                  <View style={styles.stageIndicator}>
                    <Ionicons name="time-outline" size={14} color="#D97706" />
                    <Text style={styles.stageText}>Stage 1: Awaiting Manager Review</Text>
                  </View>

                  {/* 1-Tap Action Buttons */}
                  <View style={styles.actionButtonsRow}>
                    <Pressable
                      style={styles.rejectBtn}
                      onPress={() => handleOpenDecisionModal(req, 'rejected')}
                    >
                      <Ionicons name="close-circle-outline" size={18} color="#DC2626" />
                      <Text style={styles.rejectBtnText}>Reject</Text>
                    </Pressable>

                    <Pressable
                      style={styles.approveBtn}
                      onPress={() => handleOpenDecisionModal(req, 'approved')}
                    >
                      <LinearGradient
                        colors={['#059669', '#10B981']}
                        style={styles.approveGradient}
                      >
                        <Ionicons name="checkmark-circle-outline" size={18} color="#FFFFFF" />
                        <Text style={styles.approveBtnText}>Approve (Stage 1)</Text>
                      </LinearGradient>
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* ── DECISION MODAL (APPROVE / REJECT WITH REMARKS) ─────────────────── */}
      <Modal
        visible={!!selectedRequest}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedRequest(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View
                style={[
                  styles.modalIconWrap,
                  { backgroundColor: decisionAction === 'approved' ? '#ECFDF5' : '#FEF2F2' },
                ]}
              >
                <Ionicons
                  name={decisionAction === 'approved' ? 'checkmark-circle' : 'close-circle'}
                  size={28}
                  color={decisionAction === 'approved' ? '#059669' : '#DC2626'}
                />
              </View>
              <Text style={styles.modalTitle}>
                {decisionAction === 'approved' ? 'Endorse Request (Stage 1)' : 'Reject Request'}
              </Text>
              <Text style={styles.modalSubtitle}>
                {selectedRequest?.title} for{' '}
                {selectedRequest?.user?.firstName || 'Employee'}
              </Text>
            </View>

            <View style={styles.modalBody}>
              <Text style={styles.inputLabel}>Manager Remarks (Optional):</Text>
              <TextInput
                style={styles.remarksInput}
                placeholder={
                  decisionAction === 'approved'
                    ? 'e.g. Work delegated, handover verified. Approved.'
                    : 'e.g. Critical release upcoming, kindly reschedule.'
                }
                placeholderTextColor="#94A3B8"
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
              />
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setSelectedRequest(null)}
                disabled={actionLoading}
              >
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[
                  styles.modalSubmitBtn,
                  { backgroundColor: decisionAction === 'approved' ? '#059669' : '#DC2626' },
                ]}
                onPress={handleConfirmDecision}
                disabled={actionLoading}
              >
                {actionLoading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSubmitText}>
                    {decisionAction === 'approved' ? 'Confirm Approval' : 'Confirm Rejection'}
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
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
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitleContainer: {
    flex: 1,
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
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderLeftWidth: 3.5,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#1E293B',
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  tabSelector: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 4,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 4,
  },
  tabButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 2,
  },
  tabButtonText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#64748B',
  },
  tabButtonTextActive: {
    color: '#4F46E5',
    fontWeight: '700',
  },
  tabBadge: {
    backgroundColor: '#EF4444',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  tabBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 12,
  },
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 40,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 44,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#1E293B',
    marginLeft: 8,
  },
  filterScroll: {
    marginBottom: 14,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 8,
  },
  chipActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  memberCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  memberTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    marginRight: 12,
  },
  avatarGradient: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  memberInfo: {
    flex: 1,
  },
  memberNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  memberName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  empIdBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  empIdText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  memberRole: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  badgeRow: {
    marginTop: 6,
    flexDirection: 'row',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 5,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgePresent: {
    backgroundColor: '#DCFCE7',
  },
  badgeLate: {
    backgroundColor: '#FEF3C7',
  },
  badgeLeave: {
    backgroundColor: '#DBEAFE',
  },
  badgeAbsent: {
    backgroundColor: '#F1F5F9',
  },
  contactActions: {
    flexDirection: 'row',
    gap: 6,
    marginLeft: 6,
  },
  contactBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberPendingBanner: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    flexDirection: 'row',
    alignItems: 'center',
  },
  memberPendingText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#D97706',
    marginLeft: 6,
    flex: 1,
  },
  memberPendingAction: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  requestCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  requestCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  requesterInfo: {
    flex: 1,
  },
  requesterName: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  requesterRole: {
    fontSize: 11.5,
    color: '#64748B',
  },
  reqTypeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  reqTypeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  requestTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#334155',
    marginTop: 4,
  },
  requestDetailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 5,
  },
  requestDetailText: {
    fontSize: 12.5,
    color: '#475569',
    fontWeight: '600',
  },
  requestDetailSub: {
    fontSize: 11.5,
    color: '#94A3B8',
  },
  reasonBubble: {
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    padding: 10,
    marginTop: 8,
    borderLeftWidth: 3,
    borderLeftColor: '#CBD5E1',
  },
  reasonText: {
    fontSize: 12,
    color: '#475569',
    fontStyle: 'italic',
  },
  stageIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 5,
  },
  stageText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#D97706',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    marginTop: 12,
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    gap: 6,
  },
  rejectBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
  approveBtn: {
    flex: 2,
    borderRadius: 10,
    overflow: 'hidden',
  },
  approveGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 40,
    gap: 6,
  },
  approveBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 10,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  modalIconWrap: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12.5,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 3,
  },
  modalBody: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  remarksInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: '#1E293B',
    minHeight: 70,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
  },
  modalCancelBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#475569',
  },
  modalSubmitBtn: {
    flex: 1.5,
    height: 42,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
