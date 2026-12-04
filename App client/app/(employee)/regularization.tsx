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
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { regularizationService, MobileRegularization } from '@/src/services/regularization.service';

const THEME = {
  primary: '#2563EB',
  gradient: ['#1D4ED8', '#2563EB', '#3B82F6'] as const,
  bg: '#F8FAFC',
  card: '#FFFFFF',
  text: '#0F172A',
  textSecondary: '#64748B',
  border: '#E2E8F0',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  amber: '#F59E0B',
  amberLight: '#FEF3C7',
  rose: '#EF4444',
  roseLight: '#FEE2E2',
};

const STATUS_OPTIONS = [
  { id: 'present', label: 'Present (Full Day)' },
  { id: 'half_day', label: 'Half Day' },
  { id: 'wfh', label: 'Work From Home' },
  { id: 'late', label: 'Late Arrival' },
];

const WORK_MODES = [
  { id: 'office', label: 'Office' },
  { id: 'wfh', label: 'WFH' },
  { id: 'client_visit', label: 'Client Visit' },
  { id: 'on_duty', label: 'On Duty' },
];

export default function RegularizationScreen() {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('index');
    } else {
      router.replace('/(employee)' as any);
    }
  };

  const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit');
  const [requests, setRequests] = useState<MobileRegularization[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Form State
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [requestedCheckIn, setRequestedCheckIn] = useState('09:30');
  const [requestedCheckOut, setRequestedCheckOut] = useState('18:30');
  const [requestedStatus, setRequestedStatus] = useState('present');
  const [workType, setWorkType] = useState('office');
  const [reason, setReason] = useState('');

  const fetchHistory = async () => {
    try {
      setLoading(true);
      const res = await regularizationService.getMyRegularizations();
      if (res?.data?.regularizations) {
        setRequests(res.data.regularizations);
      }
    } catch (_) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchHistory();
    }
  }, [activeTab]);

  const handleSubmit = async () => {
    if (!date.trim() || !reason.trim()) {
      Alert.alert('Required Fields', 'Please specify the Date and Reason for correction.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await regularizationService.submit({
        date,
        requestedCheckIn,
        requestedCheckOut,
        requestedStatus,
        workType,
        reason: reason.trim(),
      });

      if (res?.success) {
        Alert.alert(
          'Request Submitted',
          'Attendance regularization request has been sent to your reporting manager.'
        );
        setReason('');
        setActiveTab('history');
      } else {
        Alert.alert('Submission Error', res?.message || 'Could not submit regularization.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Network error while submitting.');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status?: string) => {
    const s = (status || '').toLowerCase();
    if (s.includes('pending_manager') || s === 'pending') {
      return { text: 'Step 1: Manager', bg: THEME.amberLight, color: '#B45309' };
    }
    if (s.includes('pending_hr')) {
      return { text: 'Step 2: HR Clearance', bg: '#E0E7FF', color: '#4338CA' };
    }
    if (s === 'approved') {
      return { text: 'Regularized', bg: THEME.emeraldLight, color: '#047857' };
    }
    if (s === 'rejected') {
      return { text: 'Rejected', bg: THEME.roseLight, color: '#B91C1C' };
    }
    return { text: s.toUpperCase(), bg: '#F1F5F9', color: '#475569' };
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={THEME.gradient} style={styles.header}>
        <View style={styles.headerTop}>
          <Pressable onPress={handleBack} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </Pressable>
          <Text style={styles.headerTitle}>Attendance Regularization</Text>
          <View style={{ width: 40 }} />
        </View>

        <View style={styles.tabsContainer}>
          <Pressable
            style={[styles.tab, activeTab === 'submit' && styles.activeTab]}
            onPress={() => setActiveTab('submit')}
          >
            <Text style={[styles.tabText, activeTab === 'submit' && styles.activeTabText]}>
              New Request
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tab, activeTab === 'history' && styles.activeTab]}
            onPress={() => setActiveTab('history')}
          >
            <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
              History
            </Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* Content */}
      {activeTab === 'submit' ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Correction Request</Text>

            <Text style={styles.label}>Date to Regularize (YYYY-MM-DD) *</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
              value={date}
              onChangeText={setDate}
            />

            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <Text style={styles.label}>Check-In Time</Text>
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
                <Text style={styles.label}>Check-Out Time</Text>
                <TextInput
                  style={styles.input}
                  placeholder="18:30"
                  placeholderTextColor="#94A3B8"
                  value={requestedCheckOut}
                  onChangeText={setRequestedCheckOut}
                />
              </View>
            </View>

            <Text style={styles.label}>Status Option</Text>
            <View style={styles.optionsWrap}>
              {STATUS_OPTIONS.map((opt) => {
                const selected = requestedStatus === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => setRequestedStatus(opt.id)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Work Mode</Text>
            <View style={styles.optionsWrap}>
              {WORK_MODES.map((opt) => {
                const selected = workType === opt.id;
                return (
                  <Pressable
                    key={opt.id}
                    style={[styles.chip, selected && styles.chipActive]}
                    onPress={() => setWorkType(opt.id)}
                  >
                    <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <Text style={styles.label}>Reason / Justification *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g. Biometric machine error or remote client meeting..."
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={3}
              value={reason}
              onChangeText={setReason}
            />

            <View style={styles.infoBox}>
              <Ionicons name="shield-checkmark" size={18} color="#1D4ED8" />
              <Text style={styles.infoText}>
                Upon final 2-stage approval, your attendance record for this date will be updated automatically.
              </Text>
            </View>

            <Pressable
              style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit Regularization</Text>
              )}
            </Pressable>
          </View>
        </ScrollView>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.scrollContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                fetchHistory();
              }}
            />
          }
        >
          {loading ? (
            <ActivityIndicator size="large" color={THEME.primary} style={{ marginTop: 40 }} />
          ) : requests.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="time-outline" size={48} color="#94A3B8" />
              <Text style={styles.emptyText}>No regularization requests found.</Text>
            </View>
          ) : (
            requests.map((req) => {
              const badge = getStatusBadge(req.status);
              return (
                <View key={req._id} style={styles.reqCard}>
                  <View style={styles.reqHeader}>
                    <Text style={styles.reqDate}>
                      {new Date(req.date).toLocaleDateString(undefined, { dateStyle: 'medium' })}
                    </Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.color }]}>{badge.text}</Text>
                    </View>
                  </View>

                  <Text style={styles.reqDetails}>
                    Requested: <Text style={{ fontWeight: '700' }}>{req.requestedStatus.toUpperCase()}</Text> ({req.workType})
                  </Text>
                  <Text style={styles.reqTimes}>
                    Punch Window: {req.requestedCheckIn || '09:30'} - {req.requestedCheckOut || '18:30'}
                  </Text>

                  <Text style={styles.reqReason} numberOfLines={2}>
                    "{req.reason}"
                  </Text>
                </View>
              );
            })
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  header: { paddingHorizontal: 16, paddingBottom: 16 },
  headerTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 48 },
  backBtn: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  headerTitle: { fontSize: 18, fontWeight: '700', color: '#FFF' },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 12,
    padding: 3,
    marginTop: 8,
  },
  tab: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 9 },
  activeTab: { backgroundColor: '#FFF' },
  tabText: { fontSize: 13, fontWeight: '600', color: 'rgba(255,255,255,0.85)' },
  activeTabText: { color: THEME.primary, fontWeight: '700' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  card: {
    backgroundColor: THEME.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: THEME.text, marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', color: THEME.text, marginTop: 12, marginBottom: 6 },
  input: {
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: THEME.text,
    backgroundColor: '#F8FAFC',
  },
  row: { flexDirection: 'row' },
  optionsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  chipActive: { backgroundColor: THEME.primary, borderColor: THEME.primary },
  chipText: { fontSize: 11, color: THEME.textSecondary, fontWeight: '600' },
  chipTextActive: { color: '#FFF' },
  textArea: { height: 72, textAlignVertical: 'top' },
  infoBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    borderRadius: 10,
    padding: 10,
    marginTop: 16,
    alignItems: 'center',
  },
  infoText: { fontSize: 11, color: '#1E40AF', flex: 1, lineHeight: 15 },
  submitBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 20,
  },
  submitBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  reqCard: {
    backgroundColor: THEME.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  reqHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  reqDate: { fontSize: 14, fontWeight: '700', color: THEME.text },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  reqDetails: { fontSize: 13, color: THEME.text, marginTop: 6 },
  reqTimes: { fontSize: 11, color: THEME.textSecondary, marginTop: 2 },
  reqReason: { fontSize: 11, color: THEME.textSecondary, fontStyle: 'italic', marginTop: 4 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 10 },
  emptyText: { color: THEME.textSecondary, fontSize: 14 },
});
