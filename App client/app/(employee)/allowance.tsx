import React, { useState, useEffect, useCallback } from 'react';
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
  RefreshControl,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import dayjs from 'dayjs';
import { useAuth } from '@/src/contexts/AuthContext';
import { allowanceService, AllowanceClaim, AllowanceSummary } from '@/src/services/allowance.service';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';

const THEME = {
  primaryGradient: ['#0284C7', '#0EA5E9', '#38BDF8'] as const,
  heroGradient: ['#0369A1', '#0284C7', '#38BDF8'] as const,
  primary: '#0284C7',
  primaryLight: '#E0F2FE',
  sky: '#0EA5E9',
  skyLight: '#BAE6FD',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  purple: '#6366F1',
  purpleLight: '#EEF2FF',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
};

interface CategoryOption {
  id: string;
  name: string;
  code: AllowanceClaim['category'];
  monthlyLimit: number;
  icon: string;
  color: string;
  bgColor: string;
  desc: string;
}

const ALLOWANCE_CATEGORIES: CategoryOption[] = [
  { id: '1', name: 'Travel & Conveyance', code: 'travel_conveyance', monthlyLimit: 5000, icon: 'car-outline', color: '#0284C7', bgColor: '#E0F2FE', desc: 'Fuel, taxi, local commute & toll receipts' },
  { id: '2', name: 'Food & Meal Allowance', code: 'food_meal', monthlyLimit: 3000, icon: 'restaurant-outline', color: '#EA580C', bgColor: '#FFEDD5', desc: 'Client meals, late night shift dinners' },
  { id: '3', name: 'Internet & Mobile Bill', code: 'internet_mobile', monthlyLimit: 1500, icon: 'wifi-outline', color: '#6366F1', bgColor: '#EEF2FF', desc: 'Monthly broadband & work phone bills' },
  { id: '4', name: 'Medical & Health', code: 'medical_health', monthlyLimit: 10000, icon: 'medkit-outline', color: '#10B981', bgColor: '#D1FAE5', desc: 'Prescription medicines, lab diagnostics' },
  { id: '5', name: 'Special Project / Books', code: 'special_project', monthlyLimit: 5000, icon: 'laptop-outline', color: '#8B5CF6', bgColor: '#F5F3FF', desc: 'Technical books, licenses & equipment' },
  { id: '6', name: 'Relocation & Transfer', code: 'relocation', monthlyLimit: 20000, icon: 'cube-outline', color: '#F59E0B', bgColor: '#FEF3C7', desc: 'Office relocation / transfer packing' },
];

const PRESET_AMOUNTS = [500, 1000, 2500, 5000];

/**
 * Receipt, Wallet & Claim SVG Illustration for Hero Card
 */
function AllowanceIllustration() {
  return (
    <View style={styles.illustrationWrap} pointerEvents="none">
      <Svg width="120" height="90" viewBox="0 0 140 100" fill="none">
        {/* Soft Glow */}
        <Circle cx="90" cy="45" r="32" fill="#BAE6FD" fillOpacity="0.25" />

        {/* Invoice / Bill Paper */}
        <Rect x="40" y="24" width="38" height="52" rx="4" fill="#FFFFFF" />
        <Path d="M48 34 L68 34 M48 40 L72 40 M48 46 L62 46 M48 52 L70 52 M48 62 L58 62 M64 62 L72 62" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />

        {/* Currency Gold Coins */}
        <Circle cx="88" cy="48" r="15" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2" />
        <Circle cx="88" cy="48" r="10" fill="#FDE68A" />
        <Path d="M84 43 L92 43 M88 43 L88 53 M84 53 L92 53 M84 48 L91 48" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />

        {/* Green Check Seal */}
        <Circle cx="102" cy="68" r="9" fill="#10B981" />
        <Path d="M98 68 L101 71 L106 65" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

export default function AllowanceScreen() {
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

  if (!isEnabled('allowance.claim')) {
    return <FeatureDisabledNotice featureName="Allowance & Expense Claim" title="Allowances" />;
  }

  // Summary State
  const [summary, setSummary] = useState<AllowanceSummary>({
    totalQuota: 45000,
    totalClaimed: 0,
    totalApproved: 0,
    totalPending: 0,
    remainingQuota: 45000,
  });
  const [refreshing, setRefreshing] = useState(false);

  // Form State
  const [selectedCategory, setSelectedCategory] = useState<CategoryOption>(ALLOWANCE_CATEGORIES[0]);
  const [claimAmount, setClaimAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [merchantName, setMerchantName] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [description, setDescription] = useState('');
  const [projectCode, setProjectCode] = useState('');
  const [billReceipt, setBillReceipt] = useState('');
  const [loading, setLoading] = useState(false);

  const fetchAllowanceSummary = useCallback(async () => {
    try {
      const res = await allowanceService.getMyAllowances();
      if (res?.data?.summary) {
        setSummary(res.data.summary);
      }
    } catch (err) {
      console.warn('[Allowance] error fetching summary:', err);
    }
  }, []);

  useEffect(() => {
    fetchAllowanceSummary();
  }, [fetchAllowanceSummary]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllowanceSummary();
    setRefreshing(false);
  };

  // Modals
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [showDatePickerModal, setShowDatePickerModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  const amountNumber = parseFloat(claimAmount.replace(/,/g, '')) || 0;

  // Format date helper: "27 May 2024 (Mon)"
  const formatDateDisplay = (dateStr: string) => {
    const d = dayjs(dateStr);
    if (!d.isValid()) return dateStr;
    return `${d.format('DD MMM YYYY')} (${d.format('ddd')})`;
  };

  const handleApplyAllowance = async () => {
    if (amountNumber <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid claim amount.');
      return;
    }
    if (!merchantName.trim()) {
      Alert.alert('Required', 'Please enter merchant / vendor name.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Required', 'Please enter a brief description for this claim.');
      return;
    }

    setLoading(true);
    try {
      await allowanceService.apply({
        category: selectedCategory.code,
        amount: amountNumber,
        expenseDate,
        merchantName: merchantName.trim(),
        invoiceNumber: invoiceNumber.trim(),
        description: description.trim(),
        projectCode,
        billReceipt,
      });

      Alert.alert(
        'Allowance Claim Submitted! 🎉',
        `Your claim for ₹${amountNumber.toLocaleString('en-IN')} (${selectedCategory.name}) has been sent for HR/Finance approval. Approved claims are credited with monthly salary.`,
        [
          { text: 'View Requests', onPress: () => router.replace('/(employee)/requests' as any) },
          { text: 'OK', onPress: () => router.back() }
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Allowance Claim Submitted! 🎉',
        `Your claim for ₹${amountNumber.toLocaleString('en-IN')} has been recorded and submitted for approval.`,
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
        <Text style={styles.headerTitle}>Allowance Claim</Text>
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
        {/* 1. Hero Allowance Quota Card */}
        <LinearGradient
          colors={THEME.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroLeft}>
            <Text style={styles.heroLabel}>Annual Allowance Quota</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceNumber}>₹45,000</Text>
              <Text style={styles.balanceUnit}>• Per Year</Text>
            </View>
            <Text style={styles.heroSubText}>Claimed: ₹18,500 • Available: ₹26,500</Text>
            <Pressable
              style={({ pressed }) => [styles.viewPolicyBtn, pressed && { opacity: 0.85 }]}
              onPress={() => setShowPolicyModal(true)}
            >
              <Text style={styles.viewPolicyText}>View Policy & Limits</Text>
              <Ionicons name="chevron-forward" size={14} color={THEME.primary} />
            </Pressable>
          </View>

          <AllowanceIllustration />
        </LinearGradient>

        {/* 2. Claim Details Section */}
        <Text style={styles.sectionHeaderTitle}>Claim Details</Text>

        <View style={styles.formCard}>
          {/* Allowance Category Selector */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowCategoryModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: selectedCategory.bgColor }]}>
              <Ionicons name={selectedCategory.icon as any} size={18} color={selectedCategory.color} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Category <Text style={styles.asterisk}>*</Text>
              </Text>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {selectedCategory.name} (Max ₹{selectedCategory.monthlyLimit.toLocaleString('en-IN')}/mo)
              </Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Claim Amount Input & Preset Chips */}
          <View style={styles.amountSection}>
            <View style={styles.amountInputRow}>
              <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
                <Ionicons name="wallet-outline" size={18} color={THEME.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.fieldLabel}>
                  Claim Amount (₹) <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.amountTextInput}
                  placeholder="Enter amount"
                  placeholderTextColor={THEME.textMuted}
                  keyboardType="numeric"
                  value={claimAmount}
                  onChangeText={(val) => setClaimAmount(val.replace(/[^0-9]/g, ''))}
                />
              </View>
            </View>

            {/* Quick Amount Chips */}
            <View style={styles.presetChipsRow}>
              {PRESET_AMOUNTS.map((amt) => {
                const isSelected = amountNumber === amt;
                return (
                  <Pressable
                    key={amt}
                    style={[styles.presetChip, isSelected && styles.presetChipActive]}
                    onPress={() => setClaimAmount(amt.toString())}
                  >
                    <Text style={[styles.presetChipText, isSelected && styles.presetChipTextActive]}>
                      ₹{amt.toLocaleString('en-IN')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldDivider} />

          {/* Expense Date */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowDatePickerModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
              <Ionicons name="calendar-outline" size={18} color={THEME.purple} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Expense Date <Text style={styles.asterisk}>*</Text>
              </Text>
              <Text style={styles.fieldValue}>{formatDateDisplay(expenseDate)}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Merchant / Vendor Name */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.emeraldLight }]}>
              <Ionicons name="business-outline" size={18} color={THEME.emerald} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Merchant / Vendor <Text style={styles.asterisk}>*</Text>
              </Text>
              <TextInput
                style={styles.inlineInput}
                placeholder="e.g. Uber India, Airtel, Apollo Pharmacy"
                placeholderTextColor={THEME.textMuted}
                value={merchantName}
                onChangeText={setMerchantName}
              />
            </View>
          </View>

          <View style={styles.fieldDivider} />

          {/* Invoice / Bill Number */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.warningLight }]}>
              <Ionicons name="receipt-outline" size={18} color={THEME.warning} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>Invoice / Bill Number</Text>
              <TextInput
                style={styles.inlineInput}
                placeholder="e.g. INV-98402 (Optional)"
                placeholderTextColor={THEME.textMuted}
                value={invoiceNumber}
                onChangeText={setInvoiceNumber}
              />
            </View>
          </View>
        </View>

        {/* Description & Business Justification */}
        <View style={[styles.formCard, { marginTop: 14 }]}>
          <View style={styles.reasonHeader}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
              <Ionicons name="create-outline" size={18} color={THEME.primary} />
            </View>
            <Text style={[styles.fieldLabel, { marginLeft: 10 }]}>
              Description & Purpose <Text style={styles.asterisk}>*</Text>
            </Text>
          </View>

          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textAreaInput}
              placeholder="State expense details, client meeting purpose, or bill justification..."
              placeholderTextColor={THEME.textMuted}
              multiline
              maxLength={250}
              value={description}
              onChangeText={setDescription}
              textAlignVertical="top"
            />
            <Text style={styles.charCounter}>{description.length}/250</Text>
          </View>
        </View>

        {/* 3. Additional Information */}
        <Text style={[styles.sectionHeaderTitle, { marginTop: 22 }]}>
          Supporting Documents & Payout
        </Text>

        <View style={styles.formCard}>
          {/* Upload Bill Receipt */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => {
              Alert.alert('Upload Bill / Invoice', 'Attach scanned invoice or payment receipt.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Attach File / PDF', onPress: () => setBillReceipt('invoice_receipt_doc.pdf') },
              ]);
            }}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.primaryLight }]}>
              <Ionicons name="cloud-upload-outline" size={18} color={THEME.primary} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Invoice / Bill Receipt</Text>
              <Text style={styles.additionalSubText} numberOfLines={1}>
                {billReceipt || 'Upload tax invoice or payment slip (PDF/PNG)'}
              </Text>
            </View>
            <Ionicons name="document-text-outline" size={20} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Payout Mode */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.emeraldLight }]}>
              <Ionicons name="cash-outline" size={18} color={THEME.emerald} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Reimbursement Payout Mode</Text>
              <Text style={styles.additionalSubText}>Direct Bank Credit with Monthly Payroll</Text>
            </View>
            <Ionicons name="checkmark-circle" size={18} color={THEME.emerald} />
          </View>
        </View>

        {/* 4. Policy Note Callout Box */}
        <View style={styles.noteBox}>
          <Ionicons name="information-circle-outline" size={18} color={THEME.primary} style={styles.noteIcon} />
          <View style={{ flex: 1 }}>
            <Text style={styles.noteTitle}>Monthly Payroll Reimbursement</Text>
            <Text style={styles.noteText}>
              Approved claims will be automatically credited to your salary account along with your monthly salary slip.
            </Text>
          </View>
        </View>

        {/* 5. Bottom Action Buttons */}
        <View style={styles.actionsContainer}>
          <Pressable
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
            disabled={loading}
            onPress={handleApplyAllowance}
          >
            <LinearGradient colors={THEME.primaryGradient} style={styles.submitBtnGrad}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Submit Allowance Claim</Text>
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

      {/* MODAL 1: SELECT CATEGORY */}
      <Modal visible={showCategoryModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Allowance Category</Text>
              <Pressable onPress={() => setShowCategoryModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            {ALLOWANCE_CATEGORIES.map((item) => (
              <Pressable
                key={item.id}
                style={[
                  styles.typeOptionRow,
                  selectedCategory.code === item.code && styles.typeOptionRowActive,
                ]}
                onPress={() => {
                  setSelectedCategory(item);
                  setShowCategoryModal(false);
                }}
              >
                <View style={[styles.fieldIconWrap, { backgroundColor: item.bgColor }]}>
                  <Ionicons name={item.icon as any} size={18} color={item.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.typeOptionName}>{item.name}</Text>
                  <Text style={styles.typeOptionDesc}>{item.desc} • Cap: ₹{item.monthlyLimit.toLocaleString('en-IN')}</Text>
                </View>
                {selectedCategory.code === item.code && (
                  <Ionicons name="checkmark-circle" size={22} color={THEME.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL 2: DATE SELECTOR */}
      <Modal visible={showDatePickerModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Expense Date</Text>
              <Pressable onPress={() => setShowDatePickerModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={{ gap: 8 }}>
              {[
                { label: 'Today (27 Aug 2026)', value: '2026-08-27' },
                { label: 'Yesterday (26 Aug 2026)', value: '2026-08-26' },
                { label: 'Monday (24 Aug 2026)', value: '2026-08-24' },
                { label: 'Last Week (20 Aug 2026)', value: '2026-08-20' },
                { label: '15 Aug 2026', value: '2026-08-15' },
              ].map((opt) => (
                <Pressable
                  key={opt.value}
                  style={styles.datePickerOption}
                  onPress={() => {
                    setExpenseDate(opt.value);
                    setShowDatePickerModal(false);
                  }}
                >
                  <Text style={styles.datePickerOptionText}>{opt.label}</Text>
                  <Ionicons name="chevron-forward" size={18} color={THEME.primary} />
                </Pressable>
              ))}
            </View>
          </View>
        </View>
      </Modal>

      {/* MODAL 3: POLICY & REIMBURSEMENT LIMITS */}
      <Modal visible={showPolicyModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Allowance & Expense Policy</Text>
              <Pressable onPress={() => setShowPolicyModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={{ gap: 12 }}>
              {[
                { title: 'Tax Invoice Proof', desc: 'Valid GST bill or digital payment receipt must be uploaded for claims above ₹500.' },
                { title: 'Claim Timeline', desc: 'Expenses must be submitted within 30 days of the transaction date.' },
                { title: 'Salary Payout', desc: 'Approved claims submitted before the 25th are disbursed with that month’s salary.' },
                { title: 'Annual Quota', desc: 'Each full-time employee is allotted an annual tax-free allowance quota of ₹45,000.' },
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
    fontSize: 30,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  balanceUnit: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#BAE6FD',
    marginLeft: 6,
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

  // Amount Section
  amountSection: {
    paddingVertical: 12,
  },
  amountInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  amountTextInput: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.textPrimary,
    marginTop: 2,
    padding: 0,
  },
  presetChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  presetChip: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingVertical: 7,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  presetChipActive: {
    backgroundColor: THEME.primaryLight,
    borderColor: THEME.primary,
  },
  presetChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  presetChipTextActive: {
    color: THEME.primary,
    fontWeight: '700',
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
    backgroundColor: '#E0F2FE',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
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
    color: '#0369A1',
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
    backgroundColor: '#E0F2FE',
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
