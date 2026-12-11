import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Pressable,
  Modal,
  TextInput,
  ActivityIndicator,
  Alert,
  Dimensions,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import dayjs from 'dayjs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, BORDER_RADIUS, SPACING } from '@/src/constants/theme';
import { Attendance } from '@/src/types';
import { MobileRegularization, regularizationService } from '@/src/services/regularization.service';

interface SwipeDayAttendanceCardProps {
  year: number;
  month: number; // 0-indexed (0..11)
  selectedDay: number;
  onSelectDay: (day: number) => void;
  attendanceByDate: Record<string, Attendance>;
  regularizationByDate: Record<string, MobileRegularization>;
  onRegularizeSuccess: () => void;
}

const STATUS_OPTIONS = [
  { id: 'present', label: 'Present' },
  { id: 'half_day', label: 'Half Day' },
  { id: 'wfh', label: 'WFH' },
  { id: 'late', label: 'Late' },
];

const WORK_MODES = [
  { id: 'office', label: 'Office' },
  { id: 'wfh', label: 'WFH' },
  { id: 'client_visit', label: 'Client Visit' },
  { id: 'on_duty', label: 'On Duty' },
];

function formatTime24(isoOrDate?: string): string {
  if (!isoOrDate) return '';
  const d = dayjs(isoOrDate);
  return d.isValid() ? d.format('HH:mm') : '';
}

function formatTime12(isoOrDate?: string): string {
  if (!isoOrDate) return '--:--';
  const d = dayjs(isoOrDate);
  return d.isValid() ? d.format('hh:mm A') : '--:--';
}

export default function SwipeDayAttendanceCard({
  year,
  month,
  selectedDay,
  onSelectDay,
  attendanceByDate,
  regularizationByDate,
  onRegularizeSuccess,
}: SwipeDayAttendanceCardProps) {
  const flatListRef = useRef<FlatList<number>>(null);
  const [cardWidth, setCardWidth] = useState<number>(Dimensions.get('window').width - 32);

  // Correction Modal State
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editDateStr, setEditDateStr] = useState('');
  const [editCurrentRecord, setEditCurrentRecord] = useState<Attendance | null>(null);
  const [requestedCheckIn, setRequestedCheckIn] = useState('09:30');
  const [requestedCheckOut, setRequestedCheckOut] = useState('18:30');
  const [requestedStatus, setRequestedStatus] = useState('present');
  const [workType, setWorkType] = useState('office');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const daysInMonth = useMemo(() => {
    return new Date(year, month + 1, 0).getDate();
  }, [year, month]);

  const daysList = useMemo(() => {
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  }, [daysInMonth]);

  const todayStr = dayjs().format('YYYY-MM-DD');

  // Keep horizontal carousel synced whenever selectedDay or month changes
  useEffect(() => {
    if (!flatListRef.current || daysList.length === 0) return;
    const clampedIndex = Math.max(0, Math.min(selectedDay - 1, daysList.length - 1));
    const timer = setTimeout(() => {
      try {
        flatListRef.current?.scrollToIndex({ index: clampedIndex, animated: true });
      } catch {
        // Ignore out-of-range scroll before layout
      }
    }, 40);
    return () => clearTimeout(timer);
  }, [selectedDay, year, month, daysList.length]);

  const handleMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (cardWidth <= 0) return;
    const offsetX = e.nativeEvent.contentOffset.x;
    const newIndex = Math.round(offsetX / cardWidth);
    const clampedDay = Math.max(1, Math.min(newIndex + 1, daysInMonth));
    if (clampedDay !== selectedDay) {
      onSelectDay(clampedDay);
    }
  };

  const openCorrectionModal = (dateStr: string, record: Attendance | null) => {
    setEditDateStr(dateStr);
    setEditCurrentRecord(record);
    setRequestedCheckIn(formatTime24(record?.checkIn) || '09:30');
    setRequestedCheckOut(formatTime24(record?.checkOut) || '18:30');

    const mappedStatus =
      record?.status === 'half_day' || record?.status === 'wfh' || record?.status === 'late'
        ? record.status
        : 'present';
    setRequestedStatus(mappedStatus);

    const mappedWork =
      record?.workMode === 'wfh' || record?.workMode === 'client_visit'
        ? record.workMode
        : 'office';
    setWorkType(mappedWork);
    setReason('');
    setEditModalVisible(true);
  };

  const handleSubmitUpdate = async () => {
    if (!reason.trim()) {
      Alert.alert('Reason Required', 'Please explain why this day attendance needs to be updated.');
      return;
    }

    const timeRegex = /^([01]?\d|2[0-3]):[0-5]\d$/;
    if (!timeRegex.test(requestedCheckIn.trim()) || !timeRegex.test(requestedCheckOut.trim())) {
      Alert.alert('Invalid Time Format', 'Please use 24-hour HH:MM format (e.g. 09:30 and 18:30).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await regularizationService.submit({
        date: editDateStr,
        requestedCheckIn: requestedCheckIn.trim(),
        requestedCheckOut: requestedCheckOut.trim(),
        requestedStatus,
        workType,
        reason: reason.trim(),
      });

      if (res?.success) {
        setEditModalVisible(false);
        Alert.alert(
          'Sent for Approval ✓',
          `Your attendance update for ${dayjs(editDateStr).format('DD MMM YYYY')} has been sent to your Reporting Manager (Step 1) and will then go to HR (Step 2).`
        );
        onRegularizeSuccess();
      } else {
        Alert.alert('Submission Failed', res?.message || 'Could not submit attendance update.');
      }
    } catch (err: any) {
      Alert.alert(
        'Error',
        err?.response?.data?.message || err?.message || 'Failed to submit regularization request.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusMeta = (dateStr: string, record: Attendance | null, isWeekend: boolean, isFuture: boolean) => {
    if (record) {
      switch (record.status) {
        case 'present':
          return { label: 'Present', bg: '#DCFCE7', color: '#15803D', icon: 'checkmark-circle' as const };
        case 'wfh':
        case 'work_from_home':
          return { label: 'WFH', bg: '#E0E7FF', color: '#4338CA', icon: 'home' as const };
        case 'late':
          return { label: 'Late', bg: '#FEF3C7', color: '#B45309', icon: 'time' as const };
        case 'half_day':
          return { label: 'Half Day', bg: '#FFEDD5', color: '#C2410C', icon: 'hourglass' as const };
        case 'on_leave':
          return { label: 'On Leave', bg: '#DBEAFE', color: '#1D4ED8', icon: 'airplane' as const };
        case 'absent':
          return { label: 'Absent', bg: '#FEE2E2', color: '#B91C1C', icon: 'close-circle' as const };
        default:
          return { label: String(record.status).toUpperCase(), bg: '#F1F5F9', color: '#475569', icon: 'ellipse' as const };
      }
    }
    if (isFuture) {
      return { label: 'Upcoming', bg: '#F1F5F9', color: '#64748B', icon: 'calendar-outline' as const };
    }
    if (isWeekend) {
      return { label: 'Weekend', bg: '#F1F5F9', color: '#64748B', icon: 'cafe-outline' as const };
    }
    return { label: 'Missing / Not Marked', bg: '#FEE2E2', color: '#B91C1C', icon: 'alert-circle' as const };
  };

  const renderDayCard = ({ item: day }: { item: number }) => {
    const dateObj = dayjs(new Date(year, month, day));
    const dateStr = dateObj.format('YYYY-MM-DD');
    const dayOfWeek = dateObj.day();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
    const isFuture = dateStr > todayStr;
    const isToday = dateStr === todayStr;

    const record = attendanceByDate[dateStr] || null;
    const reg = regularizationByDate[dateStr] || null;

    const statusMeta = getStatusMeta(dateStr, record, isWeekend, isFuture);
    const isMissingOrWrong =
      !isFuture &&
      !isWeekend &&
      (!record || !record.checkIn || !record.checkOut || record.status === 'absent' || record.status === 'half_day' || record.status === 'late');

    const isPendingApproval = reg && ['pending', 'pending_manager', 'pending_hr'].includes(reg.status);
    const canModify = !isFuture;

    return (
      <View style={[styles.cardSlide, { width: cardWidth }]}>
        <View style={styles.dayCard}>
          {/* Top Bar */}
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1 }}>
              <View style={styles.dateTitleRow}>
                <Text style={styles.cardDateTitle}>{dateObj.format('dddd, DD MMM YYYY')}</Text>
                {isToday && (
                  <View style={styles.todayTag}>
                    <Text style={styles.todayTagText}>TODAY</Text>
                  </View>
                )}
              </View>
              <View style={styles.subBadgeRow}>
                {record?.isRegularized && (
                  <View style={styles.regularizedPill}>
                    <Ionicons name="shield-checkmark" size={11} color="#047857" />
                    <Text style={styles.regularizedPillText}>Regularized</Text>
                  </View>
                )}
                {isMissingOrWrong && !isPendingApproval && (
                  <View style={styles.issuePill}>
                    <Ionicons name="warning-outline" size={11} color="#B45309" />
                    <Text style={styles.issuePillText}>
                      {!record ? 'No punch recorded' : !record.checkOut ? 'Missing Check-Out' : 'Verify / Correct'}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            <View style={[styles.statusBadge, { backgroundColor: statusMeta.bg }]}>
              <Ionicons name={statusMeta.icon} size={13} color={statusMeta.color} />
              <Text style={[styles.statusBadgeText, { color: statusMeta.color }]}>{statusMeta.label}</Text>
            </View>
          </View>

          {/* Attendance Punch Grid */}
          <View style={styles.punchGrid}>
            <View style={styles.punchCell}>
              <Text style={styles.punchLabel}>Check-In</Text>
              <Text style={styles.punchValue}>{formatTime12(record?.checkIn)}</Text>
            </View>
            <View style={styles.punchDivider} />
            <View style={styles.punchCell}>
              <Text style={styles.punchLabel}>Check-Out</Text>
              <Text style={styles.punchValue}>{formatTime12(record?.checkOut)}</Text>
            </View>
            <View style={styles.punchDivider} />
            <View style={styles.punchCell}>
              <Text style={styles.punchLabel}>Hours</Text>
              <Text style={styles.punchValue}>
                {record?.workHours ? `${Number(record.workHours).toFixed(1)}h` : '--'}
              </Text>
            </View>
            <View style={styles.punchDivider} />
            <View style={styles.punchCell}>
              <Text style={styles.punchLabel}>Mode</Text>
              <Text style={styles.punchValue}>
                {record?.workMode ? String(record.workMode).toUpperCase() : '--'}
              </Text>
            </View>
          </View>

          {/* 2-Tier Regularization Approval Status Tracker if present */}
          {reg && (
            <View style={styles.regTrackerBox}>
              <View style={styles.regTrackerHeader}>
                <Text style={styles.regTrackerTitle}>
                  Update Request: {reg.requestedStatus?.toUpperCase()} ({reg.requestedCheckIn || '09:30'} - {reg.requestedCheckOut || '18:30'})
                </Text>
                <Text
                  style={[
                    styles.regTrackerStatus,
                    {
                      color:
                        reg.status === 'approved'
                          ? '#047857'
                          : reg.status === 'rejected'
                          ? '#B91C1C'
                          : '#1D4ED8',
                    },
                  ]}
                >
                  {reg.status === 'pending_manager' || reg.status === 'pending'
                    ? 'Pending Manager'
                    : reg.status === 'pending_hr'
                    ? 'Pending HR'
                    : reg.status.toUpperCase()}
                </Text>
              </View>

              {/* 2-Step Visual Pipeline */}
              <View style={styles.pipelineRow}>
                <View style={styles.pipelineStep}>
                  <Ionicons
                    name={
                      reg.managerApproval?.status === 'approved'
                        ? 'checkmark-circle'
                        : reg.managerApproval?.status === 'rejected'
                        ? 'close-circle'
                        : 'time'
                    }
                    size={14}
                    color={
                      reg.managerApproval?.status === 'approved'
                        ? '#10B981'
                        : reg.managerApproval?.status === 'rejected'
                        ? '#EF4444'
                        : '#F59E0B'
                    }
                  />
                  <Text style={styles.pipelineText}>1. Manager</Text>
                </View>

                <View style={styles.pipelineLine} />

                <View style={styles.pipelineStep}>
                  <Ionicons
                    name={
                      reg.hrApproval?.status === 'approved'
                        ? 'checkmark-circle'
                        : reg.hrApproval?.status === 'rejected'
                        ? 'close-circle'
                        : 'time'
                    }
                    size={14}
                    color={
                      reg.hrApproval?.status === 'approved'
                        ? '#10B981'
                        : reg.hrApproval?.status === 'rejected'
                        ? '#EF4444'
                        : reg.status === 'pending_hr'
                        ? '#2563EB'
                        : '#94A3B8'
                    }
                  />
                  <Text style={styles.pipelineText}>2. HR Final</Text>
                </View>
              </View>

              {!!reg.reason && (
                <Text style={styles.regReasonText} numberOfLines={2}>
                  Reason: &ldquo;{reg.reason}&rdquo;
                </Text>
              )}
            </View>
          )}

          {/* Action CTA */}
          {canModify && (
            <Pressable
              disabled={Boolean(isPendingApproval)}
              onPress={() => openCorrectionModal(dateStr, record)}
              style={({ pressed }) => [
                styles.actionBtn,
                isPendingApproval
                  ? styles.actionBtnPending
                  : isMissingOrWrong
                  ? styles.actionBtnHighlight
                  : styles.actionBtnNormal,
                pressed && !isPendingApproval && { opacity: 0.85 },
              ]}
            >
              <Ionicons
                name={isPendingApproval ? 'hourglass-outline' : 'create-outline'}
                size={16}
                color={isPendingApproval ? '#475569' : '#FFFFFF'}
              />
              <Text
                style={[
                  styles.actionBtnText,
                  isPendingApproval && { color: '#475569' },
                ]}
              >
                {isPendingApproval
                  ? reg?.status === 'pending_hr'
                    ? 'Manager Approved • Awaiting HR'
                    : 'Awaiting Manager Approval'
                  : !record
                  ? 'Missing? Update & Send for Approval'
                  : 'Wrong? Change & Send for Approval'}
              </Text>
            </Pressable>
          )}
        </View>
      </View>
    );
  };

  return (
    <View
      style={styles.wrapper}
      onLayout={(e) => {
        const w = Math.floor(e.nativeEvent.layout.width);
        if (w > 0 && Math.abs(w - cardWidth) > 2) {
          setCardWidth(w);
        }
      }}
    >
      {/* Swipe Navigator Header */}
      <View style={styles.swipeHeader}>
        <View style={styles.swipeHintRow}>
          <Ionicons name="swap-horizontal" size={16} color={COLORS.primary} />
          <Text style={styles.swipeTitle}>
            Selected Day ({dayjs(new Date(year, month, selectedDay)).format('DD MMM')})
          </Text>
          <Text style={styles.swipeHintText}>Swipe left/right</Text>
        </View>

        <View style={styles.navBtns}>
          <Pressable
            onPress={() => selectedDay > 1 && onSelectDay(selectedDay - 1)}
            disabled={selectedDay <= 1}
            style={[styles.navBtn, selectedDay <= 1 && { opacity: 0.35 }]}
            hitSlop={8}
          >
            <Ionicons name="chevron-back" size={16} color={COLORS.textPrimary} />
          </Pressable>
          <Text style={styles.dayCounter}>
            {selectedDay}/{daysInMonth}
          </Text>
          <Pressable
            onPress={() => selectedDay < daysInMonth && onSelectDay(selectedDay + 1)}
            disabled={selectedDay >= daysInMonth}
            style={[styles.navBtn, selectedDay >= daysInMonth && { opacity: 0.35 }]}
            hitSlop={8}
          >
            <Ionicons name="chevron-forward" size={16} color={COLORS.textPrimary} />
          </Pressable>
        </View>
      </View>

      {/* Horizontal Swipeable Cards */}
      <FlatList
        ref={flatListRef}
        data={daysList}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(d) => `${year}-${month}-${d}`}
        renderItem={renderDayCard}
        snapToInterval={cardWidth}
        decelerationRate="fast"
        onMomentumScrollEnd={handleMomentumScrollEnd}
        getItemLayout={(_, index) => ({
          length: cardWidth,
          offset: cardWidth * index,
          index,
        })}
        initialNumToRender={5}
        maxToRenderPerBatch={7}
        windowSize={5}
      />

      {/* Change & Update Attendance Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setEditModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Update Attendance</Text>
                <Text style={styles.modalSub}>
                  {editDateStr ? dayjs(editDateStr).format('dddd, DD MMM YYYY') : ''}
                </Text>
              </View>
              <Pressable style={styles.modalCloseBtn} onPress={() => setEditModalVisible(false)}>
                <Ionicons name="close" size={20} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView style={styles.modalBody} keyboardShouldPersistTaps="handled">
              {/* Current Record Summary */}
              <View style={styles.currentBox}>
                <Text style={styles.currentBoxLabel}>Current Recorded Status:</Text>
                <Text style={styles.currentBoxValue}>
                  {editCurrentRecord
                    ? `${editCurrentRecord.status?.toUpperCase()} • In: ${formatTime12(
                        editCurrentRecord.checkIn
                      )} • Out: ${formatTime12(editCurrentRecord.checkOut)}`
                    : 'Missing / No attendance punch found for this day'}
                </Text>
              </View>

              {/* Time Inputs */}
              <View style={styles.timeRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Check-In Time (HH:MM) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="09:30"
                    placeholderTextColor="#94A3B8"
                    value={requestedCheckIn}
                    onChangeText={setRequestedCheckIn}
                  />
                </View>
                <View style={{ width: 12 }} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Check-Out Time (HH:MM) *</Text>
                  <TextInput
                    style={styles.input}
                    placeholder="18:30"
                    placeholderTextColor="#94A3B8"
                    value={requestedCheckOut}
                    onChangeText={setRequestedCheckOut}
                  />
                </View>
              </View>

              {/* Status Chips */}
              <Text style={styles.fieldLabel}>Updated Attendance Status</Text>
              <View style={styles.chipsWrap}>
                {STATUS_OPTIONS.map((opt) => {
                  const active = requestedStatus === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setRequestedStatus(opt.id)}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Work Mode Chips */}
              <Text style={styles.fieldLabel}>Work Mode</Text>
              <View style={styles.chipsWrap}>
                {WORK_MODES.map((opt) => {
                  const active = workType === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setWorkType(opt.id)}
                    >
                      <Text style={[styles.chipText, active && styles.chipTextActive]}>{opt.label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Reason */}
              <Text style={styles.fieldLabel}>Reason for Correction *</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="e.g. Forgot to punch out / Biometric offline / Client visit..."
                placeholderTextColor="#94A3B8"
                multiline
                numberOfLines={3}
                value={reason}
                onChangeText={setReason}
              />

              {/* 2-Tier Approval Flow Banner */}
              <View style={styles.approvalNotice}>
                <Ionicons name="git-network-outline" size={18} color="#1D4ED8" />
                <Text style={styles.approvalNoticeText}>
                  Approval Flow: Employee Request ➔ Reporting Manager (Step 1) ➔ HR Final Approval (Step 2). Your attendance updates automatically once HR approves.
                </Text>
              </View>

              <Pressable
                style={[styles.submitBtn, submitting && { opacity: 0.65 }]}
                onPress={handleSubmitUpdate}
                disabled={submitting}
              >
                {submitting ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.submitBtnText}>Submit Change for Approval</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: 18,
  },
  swipeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  swipeHintRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  swipeTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  swipeHintText: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  navBtns: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  navBtn: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCounter: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    minWidth: 36,
    textAlign: 'center',
  },
  cardSlide: {
    paddingRight: 2,
  },
  dayCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 8,
  },
  dateTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  cardDateTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  todayTag: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  todayTagText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#1D4ED8',
  },
  subBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  regularizedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  regularizedPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#047857',
  },
  issuePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 8,
  },
  issuePillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#B45309',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 10,
  },
  statusBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  punchGrid: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 8,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  punchCell: {
    flex: 1,
    alignItems: 'center',
  },
  punchDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  punchLabel: {
    fontSize: 10,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  punchValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  regTrackerBox: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  regTrackerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  regTrackerTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    flex: 1,
  },
  regTrackerStatus: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  pipelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  pipelineStep: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  pipelineText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  pipelineLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#CBD5E1',
  },
  regReasonText: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontStyle: 'italic',
    marginTop: 6,
  },
  actionBtn: {
    marginTop: 12,
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionBtnNormal: {
    backgroundColor: COLORS.primary,
  },
  actionBtnHighlight: {
    backgroundColor: '#D97706',
  },
  actionBtnPending: {
    backgroundColor: '#E2E8F0',
  },
  actionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '88%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: 18,
  },
  currentBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 8,
  },
  currentBoxLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  currentBoxValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 3,
  },
  timeRow: {
    flexDirection: 'row',
    marginTop: 6,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginTop: 12,
    marginBottom: 6,
  },
  input: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.textPrimary,
    backgroundColor: '#F8FAFC',
  },
  textArea: {
    minHeight: 74,
    textAlignVertical: 'top',
  },
  chipsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  approvalNotice: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 12,
    padding: 12,
    marginTop: 14,
    alignItems: 'flex-start',
  },
  approvalNoticeText: {
    flex: 1,
    fontSize: 11.5,
    color: '#1E40AF',
    lineHeight: 16,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 18,
    marginBottom: 30,
  },
  submitBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
