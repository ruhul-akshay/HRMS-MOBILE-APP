import React, { useState, useCallback, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  ActivityIndicator,
  Text,
  Pressable,
  Alert,
  Modal,
  TextInput,
  RefreshControl,
  ScrollView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import dayjs from 'dayjs';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import SearchBar from '@/src/components/ui/SearchBar';
import AttendanceListItem from '@/src/components/attendance/AttendanceListItem';
import AttendanceSummaryCard from '@/src/features/attendance/AttendanceSummaryCard';
import FilterChipBar from '@/src/components/common/FilterChip';
import StatusBadge from '@/src/components/common/StatusBadge';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import ErrorState from '@/src/components/ui/ErrorState';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { useAuth } from '@/src/contexts/AuthContext';
import { regularizationService, MobileRegularization } from '@/src/services/regularization.service';

function AdminAttendanceContent() {
  const router = useRouter();
  const { user } = useAuth();
  const isHR = user?.role === 'hr';
  const rulesRoute = isHR ? '/(hr)/attendance-rules' : '/(admin)/attendance-rules';

  const [activeMode, setActiveMode] = useState<'logs' | 'regularizations'>('logs');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Regularization Approval State
  const [regList, setRegList] = useState<MobileRegularization[]>([]);
  const [regLoading, setRegLoading] = useState(false);
  const [regFilter, setRegFilter] = useState<'pending_hr' | 'all' | 'pending_manager' | 'approved' | 'rejected'>('pending_hr');
  const [decisionTarget, setDecisionTarget] = useState<{ item: MobileRegularization; action: 'approved' | 'rejected' } | null>(null);
  const [decisionRemarks, setDecisionRemarks] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  const { data, loading, error, refetch } = useFetch(async () => {
    const res: any = await api.get(ENDPOINTS.ATTENDANCE.ALL);
    const list = res?.data?.attendance || res?.data?.data || (Array.isArray(res?.data) ? res.data : []);
    return Array.isArray(list) ? list : [];
  });

  const fetchRegularizations = useCallback(async () => {
    try {
      setRegLoading(true);
      const res = await regularizationService.getAllRegularizations({ limit: 50 });
      if (res?.data?.regularizations) {
        setRegList(res.data.regularizations);
      }
    } catch (_) {
    } finally {
      setRegLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRegularizations();
  }, [fetchRegularizations]);

  const { refreshing, onRefresh } = useRefresh(async () => {
    await Promise.all([refetch(), fetchRegularizations()]);
  });

  const attendanceRecords = data || [];

  const filteredRecords = attendanceRecords.filter((item) => {
    const fullName = `${item?.user?.firstName || ''} ${item?.user?.lastName || ''}`.toLowerCase();
    const matchesSearch = fullName.includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'All' || item?.status === statusFilter.toLowerCase();
    return matchesSearch && matchesStatus;
  });

  const pendingHRCount = regList.filter((r) => r.status === 'pending_hr').length;
  const pendingManagerCount = regList.filter((r) => r.status === 'pending_manager' || r.status === 'pending').length;

  const filteredRegs = regList.filter((r) => {
    const fullName = `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.toLowerCase();
    const matchesSearch = !searchQuery.trim() || fullName.includes(searchQuery.toLowerCase());
    if (!matchesSearch) return false;
    if (regFilter === 'all') return true;
    if (regFilter === 'pending_manager') return r.status === 'pending_manager' || r.status === 'pending';
    return r.status === regFilter;
  });

  const handleConfirmRegDecision = async () => {
    if (!decisionTarget) return;
    setSubmittingDecision(true);
    try {
      const res = await regularizationService.updateStatus(decisionTarget.item._id, {
        status: decisionTarget.action,
        adminRemarks: decisionRemarks.trim() || undefined,
      });
      if (res?.success) {
        Alert.alert(
          decisionTarget.action === 'approved' ? 'Approved ✓' : 'Rejected',
          res.message || 'Regularization updated.'
        );
        setDecisionTarget(null);
        setDecisionRemarks('');
        await Promise.all([fetchRegularizations(), refetch()]);
      } else {
        Alert.alert('Error', res?.message || 'Action failed');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || err?.message || 'Could not update request');
    } finally {
      setSubmittingDecision(false);
    }
  };

  const presentCount = attendanceRecords.filter((r) => r?.status === 'present').length;
  const wfhCount = attendanceRecords.filter((r) => r?.status === 'wfh' || r?.status === 'work_from_home' || r?.workMode === 'wfh').length;
  const lateCount = attendanceRecords.filter((r) => r?.status === 'late').length;
  const absentCount = attendanceRecords.filter((r) => r?.status === 'absent').length;

  const filterOptions = [
    { key: 'All', label: 'All' },
    { key: 'Present', label: 'Present' },
    { key: 'WFH', label: 'WFH' },
    { key: 'Late', label: 'Late' },
    { key: 'Absent', label: 'Absent' },
  ];

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <ScreenWrapper padded={false} backgroundColor={COLORS.background}>
      <Header
        title="Daily Attendance"
        subtitle={new Date().toDateString()}
        rightAction={{
          icon: 'options-outline',
          onPress: () => router.push(rulesRoute as any),
        }}
      />

      {/* Attendance Rules Configuration Bar */}
      <Pressable
        style={styles.rulesBar}
        onPress={() => router.push(rulesRoute as any)}
      >
        <View style={styles.rulesBarLeft}>
          <View style={styles.rulesIconBadge}>
            <Ionicons name="settings" size={16} color="#0284C7" />
          </View>
          <View>
            <Text style={styles.rulesBarTitle}>Configure Attendance Rules</Text>
            <Text style={styles.rulesBarSub}>Live image, GPS location, geofence radius & timer counter</Text>
          </View>
        </View>
        <View style={styles.rulesPill}>
          <Text style={styles.rulesPillText}>Settings</Text>
          <Ionicons name="chevron-forward" size={12} color="#0284C7" />
        </View>
      </Pressable>

      {/* Mode Switcher: Daily Logs vs Regularization Approvals */}
      <View style={styles.modeSwitcher}>
        <Pressable
          style={[styles.modeBtn, activeMode === 'logs' && styles.modeBtnActive]}
          onPress={() => setActiveMode('logs')}
        >
          <Text style={[styles.modeBtnText, activeMode === 'logs' && styles.modeBtnTextActive]}>
            Daily Logs
          </Text>
        </Pressable>
        <Pressable
          style={[styles.modeBtn, activeMode === 'regularizations' && styles.modeBtnActive]}
          onPress={() => setActiveMode('regularizations')}
        >
          <Text style={[styles.modeBtnText, activeMode === 'regularizations' && styles.modeBtnTextActive]}>
            Regularizations ({pendingHRCount})
          </Text>
          {pendingHRCount > 0 && <View style={styles.modeDot} />}
        </Pressable>
      </View>

      {activeMode === 'logs' ? (
        <>
          <AttendanceSummaryCard
            present={presentCount}
            wfh={wfhCount}
            late={lateCount}
            absent={absentCount}
          />

          <View style={styles.searchContainer}>
            <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search employee attendance..." />
          </View>

          <FilterChipBar options={filterOptions} selected={statusFilter} onSelect={setStatusFilter} />

          {loading && !refreshing ? (
            <View style={{ padding: 20, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : (
            <FlatList
              data={filteredRecords}
              keyExtractor={(item, index) => item?._id || item?.id || index.toString()}
              refreshing={refreshing}
              onRefresh={onRefresh}
              renderItem={({ item }) => (
                <View style={styles.recordContainer}>
                  <View style={styles.employeeHeaderRow}>
                    <Text style={styles.employeeName}>{item?.user?.firstName} {item?.user?.lastName}</Text>
                    {(item?.status === 'wfh' || item?.workMode === 'wfh') ? (
                      <StatusBadge status="wfh" customLabel="🏠 WFH" />
                    ) : (
                      <StatusBadge status={item?.status || 'present'} />
                    )}
                  </View>
                  <AttendanceListItem attendance={item} />
                </View>
              )}
              contentContainerStyle={styles.list}
            />
          )}
        </>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.regListContent}
          refreshControl={<RefreshControl refreshing={refreshing || regLoading} onRefresh={onRefresh} />}
        >
          <View style={styles.searchContainer}>
            <SearchBar value={searchQuery} onChangeText={setSearchQuery} placeholder="Search employee regularization..." />
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
            {[
              { id: 'pending_hr', label: `Awaiting HR (${pendingHRCount})` },
              { id: 'pending_manager', label: `At Manager (${pendingManagerCount})` },
              { id: 'approved', label: 'Approved' },
              { id: 'rejected', label: 'Rejected' },
              { id: 'all', label: 'All' },
            ].map((tab) => {
              const active = regFilter === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setRegFilter(tab.id as any)}
                  style={[styles.regFilterChip, active && styles.regFilterChipActive]}
                >
                  <Text style={[styles.regFilterChipText, active && styles.regFilterChipTextActive]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {regLoading && regList.length === 0 ? (
            <ActivityIndicator size="small" color={COLORS.primary} style={{ marginTop: 24 }} />
          ) : filteredRegs.length === 0 ? (
            <View style={styles.regEmpty}>
              <Ionicons name="checkmark-done-circle-outline" size={44} color="#94A3B8" />
              <Text style={styles.regEmptyText}>No regularization requests in this stage.</Text>
            </View>
          ) : (
            filteredRegs.map((reg) => {
              const empName = `${reg.user?.firstName || ''} ${reg.user?.lastName || ''}`.trim() || 'Employee';
              const isStage2 = reg.status === 'pending_hr';
              const isStage1 = reg.status === 'pending_manager' || reg.status === 'pending';
              const canAct = isStage2 || (!isHR && isStage1);

              return (
                <View key={reg._id} style={styles.regCard}>
                  <View style={styles.regCardTop}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.regEmpName}>
                        {empName} {reg.user?.employeeId ? `(${reg.user.employeeId})` : ''}
                      </Text>
                      <Text style={styles.regDateText}>
                        {dayjs(reg.date).format('ddd, DD MMM YYYY')} • {reg.workType?.toUpperCase()}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.regStageBadge,
                        {
                          backgroundColor:
                            reg.status === 'approved'
                              ? '#DCFCE7'
                              : reg.status === 'rejected'
                              ? '#FEE2E2'
                              : reg.status === 'pending_hr'
                              ? '#DBEAFE'
                              : '#FEF3C7',
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.regStageBadgeText,
                          {
                            color:
                              reg.status === 'approved'
                                ? '#15803D'
                                : reg.status === 'rejected'
                                ? '#B91C1C'
                                : reg.status === 'pending_hr'
                                ? '#1D4ED8'
                                : '#B45309',
                          },
                        ]}
                      >
                        {reg.status === 'pending_hr'
                          ? 'STAGE 2: HR'
                          : isStage1
                          ? 'STAGE 1: MGR'
                          : reg.status.toUpperCase()}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.regDiffBox}>
                    <Text style={styles.regDiffText}>
                      Original: {(reg.originalStatus || 'missing').toUpperCase()} ({reg.originalCheckIn || '--'} - {reg.originalCheckOut || '--'})
                    </Text>
                    <Text style={[styles.regDiffText, { color: '#1D4ED8', fontWeight: '700', marginTop: 2 }]}>
                      Requested: {reg.requestedStatus?.toUpperCase()} ({reg.requestedCheckIn || '09:30'} - {reg.requestedCheckOut || '18:30'})
                    </Text>
                  </View>

                  <Text style={styles.regReason}>&ldquo;{reg.reason}&rdquo;</Text>

                  {reg.managerApproval?.status === 'approved' && (
                    <Text style={styles.mgrNote}>
                      ✓ Manager ({reg.managerApproval.approvedByName || 'Manager'}): {reg.managerApproval.remarks || 'Approved'}
                    </Text>
                  )}

                  {canAct && (
                    <View style={styles.regActionsRow}>
                      <Pressable
                        style={styles.regRejectBtn}
                        onPress={() => {
                          setDecisionTarget({ item: reg, action: 'rejected' });
                          setDecisionRemarks('');
                        }}
                      >
                        <Text style={styles.regRejectText}>Reject</Text>
                      </Pressable>
                      <Pressable
                        style={styles.regApproveBtn}
                        onPress={() => {
                          setDecisionTarget({ item: reg, action: 'approved' });
                          setDecisionRemarks('');
                        }}
                      >
                        <Text style={styles.regApproveText}>
                          {isStage2 ? 'Approve & Update Attendance' : 'Approve (Stage 1)'}
                        </Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              );
            })
          )}
        </ScrollView>
      )}

      {/* Decision Remarks Modal */}
      <Modal
        visible={Boolean(decisionTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => setDecisionTarget(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {decisionTarget?.action === 'approved' ? 'Approve Regularization' : 'Reject Regularization'}
            </Text>
            <Text style={styles.modalSub}>
              {decisionTarget?.item?.user?.firstName || 'Employee'} •{' '}
              {decisionTarget?.item?.date ? dayjs(decisionTarget.item.date).format('DD MMM YYYY') : ''}
            </Text>
            <TextInput
              style={styles.remarksInput}
              placeholder="Remarks (optional)..."
              placeholderTextColor="#94A3B8"
              value={decisionRemarks}
              onChangeText={setDecisionRemarks}
              multiline
            />
            <View style={styles.modalBtnRow}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setDecisionTarget(null)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={[
                  styles.modalConfirmBtn,
                  { backgroundColor: decisionTarget?.action === 'approved' ? '#059669' : '#DC2626' },
                ]}
                onPress={handleConfirmRegDecision}
                disabled={submittingDecision}
              >
                {submittingDecision ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalConfirmText}>Confirm</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenWrapper>
  );
}

export default function AdminAttendanceScreen() {
  return (
    <ErrorBoundary>
      <AdminAttendanceContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.background,
  },
  list: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  recordContainer: {
    marginBottom: SPACING.md,
  },
  employeeHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.xs,
  },
  employeeName: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  rulesBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.sm,
    marginBottom: SPACING.xs,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  rulesBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  rulesIconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  rulesBarTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  rulesBarSub: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  rulesPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0F9FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 2,
  },
  rulesPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  modeSwitcher: {
    flexDirection: 'row',
    marginHorizontal: SPACING.md,
    marginTop: SPACING.xs,
    marginBottom: SPACING.xs,
    backgroundColor: '#E2E8F0',
    borderRadius: 12,
    padding: 3,
  },
  modeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 9,
    gap: 6,
  },
  modeBtnActive: {
    backgroundColor: '#FFFFFF',
  },
  modeBtnText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#475569',
  },
  modeBtnTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  modeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  regListContent: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl * 2,
  },
  regFilterChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginRight: 8,
  },
  regFilterChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  regFilterChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  regFilterChipTextActive: {
    color: '#FFFFFF',
  },
  regEmpty: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    gap: 8,
  },
  regEmptyText: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  regCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 14,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  regCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  regEmpName: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  regDateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  regStageBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  regStageBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  regDiffBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  regDiffText: {
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  regReason: {
    fontSize: 12,
    color: COLORS.textPrimary,
    fontStyle: 'italic',
    marginTop: 8,
  },
  mgrNote: {
    fontSize: 11.5,
    color: '#047857',
    marginTop: 6,
    fontWeight: '600',
  },
  regActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  regRejectBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
  },
  regRejectText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  regApproveBtn: {
    flex: 2,
    paddingVertical: 9,
    borderRadius: 10,
    backgroundColor: '#059669',
    alignItems: 'center',
  },
  regApproveText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 18,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    marginBottom: 12,
  },
  remarksInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 10,
    minHeight: 72,
    textAlignVertical: 'top',
    fontSize: 13,
    color: COLORS.textPrimary,
    backgroundColor: '#F8FAFC',
  },
  modalBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  modalConfirmBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  modalConfirmText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
