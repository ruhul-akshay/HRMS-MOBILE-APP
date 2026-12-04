import React, { useState, useEffect, useCallback, useMemo } from 'react';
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
  RefreshControl,
  ActivityIndicator,
  Dimensions,
  Linking,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/src/constants/theme';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const { width } = Dimensions.get('window');

interface Client {
  _id: string;
  name: string;
  slug?: string;
  email?: string;
  phone?: string;
  website?: string;
  industry?: string;
  contactPerson?: {
    name?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    designation?: string;
  };
  address?: {
    city?: string;
    state?: string;
    country?: string;
    street?: string;
  };
  plan: 'free' | 'starter' | 'professional' | 'enterprise' | string;
  status: 'active' | 'inactive' | 'suspended' | string;
  employeeCount?: number;
  createdAt: string;
}

export default function CompaniesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [clients, setClients] = useState<Client[]>([]);
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters & Search
  const [search, setSearch] = useState('');
  const [filterPlan, setFilterPlan] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'employees' | 'date'>('name');

  // Modal State for New Client Registration Form ("corom")
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');
  const [newWebsite, setNewWebsite] = useState('');
  const [newIndustry, setNewIndustry] = useState('');
  const [newContactName, setNewContactName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedPlanCode, setSelectedPlanCode] = useState('enterprise');
  const [creating, setCreating] = useState(false);

  const fetchClientsAndPlans = async () => {
    try {
      setLoading(true);
      const [compRes, plansRes]: any = await Promise.all([
        api.get(ENDPOINTS.SUPERADMIN.COMPANIES, { params: { limit: 100 } }),
        api.get(ENDPOINTS.PLANS.BASE),
      ]);

      const payload = compRes?.data?.data || compRes?.data;
      const list = payload?.companies || (Array.isArray(payload) ? payload : []);
      if (Array.isArray(list)) {
        setClients(list);
      }

      const pList = plansRes?.data?.data || plansRes?.data;
      if (Array.isArray(pList)) {
        setAvailablePlans(pList);
        setSelectedPlanCode(pList.length > 0 ? pList[0].code || pList[0].name.toLowerCase().split(' ')[0] : '');
      }
    } catch (err) {
      console.log('Error loading clients and plans from API:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClientsAndPlans();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchClientsAndPlans();
    setRefreshing(false);
  }, []);

  const resetForm = () => {
    setNewName('');
    setNewWebsite('');
    setNewIndustry('');
    setNewContactName('');
    setNewEmail('');
    setNewPhone('');
    setNewCity('');
    setNewPassword('');
    setShowPassword(false);
  };

  const handleCreateClient = async () => {
    if (!newName.trim()) {
      Alert.alert('Validation Error', 'Please enter client organization name.');
      return;
    }
    if (!newEmail.trim()) {
      Alert.alert('Validation Error', 'Please enter primary contact / admin email.');
      return;
    }
    if (!newPassword.trim() || newPassword.length < 6) {
      Alert.alert('Validation Error', 'Initial admin password must be at least 6 characters.');
      return;
    }

    try {
      setCreating(true);
      const chosenPlan = availablePlans.find(
        (p) => p.code === selectedPlanCode || p._id === selectedPlanCode || p.name.toLowerCase().includes(selectedPlanCode.toLowerCase())
      );

      let cleanWebsite = newWebsite.trim();
      if (cleanWebsite && !cleanWebsite.startsWith('http://') && !cleanWebsite.startsWith('https://')) {
        cleanWebsite = `https://${cleanWebsite}`;
      }

      const payload = {
        name: newName.trim(),
        website: cleanWebsite || undefined,
        industry: newIndustry.trim() || 'Enterprise Technology',
        contactPersonName: newContactName.trim() || 'Primary Contact',
        email: newEmail.trim().toLowerCase(),
        adminEmail: newEmail.trim().toLowerCase(),
        phone: newPhone.trim() || undefined,
        city: newCity.trim() || undefined,
        adminPassword: newPassword.trim(),
        plan: chosenPlan?.code || selectedPlanCode,
        planId: chosenPlan?._id,
        maxEmployees: chosenPlan?.maxEmployees || 50,
        status: 'active',
      };

      const res = await api.post(ENDPOINTS.SUPERADMIN.COMPANIES, payload);
      if (res?.data) {
        Alert.alert(
          'Client Provisioned',
          `Client "${newName}" registered successfully with ${chosenPlan?.name || selectedPlanCode.toUpperCase()} tier! Welcome email & credentials dispatched.`
        );
        setShowCreate(false);
        resetForm();
        fetchClientsAndPlans();
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to register client organization.');
    } finally {
      setCreating(false);
    }
  };

  const openWebsite = (url?: string) => {
    if (!url) return;
    const finalUrl = url.startsWith('http') ? url : `https://${url}`;
    Linking.openURL(finalUrl).catch(() => {
      Alert.alert('Error', `Could not open website: ${url}`);
    });
  };

  // KPI Computations
  const totalClientsCount = clients.length;
  const activeCount = clients.filter((c) => c.status === 'active').length;
  const enterpriseCount = clients.filter(
    (c) => c.plan?.toLowerCase() === 'enterprise' || c.plan?.toLowerCase().includes('enterprise')
  ).length;
  const inactiveCount = clients.filter(
    (c) => c.status === 'inactive' || c.status === 'suspended'
  ).length;

  const filteredClients = useMemo(() => {
    return clients
      .filter((c) => {
        const query = search.toLowerCase();
        const matchesSearch =
          c.name.toLowerCase().includes(query) ||
          (c.email || '').toLowerCase().includes(query) ||
          (c.slug || '').toLowerCase().includes(query) ||
          (c.website || '').toLowerCase().includes(query) ||
          (c.contactPerson?.name || '').toLowerCase().includes(query) ||
          (c.industry || '').toLowerCase().includes(query);

        const planStr = (c.plan || '').toLowerCase();
        const matchesPlan =
          filterPlan === 'all' ||
          planStr === filterPlan.toLowerCase() ||
          planStr.includes(filterPlan.toLowerCase());

        const statusStr = (c.status || '').toLowerCase();
        const matchesStatus = filterStatus === 'all' || statusStr === filterStatus.toLowerCase();

        return matchesSearch && matchesPlan && matchesStatus;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'employees') {
          return (b.employeeCount || 0) - (a.employeeCount || 0);
        }
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [clients, search, filterPlan, filterStatus, sortBy]);

  const getPlanBadge = (plan: string) => {
    const p = (plan || '').toLowerCase();
    if (p.includes('enterprise')) {
      return { bg: '#F3E8FF', border: '#D8B4FE', text: '#7E22CE', dot: '#9333EA', icon: 'ribbon-outline' };
    }
    if (p.includes('professional') || p.includes('pro')) {
      return { bg: '#DBEAFE', border: '#93C5FD', text: '#1D4ED8', dot: '#2563EB', icon: 'shield-outline' };
    }
    if (p.includes('starter')) {
      return { bg: '#DCFCE7', border: '#86EFAC', text: '#15803D', dot: '#16A34A', icon: 'leaf-outline' };
    }
    return { bg: '#F1F5F9', border: '#CBD5E1', text: '#475569', dot: '#64748B', icon: 'briefcase-outline' };
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Header Gradient Banner */}
      <LinearGradient
        colors={['#2E1065', '#581C87', '#7C3AED']}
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

          <View style={{ flex: 1, marginLeft: 8 }}>
            <Text style={styles.headerTitle}>Client Directory</Text>
            <Text style={styles.headerSubtitle}>Multi-tenant client accounts & credentials</Text>
          </View>

          <Pressable
            style={styles.addHeaderBtn}
            onPress={() => setShowCreate(true)}
            hitSlop={10}
          >
            <Ionicons name="add" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Search Bar with Input */}
        <View style={styles.searchRow}>
          <View style={styles.searchBarBox}>
            <Ionicons name="search-outline" size={18} color="#94A3B8" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search by client, contact person, email, website..."
              placeholderTextColor="#94A3B8"
              value={search}
              onChangeText={setSearch}
            />
            {search ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </Pressable>
            ) : null}
          </View>

          <Pressable
            style={styles.addIconBtn}
            onPress={() => setShowCreate(true)}
          >
            <Ionicons name="person-add" size={18} color="#FFFFFF" />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7C3AED']} />}
      >
        {/* 2. Top KPI Cards */}
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#F5F3FF' }]}>
              <Ionicons name="briefcase" size={16} color="#7C3AED" />
            </View>
            <Text style={styles.kpiValue}>{totalClientsCount}</Text>
            <Text style={styles.kpiLabel}>Total Clients</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="shield-checkmark" size={16} color="#16A34A" />
            </View>
            <Text style={styles.kpiValue}>{activeCount}</Text>
            <Text style={styles.kpiLabel}>Active Plans</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="ribbon" size={16} color="#2563EB" />
            </View>
            <Text style={styles.kpiValue}>{enterpriseCount}</Text>
            <Text style={styles.kpiLabel}>Enterprise</Text>
          </View>

          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="pause-circle" size={16} color="#DC2626" />
            </View>
            <Text style={styles.kpiValue}>{inactiveCount}</Text>
            <Text style={styles.kpiLabel}>Inactive</Text>
          </View>
        </View>

        {/* 3. Multi-Level Filter Chips */}
        <View style={styles.filterSection}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScrollView}>
            {/* Plan Filters */}
            {(['all', 'enterprise', 'professional', 'starter'] as const).map((plan) => (
              <Pressable
                key={plan}
                style={[styles.filterChip, filterPlan === plan && styles.filterChipActive]}
                onPress={() => setFilterPlan(plan)}
              >
                <Text style={[styles.filterChipText, filterPlan === plan && styles.filterChipTextActive]}>
                  {plan === 'all' ? 'All Tiers' : plan.charAt(0).toUpperCase() + plan.slice(1)}
                </Text>
              </Pressable>
            ))}

            <View style={styles.chipDivider} />

            {/* Status Filters */}
            {(['all', 'active', 'inactive'] as const).map((st) => (
              <Pressable
                key={st}
                style={[styles.filterChip, filterStatus === st && styles.filterChipActive]}
                onPress={() => setFilterStatus(st)}
              >
                <Text style={[styles.filterChipText, filterStatus === st && styles.filterChipTextActive]}>
                  {st === 'all' ? 'All Status' : st.charAt(0).toUpperCase() + st.slice(1)}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* 4. Results Count & Sorting Toggle */}
        <View style={styles.listMetaRow}>
          <Text style={styles.resultsCountText}>
            Showing {filteredClients.length} Clients
          </Text>

          <View style={styles.sortToggleBox}>
            <Text style={styles.sortLabel}>Sort:</Text>
            {(['name', 'employees', 'date'] as const).map((s) => (
              <Pressable
                key={s}
                style={[styles.sortBtn, sortBy === s && styles.sortBtnActive]}
                onPress={() => setSortBy(s)}
              >
                <Text style={[styles.sortBtnText, sortBy === s && styles.sortBtnTextActive]}>
                  {s === 'name' ? 'Name' : s === 'employees' ? 'Seats' : 'Recent'}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        {/* 5. Clients Cards List */}
        {loading && clients.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.loadingText}>Loading client directory from database...</Text>
          </View>
        ) : filteredClients.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="briefcase-outline" size={48} color="#CBD5E1" />
            <Text style={styles.emptyTitle}>No Clients Found</Text>
            <Text style={styles.emptySub}>
              {search ? `No matches found for "${search}"` : 'No client organizations matching selected filters.'}
            </Text>
            <Pressable style={styles.emptyAddBtn} onPress={() => setShowCreate(true)}>
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.emptyAddBtnText}>Register First Client</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.clientListGrid}>
            {filteredClients.map((c) => {
              const badgeStyle = getPlanBadge(c.plan);
              const isActive = c.status === 'active';
              const contactName = c.contactPerson?.name || 'Primary Administrator';
              const contactEmail = c.contactPerson?.email || c.email || 'admin@client.com';
              const contactPhone = c.contactPerson?.phone || c.phone;
              const locationText = c.address?.city ? `${c.address.city}, ${c.address.country || 'India'}` : 'Headquarters';

              return (
                <Pressable
                  key={c._id}
                  style={({ pressed }) => [
                    styles.clientCard,
                    pressed && { opacity: 0.95, transform: [{ scale: 0.99 }] },
                  ]}
                  onPress={() =>
                    router.push(`/(super-admin)/company-detail?id=${c._id}&name=${encodeURIComponent(c.name)}` as any)
                  }
                >
                  {/* Card Header: Monogram, Name & Plan Badge */}
                  <View style={styles.cardTopRow}>
                    <LinearGradient
                      colors={['#7C3AED', '#6D28D9']}
                      style={styles.cardAvatar}
                    >
                      <Text style={styles.cardAvatarText}>
                        {c.name.charAt(0).toUpperCase()}
                      </Text>
                    </LinearGradient>

                    <View style={styles.cardNameWrap}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.cardNameText} numberOfLines={1}>
                          {c.name}
                        </Text>
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: isActive ? '#16A34A' : '#DC2626' },
                          ]}
                        />
                      </View>
                      <Text style={styles.cardSlugText}>
                        slug: {c.slug || c.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.planBadge,
                        {
                          backgroundColor: badgeStyle.bg,
                          borderColor: badgeStyle.border,
                        },
                      ]}
                    >
                      <Ionicons name={badgeStyle.icon as any} size={11} color={badgeStyle.text} />
                      <Text style={[styles.planBadgeText, { color: badgeStyle.text }]}>
                        {c.plan?.toUpperCase() || 'STARTER'}
                      </Text>
                    </View>
                  </View>

                  {/* Contact Person Details Row */}
                  <View style={styles.contactDetailsBox}>
                    <View style={styles.contactHeaderRow}>
                      <Ionicons name="person-circle-outline" size={15} color="#6D28D9" />
                      <Text style={styles.contactTitle}>Contact Person:</Text>
                      <Text style={styles.contactName} numberOfLines={1}>
                        {contactName}
                      </Text>
                    </View>

                    <View style={styles.contactMetaRow}>
                      <View style={styles.contactMetaItem}>
                        <Ionicons name="mail-outline" size={13} color="#64748B" />
                        <Text style={styles.contactMetaText} numberOfLines={1}>
                          {contactEmail}
                        </Text>
                      </View>

                      {contactPhone ? (
                        <View style={styles.contactMetaItem}>
                          <Ionicons name="call-outline" size={13} color="#64748B" />
                          <Text style={styles.contactMetaText}>
                            {contactPhone}
                          </Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  {/* Corporate & Location Info */}
                  <View style={styles.corpInfoRow}>
                    {c.website ? (
                      <Pressable
                        style={styles.websitePill}
                        onPress={() => openWebsite(c.website)}
                        hitSlop={6}
                      >
                        <Ionicons name="globe-outline" size={13} color="#2563EB" />
                        <Text style={styles.websiteText} numberOfLines={1}>
                          {c.website.replace(/^https?:\/\//, '')}
                        </Text>
                      </Pressable>
                    ) : null}

                    <View style={styles.corpTag}>
                      <Ionicons name="business-outline" size={13} color="#64748B" />
                      <Text style={styles.corpTagText} numberOfLines={1}>
                        {c.industry || 'Technology'}
                      </Text>
                    </View>

                    <View style={styles.corpTag}>
                      <Ionicons name="location-outline" size={13} color="#64748B" />
                      <Text style={styles.corpTagText} numberOfLines={1}>
                        {locationText}
                      </Text>
                    </View>
                  </View>

                  {/* Card Bottom Row */}
                  <View style={styles.cardBottomRow}>
                    <View style={styles.seatsCountWrap}>
                      <Ionicons name="people" size={14} color="#7C3AED" />
                      <Text style={styles.seatsCountText}>
                        {c.employeeCount || 0} Seats Active
                      </Text>
                    </View>

                    <View style={styles.manageBtnRow}>
                      <Text style={styles.viewDetailsText}>Manage Client</Text>
                      <Ionicons name="chevron-forward" size={16} color="#7C3AED" />
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* ════════════════════════════════════════════════════════════════════════ */}
      {/* MODAL: REGISTER NEW CLIENT WITH FULL DETAILS ("COROM")                  */}
      {/* ════════════════════════════════════════════════════════════════════════ */}
      <Modal visible={showCreate} transparent animationType="slide" onRequestClose={() => setShowCreate(false)}>
        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalBackdrop}>
            <View style={styles.modalCard}>
              {/* Modal Header */}
              <View style={styles.modalHeaderRow}>
                <View>
                  <Text style={styles.modalHeaderTitle}>Register New Client</Text>
                  <Text style={styles.modalHeaderSubtitle}>Provision tenant workspace, contact & credentials</Text>
                </View>
                <Pressable onPress={() => { setShowCreate(false); resetForm(); }} hitSlop={10}>
                  <Ionicons name="close-circle" size={28} color="#94A3B8" />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }} keyboardShouldPersistTaps="handled">
                {/* ─── SECTION 1: CLIENT IDENTITY ───────────────────────────────────── */}
                <View style={styles.formSectionHeader}>
                  <Ionicons name="business" size={16} color="#7C3AED" />
                  <Text style={styles.formSectionTitle}>Client Organization Details</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Client / Organization Name *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g. Apex Global Solutions Pvt Ltd"
                    placeholderTextColor="#94A3B8"
                    value={newName}
                    onChangeText={setNewName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Corporate Website URL</Text>
                  <View style={{ position: 'relative', justifyContent: 'center' }}>
                    <TextInput
                      style={[styles.modalInput, { paddingLeft: 38 }]}
                      placeholder="e.g. https://apexsolutions.com"
                      placeholderTextColor="#94A3B8"
                      value={newWebsite}
                      onChangeText={setNewWebsite}
                      autoCapitalize="none"
                      keyboardType="url"
                    />
                    <Ionicons
                      name="globe-outline"
                      size={18}
                      color="#94A3B8"
                      style={{ position: 'absolute', left: 12, top: 13 }}
                    />
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Industry / Sector</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g. Software & Cloud, Healthcare, Financial Services"
                    placeholderTextColor="#94A3B8"
                    value={newIndustry}
                    onChangeText={setNewIndustry}
                  />
                </View>

                {/* ─── SECTION 2: CONTACT PERSON & CREDENTIALS ─────────────────────── */}
                <View style={[styles.formSectionHeader, { marginTop: 18 }]}>
                  <Ionicons name="person-circle" size={16} color="#7C3AED" />
                  <Text style={styles.formSectionTitle}>Primary Contact Person & Login Credentials</Text>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Contact Person Full Name</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g. Rajesh Kumar (Managing Director)"
                    placeholderTextColor="#94A3B8"
                    value={newContactName}
                    onChangeText={setNewContactName}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Contact / Primary Admin Email *</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="admin@clientcompany.com"
                    placeholderTextColor="#94A3B8"
                    value={newEmail}
                    onChangeText={setNewEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Contact Phone Number</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="+91 98765 00000"
                    placeholderTextColor="#94A3B8"
                    value={newPhone}
                    onChangeText={setNewPhone}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Initial Client Admin Password * (Emailed)</Text>
                  <View style={{ position: 'relative', justifyContent: 'center' }}>
                    <TextInput
                      style={[styles.modalInput, { paddingRight: 40 }]}
                      placeholder="Min 6 characters (e.g. 123456)"
                      placeholderTextColor="#94A3B8"
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry={!showPassword}
                      autoCapitalize="none"
                    />
                    <Pressable
                      onPress={() => setShowPassword(!showPassword)}
                      style={{ position: 'absolute', right: 12, top: 12 }}
                      hitSlop={10}
                    >
                      <Ionicons
                        name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                        size={20}
                        color="#64748B"
                      />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.inputLabel}>Headquarters Location / City</Text>
                  <TextInput
                    style={styles.modalInput}
                    placeholder="e.g. Bangalore, India"
                    placeholderTextColor="#94A3B8"
                    value={newCity}
                    onChangeText={setNewCity}
                  />
                </View>

                {/* ─── SECTION 3: SUBSCRIPTION TIER ───────────────────────────────── */}
                <View style={[styles.formSectionHeader, { marginTop: 18 }]}>
                  <Ionicons name="card" size={16} color="#7C3AED" />
                  <Text style={styles.formSectionTitle}>Select Subscription Tier *</Text>
                </View>

                <View style={styles.dynamicPlansList}>
                  {availablePlans.length === 0 ? (
                    <Text style={{ fontSize: 12, color: COLORS.textTertiary, paddingVertical: 8 }}>
                      No active plans available. Create a plan in the Plans tab first.
                    </Text>
                  ) : (
                    availablePlans.map((p) => {
                      const isSelected =
                        selectedPlanCode === p.code ||
                        selectedPlanCode === p._id ||
                        selectedPlanCode === p.name.toLowerCase().split(' ')[0];

                      const priceText = p.yearlyPrice
                        ? `₹ ${Number(p.yearlyPrice).toLocaleString('en-IN')} / yr`
                        : p.price
                        ? `₹ ${Number(p.price).toLocaleString('en-IN')}`
                        : 'Custom';

                    return (
                      <Pressable
                        key={p._id || p.code}
                        style={[
                          styles.dynamicPlanCard,
                          isSelected && styles.dynamicPlanCardActive,
                        ]}
                        onPress={() => setSelectedPlanCode(p.code || p._id)}
                      >
                        <View style={{ flex: 1 }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                            <Text style={[styles.dynamicPlanName, isSelected && { color: '#7C3AED' }]}>
                              {p.name}
                            </Text>
                            {p.badge ? (
                              <View style={styles.planBadgeMini}>
                                <Text style={styles.planBadgeMiniText}>{p.badge}</Text>
                              </View>
                            ) : null}
                          </View>
                          <Text style={styles.dynamicPlanMeta}>
                            {p.maxEmployees === 0 ? 'Custom Seats' : `${p.maxEmployees || 50} User Seats`} • {priceText}
                          </Text>
                        </View>

                        <View
                          style={[
                            styles.radioCircle,
                            isSelected && styles.radioCircleActive,
                          ]}
                        >
                          {isSelected && <View style={styles.radioInner} />}
                        </View>
                      </Pressable>
                    );
                  })
                  )}
                </View>
              </ScrollView>

              <Pressable
                style={[styles.saveModalBtn, creating && { opacity: 0.7 }]}
                onPress={handleCreateClient}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                    <Text style={styles.saveModalBtnText}>Register Client & Dispatch Welcome Email</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBanner: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.md,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 1,
  },
  addHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  searchBarBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
    ...SHADOWS.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  addIconBtn: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#A855F7',
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.sm,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 14,
  },
  kpiRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.md,
    gap: 8,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...SHADOWS.sm,
  },
  kpiIconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  kpiValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 2,
  },
  filterSection: {
    marginBottom: 10,
    paddingHorizontal: SPACING.md,
  },
  chipScrollView: {
    flexDirection: 'row',
  },
  filterChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginRight: 6,
  },
  filterChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  filterChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
  },
  chipDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#CBD5E1',
    alignSelf: 'center',
    marginHorizontal: 6,
  },
  listMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    marginBottom: 10,
  },
  resultsCountText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#475569',
  },
  sortToggleBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortLabel: {
    fontSize: 11,
    color: '#94A3B8',
    marginRight: 2,
  },
  sortBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
  },
  sortBtnActive: {
    backgroundColor: '#EDE9FE',
  },
  sortBtnText: {
    fontSize: 10.5,
    fontWeight: '600',
    color: '#64748B',
  },
  sortBtnTextActive: {
    color: '#7C3AED',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
  },
  emptyBox: {
    paddingVertical: 50,
    paddingHorizontal: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: SPACING.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#7C3AED',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
    gap: 6,
    marginTop: 16,
  },
  emptyAddBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  clientListGrid: {
    paddingHorizontal: SPACING.md,
    gap: 12,
  },
  clientCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    ...SHADOWS.sm,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardAvatar: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardAvatarText: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  cardNameWrap: {
    flex: 1,
    marginLeft: 10,
  },
  cardNameText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  cardSlugText: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 1,
  },
  planBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    gap: 4,
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  contactDetailsBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 9,
    marginTop: 11,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  contactHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  contactTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6D28D9',
  },
  contactName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
    flex: 1,
  },
  contactMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  contactMetaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  contactMetaText: {
    fontSize: 11.5,
    color: '#475569',
  },
  corpInfoRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
    marginTop: 9,
  },
  websitePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  websiteText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#2563EB',
    maxWidth: 160,
  },
  corpTag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 8,
    gap: 4,
  },
  corpTagText: {
    fontSize: 11,
    color: '#64748B',
  },
  cardBottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 11,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  seatsCountWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  seatsCountText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  manageBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  viewDetailsText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#7C3AED',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: SPACING.lg,
    maxHeight: '92%',
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalHeaderTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalHeaderSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  formSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  formSectionTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#7C3AED',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputGroup: {
    marginBottom: 11,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 5,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
  },
  dynamicPlansList: {
    gap: 8,
    marginBottom: 14,
  },
  dynamicPlanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  dynamicPlanCardActive: {
    borderColor: '#7C3AED',
    backgroundColor: '#FAF5FF',
  },
  dynamicPlanName: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  planBadgeMini: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  planBadgeMiniText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#7C3AED',
  },
  dynamicPlanMeta: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  radioCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: '#7C3AED',
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#7C3AED',
  },
  saveModalBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#7C3AED',
    paddingVertical: 13,
    borderRadius: 14,
    marginTop: 10,
    gap: 6,
    ...SHADOWS.md,
  },
  saveModalBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
