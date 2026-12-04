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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { expenseService, MobileExpenseClaim } from '@/src/services/expense.service';

const THEME = {
  primary: '#7C3AED',
  gradient: ['#6D28D9', '#7C3AED', '#8B5CF6'] as const,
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

const CATEGORIES = [
  { id: 'travel', name: 'Travel & Transport', icon: 'car-outline' },
  { id: 'accommodation', name: 'Hotel / Stay', icon: 'bed-outline' },
  { id: 'meals', name: 'Meals & Food', icon: 'restaurant-outline' },
  { id: 'communication', name: 'Internet / Phone', icon: 'wifi-outline' },
  { id: 'office_supplies', name: 'Office Supplies', icon: 'briefcase-outline' },
  { id: 'other', name: 'Other', icon: 'receipt-outline' },
];

export default function ExpenseScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<'submit' | 'history'>('submit');
  const [claims, setClaims] = useState<MobileExpenseClaim[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('travel');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().split('T')[0]);
  const [projectCode, setProjectCode] = useState('');
  const [description, setDescription] = useState('');

  const fetchClaims = async () => {
    try {
      setLoading(true);
      const res = await expenseService.getMyExpenses();
      if (res?.data?.expenses) {
        setClaims(res.data.expenses);
      }
    } catch (_) {
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'history') {
      fetchClaims();
    }
  }, [activeTab]);

  const handleSubmit = async () => {
    if (!title.trim() || !amount.trim() || !description.trim()) {
      Alert.alert('Required Fields', 'Please fill in Title, Amount, and Description.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid expense amount.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await expenseService.submit({
        title: title.trim(),
        category,
        amount: numAmount,
        expenseDate,
        projectCode: projectCode.trim() || undefined,
        description: description.trim(),
      });

      if (res?.success) {
        Alert.alert('Success', 'Expense claim submitted for 2-stage approval (Manager ➔ HR).');
        setTitle('');
        setAmount('');
        setDescription('');
        setProjectCode('');
        setActiveTab('history');
      } else {
        Alert.alert('Submission Error', res?.message || 'Could not submit claim.');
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
      return { text: 'Fully Approved', bg: THEME.emeraldLight, color: '#047857' };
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
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={24} color="#FFF" />
          </Pressable>
          <Text style={styles.headerTitle}>Expense Reimbursement</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Tab Switcher */}
        <View style={styles.tabsContainer}>
          <Pressable
            style={[styles.tab, activeTab === 'submit' && styles.activeTab]}
            onPress={() => setActiveTab('submit')}
          >
            <Text style={[styles.tabText, activeTab === 'submit' && styles.activeTabText]}>
              New Claim
            </Text>
          </Pressable>
          <Pressable
            style={[styles.tab, activeTab === 'history' && styles.activeTab]}
            onPress={() => setActiveTab('history')}
          >
            <Text style={[styles.tabText, activeTab === 'history' && styles.activeTabText]}>
              Claims History
            </Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* Content */}
      {activeTab === 'submit' ? (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Expense Details</Text>

            {/* Title */}
            <Text style={styles.label}>Claim Title *</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Client meeting travel expense"
              placeholderTextColor="#94A3B8"
              value={title}
              onChangeText={setTitle}
            />

            {/* Category Chips */}
            <Text style={styles.label}>Expense Category *</Text>
            <View style={styles.categoryGrid}>
              {CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <Pressable
                    key={cat.id}
                    style={[styles.catChip, selected && styles.catChipActive]}
                    onPress={() => setCategory(cat.id)}
                  >
                    <Ionicons
                      name={cat.icon as any}
                      size={16}
                      color={selected ? '#FFF' : '#64748B'}
                    />
                    <Text style={[styles.catChipText, selected && styles.catChipTextActive]}>
                      {cat.name}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Amount */}
            <Text style={styles.label}>Amount (₹) *</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              value={amount}
              onChangeText={setAmount}
            />

            {/* Date */}
            <Text style={styles.label}>Expense Date (YYYY-MM-DD) *</Text>
            <TextInput
              style={styles.input}
              placeholder="YYYY-MM-DD"
              placeholderTextColor="#94A3B8"
              value={expenseDate}
              onChangeText={setExpenseDate}
            />

            {/* Project Code */}
            <Text style={styles.label}>Project Code (Optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g. PRJ-2026-01"
              placeholderTextColor="#94A3B8"
              value={projectCode}
              onChangeText={setProjectCode}
            />

            {/* Description */}
            <Text style={styles.label}>Description / Purpose *</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Describe what this expense was for..."
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={3}
              value={description}
              onChangeText={setDescription}
            />

            {/* Explainer Note */}
            <View style={styles.infoBox}>
              <Ionicons name="information-circle" size={18} color="#6D28D9" />
              <Text style={styles.infoText}>
                Your claim will first go to your direct Reporting Manager for vetting, then to HR for final sign-off.
              </Text>
            </View>

            {/* Submit Button */}
            <Pressable
              style={[styles.submitBtn, submitting && { opacity: 0.6 }]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitBtnText}>Submit Expense Claim</Text>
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
                fetchClaims();
              }}
            />
          }
        >
          {loading ? (
            <ActivityIndicator size="large" color={THEME.primary} style={{ marginTop: 40 }} />
          ) : claims.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="receipt-outline" size={48} color="#94A3B8" />
              <Text style={styles.emptyText}>No expense claims submitted yet.</Text>
            </View>
          ) : (
            claims.map((claim) => {
              const badge = getStatusBadge(claim.status);
              return (
                <View key={claim._id} style={styles.claimCard}>
                  <View style={styles.claimHeader}>
                    <Text style={styles.claimTitle}>{claim.title}</Text>
                    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
                      <Text style={[styles.badgeText, { color: badge.color }]}>{badge.text}</Text>
                    </View>
                  </View>

                  <Text style={styles.claimAmount}>₹{claim.amount.toLocaleString('en-IN')}</Text>

                  <View style={styles.claimMetaRow}>
                    <Text style={styles.claimMeta}>
                      Category: <Text style={{ fontWeight: '600' }}>{claim.category}</Text>
                    </Text>
                    <Text style={styles.claimMeta}>
                      Date: {new Date(claim.expenseDate).toLocaleDateString()}
                    </Text>
                  </View>

                  {claim.description ? (
                    <Text style={styles.claimDesc} numberOfLines={2}>
                      "{claim.description}"
                    </Text>
                  ) : null}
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
  textArea: { height: 72, textAlignVertical: 'top' },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  catChipActive: { backgroundColor: THEME.primary, borderColor: THEME.primary },
  catChipText: { fontSize: 11, color: THEME.textSecondary, fontWeight: '600' },
  catChipTextActive: { color: '#FFF' },
  infoBox: {
    flexDirection: 'row',
    gap: 8,
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    borderRadius: 10,
    padding: 10,
    marginTop: 16,
    alignItems: 'center',
  },
  infoText: { fontSize: 11, color: '#5B21B6', flex: 1, lineHeight: 15 },
  submitBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 20,
  },
  submitBtnText: { color: '#FFF', fontSize: 14, fontWeight: '700' },
  claimCard: {
    backgroundColor: THEME.card,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  claimHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  claimTitle: { fontSize: 14, fontWeight: '700', color: THEME.text, flex: 1, marginRight: 8 },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 12 },
  badgeText: { fontSize: 10, fontWeight: '700' },
  claimAmount: { fontSize: 18, fontWeight: '800', color: THEME.primary, marginVertical: 6 },
  claimMetaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  claimMeta: { fontSize: 11, color: THEME.textSecondary },
  claimDesc: { fontSize: 11, color: THEME.textSecondary, fontStyle: 'italic', marginTop: 4 },
  emptyContainer: { alignItems: 'center', justifyContent: 'center', marginTop: 60, gap: 10 },
  emptyText: { color: THEME.textSecondary, fontSize: 14 },
});
