import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Switch,
  Alert,
  StatusBar,
  Pressable,
  TextInput,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { mobileFeatureService, MobileFeature } from '@/src/services/feature.service';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const PURPLE = '#7C3AED';
const PURPLE_LIGHT = '#EDE9FE';
const PURPLE_DARK = '#5B21B6';

const CATEGORY_COLORS: Record<string, { bg: string; text: string; border: string }> = {
  employee: { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' },
  attendance: { bg: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' },
  leave: { bg: '#FEF3C7', text: '#D97706', border: '#FDE68A' },
  payroll: { bg: '#ECFDF5', text: '#059669', border: '#A7F3D0' },
  loans: { bg: '#FFF1F2', text: '#E11D48', border: '#FECDD3' },
  reports: { bg: '#F0FDFA', text: '#0D9488', border: '#99F6E4' },
  notifications: { bg: '#FFF7ED', text: '#EA580C', border: '#FFEDD5' },
  system: { bg: '#F1F5F9', text: '#475569', border: '#E2E8F0' },
  recruitment: { bg: '#FDF4FF', text: '#C026D3', border: '#F5D0FE' },
};

interface SettingRowProps {
  icon: string;
  iconColor: string;
  iconBg: string;
  label: string;
  sub?: string;
  value?: boolean;
  onToggle?: () => void;
  rightText?: string;
  onPress?: () => void;
}

function SettingRow({ icon, iconColor, iconBg, label, sub, value, onToggle, rightText, onPress }: SettingRowProps) {
  const content = (
    <View style={styles.settingRow}>
      <View style={[styles.settingIcon, { backgroundColor: iconBg }]}>
        <Ionicons name={icon as any} size={18} color={iconColor} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.settingLabel}>{label}</Text>
        {sub && <Text style={styles.settingSub}>{sub}</Text>}
      </View>
      {onToggle !== undefined && value !== undefined ? (
        <Switch
          value={value}
          onValueChange={onToggle}
          trackColor={{ false: '#E2E8F0', true: PURPLE_LIGHT }}
          thumbColor={value ? PURPLE : '#FFFFFF'}
          ios_backgroundColor="#E2E8F0"
        />
      ) : rightText ? (
        <Text style={styles.settingRight}>{rightText}</Text>
      ) : (
        <Ionicons name="chevron-forward" size={16} color="#CBD5E1" />
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.75 }}>
        {content}
      </Pressable>
    );
  }
  return content;
}

export default function SuperAdminSettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  // Tabs: 'general' vs 'features'
  const [activeTab, setActiveTab] = useState<'general' | 'features'>('general');

  // General Settings State
  const [globalSettings, setGlobalSettings] = useState({
    maintenance: false,
    newRegistrations: true,
    emailNotifications: true,
    auditLog: true,
    twoFactor: false,
    autoBackup: true,
  });

  // Dynamic Features State
  const [features, setFeatures] = useState<MobileFeature[]>([]);
  const [featuresLoading, setFeaturesLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [togglingKey, setTogglingKey] = useState<string | null>(null);

  const fetchFeatures = useCallback(async () => {
    try {
      setFeaturesLoading(true);
      const res = await mobileFeatureService.getAll();
      const list = res?.data || (Array.isArray(res) ? res : []);
      if (Array.isArray(list)) {
        setFeatures(list);
      }
    } catch (err) {
      console.log('Error loading dynamic features:', err);
    } finally {
      setFeaturesLoading(false);
      setRefreshing(false);
    }
  }, []);

  const fetchGeneralSettings = useCallback(async () => {
    try {
      const res = await api.get(ENDPOINTS.SUPERADMIN.SETTINGS);
      const d = res.data?.data;
      if (d) {
        setGlobalSettings({
          maintenance: !!d.maintenance,
          newRegistrations: d.newRegistrations !== false,
          emailNotifications: d.emailNotifications !== false,
          auditLog: d.auditLog !== false,
          twoFactor: !!d.twoFactor,
          autoBackup: d.autoBackup !== false,
        });
      }
    } catch {
      // keep defaults if unavailable
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'features') {
      fetchFeatures();
    } else {
      fetchGeneralSettings();
    }
  }, [activeTab, fetchFeatures, fetchGeneralSettings]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (activeTab === 'features') {
      await fetchFeatures();
    } else {
      await fetchGeneralSettings();
      setRefreshing(false);
    }
  }, [activeTab, fetchFeatures, fetchGeneralSettings]);

  const handleToggleFeature = async (feat: MobileFeature) => {
    if (feat.isCritical && feat.isEnabled) {
      Alert.alert(
        'Critical Feature',
        `"${feat.name}" is a critical system service required for platform operations and cannot be disabled.`
      );
      return;
    }

    const nextState = !feat.isEnabled;
    setTogglingKey(feat.key);

    // Optimistic UI update
    setFeatures((prev) =>
      prev.map((f) => (f.key === feat.key ? { ...f, isEnabled: nextState } : f))
    );

    try {
      await mobileFeatureService.toggle(feat.key, nextState, 'Super admin platform toggle');
    } catch (err: any) {
      // Rollback on failure
      setFeatures((prev) =>
        prev.map((f) => (f.key === feat.key ? { ...f, isEnabled: !nextState } : f))
      );
      Alert.alert('Update Failed', err?.response?.data?.message || err?.message || 'Could not update feature.');
    } finally {
      setTogglingKey(null);
    }
  };

  const handleSyncFeatures = async () => {
    Alert.alert(
      'Sync Feature Catalog',
      'This will seed/restore any missing default features in the database.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sync Catalog',
          onPress: async () => {
            try {
              setFeaturesLoading(true);
              await mobileFeatureService.seedDefaults();
              Alert.alert('Success', 'Features catalog successfully synced.');
              await fetchFeatures();
            } catch (err: any) {
              Alert.alert('Error', err?.message || 'Failed to sync catalog.');
            } finally {
              setFeaturesLoading(false);
            }
          },
        },
      ]
    );
  };

  const persistGeneralToggle = async (key: keyof typeof globalSettings) => {
    const nextVal = !globalSettings[key];
    setGlobalSettings((prev) => ({ ...prev, [key]: nextVal }));
    try {
      await api.put(ENDPOINTS.SUPERADMIN.SETTINGS, { [key]: nextVal });
    } catch (err: any) {
      setGlobalSettings((prev) => ({ ...prev, [key]: !nextVal }));
      Alert.alert('Update Failed', err?.response?.data?.message || 'Could not save setting.');
    }
  };

  const toggleGeneral = (key: keyof typeof globalSettings) => {
    if (key === 'maintenance') {
      Alert.alert(
        globalSettings.maintenance ? 'Disable Maintenance Mode' : 'Enable Maintenance Mode',
        globalSettings.maintenance
          ? 'This will restore access for all users.'
          : 'This will put the platform in maintenance mode. Tenant users will be restricted.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Confirm',
            style: 'destructive',
            onPress: () => void persistGeneralToggle(key),
          },
        ]
      );
      return;
    }
    void persistGeneralToggle(key);
  };

  const categories = useMemo(() => {
    const set = new Set<string>();
    features.forEach((f) => {
      if (f.category) set.add(f.category);
    });
    return ['all', ...Array.from(set)];
  }, [features]);

  const filteredFeatures = useMemo(() => {
    return features.filter((feat) => {
      const matchCategory = selectedCategory === 'all' || feat.category === selectedCategory;
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        feat.name.toLowerCase().includes(q) ||
        feat.key.toLowerCase().includes(q) ||
        (feat.description && feat.description.toLowerCase().includes(q));
      return matchCategory && matchSearch;
    });
  }, [features, selectedCategory, searchQuery]);

  const featureStats = useMemo(() => {
    const total = features.length;
    const enabled = features.filter((f) => f.isEnabled).length;
    const disabled = total - enabled;
    return { total, enabled, disabled };
  }, [features]);

  const systemInfo = [
    { label: 'App Version', value: '1.0.0' },
    { label: 'API Version', value: 'v1' },
    { label: 'Server', value: 'Node.js + Express' },
    { label: 'Database', value: 'MongoDB Multi-Tenant' },
    { label: 'Auth', value: 'JWT + Refresh Tokens' },
    { label: 'Tenant Isolation', value: 'Tenant-Filtered Strict' },
  ];

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <LinearGradient colors={[PURPLE_DARK, PURPLE]} style={styles.header}>
        <View style={styles.headerTopRow}>
          <View>
            <Text style={styles.headerTitle}>System Settings</Text>
            <Text style={styles.headerSub}>Platform-wide configuration & features</Text>
          </View>
          {activeTab === 'features' && (
            <Pressable
              style={({ pressed }) => [styles.syncCatalogBtn, pressed && { opacity: 0.8 }]}
              onPress={handleSyncFeatures}
            >
              <Ionicons name="sync-outline" size={16} color="#FFFFFF" />
              <Text style={styles.syncCatalogBtnText}>Sync Catalog</Text>
            </Pressable>
          )}
        </View>

        {/* Segmented Tab Bar */}
        <View style={styles.segmentedTabBar}>
          <Pressable
            style={[styles.segmentBtn, activeTab === 'general' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('general')}
          >
            <Ionicons
              name="options-outline"
              size={16}
              color={activeTab === 'general' ? PURPLE : '#FFFFFF'}
            />
            <Text
              style={[
                styles.segmentBtnText,
                activeTab === 'general' && styles.segmentBtnTextActive,
              ]}
            >
              General Settings
            </Text>
          </Pressable>

          <Pressable
            style={[styles.segmentBtn, activeTab === 'features' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('features')}
          >
            <Ionicons
              name="grid-outline"
              size={16}
              color={activeTab === 'features' ? PURPLE : '#FFFFFF'}
            />
            <Text
              style={[
                styles.segmentBtnText,
                activeTab === 'features' && styles.segmentBtnTextActive,
              ]}
            >
              Features & Modules
            </Text>
          </Pressable>
        </View>
      </LinearGradient>

      {/* TAB 1: GENERAL SETTINGS */}
      {activeTab === 'general' && (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {/* Account & Profile */}
          <Text style={[styles.sectionTitle, { marginTop: 4 }]}>Account</Text>
          <View style={styles.card}>
            <SettingRow
              icon="person-circle-outline"
              iconColor={PURPLE}
              iconBg={PURPLE_LIGHT}
              label={`${user?.firstName || 'Super'} ${user?.lastName || 'Admin'}`.trim()}
              sub={user?.email || 'View & edit your Super Admin profile'}
              rightText="Profile"
              onPress={() => router.navigate('/(super-admin)/profile' as any)}
            />
          </View>

          {/* Platform Controls */}
          <Text style={styles.sectionTitle}>Platform Controls</Text>
          <View style={styles.card}>
            <SettingRow
              icon="construct-outline"
              iconColor={globalSettings.maintenance ? '#EF4444' : '#22C55E'}
              iconBg={globalSettings.maintenance ? '#FEE2E2' : '#DCFCE7'}
              label="Maintenance Mode"
              sub={globalSettings.maintenance ? 'Platform is under maintenance' : 'Platform is fully operational'}
              value={globalSettings.maintenance}
              onToggle={() => toggleGeneral('maintenance')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="person-add-outline"
              iconColor="#3B82F6"
              iconBg="#DBEAFE"
              label="Allow New Registrations"
              sub="Allow new companies to self-register"
              value={globalSettings.newRegistrations}
              onToggle={() => toggleGeneral('newRegistrations')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="mail-outline"
              iconColor="#F59E0B"
              iconBg="#FEF3C7"
              label="Email Notifications"
              sub="System-wide email alerts"
              value={globalSettings.emailNotifications}
              onToggle={() => toggleGeneral('emailNotifications')}
            />
          </View>

          {/* Security */}
          <Text style={styles.sectionTitle}>Security & Audit</Text>
          <View style={styles.card}>
            <SettingRow
              icon="document-text-outline"
              iconColor={PURPLE}
              iconBg={PURPLE_LIGHT}
              label="Audit Logging"
              sub="Track all tenant & admin actions"
              value={globalSettings.auditLog}
              onToggle={() => toggleGeneral('auditLog')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="shield-checkmark-outline"
              iconColor="#10B981"
              iconBg="#D1FAE5"
              label="Two-Factor Auth"
              sub="Require 2FA for all platform admins"
              value={globalSettings.twoFactor}
              onToggle={() => toggleGeneral('twoFactor')}
            />
            <View style={styles.divider} />
            <SettingRow
              icon="cloud-upload-outline"
              iconColor="#06B6D4"
              iconBg="#CFFAFE"
              label="Auto Backup"
              sub="Nightly automated database snapshots"
              value={globalSettings.autoBackup}
              onToggle={() => toggleGeneral('autoBackup')}
            />
          </View>

          {/* Statutory Compliance & Labour Laws */}
          <Text style={styles.sectionTitle}>Statutory Compliance & Legal</Text>
          <View style={styles.card}>
            <SettingRow
              icon="shield-checkmark-outline"
              iconColor="#16A34A"
              iconBg="#DCFCE7"
              label="Government Policies & Labour Laws"
              sub="Platform-wide statutory radar, EPF, ESI & Central Labour Codes"
              rightText="Manage"
              onPress={() => router.push('/(super-admin)/government-policies' as any)}
            />
          </View>

          {/* System Information */}
          <Text style={styles.sectionTitle}>System Information</Text>
          <View style={styles.card}>
            {systemInfo.map((item, i) => (
              <View key={i}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>{item.label}</Text>
                  <Text style={styles.infoVal}>{item.value}</Text>
                </View>
                {i < systemInfo.length - 1 && <View style={styles.divider} />}
              </View>
            ))}
          </View>

          {/* Status Banner */}
          <View style={styles.statusBanner}>
            <View style={[styles.statusDot, { backgroundColor: '#4ADE80' }]} />
            <Text style={styles.statusText}>All systems operational</Text>
            <Text style={styles.statusTime}>Live</Text>
          </View>

          {/* Log Out Button */}
          <Pressable
            style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
            onPress={handleLogout}
          >
            <Ionicons name="log-out-outline" size={20} color="#DC2626" />
            <Text style={styles.logoutBtnText}>Log Out</Text>
          </Pressable>
        </ScrollView>
      )}

      {/* TAB 2: DYNAMIC FEATURES & MODULES */}
      {activeTab === 'features' && (
        <View style={{ flex: 1 }}>
          {/* Summary KPI Strip */}
          <View style={styles.featuresSummaryStrip}>
            <View style={styles.featureStatItem}>
              <Text style={styles.featureStatNum}>{featureStats.total}</Text>
              <Text style={styles.featureStatLabel}>Total Features</Text>
            </View>
            <View style={styles.featureStatDivider} />
            <View style={styles.featureStatItem}>
              <Text style={[styles.featureStatNum, { color: '#16A34A' }]}>{featureStats.enabled}</Text>
              <Text style={styles.featureStatLabel}>Enabled</Text>
            </View>
            <View style={styles.featureStatDivider} />
            <View style={styles.featureStatItem}>
              <Text style={[styles.featureStatNum, { color: '#DC2626' }]}>{featureStats.disabled}</Text>
              <Text style={styles.featureStatLabel}>Disabled</Text>
            </View>
          </View>

          {/* Search Box */}
          <View style={styles.searchContainer}>
            <Ionicons name="search-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search features, modules, or keys..."
              placeholderTextColor="#94A3B8"
              value={searchQuery}
              onChangeText={setSearchQuery}
              clearButtonMode="while-editing"
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#94A3B8" />
              </Pressable>
            )}
          </View>

          {/* Category Filter Chips */}
          <View style={styles.categoriesWrap}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categoryChipsScroll}
            >
              {categories.map((cat) => {
                const isSelected = selectedCategory === cat;
                return (
                  <Pressable
                    key={cat}
                    style={[styles.catChip, isSelected && styles.catChipSelected]}
                    onPress={() => setSelectedCategory(cat)}
                  >
                    <Text style={[styles.catChipText, isSelected && styles.catChipTextSelected]}>
                      {cat.toUpperCase()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Features List */}
          {featuresLoading && !refreshing ? (
            <View style={styles.centerLoading}>
              <ActivityIndicator size="large" color={PURPLE} />
              <Text style={styles.loadingText}>Loading dynamic features...</Text>
            </View>
          ) : (
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 28 }]}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
            >
              {filteredFeatures.length === 0 ? (
                <View style={styles.emptyState}>
                  <Ionicons name="cube-outline" size={48} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>No Features Found</Text>
                  <Text style={styles.emptySub}>
                    {searchQuery
                      ? `No features matching "${searchQuery}"`
                      : 'No features registered for this category.'}
                  </Text>
                  <Pressable style={styles.syncBtnSmall} onPress={handleSyncFeatures}>
                    <Text style={styles.syncBtnSmallText}>Sync Default Features</Text>
                  </Pressable>
                </View>
              ) : (
                filteredFeatures.map((feat) => {
                  const catStyle = CATEGORY_COLORS[feat.category] || {
                    bg: '#F1F5F9',
                    text: '#475569',
                    border: '#E2E8F0',
                  };
                  const isToggling = togglingKey === feat.key;

                  return (
                    <View key={feat._id || feat.key} style={styles.featureCard}>
                      {/* Top Meta Row */}
                      <View style={styles.featureCardHeader}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                          <View
                            style={[
                              styles.catBadge,
                              { backgroundColor: catStyle.bg, borderColor: catStyle.border },
                            ]}
                          >
                            <Text style={[styles.catBadgeText, { color: catStyle.text }]}>
                              {feat.category.toUpperCase()}
                            </Text>
                          </View>

                          {feat.isCritical && (
                            <View style={styles.criticalBadge}>
                              <Ionicons name="lock-closed" size={10} color="#DC2626" />
                              <Text style={styles.criticalBadgeText}>Core Critical</Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.toggleWrap}>
                          {isToggling ? (
                            <ActivityIndicator size="small" color={PURPLE} />
                          ) : (
                            <Switch
                              value={feat.isEnabled}
                              onValueChange={() => handleToggleFeature(feat)}
                              trackColor={{ false: '#E2E8F0', true: PURPLE_LIGHT }}
                              thumbColor={feat.isEnabled ? PURPLE : '#FFFFFF'}
                              ios_backgroundColor="#E2E8F0"
                            />
                          )}
                        </View>
                      </View>

                      {/* Title & Key */}
                      <Text style={styles.featureTitle}>{feat.name}</Text>
                      <Text style={styles.featureKey}>{feat.key}</Text>

                      {/* Description */}
                      {Boolean(feat.description) && (
                        <Text style={styles.featureDesc}>{feat.description}</Text>
                      )}

                      {/* Bottom Info Status */}
                      <View style={styles.featureFooterRow}>
                        <View style={styles.featureStatusRow}>
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: feat.isEnabled ? '#16A34A' : '#94A3B8' },
                            ]}
                          />
                          <Text
                            style={[
                              styles.featureStatusText,
                              { color: feat.isEnabled ? '#16A34A' : '#64748B' },
                            ]}
                          >
                            {feat.isEnabled ? 'Active in System' : 'Disabled'}
                          </Text>
                        </View>

                        <Text style={styles.featureRoleMeta}>
                          Roles: {feat.canBeDisabledBy?.join(', ') || 'super_admin'}
                        </Text>
                      </View>
                    </View>
                  );
                })
              )}
            </ScrollView>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 16 },
  headerTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '500', marginTop: 3 },
  syncCatalogBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.25)',
  },
  syncCatalogBtnText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  // Segmented Tab Bar
  segmentedTabBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 12,
    padding: 3,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 9,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  segmentBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.85)',
  },
  segmentBtnTextActive: {
    color: PURPLE,
    fontWeight: '700',
  },

  scroll: { flex: 1 },
  scrollContent: { padding: 16 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
    marginTop: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 12,
  },
  settingIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  settingLabel: { fontSize: 14, fontWeight: '600', color: '#0F172A' },
  settingSub: { fontSize: 12, color: '#94A3B8', marginTop: 1 },
  settingRight: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  divider: { height: 1, backgroundColor: '#F8FAFC', marginHorizontal: 16 },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 13,
  },
  infoLabel: { fontSize: 13, color: '#64748B', fontWeight: '500' },
  infoVal: { fontSize: 13, color: '#0F172A', fontWeight: '600' },
  statusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 14,
    marginTop: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  statusDot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { flex: 1, fontSize: 13, color: '#15803D', fontWeight: '600' },
  statusTime: { fontSize: 11, color: '#4ADE80' },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 14,
  },
  logoutBtnText: { fontSize: 14.5, fontWeight: '700', color: '#DC2626' },

  // Features Tab Specific Styles
  featuresSummaryStrip: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featureStatItem: { alignItems: 'center', flex: 1 },
  featureStatNum: { fontSize: 17, fontWeight: '800', color: '#0F172A' },
  featureStatLabel: { fontSize: 11, color: '#64748B', fontWeight: '600', marginTop: 1 },
  featureStatDivider: { width: 1, height: 24, backgroundColor: '#E2E8F0' },

  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: { flex: 1, fontSize: 13, color: '#0F172A', paddingVertical: 0 },

  categoriesWrap: { marginBottom: 4 },
  categoryChipsScroll: { paddingHorizontal: 16, gap: 8, paddingVertical: 4 },
  catChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  catChipSelected: {
    backgroundColor: PURPLE,
    borderColor: PURPLE,
  },
  catChipText: { fontSize: 11, fontWeight: '700', color: '#64748B' },
  catChipTextSelected: { color: '#FFFFFF' },

  centerLoading: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 40 },
  loadingText: { fontSize: 13, color: '#64748B', marginTop: 10, fontWeight: '500' },

  emptyState: { alignItems: 'center', justifyContent: 'center', paddingVertical: 50 },
  emptyTitle: { fontSize: 16, fontWeight: '700', color: '#0F172A', marginTop: 12 },
  emptySub: { fontSize: 13, color: '#94A3B8', marginTop: 4, textAlign: 'center', paddingHorizontal: 32 },
  syncBtnSmall: {
    marginTop: 16,
    backgroundColor: PURPLE,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  syncBtnSmallText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },

  // Feature Card
  featureCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  featureCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  catBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  catBadgeText: { fontSize: 10, fontWeight: '700' },
  criticalBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  criticalBadgeText: { fontSize: 10, fontWeight: '700', color: '#DC2626' },
  toggleWrap: { minWidth: 44, alignItems: 'flex-end' },

  featureTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  featureKey: {
    fontSize: 11,
    fontFamily: 'monospace',
    color: '#8B5CF6',
    marginTop: 2,
    marginBottom: 6,
  },
  featureDesc: { fontSize: 13, color: '#475569', lineHeight: 18, marginBottom: 12 },

  featureFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  featureStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  featureStatusText: { fontSize: 12, fontWeight: '600' },
  featureRoleMeta: { fontSize: 11, color: '#94A3B8' },
});
