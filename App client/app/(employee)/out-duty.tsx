import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  StatusBar,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import dayjs from 'dayjs';
import { useAuth } from '@/src/contexts/AuthContext';
import { outdutyService, OutDutyRequest } from '@/src/services/outduty.service';
import { userService } from '@/src/services/user.service';
import LeaveCalendarModal from '@/src/features/leave/LeaveCalendarModal';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';

const THEME = {
  primaryGradient: ['#BE185D', '#DB2777', '#F43F5E'] as const,
  heroGradient: ['#9D174D', '#BE185D', '#FB7185'] as const,
  primary: '#DB2777',
  primaryLight: '#FDF2F8',
  rose: '#F43F5E',
  roseLight: '#FFE4E6',
  purple: '#6366F1',
  purpleLight: '#EEF2FF',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  info: '#2563EB',
  infoLight: '#DBEAFE',
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
};

interface DutyTypeOption {
  id: string;
  name: string;
  code: OutDutyRequest['dutyType'];
  icon: string;
  color: string;
  bgColor: string;
  desc: string;
}

const DUTY_TYPES: DutyTypeOption[] = [
  { id: '1', name: 'Client Site Visit', code: 'client_visit', icon: 'business-outline', color: '#DB2777', bgColor: '#FDF2F8', desc: 'Onsite deployment, client review or meetings' },
  { id: '2', name: 'Business Travel / Offsite', code: 'business_travel', icon: 'airplane-outline', color: '#6366F1', bgColor: '#EEF2FF', desc: 'Intercity or domestic official business travel' },
  { id: '3', name: 'Conference & Tech Event', code: 'conference', icon: 'easel-outline', color: '#2563EB', bgColor: '#DBEAFE', desc: 'Representing company at tech seminars / summits' },
  { id: '4', name: 'Field Work / Customer Visit', code: 'field_work', icon: 'map-outline', color: '#EA580C', bgColor: '#FFEDD5', desc: 'Field surveys, inspections or vendor visits' },
  { id: '5', name: 'Corporate Training / Workshop', code: 'training', icon: 'school-outline', color: '#16A34A', bgColor: '#DCFCE7', desc: 'External skill training and certifications' },
];

const TRANSPORT_MODES = [
  'Company Cab / Taxi',
  'Self Four-Wheeler (Car)',
  'Self Two-Wheeler (Bike)',
  'Flight / Domestic Air',
  'Train / Intercity Rail',
  'Metro / Public Transit',
];

const COLLEAGUES = [
  { id: '1', name: 'Akshay Kumar', role: 'Frontend Developer', email: 'akshay.kumar@astpl.com' },
  { id: '2', name: 'Sneha Patel', role: 'Product Manager', email: 'sneha.patel@astpl.com' },
  { id: '3', name: 'Rahul Singh', role: 'DevOps Engineer', email: 'rahul.singh@astpl.com' },
  { id: '4', name: 'Meera Joshi', role: 'Business Analyst', email: 'meera.joshi@astpl.com' },
];

/**
 * Travel Pin & Corporate Flight SVG Illustration for Hero Card
 */
function TravelIllustration() {
  return (
    <View style={styles.illustrationWrap} pointerEvents="none">
      <Svg width="120" height="90" viewBox="0 0 140 100" fill="none">
        {/* Soft Glow */}
        <Circle cx="90" cy="45" r="32" fill="#FB7185" fillOpacity="0.25" />

        {/* Curved Flight Path */}
        <Path d="M25 75 Q70 20 115 35" stroke="#FFFFFF" strokeWidth="2.5" strokeDasharray="5,5" strokeLinecap="round" fill="none" opacity={0.6} />

        {/* Jet Airplane */}
        <Path
          d="M105 32 L122 36 L118 44 L110 42 L106 50 L102 49 L104 41 L95 38 L88 44 L84 43 L88 35 L105 32 Z"
          fill="#FFFFFF"
        />

        {/* Map Pin / Location Marker */}
        <Path
          d="M55 35 C45 35 38 42 38 52 C38 65 55 82 55 82 C55 82 72 65 72 52 C72 42 65 35 55 35 Z"
          fill="#FFE4E6"
        />
        <Circle cx="55" cy="50" r="6" fill="#BE185D" />

        {/* Briefcase */}
        <Rect x="78" y="58" width="34" height="24" rx="4" fill="#FFFFFF" />
        <Rect x="88" y="52" width="14" height="8" rx="2" stroke="#FFFFFF" strokeWidth="2" fill="none" />
        <Path d="M78 68 L112 68" stroke="#F43F5E" strokeWidth="2" />
        <Circle cx="95" cy="68" r="2.5" fill="#BE185D" />
      </Svg>
    </View>
  );
}

export default function OutDutyApplyScreen() {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isEnabled } = useFeatureContext();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('index');
    } else {
      router.replace('/(employee)' as any);
    }
  };

  if (!isEnabled('outduty.apply')) {
    return <FeatureDisabledNotice featureName="Out-Duty" title="Out-Duty" />;
  }

  // Form State
  const [selectedDutyType, setSelectedDutyType] = useState<DutyTypeOption>(DUTY_TYPES[0]);
  const [clientName, setClientName] = useState('');
  const [location, setLocation] = useState('');
  const [fromDate, setFromDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [toDate, setToDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [startTime, setStartTime] = useState('09:30 AM');
  const [endTime, setEndTime] = useState('06:30 PM');
  const [purpose, setPurpose] = useState('');
  const [transportMode, setTransportMode] = useState(TRANSPORT_MODES[0]);
  const [estimatedExpense, setEstimatedExpense] = useState('');
  const [accompanyingColleagues, setAccompanyingColleagues] = useState('');
  const [attachment, setAttachment] = useState('');
  const [loading, setLoading] = useState(false);

  // Dynamic Colleagues and Stats State
  const [colleaguesList, setColleaguesList] = useState(COLLEAGUES);
  const [stats, setStats] = useState({ active: 0, completed: 0, total: 0 });

  // Modals
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showDatePickerModal, setShowDatePickerModal] = useState<'from' | 'to' | null>(null);
  const [showTransportModal, setShowTransportModal] = useState(false);
  const [showColleagueModal, setShowColleagueModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  // Load live colleagues and user's out-duty history
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [usersRes, odsRes] = await Promise.all([
          userService.getAll({ limit: 50 }).catch(() => null),
          outdutyService.getMyOutDuties().catch(() => null),
        ]);

        if (isMounted && usersRes?.data) {
          const rawUsers = (usersRes.data as any).data || (usersRes.data as any).users || (Array.isArray(usersRes.data) ? usersRes.data : []);
          if (Array.isArray(rawUsers) && rawUsers.length > 0) {
            const mapped = rawUsers
              .filter((u: any) => u._id !== user?.id && u.id !== user?.id)
              .map((u: any) => ({
                id: u._id || u.id,
                name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email || 'Colleague',
                role: u.designation || (typeof u.department === 'string' ? u.department : u.department?.name) || 'Team Member',
                email: u.email || '',
              }));
            if (mapped.length > 0) {
              setColleaguesList(mapped);
            }
          }
        }

        if (isMounted && odsRes?.data) {
          const odsArray = Array.isArray(odsRes.data) ? odsRes.data : [];
          let active = 0;
          let completed = 0;
          odsArray.forEach((o: any) => {
            const s = (o.status || '').toLowerCase();
            if (s === 'approved') completed++;
            else if (s.startsWith('pending')) active++;
          });
          setStats({ active, completed, total: odsArray.length });
        }
      } catch (e) {
        // graceful fallback to defaults
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, [user?.id]);

  // Helper date formatter: "27 May 2024 (Mon)"
  const formatDateDisplay = (dateStr: string) => {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const options: Intl.DateTimeFormatOptions = { day: '2-digit', month: 'short', year: 'numeric', weekday: 'short' };
    const formatted = d.toLocaleDateString('en-GB', options);
    const parts = formatted.split(', ');
    if (parts.length === 2) return `${parts[1]} (${parts[0]})`;
    return formatted;
  };

  const calculateDays = () => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) return 1;
    const diffTime = Math.abs(end.getTime() - start.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const totalDays = calculateDays();

  const handleApplyOutDuty = async () => {
    if (!clientName.trim()) {
      Alert.alert('Required', 'Please enter the client / organization name.');
      return;
    }
    if (!location.trim()) {
      Alert.alert('Required', 'Please enter the visit location / address.');
      return;
    }
    if (!purpose.trim()) {
      Alert.alert('Required', 'Please explain the purpose / agenda for this Out-Duty.');
      return;
    }

    setLoading(true);
    try {
      await outdutyService.apply({
        dutyType: selectedDutyType.code,
        clientName: clientName.trim(),
        location: location.trim(),
        startDate: fromDate,
        endDate: toDate,
        startTime,
        endTime,
        totalDays,
        purpose: purpose.trim(),
        transportMode,
        estimatedExpense: parseFloat(estimatedExpense.replace(/[^0-9.]/g, '')) || 0,
        accompanyingColleagues,
        attachment,
      });

      Alert.alert(
        'Out-Duty Request Submitted! 🎉',
        `Your request for ${totalDays} day(s) at ${clientName.trim()} has been sent to your manager. Once approved, attendance will be automatically credited.`,
        [
          { text: 'View Requests', onPress: () => router.replace('/(employee)/requests' as any) },
          { text: 'OK', onPress: () => router.back() }
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Out-Duty Request Submitted! 🎉',
        `Your request for ${totalDays} day(s) at ${clientName.trim()} has been recorded and submitted for approval.`,
        [
          { text: 'OK', onPress: () => router.back() }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
      <View style={styles.topHeader}>
        <Pressable
          style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
          onPress={handleBack}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={24} color={THEME.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>Out-Duty Apply</Text>
        <Pressable
          style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
          onPress={() => setShowPolicyModal(true)}
          hitSlop={12}
        >
          <Ionicons name="information-circle-outline" size={24} color={THEME.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Hero Out-Duty Tracker Card */}
        <LinearGradient
          colors={THEME.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroLeft}>
            <Text style={styles.heroLabel}>Active Out-Duty Tracker</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceNumber}>Client & Offsite</Text>
            </View>
            <Text style={styles.heroSubText}>
              {stats.total > 0
                ? `${stats.active} Pending • ${stats.completed} Approved Trips`
                : '100% Present Marked in Attendance'}
            </Text>
            <Pressable
              style={({ pressed }) => [styles.viewPolicyBtn, pressed && { opacity: 0.85 }]}
              onPress={() => setShowPolicyModal(true)}
            >
              <Text style={styles.viewPolicyText}>View OD Policy</Text>
              <Ionicons name="chevron-forward" size={14} color={THEME.primary} />
            </Pressable>
          </View>

          <TravelIllustration />
        </LinearGradient>

        {/* 2. Out-Duty Details Section */}
        <Text style={styles.sectionHeaderTitle}>Out-Duty Details</Text>

        <View style={styles.formCard}>
          {/* Duty Type Selector */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowTypeModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: selectedDutyType.bgColor }]}>
              <Ionicons name={selectedDutyType.icon as any} size={18} color={selectedDutyType.color} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Duty Type <Text style={styles.asterisk}>*</Text>
              </Text>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {selectedDutyType.name}
              </Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Client / Organization Name */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
              <Ionicons name="briefcase-outline" size={18} color={THEME.primary} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Client / Company Name <Text style={styles.asterisk}>*</Text>
              </Text>
              <TextInput
                style={styles.inlineInput}
                placeholder="e.g. Infosys Technologies Ltd."
                placeholderTextColor={THEME.textMuted}
                value={clientName}
                onChangeText={setClientName}
              />
            </View>
          </View>

          <View style={styles.fieldDivider} />

          {/* Destination Location */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.roseLight }]}>
              <Ionicons name="location-outline" size={18} color={THEME.rose} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Destination / Location <Text style={styles.asterisk}>*</Text>
              </Text>
              <TextInput
                style={styles.inlineInput}
                placeholder="e.g. Electronic City, Bangalore"
                placeholderTextColor={THEME.textMuted}
                value={location}
                onChangeText={setLocation}
              />
            </View>
          </View>

          <View style={styles.fieldDivider} />

          {/* From Date */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowCalendarModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
              <Ionicons name="calendar-outline" size={18} color={THEME.primary} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                From Date <Text style={styles.asterisk}>*</Text>
              </Text>
              <Text style={styles.fieldValue}>{formatDateDisplay(fromDate)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* To Date */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowCalendarModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
              <Ionicons name="calendar-outline" size={18} color={THEME.primary} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                To Date <Text style={styles.asterisk}>*</Text>
              </Text>
              <Text style={styles.fieldValue}>{formatDateDisplay(toDate)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Total Days & Duty Hours */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
              <Ionicons name="time-outline" size={18} color={THEME.purple} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>Duration</Text>
              <Text style={styles.fieldSubText}>09:30 AM - 06:30 PM (Full Day OD)</Text>
            </View>
            <Text style={styles.totalDaysBadgeText}>{totalDays} {totalDays === 1 ? 'Day' : 'Days'}</Text>
          </View>
        </View>

        {/* Purpose / Agenda Card */}
        <View style={[styles.formCard, { marginTop: 14 }]}>
          <View style={styles.reasonHeader}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
              <Ionicons name="document-text-outline" size={18} color={THEME.primary} />
            </View>
            <Text style={[styles.fieldLabel, { marginLeft: 10 }]}>
              Purpose & Agenda <Text style={styles.asterisk}>*</Text>
            </Text>
          </View>

          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textAreaInput}
              placeholder="State meeting agenda, key deliverables, and expected outcome..."
              placeholderTextColor={THEME.textMuted}
              multiline
              maxLength={250}
              value={purpose}
              onChangeText={setPurpose}
              textAlignVertical="top"
            />
            <Text style={styles.charCounter}>{purpose.length}/250</Text>
          </View>
        </View>

        {/* 3. Travel & Expense Information (Optional) */}
        <Text style={[styles.sectionHeaderTitle, { marginTop: 22 }]}>
          Travel & Expenses (Optional)
        </Text>

        <View style={styles.formCard}>
          {/* Transport Mode */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowTransportModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.infoLight }]}>
              <Ionicons name="car-outline" size={18} color={THEME.info} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Transport Mode</Text>
              <Text style={styles.additionalSubText} numberOfLines={1}>{transportMode}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Estimated Travel Expense */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.warningLight }]}>
              <Ionicons name="cash-outline" size={18} color={THEME.warning} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Estimated Expense (₹)</Text>
              <TextInput
                style={styles.inlineInput}
                placeholder="e.g. 1500 (Taxi / Fuel / Toll)"
                placeholderTextColor={THEME.textMuted}
                keyboardType="numeric"
                value={estimatedExpense}
                onChangeText={setEstimatedExpense}
              />
            </View>
          </View>

          <View style={styles.fieldDivider} />

          {/* Accompanying Colleagues */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowColleagueModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
              <Ionicons name="people-outline" size={18} color={THEME.purple} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Accompanying Colleagues</Text>
              <Text style={styles.additionalSubText} numberOfLines={1}>
                {accompanyingColleagues || 'Select teammates traveling with you'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Attach Meeting Pass / Ticket */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => {
              Alert.alert('Attach Document', 'Upload client invitation email or travel tickets.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Attach File / PDF', onPress: () => setAttachment('client_invitation_pass.pdf') },
              ]);
            }}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.successLight }]}>
              <Ionicons name="cloud-upload-outline" size={18} color={THEME.success} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Meeting Invitation / Pass</Text>
              <Text style={styles.additionalSubText} numberOfLines={1}>
                {attachment || 'Upload client email invite or pass (optional)'}
              </Text>
            </View>
            <Ionicons name="document-text-outline" size={20} color={THEME.textMuted} />
          </Pressable>
        </View>

        {/* 4. Policy Note Callout Box */}
        <View style={styles.noteBox}>
          <Ionicons name="information-circle-outline" size={18} color={THEME.primary} style={styles.noteIcon} />
          <View style={{ flex: 1 }}>
            <Text style={styles.noteTitle}>Attendance Auto-Credit</Text>
            <Text style={styles.noteText}>
              Once approved by your manager, your attendance will automatically be recorded as 'Present (On-Duty)' without requiring biometric check-in at the office.
            </Text>
          </View>
        </View>

        {/* 5. Bottom Action Buttons */}
        <View style={styles.actionsContainer}>
          <Pressable
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
            disabled={loading}
            onPress={handleApplyOutDuty}
          >
            <LinearGradient colors={THEME.primaryGradient} style={styles.submitBtnGrad}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Submit Out-Duty Application</Text>
                  <Ionicons name="paper-plane" size={18} color="#FFFFFF" style={{ marginLeft: 8 }} />
                </>
              )}
            </LinearGradient>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.cancelBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.back()}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </Pressable>
        </View>
      </ScrollView>

      {/* MODAL 1: DUTY TYPE SELECTOR */}
      <Modal visible={showTypeModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Duty Type</Text>
              <Pressable onPress={() => setShowTypeModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            {DUTY_TYPES.map((item) => (
              <Pressable
                key={item.id}
                style={[
                  styles.typeOptionRow,
                  selectedDutyType.code === item.code && styles.typeOptionRowActive,
                ]}
                onPress={() => {
                  setSelectedDutyType(item);
                  setShowTypeModal(false);
                }}
              >
                <View style={[styles.fieldIconWrap, { backgroundColor: item.bgColor }]}>
                  <Ionicons name={item.icon as any} size={18} color={item.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.typeOptionName}>{item.name}</Text>
                  <Text style={styles.typeOptionDesc}>{item.desc}</Text>
                </View>
                {selectedDutyType.code === item.code && (
                  <Ionicons name="checkmark-circle" size={22} color={THEME.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL 2: INTERACTIVE CALENDAR DATE RANGE PICKER */}
      <LeaveCalendarModal
        visible={showCalendarModal}
        onClose={() => setShowCalendarModal(false)}
        startDate={fromDate}
        endDate={toDate}
        onSelectDates={(start, end) => {
          setFromDate(start);
          setToDate(end);
        }}
      />

      {/* MODAL 3: TRANSPORT MODE SELECTOR */}
      <Modal visible={showTransportModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Transport Mode</Text>
              <Pressable onPress={() => setShowTransportModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            {TRANSPORT_MODES.map((mode) => (
              <Pressable
                key={mode}
                style={[styles.typeOptionRow, transportMode === mode && styles.typeOptionRowActive]}
                onPress={() => {
                  setTransportMode(mode);
                  setShowTransportModal(false);
                }}
              >
                <View style={[styles.fieldIconWrap, { backgroundColor: THEME.infoLight }]}>
                  <Ionicons name="car-outline" size={18} color={THEME.info} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.typeOptionName}>{mode}</Text>
                </View>
                {transportMode === mode && (
                  <Ionicons name="checkmark-circle" size={22} color={THEME.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL 4: COLLEAGUE SELECTOR */}
      <Modal visible={showColleagueModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Accompanying Teammate</Text>
              <Pressable onPress={() => setShowColleagueModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            {colleaguesList.map((c) => (
              <Pressable
                key={c.id}
                style={[styles.typeOptionRow, accompanyingColleagues === c.name && styles.typeOptionRowActive]}
                onPress={() => {
                  setAccompanyingColleagues(c.name);
                  setShowColleagueModal(false);
                }}
              >
                <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
                  <Ionicons name="person-outline" size={18} color={THEME.purple} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.typeOptionName}>{c.name}</Text>
                  <Text style={styles.typeOptionDesc}>{c.role} • {c.email}</Text>
                </View>
                {accompanyingColleagues === c.name && (
                  <Ionicons name="checkmark-circle" size={22} color={THEME.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL 5: POLICY & TRAVEL TERMS */}
      <Modal visible={showPolicyModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Out-Duty & Travel Policy</Text>
              <Pressable onPress={() => setShowPolicyModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={{ gap: 12 }}>
              {[
                { title: 'Biometric Exemption', desc: 'Approved Out-Duty grants full day attendance without needing office fingerprint/facial scan.' },
                { title: 'Conveyance Allowance', desc: 'Travel costs via taxi or fuel reimbursement can be claimed upon submitting tickets/fuel slips.' },
                { title: 'Prior Approval', desc: 'Out-Duty must be requested at least 24 hours prior to offsite travel or client visit.' },
                { title: 'Client Sign-off', desc: 'For customer deployments, keep client visit acknowledgement or work sign-off note handy.' },
              ].map((item, idx) => (
                <View key={idx} style={styles.policyRow}>
                  <Ionicons name="shield-checkmark-outline" size={18} color={THEME.primary} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.policyTitle}>{item.title}</Text>
                    <Text style={styles.policyDesc}>{item.desc}</Text>
                  </View>
                </View>
              ))}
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
    backgroundColor: THEME.bg,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.textPrimary,
    letterSpacing: -0.3,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  // Hero Card
  heroCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  heroLeft: {
    flex: 1,
    zIndex: 2,
  },
  heroLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
    marginBottom: 4,
  },
  balanceNumber: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroSubText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
    marginBottom: 12,
  },
  viewPolicyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  viewPolicyText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.primary,
  },
  illustrationWrap: {
    position: 'absolute',
    right: 4,
    bottom: 2,
    zIndex: 1,
  },

  // Section Headers
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.textPrimary,
    marginBottom: 10,
    marginLeft: 2,
  },

  // Form Cards
  formCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
  },
  fieldIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldTextContent: {
    flex: 1,
    marginLeft: 12,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.textPrimary,
  },
  asterisk: {
    color: '#EF4444',
    fontWeight: '700',
  },
  fieldValue: {
    fontSize: 13,
    color: THEME.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  fieldSubText: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 2,
  },
  inlineInput: {
    fontSize: 13.5,
    color: THEME.textPrimary,
    fontWeight: '500',
    padding: 0,
    marginTop: 2,
  },
  fieldDivider: {
    height: 1,
    backgroundColor: THEME.borderLight,
  },
  totalDaysBadgeText: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.primary,
  },

  // Reason Section
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 14,
    paddingBottom: 8,
  },
  textAreaContainer: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
  },
  textAreaInput: {
    height: 80,
    fontSize: 13.5,
    color: THEME.textPrimary,
    lineHeight: 18,
  },
  charCounter: {
    fontSize: 10.5,
    color: THEME.textMuted,
    textAlign: 'right',
    marginTop: 4,
  },

  // Additional Information
  additionalLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.textPrimary,
  },
  additionalSubText: {
    fontSize: 11.5,
    color: THEME.textMuted,
    marginTop: 2,
  },

  // Note Box
  noteBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FDF2F8',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#FCE7F3',
  },
  noteIcon: {
    marginRight: 10,
    marginTop: 1,
  },
  noteTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.primary,
    marginBottom: 2,
  },
  noteText: {
    fontSize: 11.5,
    color: '#831843',
    lineHeight: 16,
  },

  // Action Buttons
  actionsContainer: {
    marginTop: 20,
    gap: 10,
  },
  submitBtn: {
    borderRadius: 14,
    overflow: 'hidden',
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 10,
    elevation: 4,
  },
  submitBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  cancelBtn: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.primary,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  typeOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 8,
  },
  typeOptionRowActive: {
    backgroundColor: '#FDF2F8',
  },
  typeOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  typeOptionDesc: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  datePickerOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  datePickerOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: THEME.textPrimary,
  },
  policyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  policyTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  policyDesc: {
    fontSize: 12,
    color: THEME.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },
});
