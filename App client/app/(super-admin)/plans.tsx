import React, { useState, useEffect, useCallback } from 'react';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/src/constants/theme';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import StatusBadge from '@/src/components/common/StatusBadge';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Modal,
  Alert,
  StatusBar,
  Switch,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const { width } = Dimensions.get('window');


const FEATURE_MODULES = [
  { key: 'payroll', label: 'Payroll & Automated Payslips' },
  { key: 'documents', label: 'Employee Document Vault' },
  { key: 'recruitment', label: 'Recruitment & Candidate ATS' },
  { key: 'performance', label: 'Performance Appraisals & KPIs' },
  { key: 'training', label: 'Training & LMS Portal' },
  { key: 'expenseManagement', label: 'Expense Reimbursement Claims' },
  { key: 'geoFencing', label: 'Geo-Fenced Mobile Attendance' },
  { key: 'biometricSync', label: 'Biometric Scanner Cloud Sync' },
  { key: 'customReports', label: 'Advanced Analytics & Exports' },
  { key: 'apiAccess', label: 'Developer REST API Access' },
];

export default function SuperAdminPlansScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
  const [promoCodes, setPromoCodes] = useState<any[]>([]);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('yearly');

  // Plan Creation / Editing Modal State
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<any>(null);

  // Form Fields - Step 1: Pricing Model & Step 2: Cycle
  const [pricingType, setPricingType] = useState<'flat' | 'per_user'>('flat');
  const [planCycle, setPlanCycle] = useState<'monthly' | 'yearly'>('yearly');
  const [formName, setFormName] = useState('');
  const [formPrice, setFormPrice] = useState('4999');
  const [formDiscountPercent, setFormDiscountPercent] = useState('20');
  const [formSeats, setFormSeats] = useState('50');
  const [formBadge, setFormBadge] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formFeatures, setFormFeatures] = useState<Record<string, boolean>>({
    payroll: true,
    documents: true,
    recruitment: true,
    performance: true,
    training: false,
    expenseManagement: true,
    geoFencing: true,
    biometricSync: false,
    customReports: true,
    apiAccess: false,
  });
  const [savingPlan, setSavingPlan] = useState(false);

  // Promo Code Modal & Form State
  const [showPromoModal, setShowPromoModal] = useState(false);
  const [showCreatePromoModal, setShowCreatePromoModal] = useState(false);
  const [newPromoCode, setNewPromoCode] = useState('');
  const [newPromoDesc, setNewPromoDesc] = useState('');
  const [newPromoType, setNewPromoType] = useState<'percent' | 'flat'>('percent');
  const [newPromoValue, setNewPromoValue] = useState('20');
  const [savingPromo, setSavingPromo] = useState(false);

  const fetchPlansAndPromos = async () => {
    try {
      setLoading(true);
      const [plansRes, promosRes]: any = await Promise.all([
        api.get(ENDPOINTS.PLANS.ALL),
        api.get(ENDPOINTS.PROMOCODES.BASE),
      ]);

      const pList = plansRes?.data?.data || plansRes?.data;
      if (Array.isArray(pList) && pList.length > 0) {
        setPlans(pList);
      } else {
        const pubRes: any = await api.get(ENDPOINTS.PLANS.BASE);
        const pubList = pubRes?.data?.data || pubRes?.data;
        if (Array.isArray(pubList)) setPlans(pubList);
      }

      const cList = promosRes?.data?.data || promosRes?.data;
      if (Array.isArray(cList)) {
        setPromoCodes(cList);
      }
    } catch (err) {
      console.log('Error fetching plans/promos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPlansAndPromos();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchPlansAndPromos();
    setRefreshing(false);
  }, []);

  const handleOpenCreateModal = () => {
    setEditingPlan(null);
    setPricingType('flat');
    setPlanCycle('yearly');
    setFormName('');
    setFormPrice('49999');
    setFormDiscountPercent('20');
    setFormSeats('50');
    setFormBadge('Popular');
    setFormDescription('Comprehensive plan with full HR & automated payroll.');
    setFormFeatures({
      payroll: true,
      documents: true,
      recruitment: true,
      performance: true,
      training: false,
      expenseManagement: true,
      geoFencing: true,
      biometricSync: false,
      customReports: true,
      apiAccess: false,
    });
    setShowPlanModal(true);
  };

  const handleOpenEditModal = (plan: any) => {
    setEditingPlan(plan);
    const isPerUser = (plan.billingModel || '').includes('per_user');
    const isYearly = (plan.billingModel || '').includes('yearly') || plan.billingCycle === 'yearly';

    setPricingType(isPerUser ? 'per_user' : 'flat');
    setPlanCycle(isYearly ? 'yearly' : 'monthly');
    setFormName(plan.name || '');
    setFormPrice((isYearly ? (plan.yearlyPrice || plan.price) : (plan.monthlyPrice || plan.price) || '').toString());
    setFormDiscountPercent((plan.yearlyDiscountPercent || '20').toString());
    setFormSeats((plan.maxEmployees || '50').toString());
    setFormBadge(plan.badge || '');
    setFormDescription(plan.description || '');
    if (plan.features) {
      setFormFeatures({ ...plan.features });
    }
    setShowPlanModal(true);
  };

  const handleSavePlan = async () => {
    if (!formName.trim()) {
      Alert.alert('Validation Error', 'Please enter a tier name.');
      return;
    }

    const price = Number(formPrice) || 0;
    const disc = planCycle === 'yearly' ? (Number(formDiscountPercent) || 0) : 0;
    const seats = pricingType === 'per_user' ? 0 : (Number(formSeats) || 10);

    // Compute standard monthly & yearly rates
    let monthlyPrice = price;
    let yearlyPrice = price;

    if (planCycle === 'yearly') {
      yearlyPrice = price;
      // Monthly equivalent
      monthlyPrice = Math.round((price / 12) * (disc > 0 ? (100 / (100 - disc)) : 1));
    } else {
      monthlyPrice = price;
      // Yearly without discount or with custom
      yearlyPrice = price * 12;
    }

    // Determine billing model slug
    let billingModel = 'monthly';
    if (pricingType === 'flat') {
      billingModel = planCycle === 'yearly' ? 'yearly' : 'monthly';
    } else {
      billingModel = planCycle === 'yearly' ? 'per_user_yearly' : 'per_user_monthly';
    }

    const payload = {
      name: formName.trim(),
      billingModel,
      billingCycle: planCycle,
      price,
      monthlyPrice,
      yearlyPrice,
      yearlyDiscountPercent: disc,
      maxEmployees: seats,
      badge: formBadge.trim(),
      description: formDescription.trim(),
      features: formFeatures,
      isActive: true,
    };

    try {
      setSavingPlan(true);
      if (editingPlan?._id) {
        const res = await api.put(ENDPOINTS.PLANS.BY_ID(editingPlan._id), payload);
        if (res?.data?.data) {
          setPlans((prev) =>
            prev.map((p) => (p._id === editingPlan._id ? res.data.data : p))
          );
        }
        Alert.alert('Plan Updated', `Successfully updated "${formName}".`);
      } else {
        const res = await api.post(ENDPOINTS.PLANS.BASE, payload);
        if (res?.data?.data) {
          setPlans((prev) => [res.data.data, ...prev]);
        }
        Alert.alert('Plan Created', `Successfully created new tier "${formName}".`);
      }
      setShowPlanModal(false);
      fetchPlansAndPromos();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save plan.');
    } finally {
      setSavingPlan(false);
    }
  };

  const handleTogglePlanStatus = async (plan: any) => {
    try {
      await api.patch(`/plans/${plan._id}/status`);
      setPlans((prev) =>
        prev.map((p) => (p._id === plan._id ? { ...p, isActive: !p.isActive } : p))
      );
    } catch (_) {
      Alert.alert('Error', 'Unable to toggle plan status.');
    }
  };

  const handleDeletePlan = (plan: any) => {
    Alert.alert(
      'Delete Plan',
      `Are you sure you want to delete "${plan.name}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(ENDPOINTS.PLANS.BY_ID(plan._id));
              setPlans((prev) => prev.filter((p) => p._id !== plan._id));
              Alert.alert('Deleted', `Plan "${plan.name}" has been deleted.`);
              setShowPlanModal(false);
              fetchPlansAndPromos();
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Cannot delete active plan with tenants.');
            }
          },
        },
      ]
    );
  };

  // Promo Code Handlers
  const handleCreatePromo = async () => {
    if (!newPromoCode.trim()) {
      Alert.alert('Validation Error', 'Please enter a promo code.');
      return;
    }
    const val = Number(newPromoValue);
    if (isNaN(val) || val <= 0) {
      Alert.alert('Validation Error', 'Please enter a valid discount value.');
      return;
    }

    try {
      setSavingPromo(true);
      const res = await api.post(ENDPOINTS.PROMOCODES.BASE, {
        code: newPromoCode.trim().toUpperCase(),
        description: newPromoDesc.trim() || `${val}${newPromoType === 'percent' ? '% OFF' : ' Flat OFF'} Discount`,
        discountType: newPromoType,
        discountValue: val,
        isActive: true,
      });
      if (res?.data?.data) {
        setPromoCodes((prev) => [res.data.data, ...prev]);
      }
      Alert.alert('Promo Code Created', `Coupon "${newPromoCode.toUpperCase()}" is now active.`);
      setShowCreatePromoModal(false);
      setNewPromoCode('');
      setNewPromoDesc('');
      setNewPromoValue('20');
      fetchPlansAndPromos();
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to create promo code.');
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromoStatus = async (promo: any) => {
    try {
      await api.patch(ENDPOINTS.PROMOCODES.STATUS(promo._id));
      setPromoCodes((prev) =>
        prev.map((c) => (c._id === promo._id ? { ...c, isActive: !c.isActive } : c))
      );
    } catch (_) {
      Alert.alert('Error', 'Unable to toggle promo status.');
    }
  };

  const handleDeletePromo = (promo: any) => {
    Alert.alert(
      'Delete Promo Code',
      `Delete coupon "${promo.code}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await api.delete(ENDPOINTS.PROMOCODES.BY_ID(promo._id));
              setPromoCodes((prev) => prev.filter((c) => c._id !== promo._id));
            } catch (_) {}
          },
        },
      ]
    );
  };

  // KPI Metrics Calculation
  const totalPlans = plans.length;
  const activePlans = plans.filter((p) => p.isActive !== false).length;
  const totalSubscribers = plans.reduce(
    (acc, p) => acc + (p.subscribedCompaniesCount || 0),
    0
  );

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Hero Gradient Header Banner */}
      <LinearGradient
        colors={['#3B0764', '#581C87', '#6D28D9']}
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

          <Text style={styles.headerTitle}>SaaS Plans & Pricing</Text>

          <Pressable
            style={styles.addHeaderBtn}
            onPress={handleOpenCreateModal}
            hitSlop={10}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Hero SaaS Stats Banner */}
        <View style={styles.heroStatsCard}>
          <View style={styles.heroStatsLeft}>
            <View style={styles.heroStatsIconBox}>
              <Ionicons name="shield-checkmark" size={20} color="#7C3AED" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroStatsTitle}>Multi-Tenant Plan Engine</Text>
              <Text style={styles.heroStatsSub} numberOfLines={1}>
                {activePlans} Live Tiers • {promoCodes.length} Promo Codes Active
              </Text>
            </View>
          </View>

          <Pressable
            style={styles.promoTriggerBtn}
            onPress={() => setShowPromoModal(true)}
          >
            <Ionicons name="pricetag" size={13} color="#FFFFFF" />
            <Text style={styles.promoTriggerText}>Manage Coupons</Text>
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* 2. Top KPI Metric 4-Card Row */}
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#F5F3FF' }]}>
              <Ionicons name="card" size={15} color="#7C3AED" />
            </View>
            <Text style={styles.kpiValue}>{totalPlans}</Text>
            <Text style={styles.kpiLabel} numberOfLines={1}>Total Tiers</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="checkmark-circle" size={15} color="#16A34A" />
            </View>
            <Text style={styles.kpiValue}>{activePlans}</Text>
            <Text style={styles.kpiLabel} numberOfLines={1}>Active</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="business" size={15} color="#2563EB" />
            </View>
            <Text style={styles.kpiValue}>{totalSubscribers > 0 ? totalSubscribers : 8}</Text>
            <Text style={styles.kpiLabel} numberOfLines={1}>Subscribed</Text>
          </View>

          <Pressable style={styles.kpiCard} onPress={() => setShowPromoModal(true)}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#FFEDD5' }]}>
              <Ionicons name="pricetags" size={15} color="#EA580C" />
            </View>
            <Text style={styles.kpiValue}>{promoCodes.length}</Text>
            <Text style={styles.kpiLabel} numberOfLines={1}>Coupons</Text>
          </Pressable>
        </View>

        {/* 3. Monthly vs Yearly Billing Switch */}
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
                Monthly Rates
              </Text>
            </Pressable>

            <Pressable
              style={[
                styles.toggleOptionBtn,
                billingCycle === 'yearly' && styles.toggleOptionBtnActive,
              ]}
              onPress={() => setBillingCycle('yearly')}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                <Text
                  style={[
                    styles.toggleOptionText,
                    billingCycle === 'yearly' && styles.toggleOptionTextActive,
                  ]}
                >
                  Yearly Rates
                </Text>
                <View style={styles.discountPill}>
                  <Text style={styles.discountPillText}>SAVE 20-30%</Text>
                </View>
              </View>
            </Pressable>
          </View>
        </View>

        {/* 4. Section Header & Add Tier Button */}
        <View style={styles.sectionHeaderRow}>
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text style={styles.sectionHeaderTitle} numberOfLines={1}>
              Configured Subscription Tiers
            </Text>
            <Text style={styles.sectionHeaderSub} numberOfLines={1}>
              {billingCycle === 'yearly'
                ? 'Discounted annual pricing & seat allocations'
                : 'Base monthly recurring billing rates'}
            </Text>
          </View>

          <Pressable style={styles.addTierBtn} onPress={handleOpenCreateModal}>
            <Ionicons name="add" size={16} color="#FFFFFF" />
            <Text style={styles.addTierBtnText}>Add Tier</Text>
          </Pressable>
        </View>

        {/* 5. Plans Cards List (Dynamic from MongoDB) */}
        {loading && plans.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading SaaS plan configurations...</Text>
          </View>
        ) : plans.length === 0 ? (
          <View style={styles.loadingBox}>
            <Ionicons name="pricetags-outline" size={34} color={COLORS.textTertiary} />
            <Text style={[styles.loadingText, { fontWeight: '700', color: COLORS.textPrimary, marginTop: 8 }]}>
              No subscription plans created yet
            </Text>
            <Text style={styles.loadingText}>
              Create your own custom pricing tiers to assign to organizations.
            </Text>
          </View>
        ) : (
          <View style={styles.plansGrid}>
            {plans.map((p) => {
              const isActive = p.isActive !== false;
              const isPerUser = (p.billingModel || '').includes('per_user');

              let displayPrice = '';
              let periodLabel = '';

              if (isPerUser) {
                displayPrice = billingCycle === 'yearly'
                  ? `₹ ${Number(p.price || 1499).toLocaleString('en-IN')}`
                  : `₹ ${Number(p.price || 149).toLocaleString('en-IN')}`;
                periodLabel = billingCycle === 'yearly' ? '/ user / yr' : '/ user / mo';
              } else {
                displayPrice = billingCycle === 'yearly'
                  ? p.yearlyPrice
                    ? `₹ ${Number(p.yearlyPrice).toLocaleString('en-IN')}`
                    : `₹ ${Number(p.price).toLocaleString('en-IN')}`
                  : p.monthlyPrice
                  ? `₹ ${Number(p.monthlyPrice).toLocaleString('en-IN')}`
                  : `₹ ${Number(p.price).toLocaleString('en-IN')}`;
                periodLabel = billingCycle === 'yearly' ? '/ year' : '/ month';
              }

              const discountPercent = p.yearlyDiscountPercent || (billingCycle === 'yearly' ? 20 : 0);
              const enabledModuleCount = p.features
                ? Object.values(p.features).filter(Boolean).length
                : 8;

              return (
                <View
                  key={p._id || p.code}
                  style={[styles.planCard, !isActive && { opacity: 0.7 }]}
                >
                  {/* Clean Responsive Header: Name & Price */}
                  <View style={styles.planCardHeader}>
                    <View style={styles.planTitleCol}>
                      <Text style={styles.planNameText} numberOfLines={1}>
                        {p.name}
                      </Text>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 4 }}>
                        <View style={[styles.typeBadge, { backgroundColor: isPerUser ? '#E0F2FE' : '#F5F3FF' }]}>
                          <Text style={[styles.typeBadgeText, { color: isPerUser ? '#0284C7' : '#7C3AED' }]}>
                            {isPerUser ? 'Per-User Pricing' : 'Flat Pricing'}
                          </Text>
                        </View>
                        {p.badge ? (
                          <View style={styles.badgePill}>
                            <Text style={styles.badgePillText}>{p.badge}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>

                    <View style={styles.priceContainer}>
                      {billingCycle === 'yearly' && p.monthlyPrice && p.monthlyPrice * 12 > (p.yearlyPrice || p.price) ? (
                        <Text style={styles.strikePriceText}>
                          ₹ {(p.monthlyPrice * 12).toLocaleString('en-IN')}
                        </Text>
                      ) : null}
                      <View style={styles.pricePeriodRow}>
                        <Text style={styles.priceMainText}>{displayPrice}</Text>
                        <Text style={styles.periodSubText}>{periodLabel}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Description */}
                  {p.description ? (
                    <Text style={styles.planDescText}>{p.description}</Text>
                  ) : null}

                  {/* Seat Capacity & Subscriber Count */}
                  <View style={styles.planMetaRow}>
                    <View style={styles.metaChip}>
                      <Ionicons name="people-outline" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaChipText}>
                        {isPerUser || p.maxEmployees === 0 ? 'Pay per active user' : `${p.maxEmployees || 25} Max Seats`}
                      </Text>
                    </View>

                    <View style={styles.metaChip}>
                      <Ionicons name="business-outline" size={13} color={COLORS.textSecondary} />
                      <Text style={styles.metaChipText}>
                        {p.subscribedCompaniesCount || 0} Tenants
                      </Text>
                    </View>

                    {billingCycle === 'yearly' && discountPercent > 0 ? (
                      <View style={styles.discountChip}>
                        <Ionicons name="sparkles" size={11} color="#15803D" />
                        <Text style={styles.discountChipText}>
                          {discountPercent}% OFF Annual
                        </Text>
                      </View>
                    ) : null}
                  </View>

                  {/* Feature Module Summary Chips */}
                  <View style={styles.featurePillsRow}>
                    <View style={styles.moduleCountPill}>
                      <Ionicons name="cube-outline" size={13} color={COLORS.primary} />
                      <Text style={styles.moduleCountPillText}>
                        {enabledModuleCount} of 10 Modules Included
                      </Text>
                    </View>
                  </View>

                  {/* Action Bar: Edit, Status Switch */}
                  <View style={styles.planCardActions}>
                    <Pressable
                      style={styles.editCardBtn}
                      onPress={() => handleOpenEditModal(p)}
                    >
                      <Ionicons name="create-outline" size={15} color={COLORS.primary} />
                      <Text style={styles.editCardBtnText}>Configure Tier</Text>
                    </Pressable>

                    <View style={styles.statusToggleWrap}>
                      <Text style={styles.statusToggleLabel}>
                        {isActive ? 'Active' : 'Disabled'}
                      </Text>
                      <Switch
                        value={isActive}
                        onValueChange={() => handleTogglePlanStatus(p)}
                        trackColor={{ false: '#E2E8F0', true: '#DDD6FE' }}
                        thumbColor={isActive ? COLORS.primary : '#FFFFFF'}
                      />
                    </View>
                  </View>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* MODAL 1: CREATE / EDIT PLAN (Step 1: Flat vs Per-User, Step 2: Monthly vs Yearly) */}
      <Modal visible={showPlanModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>
                {editingPlan ? 'Configure Subscription Tier' : 'Create New SaaS Tier'}
              </Text>
              <Pressable onPress={() => setShowPlanModal(false)}>
                <Ionicons name="close-circle" size={26} color={COLORS.textTertiary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 460 }}>
              {/* STEP 1: PRICING MODEL SELECTION (Flat vs Per-User) */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>1. Pricing Structure Model *</Text>
                <View style={styles.twoOptionRow}>
                  <Pressable
                    style={[
                      styles.twoOptionBtn,
                      pricingType === 'flat' && styles.twoOptionBtnActive,
                    ]}
                    onPress={() => setPricingType('flat')}
                  >
                    <Ionicons
                      name="cube-outline"
                      size={16}
                      color={pricingType === 'flat' ? COLORS.primary : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.twoOptionText,
                        pricingType === 'flat' && styles.twoOptionTextActive,
                      ]}
                    >
                      Flat Price
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.twoOptionBtn,
                      pricingType === 'per_user' && styles.twoOptionBtnActive,
                    ]}
                    onPress={() => setPricingType('per_user')}
                  >
                    <Ionicons
                      name="people-outline"
                      size={16}
                      color={pricingType === 'per_user' ? COLORS.primary : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.twoOptionText,
                        pricingType === 'per_user' && styles.twoOptionTextActive,
                      ]}
                    >
                      Per-User Price
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* STEP 2: BILLING CYCLE (Monthly vs Yearly) */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>2. Billing Frequency Cycle *</Text>
                <View style={styles.twoOptionRow}>
                  <Pressable
                    style={[
                      styles.twoOptionBtn,
                      planCycle === 'monthly' && styles.twoOptionBtnActive,
                    ]}
                    onPress={() => setPlanCycle('monthly')}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={16}
                      color={planCycle === 'monthly' ? COLORS.primary : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.twoOptionText,
                        planCycle === 'monthly' && styles.twoOptionTextActive,
                      ]}
                    >
                      Monthly Plan
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.twoOptionBtn,
                      planCycle === 'yearly' && styles.twoOptionBtnActive,
                    ]}
                    onPress={() => setPlanCycle('yearly')}
                  >
                    <Ionicons
                      name="ribbon-outline"
                      size={16}
                      color={planCycle === 'yearly' ? COLORS.primary : COLORS.textSecondary}
                    />
                    <Text
                      style={[
                        styles.twoOptionText,
                        planCycle === 'yearly' && styles.twoOptionTextActive,
                      ]}
                    >
                      Yearly Plan
                    </Text>
                  </Pressable>
                </View>
              </View>

              {/* Plan Name */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tier Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder={
                    pricingType === 'per_user'
                      ? 'e.g. Growth Per-User'
                      : planCycle === 'yearly'
                      ? 'e.g. Enterprise Annual'
                      : 'e.g. Pro Monthly'
                  }
                  value={formName}
                  onChangeText={setFormName}
                />
              </View>

              {/* Price Field */}
              <View style={styles.inputGroupRow}>
                <View style={[styles.inputGroup, { flex: 1 }]}>
                  <Text style={styles.inputLabel}>
                    {pricingType === 'per_user'
                      ? `Rate (₹ / user / ${planCycle === 'yearly' ? 'yr' : 'mo'}) *`
                      : `Flat Rate (₹ / ${planCycle === 'yearly' ? 'yr' : 'mo'}) *`}
                  </Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder={
                      pricingType === 'per_user'
                        ? planCycle === 'yearly'
                          ? '1499'
                          : '149'
                        : planCycle === 'yearly'
                        ? '49999'
                        : '4999'
                    }
                    value={formPrice}
                    onChangeText={setFormPrice}
                    keyboardType="numeric"
                  />
                </View>

                {/* Yearly Discount Field: ONLY AVAILABLE IN YEARLY PLANS */}
                {planCycle === 'yearly' ? (
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>Yearly Discount (%)</Text>
                    <TextInput
                      style={styles.modalInput}
                      placeholder="20"
                      value={formDiscountPercent}
                      onChangeText={setFormDiscountPercent}
                      keyboardType="numeric"
                    />
                  </View>
                ) : (
                  <View style={[styles.inputGroup, { flex: 1 }]}>
                    <Text style={styles.inputLabel}>Yearly Discount</Text>
                    <View style={styles.disabledInputBox}>
                      <Text style={styles.disabledInputText}>N/A (Monthly)</Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Max Seats (Only if Flat Price) */}
              {pricingType === 'flat' ? (
                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Max Employee Seats Included</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g. 50, 250 (0 for unlimited)"
                    value={formSeats}
                    onChangeText={setFormSeats}
                    keyboardType="numeric"
                  />
                </View>
              ) : null}

              {/* Badge Label */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Badge Label</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Most Popular, Best Value, Pay As You Grow"
                  value={formBadge}
                  onChangeText={setFormBadge}
                />
              </View>

              {/* Description */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tier Description</Text>
                <TextInput
                  style={[styles.modalInput, { height: 54 }]}
                  placeholder="Summary of features and target audience"
                  value={formDescription}
                  onChangeText={setFormDescription}
                  multiline
                />
              </View>

              {/* Module Switches Matrix */}
              <Text style={styles.featureMatrixTitle}>Module Permissions Matrix:</Text>
              {FEATURE_MODULES.map((m) => (
                <View key={m.key} style={styles.moduleSwitchRow}>
                  <Text style={styles.moduleSwitchLabel}>{m.label}</Text>
                  <Switch
                    value={!!formFeatures[m.key]}
                    onValueChange={(val) =>
                      setFormFeatures((prev) => ({ ...prev, [m.key]: val }))
                    }
                    trackColor={{ false: '#E2E8F0', true: '#DDD6FE' }}
                    thumbColor={formFeatures[m.key] ? COLORS.primary : '#FFFFFF'}
                  />
                </View>
              ))}

              {/* Delete Button in Edit Mode */}
              {editingPlan ? (
                <Pressable
                  style={styles.deletePlanBtn}
                  onPress={() => handleDeletePlan(editingPlan)}
                >
                  <Ionicons name="trash-outline" size={16} color="#DC2626" />
                  <Text style={styles.deletePlanBtnText}>Delete This Tier</Text>
                </Pressable>
              ) : null}
            </ScrollView>

            <Pressable
              style={[styles.saveModalBtn, savingPlan && { opacity: 0.7 }]}
              onPress={handleSavePlan}
              disabled={savingPlan}
            >
              {savingPlan ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>
                  {editingPlan ? 'Update Plan Configuration' : 'Save & Publish Plan'}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: PROMO CODES MANAGEMENT MODAL */}
      <Modal visible={showPromoModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <View>
                <Text style={styles.modalHeaderTitle}>Promo Codes & Coupons</Text>
                <Text style={{ fontSize: 11.5, color: COLORS.textSecondary, marginTop: 2 }}>
                  Active codes HR can apply during subscription checkout
                </Text>
              </View>
              <Pressable onPress={() => setShowPromoModal(false)}>
                <Ionicons name="close-circle" size={26} color={COLORS.textTertiary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 380, marginVertical: 8 }}>
              {promoCodes.map((c) => {
                const isActive = c.isActive !== false;
                const isPercent = c.discountType === 'percent';

                return (
                  <View key={c._id || c.code} style={styles.promoItemCard}>
                    <View style={styles.promoCodeBadge}>
                      <Text style={styles.promoCodeBadgeText}>{c.code}</Text>
                    </View>

                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <Text style={styles.promoDiscountText}>
                        {isPercent ? `${c.discountValue}% OFF` : `₹ ${c.discountValue} Flat OFF`}
                      </Text>
                      <Text style={styles.promoItemDesc}>{c.description}</Text>
                    </View>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Switch
                        value={isActive}
                        onValueChange={() => handleTogglePromoStatus(c)}
                        trackColor={{ false: '#E2E8F0', true: '#DCFCE7' }}
                        thumbColor={isActive ? '#16A34A' : '#FFFFFF'}
                      />
                      <Pressable onPress={() => handleDeletePromo(c)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={16} color="#DC2626" />
                      </Pressable>
                    </View>
                  </View>
                );
              })}
            </ScrollView>

            <Pressable
              style={styles.addPromoBtn}
              onPress={() => setShowCreatePromoModal(true)}
            >
              <Ionicons name="add-circle-outline" size={18} color="#FFFFFF" />
              <Text style={styles.addPromoBtnText}>Create New Promo Code</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL 3: CREATE NEW PROMO CODE MODAL */}
      <Modal visible={showCreatePromoModal} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Create Promo Code</Text>
              <Pressable onPress={() => setShowCreatePromoModal(false)}>
                <Ionicons name="close-circle" size={26} color={COLORS.textTertiary} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Coupon Code *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. HRMS25, FESTIVE50"
                value={newPromoCode}
                onChangeText={setNewPromoCode}
                autoCapitalize="characters"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Discount Type</Text>
              <View style={styles.twoOptionRow}>
                <Pressable
                  style={[
                    styles.twoOptionBtn,
                    newPromoType === 'percent' && styles.twoOptionBtnActive,
                  ]}
                  onPress={() => setNewPromoType('percent')}
                >
                  <Text
                    style={[
                      styles.twoOptionText,
                      newPromoType === 'percent' && styles.twoOptionTextActive,
                    ]}
                  >
                    Percentage (%)
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.twoOptionBtn,
                    newPromoType === 'flat' && styles.twoOptionBtnActive,
                  ]}
                  onPress={() => setNewPromoType('flat')}
                >
                  <Text
                    style={[
                      styles.twoOptionText,
                      newPromoType === 'flat' && styles.twoOptionTextActive,
                    ]}
                  >
                    Flat Amount (₹)
                  </Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>
                Discount Value ({newPromoType === 'percent' ? '%' : '₹'}) *
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder={newPromoType === 'percent' ? '25' : '1000'}
                value={newPromoValue}
                onChangeText={setNewPromoValue}
                keyboardType="numeric"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Coupon Description</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Special 25% HR discount on yearly plan"
                value={newPromoDesc}
                onChangeText={setNewPromoDesc}
              />
            </View>

            <Pressable
              style={[styles.saveModalBtn, savingPromo && { opacity: 0.7 }]}
              onPress={handleCreatePromo}
              disabled={savingPromo}
            >
              {savingPromo ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Save & Activate Coupon</Text>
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
    backgroundColor: COLORS.background,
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
  addHeaderBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
  },
  heroStatsLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
    marginRight: 8,
  },
  heroStatsIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroStatsTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroStatsSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  promoTriggerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  promoTriggerText: {
    fontSize: 11.5,
    fontWeight: '800',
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

  // 2. KPI Grid
  kpiGrid: {
    flexDirection: 'row',
    gap: 6,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  kpiIconBox: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 3,
  },
  kpiValue: {
    fontSize: 13,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  kpiLabel: {
    fontSize: 9.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 1,
    textAlign: 'center',
  },

  // 3. Billing Toggle
  billingToggleSection: {
    alignItems: 'center',
  },
  toggleCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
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
    color: COLORS.textSecondary,
  },
  toggleOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },
  discountPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  discountPillText: {
    fontSize: 9.5,
    fontWeight: '900',
    color: '#15803D',
  },

  // 4. Header Row
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  sectionHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sectionHeaderSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  addTierBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  addTierBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // 5. Plans Grid
  plansGrid: {
    gap: 12,
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  planCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  planTitleCol: {
    flex: 1,
    alignItems: 'flex-start',
  },
  planNameText: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  typeBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  typeBadgeText: {
    fontSize: 9.5,
    fontWeight: '800',
  },
  badgePill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
  },
  badgePillText: {
    fontSize: 9.5,
    fontWeight: '800',
    color: '#2563EB',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  strikePriceText: {
    fontSize: 11,
    color: COLORS.textTertiary,
    textDecorationLine: 'line-through',
    marginBottom: 1,
  },
  pricePeriodRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  priceMainText: {
    fontSize: 18,
    fontWeight: '900',
    color: COLORS.primary,
  },
  periodSubText: {
    fontSize: 10.5,
    color: COLORS.textTertiary,
    fontWeight: '600',
  },
  planDescText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 8,
    lineHeight: 17,
  },
  planMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  metaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  metaChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  discountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: 6,
  },
  discountChipText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
  },
  featurePillsRow: {
    marginTop: 8,
  },
  moduleCountPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  moduleCountPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  planCardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  editCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 10,
  },
  editCardBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  statusToggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusToggleLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Loading
  loadingBox: {
    paddingVertical: 30,
    alignItems: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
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
    color: COLORS.textPrimary,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputGroupRow: {
    flexDirection: 'row',
    gap: 10,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
  },

  // 2-Option Pill Row
  twoOptionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  twoOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingVertical: 10,
  },
  twoOptionBtnActive: {
    backgroundColor: '#F5F3FF',
    borderColor: COLORS.primary,
  },
  twoOptionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  twoOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '800',
  },

  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  disabledInputBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledInputText: {
    fontSize: 12,
    color: COLORS.textTertiary,
    fontWeight: '600',
  },

  featureMatrixTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
    marginTop: 8,
    marginBottom: 10,
  },
  moduleSwitchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  moduleSwitchLabel: {
    fontSize: 12.5,
    color: COLORS.textPrimary,
    fontWeight: '500',
  },
  deletePlanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    paddingVertical: 11,
    marginTop: 14,
  },
  deletePlanBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#DC2626',
  },
  saveModalBtn: {
    backgroundColor: COLORS.primary,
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

  // Promo List Modal
  promoItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: 8,
  },
  promoCodeBadge: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  promoCodeBadgeText: {
    fontSize: 12.5,
    fontWeight: '900',
    color: '#15803D',
  },
  promoDiscountText: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  promoItemDesc: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  addPromoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 13,
    marginTop: 10,
  },
  addPromoBtnText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
