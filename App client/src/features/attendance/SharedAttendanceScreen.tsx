import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
  Modal,
  Alert,
  RefreshControl,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import dayjs from 'dayjs';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import UserAvatar from '@/src/components/ui/UserAvatar';
import AttendanceSummaryCard from '@/src/features/attendance/AttendanceSummaryCard';
import CheckInButton, { WorkMode } from '@/src/features/attendance/CheckInButton';
import SelfieCaptureModal from '@/src/features/attendance/SelfieCaptureModal';
import AttendanceHistoryList from '@/src/features/attendance/AttendanceHistoryList';
import ActiveAttendanceRulesBar from '@/src/features/attendance/ActiveAttendanceRulesBar';
import WorkingTimeCounter from '@/src/features/attendance/WorkingTimeCounter';
import GeofenceBadge from '@/src/features/attendance/GeofenceBadge';
import SwipeDayAttendanceCard from '@/src/features/attendance/SwipeDayAttendanceCard';
import { attendanceService } from '@/src/services/attendance.service';
import { regularizationService, MobileRegularization } from '@/src/services/regularization.service';
import {
  calculateDistanceMeters,
  getCurrentDeviceLocation,
  LocationCoords,
} from '@/src/utils/location';
import { Attendance, AttendanceConfig, TodayAttendanceStatusPayload, HomeLocation } from '@/src/types';

interface CalendarDayCell {
  day: number;
  dateStr: string;
  isCurrentMonth: boolean;
  status?: string;
  isWeekend?: boolean;
  hasPendingReg?: boolean;
}

function buildMonthCalendar(
  year: number,
  month: number,
  attendanceByDate: Record<string, Attendance>,
  regularizationByDate: Record<string, MobileRegularization>
): CalendarDayCell[] {
  const firstDay = new Date(year, month, 1);
  // Monday-first grid: Mon=0 .. Sun=6
  const startOffset = (firstDay.getDay() + 6) % 7;
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const prevMonthDays = new Date(year, month, 0).getDate();

  const cells: CalendarDayCell[] = [];

  for (let i = startOffset - 1; i >= 0; i--) {
    const d = prevMonthDays - i;
    const prevDate = dayjs(new Date(year, month - 1, d)).format('YYYY-MM-DD');
    cells.push({ day: d, dateStr: prevDate, isCurrentMonth: false });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateObj = new Date(year, month, day);
    const dateStr = dayjs(dateObj).format('YYYY-MM-DD');
    const dow = dateObj.getDay();
    const isWeekend = dow === 0 || dow === 6;
    const att = attendanceByDate[dateStr];
    const reg = regularizationByDate[dateStr];
    const hasPendingReg = Boolean(reg && ['pending', 'pending_manager', 'pending_hr'].includes(reg.status));

    cells.push({
      day,
      dateStr,
      isCurrentMonth: true,
      status: att?.status,
      isWeekend,
      hasPendingReg,
    });
  }

  const trailing = (7 - (cells.length % 7)) % 7;
  for (let i = 1; i <= trailing; i++) {
    const nextDate = dayjs(new Date(year, month + 1, i)).format('YYYY-MM-DD');
    cells.push({ day: i, dateStr: nextDate, isCurrentMonth: false });
  }

  return cells;
}

function CalendarView({
  year,
  month,
  selectedDay,
  setSelectedDay,
  attendanceByDate,
  regularizationByDate,
}: {
  year: number;
  month: number;
  selectedDay: number;
  setSelectedDay: (d: number) => void;
  attendanceByDate: Record<string, Attendance>;
  regularizationByDate: Record<string, MobileRegularization>;
}) {
  const cells = useMemo(
    () => buildMonthCalendar(year, month, attendanceByDate, regularizationByDate),
    [year, month, attendanceByDate, regularizationByDate]
  );

  const todayStr = dayjs().format('YYYY-MM-DD');

  return (
    <View style={styles.calendarCard}>
      <View style={styles.calendarHeaderRow}>
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <Text key={day} style={styles.calendarWeekDayText}>
            {day}
          </Text>
        ))}
      </View>
      <View style={styles.calendarGrid}>
        {cells.map((item, index) => {
          const isSelected = selectedDay === item.day && item.isCurrentMonth;
          const isToday = item.isCurrentMonth && item.dateStr === todayStr;
          const isMissingPast =
            item.isCurrentMonth &&
            !item.status &&
            !item.isWeekend &&
            item.dateStr < todayStr;

          let dotColor: string | null = null;
          if (item.hasPendingReg) dotColor = '#2563EB';
          else if (item.status === 'present') dotColor = COLORS.success;
          else if (item.status === 'wfh' || item.status === 'work_from_home') dotColor = '#7C3AED';
          else if (item.status === 'half_day' || item.status === 'late') dotColor = COLORS.warning;
          else if (item.status === 'absent' || isMissingPast) dotColor = COLORS.error;
          else if (item.status === 'on_leave') dotColor = COLORS.secondary;

          return (
            <Pressable
              key={`${item.dateStr}-${index}`}
              style={styles.dayCell}
              onPress={() => {
                if (item.isCurrentMonth) setSelectedDay(item.day);
              }}
            >
              <View
                style={[
                  styles.dayCircle,
                  isSelected && styles.dayCircleSelected,
                  isToday && !isSelected && styles.dayCircleLightSelected,
                ]}
              >
                <Text
                  style={[
                    styles.dayNumberText,
                    !item.isCurrentMonth && styles.dayNumberMuted,
                    item.isWeekend && item.isCurrentMonth && !isSelected && styles.dayNumberWeekend,
                    isSelected && styles.dayNumberSelected,
                  ]}
                >
                  {item.day}
                </Text>
              </View>
              <View style={styles.dotContainer}>
                {dotColor && <View style={[styles.statusDot, { backgroundColor: dotColor }]} />}
              </View>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.success }]} />
          <Text style={styles.legendText}>Present</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#7C3AED' }]} />
          <Text style={styles.legendText}>WFH</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.warning }]} />
          <Text style={styles.legendText}>Half/Late</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS.error }]} />
          <Text style={styles.legendText}>Miss/Abs</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: '#2563EB' }]} />
          <Text style={styles.legendText}>Pending</Text>
        </View>
      </View>
    </View>
  );
}

export default function EmployeeAttendanceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const now = new Date();
  const [selectedYear, setSelectedYear] = useState<number>(now.getFullYear());
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<number>(now.getDate());
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  // Dynamic Rule Configuration & Attendance States
  const [config, setConfig] = useState<AttendanceConfig | null>(null);
  const [todayAttendance, setTodayAttendance] = useState<Attendance | null>(null);
  const [todayStatusData, setTodayStatusData] = useState<TodayAttendanceStatusPayload | null>(null);
  const [checkInStatus, setCheckInStatus] = useState<'checked_in' | 'checked_out' | 'not_checked_in'>('not_checked_in');
  const [historyRecords, setHistoryRecords] = useState<Attendance[]>([]);
  const [monthRecords, setMonthRecords] = useState<Attendance[]>([]);
  const [regularizations, setRegularizations] = useState<MobileRegularization[]>([]);
  const [showSelfieCapture, setShowSelfieCapture] = useState(false);
  const [pendingWorkMode, setPendingWorkMode] = useState<WorkMode>('office');
  const [pendingAction, setPendingAction] = useState<'check_in' | 'check_out'>('check_in');

  // WFH Home Location Registration Modal
  const [showHomeLocationModal, setShowHomeLocationModal] = useState(false);
  const [homeAddress, setHomeAddress] = useState('');
  const [homeLat, setHomeLat] = useState('');
  const [homeLng, setHomeLng] = useState('');
  const [homeNotes, setHomeNotes] = useState('');
  const [savingHome, setSavingHome] = useState(false);

  // GPS & Geofence States
  const [userCoords, setUserCoords] = useState<LocationCoords | null>(null);
  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);
  const [isWithinRadius, setIsWithinRadius] = useState<boolean>(true);
  const [activeGeofenceTargetName, setActiveGeofenceTargetName] = useState<string>('Office Premises');
  const [activeGeofenceRadius, setActiveGeofenceRadius] = useState<number>(200);
  const [loadingLocation, setLoadingLocation] = useState<boolean>(false);

  // Screen Loaders
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  const monthOptions = useMemo(() => {
    const base = new Date();
    const list: { label: string; year: number; month: number }[] = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(base.getFullYear(), base.getMonth() - i, 1);
      list.push({
        label: dayjs(d).format('MMMM YYYY'),
        year: d.getFullYear(),
        month: d.getMonth(),
      });
    }
    return list;
  }, []);

  const selectedMonthLabel = useMemo(
    () => dayjs(new Date(selectedYear, selectedMonthIdx, 1)).format('MMMM YYYY'),
    [selectedYear, selectedMonthIdx]
  );

  const attendanceByDate = useMemo(() => {
    const map: Record<string, Attendance> = {};
    for (const r of monthRecords) {
      if (r?.date) {
        map[dayjs(r.date).format('YYYY-MM-DD')] = r;
      }
    }
    return map;
  }, [monthRecords]);

  const regularizationByDate = useMemo(() => {
    const map: Record<string, MobileRegularization> = {};
    for (const reg of regularizations) {
      if (reg?.date) {
        const key = dayjs(reg.date).format('YYYY-MM-DD');
        if (!map[key]) {
          map[key] = reg;
        }
      }
    }
    return map;
  }, [regularizations]);

  const monthSummary = useMemo(() => {
    let present = 0;
    let wfh = 0;
    let late = 0;
    let absent = 0;
    for (const r of monthRecords) {
      if (r.status === 'present') present++;
      else if (r.status === 'wfh' || r.status === 'work_from_home') wfh++;
      else if (r.status === 'late') late++;
      else if (r.status === 'absent') absent++;
    }
    return { present, wfh, late, absent };
  }, [monthRecords]);

  const userName = user ? `${user.firstName} ${user.lastName}` : 'Ruhul Amin';
  const userDesignation = user?.designation || 'Software Engineer';
  const userEmployeeId = user?.employeeId || 'ASTPL1024';

  // Evaluate GPS location against appropriate geofence (Office or Approved Home)
  const evaluateLocation = useCallback(
    async (
      currentConfig?: AttendanceConfig | null,
      statusPayload?: TodayAttendanceStatusPayload | null
    ) => {
      try {
        setLoadingLocation(true);

        const effectiveMode = statusPayload?.effectiveTodayMode || 'office';
        let targetCoords = { latitude: 12.9716, longitude: 77.5946 };
        let targetName = 'Office Premises';
        let allowedRadius = 200;

        if (effectiveMode === 'office') {
          const office = currentConfig?.officeLocation || statusPayload?.officeLocation || {
            latitude: 12.9716,
            longitude: 77.5946,
            address: 'Headquarters Office, Bangalore',
            radiusMeters: 200,
          };
          targetCoords = { latitude: office.latitude, longitude: office.longitude };
          targetName = office.address || 'Office Premises';
          allowedRadius = office.radiusMeters || 200;
        } else {
          // WFH Mode -> Target Approved Home Location
          const home = statusPayload?.homeLocation;
          if (home?.latitude && home?.longitude && home?.isApproved) {
            targetCoords = { latitude: home.latitude, longitude: home.longitude };
            targetName = home.address || 'Approved Home Location';
            allowedRadius = home.radiusMeters || 200;
          } else {
            targetName = home?.address ? `${home.address} (Pending Approval)` : 'Home Location (Not Registered)';
          }
        }

        setActiveGeofenceTargetName(targetName);
        setActiveGeofenceRadius(allowedRadius);

        const location = await getCurrentDeviceLocation({
          latitude: targetCoords.latitude,
          longitude: targetCoords.longitude,
          address: targetName,
        });

        setUserCoords(location);

        if (currentConfig?.locationMatching) {
          const dist = calculateDistanceMeters(
            location.latitude,
            location.longitude,
            targetCoords.latitude,
            targetCoords.longitude
          );
          setDistanceMeters(dist);
          const within = dist <= allowedRadius;
          setIsWithinRadius(within);
        } else {
          setDistanceMeters(null);
          setIsWithinRadius(true);
        }
      } catch (err) {
        console.warn('[Attendance] Location evaluation error:', err);
      } finally {
        setLoadingLocation(false);
      }
    },
    []
  );

  // Fetch all attendance data: Config rules, today status, and personal history
  const loadAttendanceData = useCallback(async () => {
    try {
      let fetchedConfig: AttendanceConfig | null = null;
      let fetchedStatus: TodayAttendanceStatusPayload | null = null;

      // 1. Fetch Company Attendance Config (Admin/HR Rules)
      try {
        const configRes = await attendanceService.getConfig();
        if (configRes?.data) {
          fetchedConfig = configRes.data;
          setConfig(configRes.data);
        }
      } catch (cfgErr) {
        console.warn('[Attendance] Config fetch error:', cfgErr);
      }

      // 2. Fetch Today Attendance Status & Work Mode Context
      try {
        const todayRes = await attendanceService.getTodayStatus();
        if (todayRes?.data) {
          const payload = todayRes.data as any;
          fetchedStatus = payload;
          setTodayStatusData(payload);

          const att = payload.attendance || (payload._id ? payload : null);
          setTodayAttendance(att);
          if (att?.checkIn && !att?.checkOut) {
            setCheckInStatus('checked_in');
          } else if (att?.checkIn && att?.checkOut) {
            setCheckInStatus('checked_out');
          } else {
            setCheckInStatus('not_checked_in');
          }

          if (payload.homeLocation) {
            setHomeAddress(payload.homeLocation.address || '');
            if (payload.homeLocation.latitude) setHomeLat(String(payload.homeLocation.latitude));
            if (payload.homeLocation.longitude) setHomeLng(String(payload.homeLocation.longitude));
          }
        } else {
          setTodayAttendance(null);
          setCheckInStatus('not_checked_in');
        }
      } catch (todayErr) {
        console.warn('[Attendance] Today status fetch error:', todayErr);
      }

      // Evaluate device location against current mode & config
      evaluateLocation(fetchedConfig, fetchedStatus);

      // 3. Fetch User Attendance History & Selected Month Records + Regularizations
      try {
        const monthStart = dayjs(new Date(selectedYear, selectedMonthIdx, 1)).format('YYYY-MM-DD');
        const monthEnd = dayjs(new Date(selectedYear, selectedMonthIdx + 1, 0)).format('YYYY-MM-DD');

        const [myAttRes, monthAttRes, regRes] = await Promise.allSettled([
          attendanceService.getMyAttendance({ limit: 15 }),
          attendanceService.getMyAttendance({ startDate: monthStart, endDate: monthEnd, limit: 45 }),
          regularizationService.getMyRegularizations({ limit: 60 }),
        ]);

        if (myAttRes.status === 'fulfilled' && myAttRes.value?.data) {
          const list = Array.isArray(myAttRes.value.data)
            ? myAttRes.value.data
            : (myAttRes.value.data as any).attendance || [];
          if (Array.isArray(list)) {
            setHistoryRecords(list);
          }
        }

        if (monthAttRes.status === 'fulfilled' && monthAttRes.value?.data) {
          const list = Array.isArray(monthAttRes.value.data)
            ? monthAttRes.value.data
            : (monthAttRes.value.data as any).attendance || [];
          if (Array.isArray(list)) {
            setMonthRecords(list);
          }
        }

        if (regRes.status === 'fulfilled' && regRes.value?.data?.regularizations) {
          setRegularizations(regRes.value.data.regularizations);
        }
      } catch (histErr) {
        console.warn('[Attendance] History fetch error:', histErr);
      }
    } catch (err: any) {
      console.warn('[Attendance] Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, [evaluateLocation, selectedYear, selectedMonthIdx]);

  useEffect(() => {
    loadAttendanceData();
  }, [loadAttendanceData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAttendanceData();
    setRefreshing(false);
  };

  const handleDetectCurrentHomeLocation = async () => {
    try {
      const loc = await getCurrentDeviceLocation();
      setHomeLat(String(loc.latitude));
      setHomeLng(String(loc.longitude));
      if (!homeAddress) {
        setHomeAddress(loc.address || 'My Residence Address');
      }
      Alert.alert(
        'GPS Detected',
        `Coordinates captured: ${loc.latitude.toFixed(5)}, ${loc.longitude.toFixed(5)}`
      );
    } catch (e: any) {
      Alert.alert('GPS Error', 'Could not detect device location. Please enable GPS permissions.');
    }
  };

  const handleSubmitHomeLocation = async () => {
    const lat = parseFloat(homeLat);
    const lng = parseFloat(homeLng);
    if (isNaN(lat) || isNaN(lng)) {
      Alert.alert('Coordinates Required', 'Please tap "Detect GPS Coordinates" or enter valid coordinates.');
      return;
    }
    if (!homeAddress.trim()) {
      Alert.alert('Address Required', 'Please enter your home address.');
      return;
    }

    setSavingHome(true);
    try {
      await attendanceService.registerHomeLocation({
        latitude: lat,
        longitude: lng,
        address: homeAddress.trim(),
        notes: homeNotes.trim(),
        radiusMeters: 200,
      });

      setShowHomeLocationModal(false);
      Alert.alert(
        'Home Location Submitted! 📍',
        'Your WFH home location has been recorded and submitted for HR approval.'
      );
      await loadAttendanceData();
    } catch (err: any) {
      Alert.alert('Submission Error', err?.response?.data?.message || err?.message || 'Failed to submit home location.');
    } finally {
      setSavingHome(false);
    }
  };

  // Check-In Execution with Adaptive Rules (Office, WFH, Hybrid)
  const handleCheckIn = async (mode: WorkMode, selfieImage?: string) => {
    try {
      setActionLoading(true);

      const effectiveMode = todayStatusData?.effectiveTodayMode || mode;
      const isWFH = effectiveMode === 'wfh' || effectiveMode === 'remote';

      // Geofence Proximity Enforcement
      if (config?.locationMatching && !isWithinRadius) {
        const errorMsg = isWFH
          ? `WFH Location Restricted: You are ${distanceMeters}m away from your approved home location (${activeGeofenceTargetName}). Check-in must be within ${activeGeofenceRadius}m.`
          : `Office Geofence Restricted: You are ${distanceMeters}m away from ${activeGeofenceTargetName}. Office employees must check in on-site (within ${activeGeofenceRadius}m permitted radius).`;
        Alert.alert('Geofence Restriction', errorMsg);
        setActionLoading(false);
        return;
      }

      // Rule 2 Check: Live Image
      const isSelfieRequired = config ? config.liveImage : true;
      if (isSelfieRequired && !selfieImage) {
        setPendingWorkMode(mode);
        setPendingAction('check_in');
        setShowSelfieCapture(true);
        setActionLoading(false);
        return;
      }

      // Prepare payload with location & selfie
      const payload: any = {
        workMode: effectiveMode,
        isWFH,
      };

      if (selfieImage) {
        payload.selfieImage = selfieImage;
      }

      if ((config?.location || config?.locationMatching) && userCoords) {
        payload.location = {
          latitude: userCoords.latitude,
          longitude: userCoords.longitude,
          address: userCoords.address || 'Employee Device Location',
        };
      }

      const res = await attendanceService.checkIn(payload);

      Alert.alert(
        'Check-In Successful 🎉',
        isWFH
          ? 'You are checked in for Work From Home at your approved home location.'
          : 'You are checked in on-site at office premises.'
      );

      if (res?.data) {
        setTodayAttendance(res.data);
      }
      setCheckInStatus('checked_in');
      await loadAttendanceData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Check-in failed. Please try again.';
      if (msg.toLowerCase().includes('selfie') || msg.toLowerCase().includes('live photo')) {
        setPendingWorkMode(mode);
        setPendingAction('check_in');
        setShowSelfieCapture(true);
      } else {
        Alert.alert('Check-In Restriction', msg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  // Check-Out Execution with Adaptive Rules
  const handleCheckOut = async (selfieImage?: string) => {
    try {
      setActionLoading(true);

      const isSelfieRequired = config ? config.liveImage : false;
      if (isSelfieRequired && !selfieImage) {
        setPendingAction('check_out');
        setShowSelfieCapture(true);
        setActionLoading(false);
        return;
      }

      const payload: any = {};
      if (selfieImage) {
        payload.selfieImage = selfieImage;
      }
      if (config?.location && userCoords) {
        payload.location = {
          latitude: userCoords.latitude,
          longitude: userCoords.longitude,
          address: userCoords.address || 'Employee Device Location',
        };
      }

      const res = await attendanceService.checkOut(payload);

      Alert.alert('Check-Out Completed', 'Your shift has been logged and the working-time counter has stopped.');

      if (res?.data) {
        setTodayAttendance(res.data);
      }
      setCheckInStatus('checked_out');
      await loadAttendanceData();
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Check-out failed. Please try again.';
      if (msg.toLowerCase().includes('selfie') || msg.toLowerCase().includes('live photo')) {
        setPendingAction('check_out');
        setShowSelfieCapture(true);
      } else {
        Alert.alert('Check-Out Error', msg);
      }
    } finally {
      setActionLoading(false);
    }
  };

  const handleSelfieCaptured = (imageDataUri: string) => {
    setShowSelfieCapture(false);
    if (pendingAction === 'check_in') {
      handleCheckIn(pendingWorkMode, imageDataUri);
    } else {
      handleCheckOut(imageDataUri);
    }
  };

  // Compute live today date string
  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

  const checkInDisplayTime = todayAttendance?.checkIn
    ? new Date(todayAttendance.checkIn).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true })
    : '09:30 AM';

  return (
    <ErrorBoundary>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />

        {/* Top Header */}
        <View style={styles.topHeader}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.replace('/' as any);
              }
            }}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </Pressable>
          <Text style={styles.headerTitle}>Attendance</Text>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
            onPress={() => setShowMonthPicker(true)}
            hitSlop={12}
          >
            <Ionicons name="calendar-outline" size={24} color={COLORS.textPrimary} />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Active Company Attendance Rules Pill Strip */}
          <ActiveAttendanceRulesBar config={config} />

          {/* Employee Hero Card */}
          <LinearGradient
            colors={[COLORS.primary, COLORS.primaryLight]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroCardContent}>
              <View style={styles.avatarSection}>
                <View style={styles.avatarContainer}>
                  <UserAvatar uri={user?.avatar} size={56} />
                </View>
                <View style={styles.employeeInfo}>
                  <Text style={styles.employeeName} numberOfLines={1}>
                    {userName}
                  </Text>
                  <Text style={styles.employeeRole} numberOfLines={1}>
                    {userDesignation}
                  </Text>
                  <View style={styles.employeeIdPill}>
                    <Text style={styles.employeeIdText}>{userEmployeeId}</Text>
                  </View>
                </View>
              </View>
              <View style={styles.timeSection}>
                <Text style={styles.dateText}>{todayFormatted}</Text>
                <Text style={styles.timeText}>{checkInDisplayTime}</Text>
                <View
                  style={[
                    styles.checkedInBadge,
                    checkInStatus === 'checked_in'
                      ? styles.checkedInBadgeActive
                      : checkInStatus === 'checked_out'
                      ? styles.checkedInBadgeCompleted
                      : styles.checkedInBadgeIdle,
                  ]}
                >
                  <Text style={styles.checkedInText}>
                    {checkInStatus === 'checked_in'
                      ? 'Checked-in'
                      : checkInStatus === 'checked_out'
                      ? 'Shift Completed'
                      : 'Not Checked In'}
                  </Text>
                  <View
                    style={[
                      styles.greenGlowDot,
                      checkInStatus === 'checked_in'
                        ? { backgroundColor: '#4ADE80' }
                        : checkInStatus === 'checked_out'
                        ? { backgroundColor: '#60A5FA' }
                        : { backgroundColor: '#94A3B8' },
                    ]}
                  />
                </View>
              </View>
            </View>
          </LinearGradient>

          {/* Work Mode & Hybrid Schedule Overview Card */}
          <View style={styles.workModeScheduleCard}>
            <View style={styles.wmHeaderRow}>
              <View style={styles.wmModeBadge}>
                <Ionicons
                  name={
                    todayStatusData?.assignedWorkMode === 'wfh'
                      ? 'home'
                      : todayStatusData?.assignedWorkMode === 'hybrid'
                      ? 'repeat'
                      : 'business'
                  }
                  size={14}
                  color="#0284C7"
                />
                <Text style={styles.wmModeBadgeText}>
                  {todayStatusData?.assignedWorkMode === 'wfh'
                    ? 'Work From Home'
                    : todayStatusData?.assignedWorkMode === 'hybrid'
                    ? 'Hybrid Work'
                    : 'Office Work'}
                </Text>
              </View>

              <View
                style={[
                  styles.wmTodayTag,
                  todayStatusData?.effectiveTodayMode === 'office'
                    ? styles.wmTodayTagOffice
                    : styles.wmTodayTagWfh,
                ]}
              >
                <Ionicons
                  name={todayStatusData?.effectiveTodayMode === 'office' ? 'business-outline' : 'home-outline'}
                  size={11}
                  color={todayStatusData?.effectiveTodayMode === 'office' ? '#0369A1' : '#15803D'}
                />
                <Text
                  style={[
                    styles.wmTodayTagText,
                    todayStatusData?.effectiveTodayMode === 'office'
                      ? styles.wmTodayTagTextOffice
                      : styles.wmTodayTagTextWfh,
                  ]}
                >
                  Today: {todayStatusData?.effectiveTodayMode === 'office' ? 'Office Day' : 'WFH Day'}
                </Text>
              </View>
            </View>

            {/* Hybrid Weekly Schedule Pills */}
            {todayStatusData?.assignedWorkMode === 'hybrid' && (
              <View style={styles.hybridScheduleSection}>
                <Text style={styles.hybridScheduleLabel}>Weekly Assigned Office Days:</Text>
                <View style={styles.hybridDaysContainer}>
                  {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((shortDay) => {
                    const fullDayMap: any = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday' };
                    const fullDay = fullDayMap[shortDay];
                    const isOffice = todayStatusData?.scheduledOfficeDays?.includes(fullDay);
                    const isToday = todayStatusData?.todayDayName === fullDay;

                    return (
                      <View
                        key={shortDay}
                        style={[
                          styles.hybridDayPill,
                          isOffice ? styles.hybridDayPillOffice : styles.hybridDayPillWfh,
                          isToday && styles.hybridDayPillToday,
                        ]}
                      >
                        <Text
                          style={[
                            styles.hybridDayText,
                            isOffice ? styles.hybridDayTextOffice : styles.hybridDayTextWfh,
                            isToday && { fontWeight: '800' },
                          ]}
                        >
                          {shortDay}
                        </Text>
                        <Ionicons
                          name={isOffice ? 'business' : 'home'}
                          size={10}
                          color={isOffice ? '#0284C7' : '#059669'}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {/* WFH Home Location Status / Registration Banner */}
            {(todayStatusData?.assignedWorkMode === 'wfh' || todayStatusData?.assignedWorkMode === 'hybrid') && (
              <View style={styles.homeLocationBar}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.homeLocTitle}>Approved Home Location</Text>
                  <Text style={styles.homeLocSubtitle} numberOfLines={1}>
                    {todayStatusData?.homeLocation?.isApproved
                      ? `✅ ${todayStatusData.homeLocation.address || 'Registered Residence'} (${todayStatusData.homeLocation.radiusMeters || 200}m)`
                      : todayStatusData?.homeLocation?.isRegistered
                      ? `⏳ ${todayStatusData.homeLocation.address || 'Address'} (Pending HR Approval)`
                      : '⚠️ Not registered. Required for WFH check-in.'}
                  </Text>
                </View>

                <Pressable
                  style={styles.homeLocBtn}
                  onPress={() => setShowHomeLocationModal(true)}
                >
                  <Ionicons name="location-outline" size={13} color="#0284C7" />
                  <Text style={styles.homeLocBtnText}>
                    {todayStatusData?.homeLocation?.isRegistered ? 'Update' : 'Register'}
                  </Text>
                </Pressable>
              </View>
            )}
          </View>

          {/* Option 1: Live Working-Time Counter Component */}
          <WorkingTimeCounter
            enabled={config?.simpleCheckInOut ?? true}
            checkInTime={todayAttendance?.checkIn}
            checkOutTime={todayAttendance?.checkOut}
            status={checkInStatus}
          />

          {/* Option 3 & 4: Location & Geofence Proximity Badge */}
          {(config?.location || config?.locationMatching) && (
            <GeofenceBadge
              locationEnabled={config?.location ?? false}
              matchingEnabled={config?.locationMatching ?? false}
              isWithinRadius={isWithinRadius}
              distanceMeters={distanceMeters}
              radiusMeters={activeGeofenceRadius}
              officeAddress={activeGeofenceTargetName}
              userCoords={userCoords}
              loadingLocation={loadingLocation}
              onRefreshLocation={() => evaluateLocation(config, todayStatusData)}
            />
          )}

          {/* Punch Button with Adaptive Rules (Live Image, Geofence Enforcement) */}
          <View style={{ marginBottom: 16 }}>
            <CheckInButton
              status={checkInStatus}
              checkInTime={todayAttendance?.checkIn}
              checkOutTime={todayAttendance?.checkOut}
              onCheckIn={handleCheckIn}
              onCheckOut={handleCheckOut}
              loading={actionLoading}
              requireSelfie={config ? config.liveImage : true}
              isGeofenceBlocked={Boolean(config?.locationMatching && !isWithinRadius)}
              geofenceBlockedMessage={
                todayStatusData?.effectiveTodayMode === 'wfh'
                  ? `You are outside your approved home geofence (${distanceMeters}m away from ${activeGeofenceTargetName}). Check-in must be within ${activeGeofenceRadius}m.`
                  : `Office Geofence Restricted: You are ${distanceMeters}m away from ${activeGeofenceTargetName}. Office employees must check in on-site (within ${activeGeofenceRadius}m).`
              }
              assignedWorkMode={
                ((todayStatusData?.effectiveTodayMode as WorkMode) ||
                  ((todayStatusData?.assignedWorkMode as string) === 'wfh'
                    ? 'wfh'
                    : (todayStatusData?.assignedWorkMode as string) === 'remote'
                    ? 'remote'
                    : 'office'))
              }
              allowManualModeSelection={false}
            />
          </View>

          {/* Today Verified Selfie Card (Stored in Database) */}
          {todayAttendance?.selfieImage && (
            <View style={styles.todaySelfieCard}>
              <Image source={{ uri: todayAttendance.selfieImage }} style={styles.todaySelfieImg} />
              <View style={styles.todaySelfieDetails}>
                <View style={styles.todaySelfieBadge}>
                  <Ionicons name="shield-checkmark" size={13} color="#15803D" />
                  <Text style={styles.todaySelfieBadgeText}>Live Selfie Stored in Database</Text>
                </View>
                <Text style={styles.todaySelfieTitle}>Check-In Photo Verified</Text>
                <Text style={styles.todaySelfieSub}>
                  Logged at {checkInDisplayTime} • Mode: {todayAttendance.workMode?.toUpperCase() || 'OFFICE'}
                </Text>
              </View>
            </View>
          )}

          {todayAttendance?.checkOutSelfieImage && (
            <View style={styles.todaySelfieCard}>
              <Image source={{ uri: todayAttendance.checkOutSelfieImage }} style={styles.todaySelfieImg} />
              <View style={styles.todaySelfieDetails}>
                <View style={[styles.todaySelfieBadge, { backgroundColor: '#E0F2FE', borderColor: '#BAE6FD' }]}>
                  <Ionicons name="shield-checkmark" size={13} color="#0284C7" />
                  <Text style={[styles.todaySelfieBadgeText, { color: '#0369A1' }]}>Punch-Out Selfie in DB</Text>
                </View>
                <Text style={styles.todaySelfieTitle}>Shift Completed Photo</Text>
              </View>
            </View>
          )}

          {/* Monthly Overview */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Monthly Overview</Text>
            <Pressable style={styles.monthSelector} onPress={() => setShowMonthPicker(true)}>
              <Text style={styles.monthSelectorText}>{selectedMonthLabel}</Text>
              <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
            </Pressable>
          </View>

          <AttendanceSummaryCard
            present={monthSummary.present}
            absent={monthSummary.absent}
            late={monthSummary.late}
            wfh={monthSummary.wfh}
            workingDays={monthRecords.length}
          />

          <CalendarView
            year={selectedYear}
            month={selectedMonthIdx}
            selectedDay={selectedDay}
            setSelectedDay={setSelectedDay}
            attendanceByDate={attendanceByDate}
            regularizationByDate={regularizationByDate}
          />

          {/* Swipeable Selected Day Viewer & Regularization Updater */}
          <SwipeDayAttendanceCard
            year={selectedYear}
            month={selectedMonthIdx}
            selectedDay={selectedDay}
            onSelectDay={setSelectedDay}
            attendanceByDate={attendanceByDate}
            regularizationByDate={regularizationByDate}
            onRegularizeSuccess={loadAttendanceData}
          />

          {/* Attendance History */}
          <View style={styles.sectionHeaderRow}>
            <Text style={styles.sectionTitle}>Attendance History</Text>
            <Pressable
              style={styles.viewAllBtn}
              onPress={() => router.push('/(employee)/regularization' as any)}
            >
              <Text style={styles.viewAllText}>Regularizations</Text>
              <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
            </Pressable>
          </View>

          <AttendanceHistoryList
            records={historyRecords}
            onItemPress={(rec) => {
              if (!rec?.date) return;
              const d = dayjs(rec.date);
              if (!d.isValid()) return;
              setSelectedYear(d.year());
              setSelectedMonthIdx(d.month());
              setSelectedDay(d.date());
            }}
          />
        </ScrollView>

        {/* Month Picker Modal */}
        <Modal visible={showMonthPicker} transparent animationType="fade">
          <Pressable style={styles.modalBackdrop} onPress={() => setShowMonthPicker(false)}>
            <View style={styles.monthPickerCard}>
              <Text style={styles.monthPickerTitle}>Select Month</Text>
              <ScrollView style={{ maxHeight: 340 }}>
                {monthOptions.map((m) => {
                  const isActive = selectedYear === m.year && selectedMonthIdx === m.month;
                  return (
                    <Pressable
                      key={m.label}
                      style={[styles.monthOption, isActive && styles.monthOptionActive]}
                      onPress={() => {
                        setSelectedYear(m.year);
                        setSelectedMonthIdx(m.month);
                        setSelectedDay(1);
                        setShowMonthPicker(false);
                      }}
                    >
                      <Text style={[styles.monthOptionText, isActive && styles.monthOptionTextActive]}>
                        {m.label}
                      </Text>
                      {isActive && <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />}
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          </Pressable>
        </Modal>

        {/* Selfie Capture Modal (Opens device front camera) */}
        <SelfieCaptureModal
          visible={showSelfieCapture}
          title={pendingAction === 'check_in' ? 'Check-In Live Selfie' : 'Check-Out Live Selfie'}
          onCapture={handleSelfieCaptured}
          onClose={() => setShowSelfieCapture(false)}
        />

        {/* WFH Home Location Registration Modal */}
        <Modal visible={showHomeLocationModal} transparent animationType="slide">
          <View style={styles.modalOverlay}>
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <View>
                  <Text style={styles.modalSheetTitle}>Register WFH Home Location</Text>
                  <Text style={styles.modalSheetSub}>Approved GPS coordinates are required for WFH check-in</Text>
                </View>
                <Pressable
                  style={styles.modalCloseBtn}
                  onPress={() => setShowHomeLocationModal(false)}
                >
                  <Ionicons name="close" size={20} color={COLORS.textSecondary} />
                </Pressable>
              </View>

              <ScrollView style={{ padding: 18 }}>
                {/* 1-Tap Detect Current Location */}
                <Pressable
                  style={({ pressed }) => [styles.detectGpsBtn, pressed && { opacity: 0.85 }]}
                  onPress={handleDetectCurrentHomeLocation}
                >
                  <Ionicons name="navigate-circle" size={20} color="#FFFFFF" />
                  <Text style={styles.detectGpsBtnText}>Detect My Current Device GPS</Text>
                </Pressable>

                <View style={styles.coordInputsRow}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <Text style={styles.inputFieldLabel}>Latitude *</Text>
                    <TextInput
                      style={styles.coordTextInput}
                      placeholder="e.g. 12.9716"
                      placeholderTextColor={COLORS.textTertiary}
                      value={homeLat}
                      onChangeText={setHomeLat}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={{ flex: 1, marginLeft: 8 }}>
                    <Text style={styles.inputFieldLabel}>Longitude *</Text>
                    <TextInput
                      style={styles.coordTextInput}
                      placeholder="e.g. 77.5946"
                      placeholderTextColor={COLORS.textTertiary}
                      value={homeLng}
                      onChangeText={setHomeLng}
                      keyboardType="numeric"
                    />
                  </View>
                </View>

                <Text style={styles.inputFieldLabel}>Full Home Address *</Text>
                <TextInput
                  style={[styles.coordTextInput, { minHeight: 65, textAlignVertical: 'top' }]}
                  placeholder="e.g. Flat 302, Green Glen Layout, Bellandur, Bangalore"
                  placeholderTextColor={COLORS.textTertiary}
                  value={homeAddress}
                  onChangeText={setHomeAddress}
                  multiline
                />

                <Text style={styles.inputFieldLabel}>Notes for HR (Optional)</Text>
                <TextInput
                  style={styles.coordTextInput}
                  placeholder="e.g. Permanent residence broadband Wi-Fi setup"
                  placeholderTextColor={COLORS.textTertiary}
                  value={homeNotes}
                  onChangeText={setHomeNotes}
                />

                <View style={styles.wfhNoticeBox}>
                  <Ionicons name="information-circle-outline" size={18} color="#0284C7" />
                  <Text style={styles.wfhNoticeText}>
                    Once submitted, HR will review and approve your home geofence. WFH check-ins are restricted within a 200m radius of your approved home GPS.
                  </Text>
                </View>

                <Pressable
                  style={({ pressed }) => [
                    styles.submitHomeBtn,
                    savingHome && { opacity: 0.7 },
                    pressed && { opacity: 0.9 },
                  ]}
                  disabled={savingHome}
                  onPress={handleSubmitHomeLocation}
                >
                  {savingHome ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.submitHomeBtnText}>Submit for HR Approval</Text>
                  )}
                </Pressable>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
  },
  headerBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: -0.3 },
  scroll: { flex: 1 },
  scrollContent: { paddingHorizontal: 16, paddingTop: 12 },
  heroCard: {
    borderRadius: 22,
    padding: 16,
    marginBottom: 14,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 6,
  },
  heroCardContent: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  avatarSection: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  avatarContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  avatarImage: { width: '100%', height: '100%' },
  employeeInfo: { marginLeft: 12, flex: 1 },
  employeeName: { fontSize: 17, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.3 },
  employeeRole: { fontSize: 12, color: 'rgba(255,255,255,0.85)', marginTop: 2 },
  employeeIdPill: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
    alignSelf: 'flex-start',
    marginTop: 6,
  },
  employeeIdText: { fontSize: 10, fontWeight: '700', color: '#FFFFFF' },
  timeSection: { alignItems: 'flex-end' },
  dateText: { fontSize: 11, color: 'rgba(255,255,255,0.85)', fontWeight: '500' },
  timeText: { fontSize: 20, fontWeight: '800', color: '#FFFFFF', marginTop: 3, letterSpacing: -0.5 },
  checkedInBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 14,
    paddingHorizontal: 9,
    paddingVertical: 3,
    marginTop: 5,
  },
  checkedInBadgeActive: {
    backgroundColor: 'rgba(22, 163, 74, 0.4)',
  },
  checkedInBadgeCompleted: {
    backgroundColor: 'rgba(37, 99, 235, 0.4)',
  },
  checkedInBadgeIdle: {
    backgroundColor: 'rgba(100, 116, 139, 0.3)',
  },
  checkedInText: { fontSize: 10.5, fontWeight: '700', color: '#FFFFFF' },
  greenGlowDot: { width: 7, height: 7, borderRadius: 3.5 },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    marginTop: 4,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: COLORS.textPrimary, letterSpacing: -0.2 },
  monthSelector: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  monthSelectorText: { fontSize: 13, fontWeight: '600', color: COLORS.primary },
  viewAllBtn: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  viewAllText: { fontSize: 12.5, fontWeight: '600', color: COLORS.primary },
  calendarCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  calendarHeaderRow: { flexDirection: 'row', justifyContent: 'space-around', marginBottom: 10 },
  calendarWeekDayText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    width: 36,
    textAlign: 'center',
  },
  calendarGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-around' },
  dayCell: { width: '14.28%', alignItems: 'center', paddingVertical: 6, position: 'relative' },
  dayCircle: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  dayCircleSelected: { backgroundColor: COLORS.primary },
  dayCircleLightSelected: { backgroundColor: COLORS.primary + '20' },
  dayNumberText: { fontSize: 14, fontWeight: '600', color: COLORS.textPrimary },
  dayNumberMuted: { color: COLORS.textSecondary, opacity: 0.5 },
  dayNumberWeekend: { color: COLORS.error },
  dayNumberLeaveWeekend: { color: COLORS.secondary },
  dayNumberSelected: { color: '#FFFFFF' },
  dotContainer: { flexDirection: 'row', gap: 2, position: 'absolute', bottom: 2 },
  statusDot: { width: 4, height: 4, borderRadius: 2 },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingHorizontal: 8,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11, color: COLORS.textSecondary, fontWeight: '500' },
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(15, 23, 42, 0.5)', justifyContent: 'center', padding: 20 },
  monthPickerCard: { backgroundColor: '#FFFFFF', borderRadius: 20, padding: 20 },
  monthPickerTitle: { fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginBottom: 16 },
  monthOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  monthOptionActive: { backgroundColor: COLORS.primary + '10', marginHorizontal: -20, paddingHorizontal: 20 },
  monthOptionText: { fontSize: 15, color: COLORS.textPrimary, fontWeight: '500' },
  monthOptionTextActive: { color: COLORS.primary, fontWeight: '700' },
  govHoursBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F0FDF4',
    borderWidth: 1.2,
    borderColor: '#86EFAC',
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  govHoursLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  govHoursTitle: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#16A34A',
    letterSpacing: 0.5,
  },
  govHoursSub: {
    fontSize: 11,
    color: '#166534',
    marginTop: 2,
    lineHeight: 15,
  },
  todaySelfieCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1.5,
    borderColor: '#DCFCE7',
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 2,
  },
  todaySelfieImg: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 2,
    borderColor: '#16A34A',
  },
  todaySelfieDetails: {
    marginLeft: SPACING.md,
    flex: 1,
  },
  todaySelfieBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: '#86EFAC',
    marginBottom: 4,
  },
  todaySelfieBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803D',
  },
  todaySelfieTitle: {
    ...TYPOGRAPHY.label,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  todaySelfieSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },

  // Work Mode & Hybrid Schedule Styles
  workModeScheduleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  wmHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  wmModeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    gap: 6,
  },
  wmModeBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  wmTodayTag: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  wmTodayTagOffice: {
    backgroundColor: '#E0F2FE',
  },
  wmTodayTagWfh: {
    backgroundColor: '#DCFCE7',
  },
  wmTodayTagText: {
    fontSize: 11,
    fontWeight: '700',
  },
  wmTodayTagTextOffice: {
    color: '#0369A1',
  },
  wmTodayTagTextWfh: {
    color: '#15803D',
  },
  hybridScheduleSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  hybridScheduleLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },
  hybridDaysContainer: {
    flexDirection: 'row',
    gap: 6,
  },
  hybridDayPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  hybridDayPillOffice: {
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
  },
  hybridDayPillWfh: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  hybridDayPillToday: {
    borderWidth: 2,
    borderColor: '#0284C7',
    transform: [{ scale: 1.04 }],
  },
  hybridDayText: {
    fontSize: 11,
    fontWeight: '700',
  },
  hybridDayTextOffice: {
    color: '#1D4ED8',
  },
  hybridDayTextWfh: {
    color: '#047857',
  },
  homeLocationBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    marginTop: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  homeLocTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  homeLocSubtitle: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  homeLocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginLeft: 8,
    gap: 4,
  },
  homeLocBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },

  // Modal Sheet Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalSheetTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  modalSheetSub: {
    fontSize: 11,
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
  detectGpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0284C7',
    paddingVertical: 12,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  detectGpsBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  coordInputsRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  inputFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  coordTextInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: COLORS.textPrimary,
    marginBottom: 12,
  },
  wfhNoticeBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#E0F2FE',
    padding: 12,
    borderRadius: 10,
    marginBottom: 16,
    gap: 8,
  },
  wfhNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#0369A1',
    lineHeight: 16,
  },
  submitHomeBtn: {
    backgroundColor: '#10B981',
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 30,
  },
  submitHomeBtnText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
