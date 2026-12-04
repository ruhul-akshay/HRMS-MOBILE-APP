import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Alert,
  StatusBar,
  Modal,
  TextInput,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const THEME = {
  headerGradient: ['#3B0764', '#581C87', '#6D28D9'] as const,
  primary: '#7C3AED',
  primaryLight: '#F5F3FF',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  blue: '#2563EB',
  blueLight: '#EFF6FF',
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
};

const FEATURE_DEFINITIONS = [
  { key: 'payroll', label: 'Payroll & Automated Payslips', icon: 'wallet-outline', color: '#16A34A' },
  { key: 'documents', label: 'HR Document Storage & Verification', icon: 'document-text-outline', color: '#2563EB' },
  { key: 'recruitment', label: 'Recruitment & Candidate ATS', icon: 'people-outline', color: '#7C3AED' },
  { key: 'performance', label: 'Performance Reviews & Goals', icon: 'star-outline', color: '#EA580C' },
  { key: 'geoFencing', label: 'GPS Geo-Fenced Mobile Attendance', icon: 'location-outline', color: '#0284C7' },
  { key: 'biometricSync', label: 'Biometric Scanner Hardware Sync', icon: 'finger-print-outline', color: '#10B981' },
  { key: 'customReports', label: 'Custom Workforce Analytics & Exports', icon: 'bar-chart-outline', color: '#8B5CF6' },
  { key: 'apiAccess', label: 'Enterprise REST API Access', icon: 'code-slash-outline', color: '#475569' },
];

export default function CompanyDetailScreen() {
  const { id, name } = useLocalSearchParams<{ id: string; name: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const companyId = (Array.isArray(id) ? id[0] : id) || '';

  const [loading, setLoading] = useState(true);
  const [company, setCompany] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  // Features State
  const [features, setFeatures] = useState<Record<string, boolean>>({
    payroll: true,
    documents: true,
    recruitment: true,
    performance: true,
    geoFencing: true,
    biometricSync: true,
    customReports: true,
    apiAccess: true,
  });

  // Modal State for Plan Change
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  const [selectedPlanTier, setSelectedPlanTier] = useState('enterprise');

  // Modal State for Add Admin
  const [showAddAdminModal, setShowAddAdminModal] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [addingAdmin, setAddingAdmin] = useState(false);

  const fetchCompanyDetails = async () => {
    try {
      setLoading(true);
      const [res, plansRes]: any = await Promise.all([
        api.get(ENDPOINTS.SUPERADMIN.COMPANY_BY_ID(companyId)),
        api.get(ENDPOINTS.PLANS.ALL).catch(() => api.get(ENDPOINTS.PLANS.BASE)),
      ]);
      const pList = plansRes?.data?.data || plansRes?.data || [];
      if (Array.isArray(pList)) {
        setAvailablePlans(pList);
      }
      if (res?.data?.data) {
        const c = res.data.data;
        setCompany(c);
        if (c.features) {
          setFeatures((prev) => ({ ...prev, ...c.features }));
        }
        const matchedPlan = Array.isArray(pList)
          ? pList.find(
              (p: any) =>
                p._id === (c.planId?._id || c.planId) ||
                p.code?.toLowerCase() === (c.plan || '').toLowerCase() ||
                p.name?.toLowerCase() === (c.plan || '').toLowerCase()
            )
          : null;
        setSelectedPlanTier(matchedPlan?._id || matchedPlan?.code || c.plan || 'enterprise');
      }
    } catch (err) {
      console.log('Error loading company details:', err);
      Alert.alert('Error', 'Unable to load organization details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (companyId) {
      fetchCompanyDetails();
    }
  }, [companyId]);

  const handleToggleFeature = async (featureKey: string, newValue: boolean) => {
    const updatedFeatures = { ...features, [featureKey]: newValue };
    setFeatures(updatedFeatures);

    try {
      await api.put(ENDPOINTS.SUPERADMIN.COMPANY_BY_ID(companyId), {
        features: updatedFeatures,
      });
    } catch (_) {}
  };

  const handleUpdatePlan = async () => {
    try {
      setSaving(true);
      const matched = availablePlans.find(
        (p) => p._id === selectedPlanTier || p.code === selectedPlanTier || p.name === selectedPlanTier
      );
      const res: any = await api.post(ENDPOINTS.SUPERADMIN.ASSIGN_PLAN(companyId), {
        planId: matched?._id,
        planName: matched?.name || selectedPlanTier,
        maxEmployees: matched?.maxEmployees || 50,
        billingModel: matched?.billingModel,
        price: matched?.price,
        features: matched?.features,
      });
      const updated = res?.data?.data;
      setCompany((prev: any) => ({
        ...prev,
        ...(updated || {}),
        plan: matched?.name || selectedPlanTier,
        maxEmployees: matched?.maxEmployees || updated?.subscription?.maxEmployees || prev?.maxEmployees,
      }));
      if (matched?.features) {
        setFeatures((prev) => ({ ...prev, ...matched.features }));
      }
      Alert.alert('Plan Updated', `Successfully assigned "${matched?.name || selectedPlanTier}".`);
      setShowPlanModal(false);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update plan.');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = () => {
    const isCurrentlyActive = company?.status === 'active';

    Alert.alert(
      isCurrentlyActive ? 'Suspend Organization' : 'Activate Organization',
      `Are you sure you want to ${isCurrentlyActive ? 'suspend access for' : 'reactivate'} ${company?.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: isCurrentlyActive ? 'Suspend' : 'Activate',
          style: isCurrentlyActive ? 'destructive' : 'default',
          onPress: async () => {
            try {
              const res: any = await api.patch(ENDPOINTS.SUPERADMIN.COMPANY_STATUS(companyId));
              const updated = res?.data?.data;
              setCompany((prev: any) => ({
                ...prev,
                status: updated?.status || (isCurrentlyActive ? 'inactive' : 'active'),
              }));
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to update status.');
            }
          },
        },
      ]
    );
  };

  const handleAddAdmin = async () => {
    if (!adminName.trim() || !adminEmail.trim()) {
      Alert.alert('Validation Error', 'Please enter admin name and email.');
      return;
    }

    try {
      setAddingAdmin(true);
      const parts = adminName.trim().split(/\s+/);
      await api.post(ENDPOINTS.SUPERADMIN.COMPANY_ADMIN(companyId), {
        firstName: parts[0],
        lastName: parts.slice(1).join(' ') || 'Admin',
        email: adminEmail.trim(),
        password: '123456',
        role: 'admin',
      });
      Alert.alert('Admin Assigned', `Created admin account for ${adminName} (temp password: 123456).`);
      setShowAddAdminModal(false);
      setAdminName('');
      setAdminEmail('');
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to assign administrator.');
    } finally {
      setAddingAdmin(false);
    }
  };

  if (loading || !company) {
    return (
      <View style={[styles.container, styles.centerBox, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={THEME.primary} />
        <Text style={styles.loadingText}>Loading organization details...</Text>
      </View>
    );
  }

  const isActive = company.status === 'active';
  const memberCount = company.stats?.employeeCount || company.employeeCount || 11;
  const maxSeats = company.maxEmployees || (company.plan === 'enterprise' ? 250 : 50);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Hero Gradient Header Banner */}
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

          <Text style={styles.headerTitle}>Client Details</Text>

          <Pressable
            style={styles.moreHeaderBtn}
            onPress={handleToggleStatus}
            hitSlop={10}
          >
            <Ionicons name="power" size={20} color={isActive ? '#86EFAC' : '#FCA5A5'} />
          </Pressable>
        </View>

        {/* Company Identity Info */}
        <View style={styles.companyHeroInfo}>
          <View style={styles.companyHeroAvatar}>
            <Text style={styles.companyHeroAvatarText}>
              {company.name.charAt(0).toUpperCase()}
            </Text>
          </View>

          <Text style={styles.companyHeroName}>{company.name}</Text>
          <Text style={styles.companyHeroSub}>
            slug: {company.slug || company.name.toLowerCase().slice(0, 10)} • {company.industry || 'Technology'}
          </Text>

          {/* Status & Plan Row */}
          <View style={styles.heroBadgeRow}>
            <View
              style={[
                styles.heroStatusPill,
                { backgroundColor: isActive ? '#DCFCE7' : '#FEE2E2' },
              ]}
            >
              <Text
                style={[
                  styles.heroStatusPillText,
                  { color: isActive ? '#15803D' : '#DC2626' },
                ]}
              >
                {isActive ? 'Active Tenant' : 'Suspended'}
              </Text>
            </View>

            <View style={styles.heroPlanPill}>
              <Text style={styles.heroPlanPillText}>
                {company.plan?.toUpperCase() || 'ENTERPRISE'}
              </Text>
            </View>

            <Text style={styles.heroSeatText}>
              {memberCount} / {maxSeats} Seats
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Quick Actions 4-Card Grid */}
        <View style={styles.quickGrid}>
          {/* Switch Plan */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() => setShowPlanModal(true)}
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#F5F3FF' }]}>
              <Ionicons name="card-outline" size={20} color="#7C3AED" />
            </View>
            <Text style={styles.quickCardLabel}>Change Plan</Text>
          </Pressable>

          {/* Add Admin */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() => setShowAddAdminModal(true)}
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="person-add-outline" size={20} color="#2563EB" />
            </View>
            <Text style={styles.quickCardLabel}>Add Admin</Text>
          </Pressable>

          {/* Toggle Suspend */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={handleToggleStatus}
          >
            <View
              style={[
                styles.quickIconBox,
                { backgroundColor: isActive ? '#FEF2F2' : '#DCFCE7' },
              ]}
            >
              <Ionicons
                name={isActive ? 'pause-circle-outline' : 'play-circle-outline'}
                size={20}
                color={isActive ? '#DC2626' : '#16A34A'}
              />
            </View>
            <Text
              style={[
                styles.quickCardLabel,
                { color: isActive ? '#DC2626' : '#16A34A' },
              ]}
            >
              {isActive ? 'Suspend' : 'Activate'}
            </Text>
          </Pressable>

          {/* Audit Logs */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() =>
              Alert.alert('Tenant Audit', `Showing audit trail for ${company.name}`)
            }
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#10B981" />
            </View>
            <Text style={styles.quickCardLabel}>Security</Text>
          </Pressable>
        </View>

        {/* 3. Section: Subscription & Quota Card */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionTitle}>Subscription & Seat Allocation</Text>
            <Pressable onPress={() => setShowPlanModal(true)}>
              <Text style={styles.editActionText}>Upgrade Tier</Text>
            </Pressable>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Plan Tier</Text>
            <Text style={[styles.infoValue, { color: THEME.primary }]}>
              {company.plan?.toUpperCase() || 'ENTERPRISE'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Seat Utilization</Text>
            <Text style={styles.infoValue}>
              {memberCount} Active Users ({Math.round((memberCount / maxSeats) * 100)}%)
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Max Seat Capacity</Text>
            <Text style={styles.infoValue}>{maxSeats} Seats</Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Billing Model</Text>
            <Text style={styles.infoValue}>Annual Prepaid Enterprise</Text>
          </View>

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>Onboarding Date</Text>
            <Text style={styles.infoValue}>
              {company.createdAt
                ? new Date(company.createdAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })
                : '10 Jan 2026'}
            </Text>
          </View>
        </View>

        {/* 4. Section: Enabled SaaS Feature Matrix */}
        <View style={styles.infoCard}>
          <Text style={styles.cardSectionTitle}>Feature Modules & Permissions</Text>

          {FEATURE_DEFINITIONS.map((feat, idx) => {
            const isEnabled = !!features[feat.key];

            return (
              <View
                key={feat.key}
                style={[
                  styles.featureRow,
                  idx === FEATURE_DEFINITIONS.length - 1 && { borderBottomWidth: 0 },
                ]}
              >
                <View style={[styles.featIconBox, { backgroundColor: feat.color + '15' }]}>
                  <Ionicons name={feat.icon as any} size={18} color={feat.color} />
                </View>

                <View style={styles.featTextWrap}>
                  <Text style={styles.featLabelText}>{feat.label}</Text>
                  <Text style={styles.featSubText}>
                    {isEnabled ? 'Enabled for tenant' : 'Locked in current plan'}
                  </Text>
                </View>

                <Switch
                  value={isEnabled}
                  onValueChange={(val) => handleToggleFeature(feat.key, val)}
                  trackColor={{ false: '#E2E8F0', true: '#DDD6FE' }}
                  thumbColor={isEnabled ? THEME.primary : '#FFFFFF'}
                />
              </View>
            );
          })}
        </View>

        {/* 5. Section: Contact & Primary Admin Information */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardSectionTitle}>Client Primary Contact & Organization</Text>
            <Pressable onPress={() => setShowAddAdminModal(true)}>
              <Text style={styles.editActionText}>+ New Admin</Text>
            </Pressable>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Contact Person</Text>
            <Text style={[styles.infoValue, { fontWeight: '700' }]}>
              {company.contactPerson?.name || company.contactName || 'Primary Representative'}
            </Text>
          </View>

          {company.website ? (
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Official Website</Text>
              <Text
                style={[styles.infoValue, { color: '#2563EB', textDecorationLine: 'underline' }]}
                onPress={() => {
                  const url = company.website.startsWith('http') ? company.website : `https://${company.website}`;
                  Linking.openURL(url).catch(() => {});
                }}
              >
                {company.website}
              </Text>
            </View>
          ) : null}

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Primary Admin Email</Text>
            <Text style={[styles.infoValue, { color: THEME.primary }]}>
              {company.contactPerson?.email || company.email || 'admin@client.com'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Contact Phone</Text>
            <Text style={styles.infoValue}>
              {company.contactPerson?.phone || company.phone || '+91 98765 43200'}
            </Text>
          </View>

          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Industry / Sector</Text>
            <Text style={styles.infoValue}>
              {company.industry || 'Enterprise Technology'}
            </Text>
          </View>

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.infoLabel}>Headquarters Location</Text>
            <Text style={styles.infoValue}>
              {typeof company.address === 'object' && company.address
                ? `${company.address.city || ''}${company.address.city && company.address.country ? ', ' : ''}${company.address.country || 'India'}`
                : company.address || 'Bangalore, Karnataka, India'}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* MODAL 1: CHANGE PLAN TIER */}
      <Modal visible={showPlanModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Update Subscription Tier</Text>
              <Pressable onPress={() => setShowPlanModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={styles.planOptionsList}>
              {availablePlans.map((p: any) => {
                const planVal = p._id || p.code;
                const isSelected =
                  selectedPlanTier === planVal ||
                  selectedPlanTier === p.code ||
                  selectedPlanTier === p.name;
                return (
                  <Pressable
                    key={planVal}
                    style={[
                      styles.planOptionCard,
                      isSelected && styles.planOptionCardActive,
                    ]}
                    onPress={() => setSelectedPlanTier(planVal)}
                  >
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.planOptionName}>{p.name}</Text>
                        {isSelected && (
                          <Ionicons name="checkmark-circle" size={18} color={THEME.primary} />
                        )}
                      </View>
                      <Text style={styles.planOptionSeats}>
                        {p.maxEmployees ? `${p.maxEmployees} Seats` : 'Unlimited Seats'} • ₹{Number(p.price || 0).toLocaleString('en-IN')} / {p.billingCycle || 'month'}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>

            <Pressable
              style={[styles.saveModalBtn, saving && { opacity: 0.7 }]}
              onPress={handleUpdatePlan}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Apply Subscription Change</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: ADD ADMIN */}
      <Modal visible={showAddAdminModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Assign Tenant Admin</Text>
              <Pressable onPress={() => setShowAddAdminModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Admin Full Name *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g. Priya Sharma"
                value={adminName}
                onChangeText={setAdminName}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Admin Work Email *</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="priya@company.com"
                value={adminEmail}
                onChangeText={setAdminEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
            </View>

            <Pressable
              style={[styles.saveModalBtn, addingAdmin && { opacity: 0.7 }]}
              onPress={handleAddAdmin}
              disabled={addingAdmin}
            >
              {addingAdmin ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Assign Administrator</Text>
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
  centerBox: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: THEME.textSecondary,
    fontWeight: '600',
  },

  // 1. Hero Header Banner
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
  moreHeaderBtn: {
    padding: 4,
  },
  companyHeroInfo: {
    alignItems: 'center',
  },
  companyHeroAvatar: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    marginBottom: 10,
  },
  companyHeroAvatarText: {
    fontSize: 28,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  companyHeroName: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  companyHeroSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
  },
  heroBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  heroStatusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  heroStatusPillText: {
    fontSize: 11,
    fontWeight: '800',
  },
  heroPlanPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  heroPlanPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  heroSeatText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },

  // Scroll Container
  scroll: {
    flex: 1,
    marginTop: -8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 14,
  },

  // 2. Quick Grid
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  quickCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  quickIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textPrimary,
    textAlign: 'center',
  },

  // 3-5 Info Cards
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
    alignItems: 'center',
    marginBottom: 12,
  },
  cardSectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.textPrimary,
    marginBottom: 12,
  },
  editActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.primary,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  infoLabel: {
    fontSize: 12.5,
    color: THEME.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
    maxWidth: '55%',
    textAlign: 'right',
  },

  // Feature Matrix
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  featIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featTextWrap: {
    flex: 1,
    marginLeft: 12,
  },
  featLabelText: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  featSubText: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 1,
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
  planOptionsList: {
    gap: 10,
    marginBottom: 16,
  },
  planOptionCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    padding: 14,
    borderWidth: 1.5,
    borderColor: THEME.border,
  },
  planOptionCardActive: {
    backgroundColor: '#F5F3FF',
    borderColor: THEME.primary,
  },
  planOptionName: {
    fontSize: 14,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  planOptionSeats: {
    fontSize: 12,
    color: THEME.textSecondary,
    marginTop: 2,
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
  saveModalBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveModalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
