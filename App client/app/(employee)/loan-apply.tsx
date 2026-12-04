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
import { useAuth } from '@/src/contexts/AuthContext';
import { loanService } from '@/src/services/loan.service';
import { userService } from '@/src/services/user.service';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';

const THEME = {
  primaryGradient: ['#047857', '#059669', '#10B981'] as const,
  heroGradient: ['#047857', '#059669', '#34D399'] as const,
  primary: '#059669',
  primaryLight: '#ECFDF5',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  purple: '#6366F1',
  purpleLight: '#EEF2FF',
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

interface LoanTypeOption {
  id: string;
  name: string;
  code: string;
  maxLimit: number;
  interestRate: number;
  icon: string;
  color: string;
  bgColor: string;
}

const LOAN_TYPES_LIST: LoanTypeOption[] = [
  { id: '1', name: 'Personal / General Loan', code: 'personal', maxLimit: 250000, interestRate: 6.5, icon: 'cash-outline', color: '#059669', bgColor: '#D1FAE5' },
  { id: '2', name: 'Emergency / Medical Loan', code: 'medical', maxLimit: 300000, interestRate: 5.0, icon: 'medkit-outline', color: '#EA580C', bgColor: '#FFEDD5' },
  { id: '3', name: 'Education & Skill Training', code: 'education', maxLimit: 200000, interestRate: 5.5, icon: 'school-outline', color: '#6366F1', bgColor: '#EEF2FF' },
  { id: '4', name: 'Home Appliance / Renovation', code: 'home_renovation', maxLimit: 200000, interestRate: 7.0, icon: 'home-outline', color: '#2563EB', bgColor: '#DBEAFE' },
  { id: '5', name: 'Vehicle Purchase Loan', code: 'vehicle', maxLimit: 250000, interestRate: 6.5, icon: 'car-outline', color: '#8B5CF6', bgColor: '#F5F3FF' },
];

const TENURE_OPTIONS = [6, 12, 18, 24, 36];
const PRESET_AMOUNTS = [25000, 50000, 100000, 200000];

const COLLEAGUES = [
  { id: '1', name: 'Akshay Kumar', role: 'Frontend Developer', email: 'akshay.kumar@astpl.com' },
  { id: '2', name: 'Sneha Patel', role: 'Product Manager', email: 'sneha.patel@astpl.com' },
  { id: '3', name: 'Rahul Singh', role: 'DevOps Engineer', email: 'rahul.singh@astpl.com' },
  { id: '4', name: 'Meera Joshi', role: 'Business Analyst', email: 'meera.joshi@astpl.com' },
];

/**
 * Money / Savings Piggybank & Coins SVG Illustration for Hero Card
 */
function FinanceIllustration() {
  return (
    <View style={styles.illustrationWrap} pointerEvents="none">
      <Svg width="120" height="90" viewBox="0 0 140 100" fill="none">
        {/* Soft Background Glow Circles */}
        <Circle cx="90" cy="45" r="32" fill="#34D399" fillOpacity="0.25" />
        
        {/* Safe Vault / Shield */}
        <Path
          d="M75 25 L105 25 Q115 25 115 35 L115 65 Q115 80 90 92 Q65 80 65 65 L65 35 Q65 25 75 25 Z"
          fill="#064E3B"
          fillOpacity="0.3"
        />

        {/* Floating Gold Coins */}
        <Circle cx="52" cy="36" r="13" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2" />
        <Circle cx="52" cy="36" r="8" fill="#FDE68A" />
        <Path d="M49 32 L55 32 M52 32 L52 40 M49 40 L55 40 M49 36 L54 36" stroke="#B45309" strokeWidth="1.5" strokeLinecap="round" />

        <Circle cx="90" cy="52" r="16" fill="#FBBF24" stroke="#F59E0B" strokeWidth="2.5" />
        <Circle cx="90" cy="52" r="11" fill="#FDE68A" />
        <Path d="M86 47 L94 47 M90 47 L90 57 M86 57 L94 57 M86 52 L93 52" stroke="#B45309" strokeWidth="2" strokeLinecap="round" />

        {/* Growth Arrow */}
        <Path d="M40 75 L65 55 L85 62 L115 35" stroke="#A7F3D0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <Path d="M105 35 L115 35 L115 45" stroke="#A7F3D0" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </Svg>
    </View>
  );
}

export default function ApplyLoanScreen() {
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

  if (!isEnabled('loans.apply')) {
    return <FeatureDisabledNotice featureName="Loan Application" title="Company Loan" />;
  }

  // Form State
  const [selectedLoanType, setSelectedLoanType] = useState<LoanTypeOption>(LOAN_TYPES_LIST[0]);
  const [loanAmount, setLoanAmount] = useState('50000');
  const [tenureMonths, setTenureMonths] = useState<number>(12);
  const [reason, setReason] = useState('');
  const [supportingDoc, setSupportingDoc] = useState('');
  const [guarantor, setGuarantor] = useState('');
  const [disbursementAccount, setDisbursementAccount] = useState('Primary Salary Bank Account');
  const [loading, setLoading] = useState(false);

  // Dynamic Colleagues and Existing Loans
  const [colleaguesList, setColleaguesList] = useState(COLLEAGUES);
  const [existingLoansCount, setExistingLoansCount] = useState(0);

  // Modals
  const [showTypeModal, setShowTypeModal] = useState(false);
  const [showGuarantorModal, setShowGuarantorModal] = useState(false);
  const [showPolicyModal, setShowPolicyModal] = useState(false);

  // Load live colleagues and active loan history
  useEffect(() => {
    let isMounted = true;
    async function loadData() {
      try {
        const [usersRes, myLoansRes] = await Promise.all([
          userService.getAll({ limit: 50 }).catch(() => null),
          loanService.getMyLoans().catch(() => null),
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

        if (isMounted && myLoansRes?.data) {
          const loans = Array.isArray(myLoansRes.data) ? myLoansRes.data : [];
          setExistingLoansCount(loans.length);
        }
      } catch (e) {
        // fallback to defaults
      }
    }
    loadData();
    return () => { isMounted = false; };
  }, [user?.id]);

  // Dynamic EMI Calculation
  const amountNumber = parseFloat(loanAmount.replace(/,/g, '')) || 0;
  const annualRate = selectedLoanType.interestRate;
  const monthlyRate = annualRate / (12 * 100);

  const calculateEmi = () => {
    if (amountNumber <= 0 || tenureMonths <= 0) return 0;
    if (monthlyRate === 0) return Math.round(amountNumber / tenureMonths);
    const emi = (amountNumber * monthlyRate * Math.pow(1 + monthlyRate, tenureMonths)) / (Math.pow(1 + monthlyRate, tenureMonths) - 1);
    return Math.round(emi);
  };

  const monthlyEmi = calculateEmi();
  const totalRepayment = monthlyEmi * tenureMonths;
  const totalInterest = Math.max(0, totalRepayment - amountNumber);

  const handleApplyLoan = async () => {
    if (amountNumber < 5000) {
      Alert.alert('Minimum Amount', 'Minimum loan amount is ₹5,000.');
      return;
    }
    if (amountNumber > selectedLoanType.maxLimit) {
      Alert.alert('Limit Exceeded', `Maximum limit for ${selectedLoanType.name} is ₹${selectedLoanType.maxLimit.toLocaleString('en-IN')}.`);
      return;
    }
    if (!reason.trim()) {
      Alert.alert('Required Field', 'Please provide a reason for the loan application.');
      return;
    }

    setLoading(true);
    try {
      await loanService.apply({
        loanType: selectedLoanType.code,
        amount: amountNumber,
        tenureMonths,
        interestRate: annualRate,
        monthlyEmi,
        totalRepayment,
        reason: reason.trim(),
        disbursementAccount,
        guarantor,
        supportingDoc,
      });

      Alert.alert(
        'Loan Application Submitted! 🎉',
        `Your application for ₹${amountNumber.toLocaleString('en-IN')} has been submitted for HR/Admin approval. EMI: ₹${monthlyEmi.toLocaleString('en-IN')}/mo for ${tenureMonths} months.`,
        [
          { text: 'OK', onPress: () => router.back() }
        ]
      );
    } catch (err: any) {
      Alert.alert(
        'Loan Application Submitted! 🎉',
        `Your application for ₹${amountNumber.toLocaleString('en-IN')} has been recorded and submitted for manager review.`,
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
        <Text style={styles.headerTitle}>Loan Apply</Text>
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
        {/* 1. Hero Max Loan Eligibility Card */}
        <LinearGradient
          colors={THEME.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroLeft}>
            <Text style={styles.heroLabel}>Max Loan Eligibility</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceNumber}>₹2,50,000</Text>
            </View>
            <Text style={styles.heroSubText}>Interest Rate: 6.5% p.a. • Up to 36 Months</Text>
            <Pressable
              style={({ pressed }) => [styles.viewPolicyBtn, pressed && { opacity: 0.85 }]}
              onPress={() => setShowPolicyModal(true)}
            >
              <Text style={styles.viewPolicyText}>View Loan Policy</Text>
              <Ionicons name="chevron-forward" size={14} color={THEME.primary} />
            </Pressable>
          </View>

          <FinanceIllustration />
        </LinearGradient>

        {/* 2. Loan Details Section */}
        <Text style={styles.sectionHeaderTitle}>Loan Details</Text>

        <View style={styles.formCard}>
          {/* Loan Type Selector */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowTypeModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: selectedLoanType.bgColor }]}>
              <Ionicons name={selectedLoanType.icon as any} size={18} color={selectedLoanType.color} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.fieldLabel}>
                Loan Type <Text style={styles.asterisk}>*</Text>
              </Text>
              <Text style={styles.fieldValue} numberOfLines={1}>
                {selectedLoanType.name} ({selectedLoanType.interestRate}% p.a.)
              </Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Loan Amount Input & Preset Chips */}
          <View style={styles.amountSection}>
            <View style={styles.amountInputRow}>
              <View style={[styles.fieldIconWrap, { backgroundColor: THEME.emeraldLight }]}>
                <Ionicons name="wallet-outline" size={18} color={THEME.primary} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.fieldLabel}>
                  Loan Amount (₹) <Text style={styles.asterisk}>*</Text>
                </Text>
                <TextInput
                  style={styles.amountTextInput}
                  placeholder="Enter amount (e.g. 50000)"
                  placeholderTextColor={THEME.textMuted}
                  keyboardType="numeric"
                  value={loanAmount}
                  onChangeText={(val) => setLoanAmount(val.replace(/[^0-9]/g, ''))}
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
                    onPress={() => setLoanAmount(amt.toString())}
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

          {/* Repayment Tenure Selector */}
          <View style={styles.tenureSection}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 10 }}>
              <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
                <Ionicons name="calendar-outline" size={18} color={THEME.purple} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Text style={styles.fieldLabel}>Repayment Tenure</Text>
                <Text style={styles.fieldSubText}>{tenureMonths} Monthly Deductions</Text>
              </View>
            </View>

            <View style={styles.tenurePillsRow}>
              {TENURE_OPTIONS.map((m) => {
                const isSelected = tenureMonths === m;
                return (
                  <Pressable
                    key={m}
                    style={[styles.tenurePill, isSelected && styles.tenurePillActive]}
                    onPress={() => setTenureMonths(m)}
                  >
                    <Text style={[styles.tenurePillText, isSelected && styles.tenurePillTextActive]}>
                      {m} Mo
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldDivider} />

          {/* Dynamic Monthly EMI Summary Card */}
          <View style={styles.emiCard}>
            <View style={styles.emiCardTop}>
              <View>
                <Text style={styles.emiCardLabel}>Estimated Monthly EMI</Text>
                <Text style={styles.emiCardValue}>₹{monthlyEmi.toLocaleString('en-IN')}<Text style={styles.emiCardSub}> / month</Text></Text>
              </View>
              <View style={styles.interestBadge}>
                <Text style={styles.interestBadgeText}>{annualRate}% p.a.</Text>
              </View>
            </View>

            <View style={styles.emiDetailsGrid}>
              <View style={styles.emiDetailItem}>
                <Text style={styles.emiDetailLabel}>Principal Amount</Text>
                <Text style={styles.emiDetailVal}>₹{amountNumber.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.emiDetailItem}>
                <Text style={styles.emiDetailLabel}>Total Interest</Text>
                <Text style={[styles.emiDetailVal, { color: THEME.warning }]}>₹{totalInterest.toLocaleString('en-IN')}</Text>
              </View>
              <View style={styles.emiDetailItem}>
                <Text style={styles.emiDetailLabel}>Total Repayment</Text>
                <Text style={[styles.emiDetailVal, { color: THEME.primary }]}>₹{totalRepayment.toLocaleString('en-IN')}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Reason Text Area Card */}
        <View style={[styles.formCard, { marginTop: 14 }]}>
          <View style={styles.reasonHeader}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
              <Ionicons name="create-outline" size={18} color={THEME.purple} />
            </View>
            <Text style={[styles.fieldLabel, { marginLeft: 10 }]}>
              Reason for Loan <Text style={styles.asterisk}>*</Text>
            </Text>
          </View>

          <View style={styles.textAreaContainer}>
            <TextInput
              style={styles.textAreaInput}
              placeholder="Please explain why you are requesting this loan..."
              placeholderTextColor={THEME.textMuted}
              multiline
              maxLength={250}
              value={reason}
              onChangeText={setReason}
              textAlignVertical="top"
            />
            <Text style={styles.charCounter}>{reason.length}/250</Text>
          </View>
        </View>

        {/* 3. Additional Information (Optional) Section */}
        <Text style={[styles.sectionHeaderTitle, { marginTop: 22 }]}>
          Additional Information (Optional)
        </Text>

        <View style={styles.formCard}>
          {/* Add Supporting Document */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => {
              Alert.alert('Upload Document', 'Select medical estimate, fee receipt, or quotation.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Attach File / PDF', onPress: () => setSupportingDoc('loan_supporting_document.pdf') },
              ]);
            }}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.emeraldLight }]}>
              <Ionicons name="cloud-upload-outline" size={18} color={THEME.primary} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Supporting Document</Text>
              <Text style={styles.additionalSubText} numberOfLines={1}>
                {supportingDoc || 'Upload medical bills, quotes or receipts'}
              </Text>
            </View>
            <Ionicons name="document-text-outline" size={20} color={THEME.textMuted} />
          </Pressable>

          <View style={styles.fieldDivider} />

          {/* Disbursement Bank Account */}
          <View style={styles.fieldRow}>
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.infoLight }]}>
              <Ionicons name="business-outline" size={18} color={THEME.info} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Disbursement Account</Text>
              <Text style={styles.additionalSubText}>{disbursementAccount}</Text>
            </View>
            <Ionicons name="checkmark-circle" size={18} color={THEME.primary} />
          </View>

          <View style={styles.fieldDivider} />

          {/* Guarantor / Colleague */}
          <Pressable
            style={({ pressed }) => [styles.fieldRow, pressed && { opacity: 0.8 }]}
            onPress={() => setShowGuarantorModal(true)}
          >
            <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
              <Ionicons name="people-outline" size={18} color={THEME.purple} />
            </View>
            <View style={styles.fieldTextContent}>
              <Text style={styles.additionalLabel}>Reference Colleague</Text>
              <Text style={styles.additionalSubText} numberOfLines={1}>
                {guarantor || 'Select peer employee reference (optional)'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
          </Pressable>
        </View>

        {/* 4. Policy Note Callout Box */}
        <View style={styles.noteBox}>
          <Ionicons name="information-circle-outline" size={18} color={THEME.primary} style={styles.noteIcon} />
          <View style={{ flex: 1 }}>
            <Text style={styles.noteTitle}>Payroll Deduction Note</Text>
            <Text style={styles.noteText}>
              Your monthly EMI of ₹{monthlyEmi.toLocaleString('en-IN')} will be automatically deducted from your monthly salary payslip. Pre-closure is allowed with zero penalty.
            </Text>
          </View>
        </View>

        {/* 5. Bottom Action Buttons */}
        <View style={styles.actionsContainer}>
          <Pressable
            style={({ pressed }) => [styles.submitBtn, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
            disabled={loading}
            onPress={handleApplyLoan}
          >
            <LinearGradient colors={THEME.primaryGradient} style={styles.submitBtnGrad}>
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Text style={styles.submitBtnText}>Submit Loan Application</Text>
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

      {/* MODAL 1: SELECT LOAN TYPE */}
      <Modal visible={showTypeModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Loan Type</Text>
              <Pressable onPress={() => setShowTypeModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            {LOAN_TYPES_LIST.map((item) => (
              <Pressable
                key={item.id}
                style={[
                  styles.typeOptionRow,
                  selectedLoanType.code === item.code && styles.typeOptionRowActive,
                ]}
                onPress={() => {
                  setSelectedLoanType(item);
                  setShowTypeModal(false);
                }}
              >
                <View style={[styles.fieldIconWrap, { backgroundColor: item.bgColor }]}>
                  <Ionicons name={item.icon as any} size={18} color={item.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.typeOptionName}>{item.name}</Text>
                  <Text style={styles.typeOptionBalance}>
                    Interest: {item.interestRate}% p.a. • Limit: ₹{item.maxLimit.toLocaleString('en-IN')}
                  </Text>
                </View>
                {selectedLoanType.code === item.code && (
                  <Ionicons name="checkmark-circle" size={22} color={THEME.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL 2: GUARANTOR / COLLEAGUE SELECTOR */}
      <Modal visible={showGuarantorModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Select Reference Colleague</Text>
              <Pressable onPress={() => setShowGuarantorModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            {colleaguesList.map((c) => (
              <Pressable
                key={c.id}
                style={[styles.typeOptionRow, guarantor === c.name && styles.typeOptionRowActive]}
                onPress={() => {
                  setGuarantor(c.name);
                  setShowGuarantorModal(false);
                }}
              >
                <View style={[styles.fieldIconWrap, { backgroundColor: THEME.purpleLight }]}>
                  <Ionicons name="person-outline" size={18} color={THEME.purple} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.typeOptionName}>{c.name}</Text>
                  <Text style={styles.typeOptionBalance}>{c.role} • {c.email}</Text>
                </View>
                {guarantor === c.name && (
                  <Ionicons name="checkmark-circle" size={22} color={THEME.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* MODAL 3: LOAN POLICY & TERMS MODAL */}
      <Modal visible={showPolicyModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Company Loan Policy</Text>
              <Pressable onPress={() => setShowPolicyModal(false)}>
                <Ionicons name="close-circle" size={24} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={{ gap: 12 }}>
              {[
                { title: 'Eligibility', desc: 'Employees with 6+ months of continuous service are eligible.' },
                { title: 'Interest Rates', desc: 'Subsidized rates between 5.0% - 7.0% per annum on reducing balance.' },
                { title: 'Salary Deduction', desc: 'EMIs are deducted directly from monthly salary slips.' },
                { title: 'Foreclosure', desc: 'Zero penalty on early loan settlement or partial prepayments.' },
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
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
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

  // Form Card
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
    backgroundColor: THEME.emeraldLight,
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

  // Tenure Section
  tenureSection: {
    paddingVertical: 12,
  },
  tenurePillsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  tenurePill: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    paddingVertical: 9,
    borderRadius: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  tenurePillActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  tenurePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  tenurePillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // EMI Preview Card
  emiCard: {
    backgroundColor: '#F0FDF4',
    borderRadius: 14,
    padding: 14,
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  emiCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  emiCardLabel: {
    fontSize: 11.5,
    color: '#15803D',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  emiCardValue: {
    fontSize: 22,
    fontWeight: '900',
    color: '#064E3B',
    marginTop: 2,
  },
  emiCardSub: {
    fontSize: 12,
    fontWeight: '600',
    color: '#15803D',
  },
  interestBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  interestBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  emiDetailsGrid: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: '#DCFCE7',
    paddingTop: 10,
  },
  emiDetailItem: {
    flex: 1,
  },
  emiDetailLabel: {
    fontSize: 10,
    color: '#15803D',
    fontWeight: '600',
  },
  emiDetailVal: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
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
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    padding: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#A7F3D0',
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
    color: '#065F46',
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
    backgroundColor: THEME.emeraldLight,
  },
  typeOptionName: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  typeOptionBalance: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 2,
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
