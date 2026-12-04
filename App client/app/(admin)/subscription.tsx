import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const THEME = {
  headerGradient: ['#2563EB', '#4338CA', '#4F46E5'] as const,
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  error: '#DC2626',
  errorLight: '#FEE2E2',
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

const ALL_SAAS_FEATURES = [
  {
    key: 'payroll',
    title: 'Payroll & Automated Payslips',
    desc: 'Automated salary calculation, direct PDF payslips, TDS, and PF compliance.',
    icon: 'wallet-outline',
    color: '#16A34A',
    bg: '#DCFCE7',
  },
  {
    key: 'documents',
    title: 'Employee Document Storage',
    desc: 'Encrypted cloud storage for Aadhaar, PAN, offer letters, and contracts.',
    icon: 'document-text-outline',
    color: '#2563EB',
    bg: '#DBEAFE',
  },
  {
    key: 'geoFencing',
    title: 'Geo-Fenced Mobile Attendance',
    desc: 'Radius-based mobile check-in with GPS verification and selfie validation.',
    icon: 'location-outline',
    color: '#0284C7',
    bg: '#E0F2FE',
  },
  {
    key: 'recruitment',
    title: 'Recruitment & Candidate ATS',
    desc: 'Job vacancy manager, resume parser, multi-stage interviews, and offer letters.',
    icon: 'people-outline',
    color: '#7C3AED',
    bg: '#F3E8FF',
  },
  {
    key: 'performance',
    title: 'Performance Reviews & Goals',
    desc: '360° quarterly appraisals, KPI goal tracking, and promotion management.',
    icon: 'star-outline',
    color: '#EA580C',
    bg: '#FFEDD5',
  },
  {
    key: 'training',
    title: 'Training & Employee LMS Portal',
    desc: 'Onboarding courses, video training modules, quizzes, and certificates.',
    icon: 'school-outline',
    color: '#D97706',
    bg: '#FEF3C7',
  },
  {
    key: 'expenseManagement',
    title: 'Expense & Claim Management',
    desc: 'Multi-category reimbursement claims with receipt photo upload and approval rules.',
    icon: 'receipt-outline',
    color: '#059669',
    bg: '#D1FAE5',
  },
  {
    key: 'biometricSync',
    title: 'Biometric Scanner Hardware Sync',
    desc: 'Direct automated cloud synchronization with physical fingerprint/face devices.',
    icon: 'finger-print-outline',
    color: '#4F46E5',
    bg: '#EEF2FF',
  },
  {
    key: 'customReports',
    title: 'Advanced Analytics & Exports',
    desc: 'Custom workforce reports, attrition analytics, and instant Excel/PDF export.',
    icon: 'bar-chart-outline',
    color: '#9333EA',
    bg: '#FAF5FF',
  },
  {
    key: 'apiAccess',
    title: 'Developer REST API & Webhooks',
    desc: 'Enterprise REST API access with custom tokens and Zapier automation.',
    icon: 'code-slash-outline',
    color: '#334155',
    bg: '#F1F5F9',
  },
];

const SUGGESTED_PROMOS = [
  { code: 'ASTPL20', label: '20% OFF (Launch Special)' },
  { code: 'HRMS50', label: '50% OFF (Seasonal Voucher)' },
  { code: 'SAVE30', label: '30% OFF (Enterprise Deal)' },
  { code: 'WELCOME1000', label: 'Flat ₹1,000 OFF' },
];

export default function SubscriptionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [plans, setPlans] = useState<any[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');

  const [currentPlan, setCurrentPlan] = useState<any>({
    name: 'Enterprise Annual',
    price: '₹ 49,999 / year',
    totalSeats: 250,
    usedSeats: 11,
    renewalDate: '31 Dec 2026',
    status: 'Active',
    planCode: 'enterprise-annual',
  });

  // Modal State
  const [selectedPlanForUpgrade, setSelectedPlanForUpgrade] = useState<any>(null);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [showAddSeatsModal, setShowAddSeatsModal] = useState(false);
  const [additionalSeats, setAdditionalSeats] = useState('25');

  const [availablePromoCodes, setAvailablePromoCodes] = useState<any[]>(SUGGESTED_PROMOS);
  const [inputPromoCode, setInputPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<any>(null);
  const [validatingPromo, setValidatingPromo] = useState(false);
  const [promoError, setPromoError] = useState('');
  const [upgrading, setUpgrading] = useState(false);

  const fetchPlansAndSubscription = async () => {
    try {
      setLoading(true);
      const [plansRes, dashRes, promosRes]: any = await Promise.all([
        api.get(ENDPOINTS.PLANS.BASE),
        api.get(ENDPOINTS.DASHBOARD.ADMIN),
        api.get(ENDPOINTS.PROMOCODES.BASE).catch(() => ({ data: { data: [] } })),
      ]);

      const planList = plansRes?.data?.data || plansRes?.data;
      if (Array.isArray(planList) && planList.length > 0) {
        setPlans(planList);
      }

      if (dashRes?.data?.data) {
        const d = dashRes.data.data;
        setCurrentPlan((prev: any) => ({
          ...prev,
          usedSeats: d.totalEmployees || 11,
        }));
      }

      const pCodes = promosRes?.data?.data || promosRes?.data;
      if (Array.isArray(pCodes) && pCodes.length > 0) {
        setAvailablePromoCodes(
          pCodes.map((c: any) => ({
            code: c.code,
            label: c.discountType === 'percent' ? `${c.discountValue}% OFF` : `₹ ${c.discountValue} OFF`,
          }))
        );
      }
    } catch (err) {
      console.log('Error fetching plans:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlansAndSubscription();
  }, []);

  const handleOpenUpgrade = (plan: any) => {
    setSelectedPlanForUpgrade(plan);
    setAppliedPromo(null);
    setInputPromoCode('');
    setPromoError('');
    setShowUpgradeModal(true);
  };

  const handleApplyPromo = async (codeToApply?: string) => {
    const code = (codeToApply || inputPromoCode).trim().toUpperCase();
    if (!code) {
      setPromoError('Please enter a coupon code.');
      return;
    }

    if (!selectedPlanForUpgrade) return;

    try {
      setValidatingPromo(true);
      setPromoError('');

      const basePrice =
        billingCycle === 'yearly'
          ? (selectedPlanForUpgrade.yearlyPrice || selectedPlanForUpgrade.price || 49999)
          : (selectedPlanForUpgrade.monthlyPrice || selectedPlanForUpgrade.price || 4999);

      const isPerUser = (selectedPlanForUpgrade.billingModel || '').includes('per_user');

      const res: any = await api.post(ENDPOINTS.PROMOCODES.VALIDATE, {
        promoCode: code,
        basePrice,
        billingCycle,
        pricingType: isPerUser ? 'per_user' : 'flat',
      });

      if (res?.data?.data) {
        setAppliedPromo(res.data.data);
        setInputPromoCode(code);
        Alert.alert('Coupon Applied 🎉', res.data.data.message || 'Promo code applied successfully!');
      }
    } catch (err: any) {
      setPromoError(err?.response?.data?.message || 'Invalid or expired coupon code.');
      setAppliedPromo(null);
    } finally {
      setValidatingPromo(false);
    }
  };

  const handleConfirmUpgrade = async () => {
    if (!selectedPlanForUpgrade) return;
    try {
      setUpgrading(true);
      await new Promise((r) => setTimeout(r, 1000));
      setCurrentPlan((prev: any) => ({
        ...prev,
        name: selectedPlanForUpgrade.name,
        totalSeats: selectedPlanForUpgrade.maxEmployees || 250,
        planCode: selectedPlanForUpgrade.code,
      }));
      Alert.alert(
        'Subscription Activated',
        `Successfully subscribed to ${selectedPlanForUpgrade.name} (${billingCycle.toUpperCase()}).`
      );
      setShowUpgradeModal(false);
    } catch (_) {
      Alert.alert('Error', 'Unable to complete plan upgrade.');
    } finally {
      setUpgrading(false);
    }
  };

  const handleAddSeats = async () => {
    const count = parseInt(additionalSeats, 10);
    if (isNaN(count) || count <= 0) {
      Alert.alert('Invalid Input', 'Please enter a valid number of seats.');
      return;
    }

    try {
      setUpgrading(true);
      await new Promise((r) => setTimeout(r, 800));
      setCurrentPlan((prev: any) => ({
        ...prev,
        totalSeats: prev.totalSeats + count,
      }));
      Alert.alert('Seats Added', `Added ${count} seats. Total Capacity: ${currentPlan.totalSeats + count} seats.`);
      setShowAddSeatsModal(false);
      setAdditionalSeats('25');
    } catch (_) {
      Alert.alert('Error', 'Failed to add seats.');
    } finally {
      setUpgrading(false);
    }
  };

  const usedPercentage = Math.min(
    100,
    Math.round((currentPlan.usedSeats / currentPlan.totalSeats) * 100)
  );

  const basePriceForModal = selectedPlanForUpgrade
    ? (billingCycle === 'yearly'
        ? (selectedPlanForUpgrade.yearlyPrice || 49999)
        : (selectedPlanForUpgrade.monthlyPrice || 4999))
    : 0;

  const discountAmount = appliedPromo?.discountAmount || 0;
  const finalPrice = Math.max(0, basePriceForModal - discountAmount);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Header Banner */}
      <LinearGradient
        colors={THEME.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        <View style={styles.headerTopRow}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.headerTitle}>Subscription & Plans</Text>

          <Pressable
            style={styles.invoiceHeaderBtn}
            onPress={() =>
              Alert.alert('Tax Invoices', 'Showing verified GST tax invoices for your organization.')
            }
            hitSlop={10}
          >
            <Ionicons name="receipt-outline" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Hero Active Plan Card */}
        <View style={styles.activePlanHeroCard}>
          <View style={styles.planCardHeader}>
            <View>
              <View style={styles.planStatusPill}>
                <Ionicons name="checkmark-circle" size={12} color="#15803D" />
                <Text style={styles.planStatusPillText}>Active Subscription</Text>
              </View>
              <Text style={styles.heroPlanTitle}>{currentPlan.name}</Text>
            </View>

            <View style={styles.priceWrap}>
              <Text style={styles.priceText}>₹ 49,999</Text>
              <Text style={styles.pricePeriod}>/ year (Prepaid)</Text>
            </View>
          </View>

          {/* Seat Progress Bar */}
          <View style={styles.seatProgressSection}>
            <View style={styles.seatMetaRow}>
              <Text style={styles.seatMetaLabel}>Seat Capacity & Utilization</Text>
              <Text style={styles.seatMetaValue}>
                {currentPlan.usedSeats} / {currentPlan.totalSeats} ({usedPercentage}%)
              </Text>
            </View>

            <View style={styles.progressBarBg}>
              <LinearGradient
                colors={['#7C3AED', '#6366F1', '#3B82F6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={[styles.progressBarFill, { width: `${Math.max(usedPercentage, 6)}%` }]}
              />
            </View>

            <Text style={styles.seatsRemainingText}>
              {currentPlan.totalSeats - currentPlan.usedSeats} Seats available • Renews on{' '}
              {currentPlan.renewalDate}
            </Text>
          </View>

          {/* Action Row */}
          <View style={styles.planHeroActionRow}>
            <Pressable
              style={styles.addSeatsBtn}
              onPress={() => setShowAddSeatsModal(true)}
            >
              <Ionicons name="person-add" size={14} color="#FFFFFF" />
              <Text style={styles.addSeatsBtnText}>Add More Seats</Text>
            </Pressable>

            <Pressable
              style={styles.managePlanBtn}
              onPress={() =>
                Alert.alert(
                  'Auto-Renewal Active',
                  `Your enterprise subscription renews automatically on ${currentPlan.renewalDate}. Payment method: Corporate Visa ending in 4242.`
                )
              }
            >
              <Text style={styles.managePlanBtnText}>Auto-Renewal</Text>
            </Pressable>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Monthly vs Yearly Billing Switch with Discount Badge */}
        <View style={styles.billingToggleSection}>
          <View style={styles.toggleCard}>
            <Pressable
              style={[
                styles.toggleOptionBtn,
                billingCycle === 'monthly' && styles.toggleOptionBtnActive,
              ]}
              onPress={() => setBillingCycle('monthly')}
            >
              <Text
                style={[
                  styles.toggleOptionText,
                  billingCycle === 'monthly' && styles.toggleOptionTextActive,
                ]}
              >
                Monthly Billing
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.toggleOptionBtn,
                billingCycle === 'yearly' && styles.toggleOptionBtnActive,
              ]}
              onPress={() => setBillingCycle('yearly')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text
                  style={[
                    styles.toggleOptionText,
                    billingCycle === 'yearly' && styles.toggleOptionTextActive,
                  ]}
                >
                  Yearly Billing
                </Text>
                <View style={styles.saveBadgePill}>
                  <Text style={styles.saveBadgePillText}>SAVE 20-30%</Text>
                </View>
              </View>
            </Pressable>
          </View>
        </View>

        {/* 3. Available Plans List (Dynamic from MongoDB) */}
        <View style={styles.sectionHeaderRow}>
          <View>
            <Text style={styles.sectionHeaderTitle}>Select Subscription Tier</Text>
            <Text style={styles.sectionHeaderSub}>
              {billingCycle === 'yearly'
                ? 'Enjoy discounted annual pricing & upfront seat allocation'
                : 'Flexible monthly billing with cancel anytime terms'}
            </Text>
          </View>
        </View>

        {loading && plans.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={THEME.primary} />
            <Text style={styles.loadingText}>Fetching available plans from server...</Text>
          </View>
        ) : (
          <View style={styles.plansList}>
            {plans.map((p) => {
              const isCurrent = p.code === currentPlan.planCode || (p.name.includes('Enterprise') && currentPlan.name.includes('Enterprise'));
              const displayPrice =
                billingCycle === 'yearly'
                  ? (p.yearlyPrice ? `₹ ${Number(p.yearlyPrice).toLocaleString('en-IN')}` : `₹ ${Number(p.price).toLocaleString('en-IN')}`)
                  : (p.monthlyPrice ? `₹ ${Number(p.monthlyPrice).toLocaleString('en-IN')}` : `₹ ${Number(p.price).toLocaleString('en-IN')}`);

              const periodLabel = billingCycle === 'yearly' ? '/ year' : '/ month';
              const discountPercent = p.yearlyDiscountPercent || (billingCycle === 'yearly' ? 20 : 0);

              return (
                <View
                  key={p._id || p.code}
                  style={[
                    styles.planCard,
                    isCurrent && styles.planCardCurrent,
                    p.badge?.toLowerCase().includes('popular') && !isCurrent && styles.planCardPopular,
                  ]}
                >
                  <View style={styles.planCardTop}>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.planNameText}>{p.name}</Text>
                        {isCurrent ? (
                          <View style={styles.currentBadge}>
                            <Text style={styles.currentBadgeText}>CURRENT ACTIVE</Text>
                          </View>
                        ) : p.badge ? (
                          <View style={styles.popularBadge}>
                            <Text style={styles.popularBadgeText}>{p.badge}</Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={styles.planDescText}>{p.description}</Text>
                    </View>

                    <View style={styles.planPriceWrap}>
                      {billingCycle === 'yearly' && p.monthlyPrice && p.monthlyPrice * 12 > (p.yearlyPrice || p.price) ? (
                        <Text style={styles.strikePrice}>
                          ₹ {(p.monthlyPrice * 12).toLocaleString('en-IN')}
                        </Text>
                      ) : null}
                      <Text style={[styles.planCardPrice, { color: THEME.primary }]}>
                        {displayPrice}
                      </Text>
                      <Text style={styles.planCardPeriod}>{periodLabel}</Text>
                    </View>
                  </View>

                  {/* Seat & Discount Row */}
                  <View style={styles.planCardMetaRow}>
                    <View style={styles.planMetaItem}>
                      <Ionicons name="people-outline" size={14} color={THEME.textSecondary} />
                      <Text style={styles.planMetaText}>
                        {p.maxEmployees || 25} User Seats Included
                      </Text>
                    </View>

                    {billingCycle === 'yearly' && discountPercent > 0 ? (
                      <View style={styles.discountBadgePill}>
                        <Ionicons name="sparkles" size={12} color="#15803D" />
                        <Text style={styles.discountBadgePillText}>
                          {discountPercent}% Annual Discount Applied
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.planMetaItem}>
                        <Ionicons name="checkmark-circle-outline" size={14} color="#16A34A" />
                        <Text style={styles.planMetaText}>{p.highlight || 'Full Access'}</Text>
                      </View>
                    )}
                  </View>

                  {/* Action Button */}
                  <Pressable
                    style={[
                      styles.planActionBtn,
                      isCurrent ? styles.planActionBtnCurrent : styles.planActionBtnUpgrade,
                    ]}
                    onPress={() => handleOpenUpgrade(p)}
                  >
                    <Text
                      style={[
                        styles.planActionBtnText,
                        isCurrent && { color: THEME.textPrimary },
                      ]}
                    >
                      {isCurrent ? 'Active On This Plan' : `Upgrade to ${p.name}`}
                    </Text>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}

        {/* 4. Complete 10 SaaS Modules Feature Matrix */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardSectionTitle}>Enterprise Modules Included</Text>
              <Text style={styles.cardSectionSub}>
                10 of 10 Features Enabled on your Enterprise Plan
              </Text>
            </View>
          </View>

          {ALL_SAAS_FEATURES.map((feat, idx) => (
            <View
              key={feat.key}
              style={[
                styles.featureItemRow,
                idx === ALL_SAAS_FEATURES.length - 1 && { borderBottomWidth: 0 },
              ]}
            >
              <View style={[styles.featureIconBox, { backgroundColor: feat.bg }]}>
                <Ionicons name={feat.icon as any} size={20} color={feat.color} />
              </View>

              <View style={styles.featureTextWrap}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Text style={styles.featureTitleText}>{feat.title}</Text>
                  <View style={styles.includedPill}>
                    <Text style={styles.includedPillText}>Included ✓</Text>
                  </View>
                </View>
                <Text style={styles.featureDescText}>{feat.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* 5. Invoices & Receipts */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardSectionTitle}>Invoice & Tax Receipts</Text>
              <Text style={styles.cardSectionSub}>Download official GST compliant invoices</Text>
            </View>
          </View>

          <Pressable
            style={styles.invoiceRow}
            onPress={() => Alert.alert('Downloading Invoice', 'Downloading INV-2026-001.pdf')}
          >
            <View style={styles.invoiceIconBox}>
              <Ionicons name="document-text-outline" size={20} color="#2563EB" />
            </View>

            <View style={styles.invoiceInfoWrap}>
              <Text style={styles.invoiceIdText}>INV-2026-001</Text>
              <Text style={styles.invoiceSubText}>01 Jan 2026 • Enterprise Annual</Text>
            </View>

            <View style={{ alignItems: 'flex-end', marginRight: 8 }}>
              <Text style={styles.invoiceAmount}>₹ 49,999</Text>
              <Text style={styles.invoicePaidStatus}>Paid ✓</Text>
            </View>

            <Ionicons name="download-outline" size={20} color={THEME.primary} />
          </Pressable>
        </View>
      </ScrollView>

      {/* MODAL: UPGRADE CHECKOUT WITH PROMO CODE ENGINE */}
      <Modal visible={showUpgradeModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Plan Checkout & Summary</Text>
              <Pressable onPress={() => setShowUpgradeModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
              {selectedPlanForUpgrade && (
                <View style={styles.checkoutPlanCard}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                    <Text style={styles.checkoutPlanName}>{selectedPlanForUpgrade.name}</Text>
                    <View style={styles.billingPill}>
                      <Text style={styles.billingPillText}>
                        {billingCycle.toUpperCase()} BILLING
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.checkoutSeats}>
                    Includes {selectedPlanForUpgrade.maxEmployees || 250} Full User Seats
                  </Text>
                </View>
              )}

              {/* Promo Code Input Box */}
              <View style={styles.promoSectionWrap}>
                <Text style={styles.promoLabel}>Have a Promo / Coupon Code?</Text>

                <View style={styles.promoInputRow}>
                  <TextInput
                    style={styles.promoInput}
                    placeholder="e.g. ASTPL20, HRMS50"
                    value={inputPromoCode}
                    onChangeText={(txt) => {
                      setInputPromoCode(txt);
                      setPromoError('');
                    }}
                    autoCapitalize="characters"
                  />

                  <Pressable
                    style={[styles.applyPromoBtn, validatingPromo && { opacity: 0.7 }]}
                    onPress={() => handleApplyPromo()}
                    disabled={validatingPromo}
                  >
                    {validatingPromo ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={styles.applyPromoBtnText}>Apply</Text>
                    )}
                  </Pressable>
                </View>

                {promoError ? (
                  <Text style={styles.promoErrorText}>{promoError}</Text>
                ) : null}

                {appliedPromo ? (
                  <View style={styles.promoSuccessBox}>
                    <Ionicons name="checkmark-circle" size={16} color="#15803D" />
                    <Text style={styles.promoSuccessText}>
                      {appliedPromo.description} (-₹ {appliedPromo.discountAmount.toLocaleString('en-IN')})
                    </Text>
                  </View>
                ) : null}

                {/* Suggested Promo Chips */}
                <Text style={styles.suggestedTitle}>Available Coupon Deals:</Text>
                <View style={styles.suggestedPromosRow}>
                  {availablePromoCodes.map((s) => (
                    <Pressable
                      key={s.code}
                      style={styles.promoChip}
                      onPress={() => handleApplyPromo(s.code)}
                    >
                      <Text style={styles.promoChipCode}>{s.code}</Text>
                      <Text style={styles.promoChipLabel}>{s.label}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>

              {/* Price Calculation Summary */}
              <View style={styles.costBreakdownBox}>
                <View style={styles.costRow}>
                  <Text style={styles.costKey}>Base Plan Price ({billingCycle})</Text>
                  <Text style={styles.costVal}>₹ {basePriceForModal.toLocaleString('en-IN')}</Text>
                </View>

                {discountAmount > 0 ? (
                  <View style={styles.costRow}>
                    <Text style={[styles.costKey, { color: '#15803D', fontWeight: '700' }]}>
                      Promo Code Discount ({appliedPromo?.code})
                    </Text>
                    <Text style={[styles.costVal, { color: '#15803D', fontWeight: '700' }]}>
                      -₹ {discountAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.costRow}>
                  <Text style={styles.costKey}>GST (18% Tax)</Text>
                  <Text style={styles.costVal}>Included</Text>
                </View>

                <View style={[styles.costRow, styles.costTotalRow]}>
                  <Text style={styles.totalLabel}>Total Payable Amount</Text>
                  <Text style={styles.totalAmount}>₹ {finalPrice.toLocaleString('en-IN')}</Text>
                </View>
              </View>
            </ScrollView>

            <Pressable
              style={[styles.saveModalBtn, upgrading && { opacity: 0.7 }]}
              onPress={handleConfirmUpgrade}
              disabled={upgrading}
            >
              {upgrading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>
                  Confirm & Upgrade (₹ {finalPrice.toLocaleString('en-IN')})
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL: ADD MORE SEATS */}
      <Modal visible={showAddSeatsModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Add Additional Seats</Text>
              <Pressable onPress={() => setShowAddSeatsModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <Text style={styles.seatModalSub}>
              Current capacity: {currentPlan.totalSeats} seats. Select or enter how many seats to add:
            </Text>

            <View style={styles.seatPillsRow}>
              {['10', '25', '50', '100'].map((qty) => (
                <Pressable
                  key={qty}
                  style={[
                    styles.seatPillBtn,
                    additionalSeats === qty && styles.seatPillBtnActive,
                  ]}
                  onPress={() => setAdditionalSeats(qty)}
                >
                  <Text
                    style={[
                      styles.seatPillBtnText,
                      additionalSeats === qty && styles.seatPillBtnTextActive,
                    ]}
                  >
                    +{qty} Seats
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Seat Quantity</Text>
              <TextInput
                style={styles.modalInput}
                value={additionalSeats}
                onChangeText={setAdditionalSeats}
                keyboardType="number-pad"
              />
            </View>

            <Pressable
              style={[styles.saveModalBtn, upgrading && { opacity: 0.7 }]}
              onPress={handleAddSeats}
              disabled={upgrading}
            >
              {upgrading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Confirm Additional Seats</Text>
              )}
            </Pressable>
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

  // 1. Header Banner
  headerBanner: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  invoiceHeaderBtn: {
    padding: 4,
  },

  // Hero Active Plan Card
  activePlanHeroCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  planStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  planStatusPillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
  },
  heroPlanTitle: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  priceWrap: {
    alignItems: 'flex-end',
  },
  priceText: {
    fontSize: 18,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  pricePeriod: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 1,
  },

  // Seat Progress
  seatProgressSection: {
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.15)',
  },
  seatMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  seatMetaLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.9)',
  },
  seatMetaValue: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  progressBarBg: {
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressBarFill: {
    height: 8,
    borderRadius: 4,
  },
  seatsRemainingText: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.85)',
    fontWeight: '500',
  },

  // Plan Hero Action Row
  planHeroActionRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  addSeatsBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingVertical: 10,
  },
  addSeatsBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: THEME.primary,
  },
  managePlanBtn: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  managePlanBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Scroll Container
  scroll: {
    flex: 1,
    marginTop: -8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
    gap: 14,
  },

  // 2. Billing Toggle Section
  billingToggleSection: {
    alignItems: 'center',
  },
  toggleCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
    width: '100%',
  },
  toggleOptionBtn: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
  },
  toggleOptionBtnActive: {
    backgroundColor: '#F5F3FF',
  },
  toggleOptionText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  toggleOptionTextActive: {
    color: THEME.primary,
    fontWeight: '800',
  },
  saveBadgePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  saveBadgePillText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#15803D',
  },

  // 3. Plans Section
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  sectionHeaderSub: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  loadingBox: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: THEME.textSecondary,
    fontWeight: '600',
  },
  plansList: {
    gap: 12,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  planCardCurrent: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF5FF',
  },
  planCardPopular: {
    borderColor: '#2563EB',
  },
  planCardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  planNameText: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  currentBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  currentBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#15803D',
  },
  popularBadge: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  popularBadgeText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#2563EB',
  },
  planDescText: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 3,
  },
  planPriceWrap: {
    alignItems: 'flex-end',
  },
  strikePrice: {
    fontSize: 11.5,
    color: THEME.textMuted,
    textDecorationLine: 'line-through',
  },
  planCardPrice: {
    fontSize: 18,
    fontWeight: '900',
  },
  planCardPeriod: {
    fontSize: 10.5,
    color: THEME.textMuted,
  },
  planCardMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  planMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  planMetaText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  discountBadgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 5,
  },
  discountBadgePillText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
  },
  planActionBtn: {
    marginTop: 12,
    paddingVertical: 11,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planActionBtnUpgrade: {
    backgroundColor: THEME.primary,
  },
  planActionBtnCurrent: {
    backgroundColor: '#F1F5F9',
  },
  planActionBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // 4-5 Info Cards
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  cardSectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  cardSectionSub: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 2,
  },

  // Feature Matrix
  featureItemRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  featureIconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureTextWrap: {
    flex: 1,
    marginLeft: 12,
  },
  featureTitleText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  includedPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  includedPillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#15803D',
  },
  featureDescText: {
    fontSize: 11,
    color: THEME.textSecondary,
    marginTop: 2,
    lineHeight: 16,
  },

  // Invoices
  invoiceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
  },
  invoiceIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  invoiceInfoWrap: {
    flex: 1,
    marginLeft: 12,
  },
  invoiceIdText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  invoiceSubText: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 1,
  },
  invoiceAmount: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  invoicePaidStatus: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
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
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  checkoutPlanCard: {
    backgroundColor: '#FAF5FF',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: '#DDD6FE',
    marginBottom: 14,
  },
  checkoutPlanName: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  billingPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  billingPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  checkoutSeats: {
    fontSize: 12,
    color: THEME.textSecondary,
    marginTop: 4,
  },

  // Promo Section
  promoSectionWrap: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  promoLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
    marginBottom: 8,
  },
  promoInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  promoInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: THEME.textPrimary,
    fontWeight: '700',
  },
  applyPromoBtn: {
    backgroundColor: THEME.primary,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyPromoBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  promoErrorText: {
    fontSize: 11,
    color: '#DC2626',
    marginTop: 6,
    fontWeight: '600',
  },
  promoSuccessBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 8,
  },
  promoSuccessText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#15803D',
  },
  suggestedTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textMuted,
    marginTop: 10,
    marginBottom: 6,
  },
  suggestedPromosRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  promoChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  promoChipCode: {
    fontSize: 10.5,
    fontWeight: '800',
    color: THEME.primary,
  },
  promoChipLabel: {
    fontSize: 9.5,
    color: THEME.textSecondary,
  },

  // Cost Breakdown
  costBreakdownBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 8,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  costKey: {
    fontSize: 12,
    color: THEME.textSecondary,
  },
  costVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  costTotalRow: {
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingTop: 8,
    marginTop: 4,
  },
  totalLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '900',
    color: THEME.primary,
  },

  // Save / Action
  saveModalBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
  },
  saveModalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Add Seats Modal
  seatModalSub: {
    fontSize: 12.5,
    color: THEME.textSecondary,
    marginBottom: 14,
  },
  seatPillsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  seatPillBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: THEME.border,
    alignItems: 'center',
  },
  seatPillBtnActive: {
    backgroundColor: '#F5F3FF',
    borderColor: THEME.primary,
  },
  seatPillBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  seatPillBtnTextActive: {
    color: THEME.primary,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: THEME.textPrimary,
  },
});
