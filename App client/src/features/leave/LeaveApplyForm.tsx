import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  Switch,
  Pressable,
  ActivityIndicator,
  Modal,
  ScrollView,
  Image,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import LeaveCalendarModal from './LeaveCalendarModal';
import { compressImage, getAttachmentPickerOptions, formatBytes } from '@/src/utils/imageCompressor';

export interface LeaveTypeOption {
  key: string;
  label: string;
  remaining: number;
  icon?: string;
  color?: string;
  bgColor?: string;
  description?: string;
  isPaid?: boolean;
}

export interface LocalAttachment {
  name: string;
  url: string; // Base64 or local URI
  fileType: string;
  size?: number;
}

export interface LeaveApplyFormProps {
  onSubmit: (data: {
    leaveType: string;
    startDate: string;
    endDate: string;
    reason: string;
    isHalfDay?: boolean;
    halfDayType?: string;
    workHandover?: string;
    contactDuringLeave?: string;
    totalDays?: number;
    attachments?: LocalAttachment[];
  }) => Promise<void>;
  loading?: boolean;
  availableTypes?: LeaveTypeOption[];
  initialType?: string;
}

export default function LeaveApplyForm({
  onSubmit,
  loading = false,
  availableTypes = [],
  initialType,
}: LeaveApplyFormProps) {
  const [leaveType, setLeaveType] = useState(initialType || availableTypes[0]?.key || 'casual');
  const [dropdownVisible, setDropdownVisible] = useState(false);
  const [typeSearch, setTypeSearch] = useState('');

  // Dates & Calendar Modal
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [calendarVisible, setCalendarVisible] = useState(false);

  // Form options
  const [reason, setReason] = useState('');
  const [isHalfDay, setIsHalfDay] = useState(false);
  const [halfDayType, setHalfDayType] = useState<'first_half' | 'second_half'>('first_half');
  const [workHandover, setWorkHandover] = useState('');
  const [contactDuringLeave, setContactDuringLeave] = useState('');

  // Files & Images Attachments
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [attaching, setAttaching] = useState(false);

  React.useEffect(() => {
    if (initialType) {
      const norm = initialType.toLowerCase();
      const match = availableTypes.find(
        (t) =>
          t.key.toLowerCase() === norm ||
          t.label.toLowerCase().includes(norm) ||
          norm.includes(t.key.toLowerCase())
      );
      if (match) {
        setLeaveType(match.key);
      } else {
        setLeaveType(initialType);
      }
    }
  }, [initialType, availableTypes]);

  // Keep leaveType updated if availableTypes changes
  React.useEffect(() => {
    if (availableTypes.length > 0 && !availableTypes.some((t) => t.key === leaveType)) {
      setLeaveType(availableTypes[0].key);
    }
  }, [availableTypes]);

  const selectedType = availableTypes.find((t) => t.key === leaveType) || availableTypes[0];

  const filteredTypes = availableTypes.filter((t) =>
    t.label.toLowerCase().includes(typeSearch.toLowerCase()) ||
    t.key.toLowerCase().includes(typeSearch.toLowerCase()) ||
    (t.description && t.description.toLowerCase().includes(typeSearch.toLowerCase()))
  );

  // Calculate day count (excluding weekends for realistic HRMS calculation)
  const calculatedDays = React.useMemo(() => {
    if (!startDate) return 0;
    if (isHalfDay) return 0.5;
    const effectiveEnd = endDate || startDate;
    const s = new Date(startDate);
    const e = new Date(effectiveEnd);
    if (isNaN(s.getTime()) || isNaN(e.getTime())) return 1;

    let workDays = 0;
    const cur = new Date(s);
    while (cur <= e) {
      const day = cur.getDay();
      if (day !== 0 && day !== 6) { // Skip Saturday and Sunday
        workDays++;
      }
      cur.setDate(cur.getDate() + 1);
    }
    return Math.max(1, workDays);
  }, [startDate, endDate, isHalfDay]);

  const isOverQuota = selectedType && selectedType.remaining !== undefined && calculatedDays > selectedType.remaining;

  const applyDatePreset = (preset: 'today' | 'tomorrow' | 'next2' | 'next3') => {
    const now = new Date();
    const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
    const toYMD = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

    if (preset === 'today') {
      const s = toYMD(now);
      setStartDate(s);
      setEndDate(s);
    } else if (preset === 'tomorrow') {
      const tom = new Date(now);
      tom.setDate(tom.getDate() + 1);
      const s = toYMD(tom);
      setStartDate(s);
      setEndDate(s);
    } else if (preset === 'next2') {
      const s = toYMD(now);
      const e = new Date(now);
      let added = 0;
      while (added < 1) {
        e.setDate(e.getDate() + 1);
        if (e.getDay() !== 0 && e.getDay() !== 6) added++;
      }
      setStartDate(s);
      setEndDate(toYMD(e));
    } else if (preset === 'next3') {
      const s = toYMD(now);
      const e = new Date(now);
      let added = 0;
      while (added < 2) {
        e.setDate(e.getDate() + 1);
        if (e.getDay() !== 0 && e.getDay() !== 6) added++;
      }
      setStartDate(s);
      setEndDate(toYMD(e));
    }
  };

  const formatDateDisplay = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = dateStr.split('-').map(Number);
    if (parts.length === 3 && !isNaN(parts[0])) {
      const d = new Date(parts[0], parts[1] - 1, parts[2]);
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-US', {
          weekday: 'short',
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
    }
    return dateStr;
  };

  // Image & File picker handlers
  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Access to photo gallery is needed to attach files.');
        return;
      }

      const options = getAttachmentPickerOptions();
      const result = await ImagePicker.launchImageLibraryAsync({
        ...options,
        allowsMultipleSelection: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setAttaching(true);
        const newItems: LocalAttachment[] = [];

        for (const asset of result.assets) {
          const dataUri = asset.base64
            ? `data:image/jpeg;base64,${asset.base64}`
            : asset.uri;

          const compressed = await compressImage(dataUri, 'attachment');
          const fileName = asset.fileName || `leave_proof_${Date.now()}_${newItems.length + 1}.jpg`;

          newItems.push({
            name: fileName,
            url: compressed.uri,
            fileType: 'image/jpeg',
            size: compressed.sizeBytes,
          });
        }

        setAttachments((prev) => [...prev, ...newItems]);
      }
    } catch (err) {
      console.warn('[LeaveApplyForm] Gallery picker error:', err);
      Alert.alert('Error', 'Could not open photo gallery.');
    } finally {
      setAttaching(false);
    }
  };

  const handleCapturePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera access is needed to capture photos of documents/slips.');
        return;
      }

      const options = getAttachmentPickerOptions();
      const result = await ImagePicker.launchCameraAsync(options);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setAttaching(true);
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        const compressed = await compressImage(dataUri, 'attachment');
        const fileName = `camera_doc_${Date.now()}.jpg`;

        const newAttachment: LocalAttachment = {
          name: fileName,
          url: compressed.uri,
          fileType: 'image/jpeg',
          size: compressed.sizeBytes,
        };

        setAttachments((prev) => [...prev, newAttachment]);
      }
    } catch (err) {
      console.warn('[LeaveApplyForm] Camera error:', err);
      Alert.alert('Error', 'Could not open camera.');
    } finally {
      setAttaching(false);
    }
  };

  const handleRemoveAttachment = (idx: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = () => {
    if (!startDate) {
      Alert.alert('Validation Error', 'Please select leave dates on the calendar.');
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Validation Error', 'Please enter a reason for your leave.');
      return;
    }

    onSubmit({
      leaveType,
      startDate,
      endDate: endDate || startDate,
      reason: reason.trim(),
      isHalfDay,
      halfDayType: isHalfDay ? halfDayType : undefined,
      workHandover: workHandover.trim(),
      contactDuringLeave: contactDuringLeave.trim(),
      totalDays: calculatedDays,
      attachments,
    });
  };

  return (
    <View style={styles.container}>
      {/* ─── 1. Leave Type Dropdown ─── */}
      <View style={styles.fieldHeader}>
        <Text style={styles.label}>Leave Category</Text>
        <View style={styles.presetBadge}>
          <Ionicons name="sparkles" size={11} color="#4338CA" />
          <Text style={styles.presetBadgeText}>Admin Preset</Text>
        </View>
      </View>

      <Pressable
        style={({ pressed }) => [
          styles.dropdownTrigger,
          dropdownVisible && styles.dropdownTriggerActive,
          pressed && { opacity: 0.85 },
        ]}
        onPress={() => {
          setTypeSearch('');
          setDropdownVisible(true);
        }}
      >
        <View style={styles.dropdownLeft}>
          <View style={[styles.typeIconBox, { backgroundColor: selectedType?.bgColor || '#EEF2FF' }]}>
            <Ionicons
              name={(selectedType?.icon as any) || 'calendar-outline'}
              size={18}
              color={selectedType?.color || COLORS.primary}
            />
          </View>
          <View style={styles.dropdownTextWrap}>
            <Text style={styles.dropdownSelectedText}>
              {selectedType?.label || 'Select Leave Type'}
            </Text>
            <Text style={styles.dropdownSubtext}>
              {selectedType?.remaining ?? 0} days available in quota
              {selectedType?.isPaid === false ? ' • Unpaid' : ' • Paid'}
            </Text>
          </View>
        </View>
        <Ionicons
          name="chevron-down"
          size={20}
          color={COLORS.textSecondary}
          style={styles.chevronIcon}
        />
      </Pressable>

      {/* ─── Dropdown Selection Modal ─── */}
      <Modal
        visible={dropdownVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDropdownVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Select Leave Category</Text>
                <Text style={styles.modalSubtitle}>Managed dynamically by Company Administrator</Text>
              </View>
              <Pressable
                onPress={() => setDropdownVisible(false)}
                hitSlop={10}
                style={styles.closeBtn}
              >
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            {/* Category Search Input */}
            <View style={styles.searchBox}>
              <Ionicons name="search" size={16} color={COLORS.textSecondary} />
              <TextInput
                style={styles.searchInput}
                placeholder="Search leave category..."
                placeholderTextColor={COLORS.textTertiary}
                value={typeSearch}
                onChangeText={setTypeSearch}
              />
              {typeSearch ? (
                <Pressable onPress={() => setTypeSearch('')}>
                  <Ionicons name="close-circle" size={16} color={COLORS.textSecondary} />
                </Pressable>
              ) : null}
            </View>

            <ScrollView style={styles.optionsList} showsVerticalScrollIndicator={false}>
              {filteredTypes.map((type) => {
                const isSelected = leaveType === type.key;
                return (
                  <Pressable
                    key={type.key}
                    style={[styles.optionRow, isSelected && styles.optionRowActive]}
                    onPress={() => {
                      setLeaveType(type.key);
                      setDropdownVisible(false);
                    }}
                  >
                    <View style={[styles.optionIconBox, { backgroundColor: type.bgColor || '#EEF2FF' }]}>
                      <Ionicons
                        name={(type.icon as any) || 'calendar-outline'}
                        size={18}
                        color={type.color || COLORS.primary}
                      />
                    </View>

                    <View style={styles.optionDetails}>
                      <Text style={[styles.optionLabel, isSelected && styles.optionLabelActive]}>
                        {type.label}
                      </Text>
                      <Text style={styles.optionBalance}>
                        Available: {type.remaining} days {type.isPaid === false ? '(Unpaid)' : '(Paid)'}
                      </Text>
                      {type.description ? (
                        <Text style={styles.optionDesc} numberOfLines={1}>
                          {type.description}
                        </Text>
                      ) : null}
                    </View>

                    {isSelected ? (
                      <Ionicons name="checkmark-circle" size={22} color={COLORS.primary} />
                    ) : (
                      <Ionicons name="ellipse-outline" size={20} color={COLORS.border} />
                    )}
                  </Pressable>
                );
              })}

              {filteredTypes.length === 0 && (
                <View style={{ padding: 24, alignItems: 'center' }}>
                  <Text style={{ fontSize: 13, color: COLORS.textSecondary }}>
                    No leave categories match "{typeSearch}"
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ─── 2. Interactive Calendar Date Picker ─── */}
      <View style={[styles.fieldHeader, { marginTop: SPACING.md }]}>
        <Text style={styles.label}>Leave Dates & Duration</Text>
        {calculatedDays > 0 ? (
          <View style={styles.durationBadge}>
            <Ionicons name="time-outline" size={12} color="#4338CA" />
            <Text style={styles.durationBadgeText}>
              {calculatedDays} {calculatedDays === 1 ? 'Day' : 'Days'} Total
            </Text>
          </View>
        ) : null}
      </View>

      {/* Quick Date Presets */}
      <View style={styles.presetsRow}>
        <Pressable
          style={({ pressed }) => [styles.presetChip, pressed && { opacity: 0.7 }]}
          onPress={() => applyDatePreset('today')}
        >
          <Text style={styles.presetChipText}>Today (1d)</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.presetChip, pressed && { opacity: 0.7 }]}
          onPress={() => applyDatePreset('tomorrow')}
        >
          <Text style={styles.presetChipText}>Tomorrow (1d)</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.presetChip, pressed && { opacity: 0.7 }]}
          onPress={() => applyDatePreset('next2')}
        >
          <Text style={styles.presetChipText}>Next 2 Days</Text>
        </Pressable>
        <Pressable
          style={({ pressed }) => [styles.presetChip, pressed && { opacity: 0.7 }]}
          onPress={() => applyDatePreset('next3')}
        >
          <Text style={styles.presetChipText}>Next 3 Days</Text>
        </Pressable>
      </View>

      <Pressable
        style={styles.calendarTriggerCard}
        onPress={() => setCalendarVisible(true)}
      >
        <View style={styles.calendarTriggerLeft}>
          <View style={styles.calendarIconCircle}>
            <Ionicons name="calendar" size={22} color="#4338CA" />
          </View>
          <View style={{ flex: 1 }}>
            {startDate ? (
              <>
                <Text style={styles.calendarSelectedRange}>
                  {formatDateDisplay(startDate)}
                  {endDate && endDate !== startDate ? `  ➔  ${formatDateDisplay(endDate)}` : ''}
                </Text>
                <Text style={styles.calendarSubtitle}>
                  {calculatedDays} working day(s) selected • Tap to adjust calendar
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.calendarPlaceholder}>Tap to open calendar & pick dates</Text>
                <Text style={styles.calendarSubtitle}>Visual day-by-day date range selector</Text>
              </>
            )}
          </View>
        </View>
        <View style={styles.calendarActionBtn}>
          <Ionicons name="chevron-forward" size={18} color="#4338CA" />
        </View>
      </Pressable>

      {/* Calendar Picker Modal */}
      <LeaveCalendarModal
        visible={calendarVisible}
        onClose={() => setCalendarVisible(false)}
        startDate={startDate}
        endDate={endDate}
        onSelectDates={(s, e) => {
          setStartDate(s);
          setEndDate(e);
        }}
      />

      {/* ─── 3. Half Day Switch & Session Selector ─── */}
      <View style={styles.switchRow}>
        <View style={{ flex: 1, paddingRight: 12 }}>
          <Text style={styles.switchLabel}>Half Day Leave</Text>
          <Text style={styles.switchSubtext}>Applies 0.5 days deduction for a half-day shift</Text>
        </View>
        <Switch
          value={isHalfDay}
          onValueChange={setIsHalfDay}
          trackColor={{ false: COLORS.border, true: COLORS.primary }}
        />
      </View>

      {isHalfDay && (
        <View style={styles.halfDayTypeRow}>
          <Pressable
            style={[
              styles.halfDayTypeBtn,
              halfDayType === 'first_half' && styles.halfDayTypeBtnActive,
            ]}
            onPress={() => setHalfDayType('first_half')}
          >
            <Ionicons
              name="sunny"
              size={15}
              color={halfDayType === 'first_half' ? '#4338CA' : '#64748B'}
            />
            <Text
              style={[
                styles.halfDayTypeBtnText,
                halfDayType === 'first_half' && styles.halfDayTypeBtnTextActive,
              ]}
            >
              First Half (Morning)
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.halfDayTypeBtn,
              halfDayType === 'second_half' && styles.halfDayTypeBtnActive,
            ]}
            onPress={() => setHalfDayType('second_half')}
          >
            <Ionicons
              name="moon"
              size={15}
              color={halfDayType === 'second_half' ? '#4338CA' : '#64748B'}
            />
            <Text
              style={[
                styles.halfDayTypeBtnText,
                halfDayType === 'second_half' && styles.halfDayTypeBtnTextActive,
              ]}
            >
              Second Half (Afternoon)
            </Text>
          </Pressable>
        </View>
      )}

      {/* ─── Quota Depletion & Impact Forecast ─── */}
      {selectedType && calculatedDays > 0 && (
        <View style={[
          styles.forecastBox,
          isOverQuota ? styles.forecastBoxWarning : styles.forecastBoxNormal
        ]}>
          <View style={styles.forecastHeader}>
            <Ionicons
              name={isOverQuota ? 'alert-circle' : 'pie-chart-outline'}
              size={16}
              color={isOverQuota ? '#DC2626' : '#4338CA'}
            />
            <Text style={[styles.forecastTitle, isOverQuota && { color: '#DC2626' }]}>
              {isOverQuota ? 'Quota Exceeded Warning' : 'Quota Impact Forecast'}
            </Text>
          </View>
          <View style={styles.forecastDetailsRow}>
            <View style={styles.forecastStat}>
              <Text style={styles.forecastStatLabel}>Available</Text>
              <Text style={styles.forecastStatValue}>{selectedType.remaining}d</Text>
            </View>
            <Ionicons name="arrow-forward" size={14} color="#94A3B8" />
            <View style={styles.forecastStat}>
              <Text style={styles.forecastStatLabel}>Requested</Text>
              <Text style={[styles.forecastStatValue, { color: '#4338CA' }]}>{calculatedDays}d</Text>
            </View>
            <Ionicons name="arrow-forward" size={14} color="#94A3B8" />
            <View style={styles.forecastStat}>
              <Text style={styles.forecastStatLabel}>Remaining After</Text>
              <Text style={[styles.forecastStatValue, isOverQuota ? { color: '#DC2626' } : { color: '#16A34A' }]}>
                {Math.max(0, Number((selectedType.remaining - calculatedDays).toFixed(1)))}d
              </Text>
            </View>
          </View>
          {isOverQuota && (
            <Text style={styles.overQuotaWarningText}>
              You have {selectedType.remaining} days remaining in {selectedType.label}. The extra {(calculatedDays - selectedType.remaining).toFixed(1)} day(s) will be logged as Loss of Pay (LOP) if approved.
            </Text>
          )}
        </View>
      )}

      {/* ─── 4. Reason Input ─── */}
      <Text style={[styles.label, { marginTop: SPACING.md }]}>Reason for Leave</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        placeholder="Please describe the purpose or circumstances of your leave application..."
        placeholderTextColor={COLORS.textMuted}
        value={reason}
        onChangeText={setReason}
        multiline
        numberOfLines={4}
        textAlignVertical="top"
      />

      {/* ─── 5. Work Handover & Emergency Contact ─── */}
      <View style={[styles.fieldHeader, { marginTop: SPACING.md }]}>
        <Text style={styles.label}>Work Handover & Backup Colleague</Text>
        <Text style={styles.hintBadge}>Optional</Text>
      </View>
      <TextInput
        style={styles.input}
        placeholder="Colleague covering your responsibilities (e.g. Alex Smith)..."
        placeholderTextColor={COLORS.textMuted}
        value={workHandover}
        onChangeText={setWorkHandover}
      />

      <View style={[styles.fieldHeader, { marginTop: SPACING.md }]}>
        <Text style={styles.label}>Emergency Contact While On Leave</Text>
        <Text style={styles.hintBadge}>Optional</Text>
      </View>
      <TextInput
        style={styles.input}
        placeholder="Contact phone or alternative email..."
        placeholderTextColor={COLORS.textMuted}
        value={contactDuringLeave}
        onChangeText={setContactDuringLeave}
        keyboardType="phone-pad"
      />

      {/* ─── 5. Submit Files & Images Attachment Section ─── */}
      <View style={[styles.fieldHeader, { marginTop: SPACING.md }]}>
        <Text style={styles.label}>Attach Proof & Documents (Optional)</Text>
        <Text style={styles.hintBadge}>Images / Slips</Text>
      </View>

      <View style={styles.attachmentBox}>
        <Text style={styles.attachmentNote}>
          Attach doctor prescriptions, medical certificates, flight tickets, or travel itineraries to support your request.
        </Text>

        <View style={styles.attachBtnRow}>
          <Pressable
            style={({ pressed }) => [styles.attachBtn, pressed && { opacity: 0.7 }]}
            onPress={handleCapturePhoto}
            disabled={attaching}
          >
            <Ionicons name="camera" size={18} color="#4338CA" />
            <Text style={styles.attachBtnText}>Take Photo</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.attachBtn, pressed && { opacity: 0.7 }]}
            onPress={handlePickFromGallery}
            disabled={attaching}
          >
            <Ionicons name="images" size={18} color="#4338CA" />
            <Text style={styles.attachBtnText}>Upload Files / Photos</Text>
          </Pressable>
        </View>

        {attaching && (
          <View style={styles.attachingIndicator}>
            <ActivityIndicator size="small" color="#4338CA" />
            <Text style={styles.attachingText}>Compressing attachment...</Text>
          </View>
        )}

        {/* Attached Files List */}
        {attachments.length > 0 && (
          <View style={styles.attachmentsList}>
            {attachments.map((file, idx) => (
              <View key={`${file.name}-${idx}`} style={styles.attachmentItem}>
                {file.url.startsWith('data:image') || file.url.startsWith('file:') || file.url.startsWith('http') ? (
                  <Image source={{ uri: file.url }} style={styles.attachmentThumb} />
                ) : (
                  <View style={styles.attachmentFileIcon}>
                    <Ionicons name="document-text" size={20} color="#4338CA" />
                  </View>
                )}

                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.attachmentName} numberOfLines={1}>
                    {file.name}
                  </Text>
                  <Text style={styles.attachmentMeta}>
                    {file.size ? formatBytes(file.size) : 'Attached'} • Ready to submit
                  </Text>
                </View>

                <Pressable
                  style={styles.attachmentRemoveBtn}
                  onPress={() => handleRemoveAttachment(idx)}
                  hitSlop={8}
                >
                  <Ionicons name="close-circle" size={20} color="#EF4444" />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      {/* ─── Submit Button ─── */}
      <Pressable
        style={({ pressed }) => [
          styles.submitBtn,
          pressed && styles.pressed,
          loading && styles.disabled,
        ]}
        onPress={handleSubmit}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <View style={styles.btnContent}>
            <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
            <Text style={styles.submitText}>
              Submit Application {calculatedDays > 0 ? `(${calculatedDays}d)` : ''}
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  fieldHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  label: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  presetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  presetBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#4338CA',
  },
  durationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  durationBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4338CA',
  },
  hintBadge: {
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  dropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
  },
  dropdownTriggerActive: {
    borderColor: '#4338CA',
    backgroundColor: '#FFFFFF',
  },
  dropdownLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  typeIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dropdownTextWrap: {
    flex: 1,
  },
  dropdownSelectedText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  dropdownSubtext: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  chevronIcon: {
    marginLeft: 8,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '75%',
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  modalSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: COLORS.textPrimary,
    padding: 0,
  },
  optionsList: {
    maxHeight: 340,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.md,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    gap: 12,
  },
  optionRowActive: {
    backgroundColor: '#EEF2FF',
  },
  optionIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionDetails: {
    flex: 1,
  },
  optionLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  optionLabelActive: {
    color: '#4338CA',
  },
  optionBalance: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  optionDesc: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },

  // ─── Calendar Trigger Card ───
  calendarTriggerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    borderRadius: BORDER_RADIUS.md,
    padding: 12,
    justifyContent: 'space-between',
  },
  calendarTriggerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  calendarIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendarSelectedRange: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E1B4B',
  },
  calendarPlaceholder: {
    fontSize: 14,
    fontWeight: '600',
    color: '#4338CA',
  },
  calendarSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  calendarActionBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },

  // ─── Switch Row ───
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    padding: 12,
    borderRadius: BORDER_RADIUS.md,
    marginTop: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  switchLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  switchSubtext: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // ─── Input & Text Area ───
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  textArea: {
    height: 90,
    textAlignVertical: 'top',
  },

  // ─── Attachments Section ───
  attachmentBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    gap: 10,
  },
  attachmentNote: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    lineHeight: 16,
  },
  attachBtnRow: {
    flexDirection: 'row',
    gap: 10,
  },
  attachBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: 9,
    paddingHorizontal: 10,
  },
  attachBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  attachingIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 4,
  },
  attachingText: {
    fontSize: 12,
    color: '#4338CA',
  },
  attachmentsList: {
    gap: 8,
    marginTop: 4,
  },
  attachmentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  attachmentThumb: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#F1F5F9',
  },
  attachmentFileIcon: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  attachmentName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#0F172A',
  },
  attachmentMeta: {
    fontSize: 10.5,
    color: '#64748B',
    marginTop: 2,
  },
  attachmentRemoveBtn: {
    padding: 4,
  },

  // ─── Submit Button ───
  submitBtn: {
    backgroundColor: '#4338CA',
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.lg,
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 3,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.6,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },

  // ─── Quick Presets Row ───
  presetsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  presetChip: {
    backgroundColor: '#EEF2FF',
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: 5,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  presetChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#4338CA',
  },

  // ─── Half Day Type Row ───
  halfDayTypeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  halfDayTypeBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  halfDayTypeBtnActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4338CA',
  },
  halfDayTypeBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  halfDayTypeBtnTextActive: {
    color: '#4338CA',
    fontWeight: '700',
  },

  // ─── Forecast & Quota Box ───
  forecastBox: {
    borderRadius: BORDER_RADIUS.md,
    padding: 12,
    marginTop: SPACING.md,
    borderWidth: 1,
  },
  forecastBoxNormal: {
    backgroundColor: '#F5F3FF',
    borderColor: '#DDD6FE',
  },
  forecastBoxWarning: {
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
  },
  forecastHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  forecastTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  forecastDetailsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  forecastStat: {
    alignItems: 'center',
  },
  forecastStatLabel: {
    fontSize: 10,
    fontWeight: '500',
    color: '#64748B',
    marginBottom: 2,
  },
  forecastStatValue: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  overQuotaWarningText: {
    fontSize: 11,
    color: '#DC2626',
    fontWeight: '500',
    marginTop: 8,
    lineHeight: 15,
  },
});
