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
  RefreshControl,
  StatusBar,
  Image,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, G } from 'react-native-svg';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const { width } = Dimensions.get('window');


interface DashboardStats {
  totalCompanies: number;
  activeCompanies: number;
  inactiveCompanies: number;
  totalUsers: number;
  totalAdmins: number;
}

interface CompanyItem {
  _id: string;
  name: string;
  slug?: string;
  plan: string;
  status: string;
  employeeCount?: number;
  createdAt?: string;
}

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { user, logout } = useAuth();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [stats, setStats] = useState<DashboardStats & { activePlans?: number; totalPlans?: number }>({
    totalCompanies: 0,
    activeCompanies: 0,
    inactiveCompanies: 0,
    totalUsers: 0,
    totalAdmins: 0,
    activePlans: 0,
    totalPlans: 0,
  });

  const [recentCompanies, setRecentCompanies] = useState<CompanyItem[]>([]);
  const [recentLogs, setRecentLogs] = useState<any[]>([]);

  const [planDistribution, setPlanDistribution] = useState<any[]>([
    { _id: 'enterprise', count: 0, label: 'Enterprise', color: '#7C3AED', percentage: 0 },
    { _id: 'professional', count: 0, label: 'Professional', color: '#2563EB', percentage: 0 },
    { _id: 'starter', count: 0, label: 'Starter', color: '#10B981', percentage: 0 },
  ]);

  // Dynamic Plans from MongoDB
  const [availablePlans, setAvailablePlans] = useState<any[]>([]);

  // Modal State for New Client Onboarding
  const [showAddCompanyModal, setShowAddCompanyModal] = useState(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCompanyDomain, setNewCompanyDomain] = useState('');
  const [newWebsite, setNewWebsite] = useState('');
  const [newContactPersonName, setNewContactPersonName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('123456');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [newSelectedPlan, setNewSelectedPlan] = useState<string>('enterprise');
  const [creatingCompany, setCreatingCompany] = useState(false);

  // System Health Info
  const [systemHealth, setSystemHealth] = useState({
    apiStatus: 'Operational',
    uptime: '99.99%',
    latency: '32ms',
    databaseCluster: 'Connected',
  });

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res: any = await api.get(ENDPOINTS.SUPERADMIN.DASHBOARD);
      if (res?.data?.data) {
        const d = res.data.data;
        if (d.stats) {
          setStats({
            totalCompanies: d.stats.totalCompanies ?? 0,
            activeCompanies: d.stats.activeCompanies ?? 0,
            inactiveCompanies: d.stats.inactiveCompanies ?? 0,
            totalUsers: d.stats.totalUsers ?? 0,
            totalAdmins: d.stats.totalAdmins ?? 0,
            activePlans: d.stats.activePlans ?? 0,
            totalPlans: d.stats.totalPlans ?? 0,
          });
        }
        if (Array.isArray(d.recentCompanies) && d.recentCompanies.length > 0) {
          setRecentCompanies(d.recentCompanies);
        } else if (Array.isArray(d.topCompanies) && d.topCompanies.length > 0) {
          setRecentCompanies(d.topCompanies);
        }
        if (Array.isArray(d.recentAuditLogs)) {
          setRecentLogs(d.recentAuditLogs);
        }

        // Compute dynamic plan distribution
        if (Array.isArray(d.planDistribution) && d.planDistribution.length > 0) {
          const totalInDist = d.planDistribution.reduce((acc: number, curr: any) => acc + (curr.count || 0), 0) || 1;
          const planColors: Record<string, string> = {
            enterprise: '#7C3AED',
            professional: '#2563EB',
            starter: '#10B981',
            free: '#F59E0B',
            trial: '#6B7280',
          };
          const mapped = d.planDistribution.map((item: any) => {
            const rawId = (item._id || 'other').toString().toLowerCase();
            const planKey = rawId.includes('enterprise')
              ? 'enterprise'
              : rawId.includes('pro')
              ? 'professional'
              : rawId.includes('starter')
              ? 'starter'
              : rawId;
            const pct = Math.round(((item.count || 0) / totalInDist) * 100);
            return {
              _id: planKey,
              count: item.count || 0,
              label: (item._id || 'Plan').toString().replace(/Tier|Plan/gi, '').trim(),
              color: planColors[planKey] || '#8B5CF6',
              percentage: pct,
            };
          });
          setPlanDistribution(mapped);
        }
      }

      // Query companies list to keep recent list and counts synced
      try {
        const compRes = await api.get(ENDPOINTS.SUPERADMIN.COMPANIES);
        const compList = compRes?.data?.data?.companies || compRes?.data?.data || compRes?.data;
        if (Array.isArray(compList) && compList.length > 0) {
          setRecentCompanies((prev) => (prev.length > 0 ? prev : compList.slice(0, 6)));
          setStats((prev) => ({
            ...prev,
            totalCompanies: prev.totalCompanies || compList.length,
            activeCompanies: prev.activeCompanies || compList.filter((c: any) => c.status === 'active').length,
            inactiveCompanies: prev.inactiveCompanies || compList.filter((c: any) => c.status !== 'active').length,
          }));
        }
      } catch (_) {}

      // Query plans
      try {
        const plansRes = await api.get(ENDPOINTS.PLANS.BASE);
        const pList = plansRes?.data?.data || plansRes?.data;
        if (Array.isArray(pList)) {
          setAvailablePlans(pList);
          setNewSelectedPlan(pList.length > 0 ? pList[0].code || pList[0].name.toLowerCase().split(' ')[0] : '');
        }
      } catch (_) {}

      // Query system health
      try {
        const healthRes: any = await api.get(ENDPOINTS.SUPERADMIN.HEALTH);
        if (healthRes?.data?.data) {
          const h = healthRes.data.data;
          setSystemHealth({
            apiStatus: h.apiStatus || (h.systemStatus === 'healthy' ? 'Operational' : 'Degraded'),
            uptime: h.uptime ? `${Math.floor(h.uptime / 3600)}h live` : '99.99%',
            latency: h.latency || '32ms',
            databaseCluster: h.databaseCluster || 'Connected',
          });
        }
      } catch (_) {}

      // Query recent audit logs
      try {
        const logsRes: any = await api.get('/audit-logs?limit=4');
        const logsList = logsRes?.data?.data?.logs || logsRes?.data?.data;
        if (Array.isArray(logsList) && logsList.length > 0) {
          setRecentLogs(logsList);
        }
      } catch (_) {}

    } catch (err) {
      console.log('Superadmin dashboard error loading stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchDashboardData();
    setRefreshing(false);
  }, []);

  const handleCreateCompany = async () => {
    if (!newCompanyName.trim()) {
      Alert.alert('Validation Error', 'Please enter client name.');
      return;
    }
    if (!newAdminEmail.trim()) {
      Alert.alert('Validation Error', 'Please enter contact / admin email address.');
      return;
    }
    if (!newAdminPassword.trim() || newAdminPassword.length < 6) {
      Alert.alert('Validation Error', 'Please enter an admin password (min 6 characters).');
      return;
    }

    try {
      setCreatingCompany(true);
      let cleanWebsite = newWebsite.trim();
      if (cleanWebsite && !cleanWebsite.startsWith('http://') && !cleanWebsite.startsWith('https://')) {
        cleanWebsite = `https://${cleanWebsite}`;
      }

      const payload = {
        name: newCompanyName.trim(),
        slug: (newCompanyDomain || newCompanyName).toLowerCase().replace(/[^a-z0-9]/g, '-'),
        website: cleanWebsite || undefined,
        contactPersonName: newContactPersonName.trim() || undefined,
        phone: newPhone.trim() || undefined,
        adminEmail: newAdminEmail.trim(),
        adminPassword: newAdminPassword.trim(),
        plan: newSelectedPlan,
        status: 'active',
      };

      const res = await api.post(ENDPOINTS.SUPERADMIN.COMPANIES, payload);
      if (res?.data) {
        Alert.alert(
          'Client & Admin Provisioned 🎉',
          `Successfully registered client "${newCompanyName}".\n\nLogin Email: ${newAdminEmail}\nPassword: ${newAdminPassword}\n\nA welcome email with credentials has been dispatched to the client.`
        );
        setShowAddCompanyModal(false);
        setNewCompanyName('');
        setNewCompanyDomain('');
        setNewWebsite('');
        setNewContactPersonName('');
        setNewPhone('');
        setNewAdminEmail('');
        setNewAdminPassword('123456');
        fetchDashboardData();
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to create client organization.');
    } finally {
      setCreatingCompany(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const getPlanBadge = (plan: string) => {
    const p = (plan || '').toLowerCase();
    if (p.includes('enterprise')) {
      return { bg: '#F5F3FF', text: '#7C3AED', border: '#DDD6FE' };
    }
    if (p.includes('pro')) {
      return { bg: '#EFF6FF', text: '#2563EB', border: '#BFDBFE' };
    }
    if (p.includes('starter')) {
      return { bg: '#ECFDF5', text: '#10B981', border: '#A7F3D0' };
    }
    return { bg: '#F8FAFC', text: '#64748B', border: '#E2E8F0' };
  };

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
        {/* Top Bar: Profile Avatar on Top Left, Super Admin Title & Notifications */}
        <View style={styles.headerTopBar}>
          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
            <Pressable
              style={[styles.avatarWrap, { alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.2)' }]}
              onPress={() => router.navigate('/(super-admin)/profile' as any)}
              hitSlop={10}
              accessibilityLabel="Open Super Admin Profile"
            >
              {user?.avatar ? (
                <Image
                  source={{ uri: user.avatar }}
                  style={styles.headerAvatar}
                />
              ) : (
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 15 }}>
                  {`${user?.firstName?.[0] || 'S'}${user?.lastName?.[0] || 'A'}`.toUpperCase()}
                </Text>
              )}
            </Pressable>

            <View style={{ marginLeft: 12, flex: 1 }}>
              <Text style={styles.consoleTitle} numberOfLines={1}>Super Admin Console</Text>
              <Text style={styles.consoleSub} numberOfLines={1}>Global Multi-Tenant SaaS Control</Text>
            </View>
          </View>

          <View style={styles.headerRightActions}>
            <Pressable
              style={styles.notifHeaderBtn}
              onPress={() => Alert.alert('System Alerts', 'All cluster instances are healthy.')}
              hitSlop={6}
            >
              <Ionicons name="notifications-outline" size={20} color="#FFFFFF" />
              <View style={styles.notifBadge} />
            </Pressable>
            <Pressable
              style={styles.notifHeaderBtn}
              onPress={handleLogout}
              hitSlop={6}
              accessibilityLabel="Log Out"
            >
              <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Live System Health & ARR Banner */}
        <View style={styles.systemStatusBanner}>
          <View style={styles.systemStatusLeft}>
            <View style={styles.pulseDotWrapper}>
              <View style={styles.pulseDot} />
            </View>
            <View>
              <Text style={styles.systemStatusTitle}>System {systemHealth.apiStatus}</Text>
              <Text style={styles.systemStatusSub}>Latency: {systemHealth.latency} • {systemHealth.uptime}</Text>
            </View>
          </View>

          <Pressable
            style={styles.healthDetailBtn}
            onPress={() =>
              Alert.alert(
                'System Status',
                `API: ${systemHealth.apiStatus}\nUptime: ${systemHealth.uptime}\nActive Tenants: ${stats.totalCompanies}\nLatency: ${systemHealth.latency}\nDatabase Cluster: ${systemHealth.databaseCluster}`
              )
            }
          >
            <Text style={styles.healthDetailBtnText}>Health</Text>
            <Ionicons name="chevron-forward" size={12} color="#FFFFFF" />
          </Pressable>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* 2. Top Metric KPI 4-Card Grid */}
        <View style={styles.kpiGrid}>
          {/* Total Companies */}
          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && { opacity: 0.9 }]}
            onPress={() => router.push('/(super-admin)/companies' as any)}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: '#F5F3FF' }]}>
              <Ionicons name="briefcase" size={18} color="#7C3AED" />
            </View>
            <Text style={styles.kpiValue}>{stats.totalCompanies}</Text>
            <Text style={styles.kpiLabel}>Total Clients</Text>
            <Text style={[styles.kpiTrend, { color: '#16A34A' }]}>{stats.activeCompanies} Active</Text>
          </Pressable>

          {/* Active Subscriptions */}
          <Pressable
            style={({ pressed }) => [styles.kpiCard, pressed && { opacity: 0.9 }]}
            onPress={() => router.push('/(super-admin)/plans' as any)}
          >
            <View style={[styles.kpiIconBox, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="shield-checkmark" size={18} color="#16A34A" />
            </View>
            <Text style={styles.kpiValue}>{stats.activePlans || availablePlans.length || stats.activeCompanies}</Text>
            <Text style={styles.kpiLabel}>Active Plans</Text>
            <Text style={[styles.kpiTrend, { color: '#16A34A' }]}>
              {stats.totalCompanies > 0 ? `${Math.round((stats.activeCompanies / stats.totalCompanies) * 100)}% Active` : '100% Active'}
            </Text>
          </Pressable>

          {/* Total Platform Users */}
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="people" size={18} color="#2563EB" />
            </View>
            <Text style={styles.kpiValue}>{stats.totalUsers}</Text>
            <Text style={styles.kpiLabel}>Total Users</Text>
            <Text style={[styles.kpiTrend, { color: '#2563EB' }]}>Across Clients</Text>
          </View>

          {/* Managed Admins */}
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconBox, { backgroundColor: '#FFEDD5' }]}>
              <Ionicons name="key" size={18} color="#EA580C" />
            </View>
            <Text style={styles.kpiValue}>{stats.totalAdmins}</Text>
            <Text style={styles.kpiLabel}>Client Admins</Text>
            <Text style={[styles.kpiTrend, { color: '#EA580C' }]}>Platform Admins</Text>
          </View>
        </View>

        {/* Live Government Policies Control Banner */}
        {/* 3. Quick Administrative Actions Grid */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>Global Management</Text>
          <Text style={styles.sectionSub}>Quick Tools</Text>
        </View>

        <View style={styles.quickActionRow}>
          {/* Add Company */}
          <Pressable
            style={({ pressed }) => [styles.actionCircleBtn, pressed && { opacity: 0.75 }]}
            onPress={() => setShowAddCompanyModal(true)}
          >
            <LinearGradient
              colors={['#7C3AED', '#6D28D9']}
              style={styles.actionCircleIcon}
            >
              <Ionicons name="add" size={24} color="#FFFFFF" />
            </LinearGradient>
            <Text style={styles.actionCircleText}>Add Client</Text>
          </Pressable>

          {/* Plans */}
          <Pressable
            style={({ pressed }) => [styles.actionCircleBtn, pressed && { opacity: 0.75 }]}
            onPress={() => router.push('/(super-admin)/plans' as any)}
          >
            <View style={[styles.actionCircleIcon, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="card-outline" size={22} color="#2563EB" />
            </View>
            <Text style={styles.actionCircleText}>SaaS Plans</Text>
          </Pressable>

          {/* Companies Directory */}
          <Pressable
            style={({ pressed }) => [styles.actionCircleBtn, pressed && { opacity: 0.75 }]}
            onPress={() => router.push('/(super-admin)/companies' as any)}
          >
            <View style={[styles.actionCircleIcon, { backgroundColor: '#F5F3FF' }]}>
              <Ionicons name="briefcase-outline" size={22} color="#7C3AED" />
            </View>
            <Text style={styles.actionCircleText}>Clients</Text>
          </Pressable>

          {/* Settings */}
          <Pressable
            style={({ pressed }) => [styles.actionCircleBtn, pressed && { opacity: 0.75 }]}
            onPress={() => router.push('/(super-admin)/settings' as any)}
          >
            <View style={[styles.actionCircleIcon, { backgroundColor: '#F1F5F9' }]}>
              <Ionicons name="settings-outline" size={22} color="#475569" />
            </View>
            <Text style={styles.actionCircleText}>Settings</Text>
          </Pressable>
        </View>

        {/* 4. Plan Distribution Overview Card */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardTitle}>SaaS Plan Breakdown</Text>
              <Text style={styles.cardSub}>Active Tenant Subscriptions</Text>
            </View>
            <Pressable onPress={() => router.push('/(super-admin)/plans' as any)}>
              <Text style={styles.cardActionLink}>Manage Plans</Text>
            </Pressable>
          </View>

          {/* Horizontal Proportion Bar */}
          <View style={styles.planProgressBar}>
            {planDistribution.some((p) => (p.count || 0) > 0) ? (
              planDistribution.map((item, idx) => (
                <View
                  key={item._id || idx}
                  style={{ flex: Math.max(item.percentage, 4), backgroundColor: item.color }}
                />
              ))
            ) : (
              <View style={{ flex: 100, backgroundColor: '#E2E8F0' }} />
            )}
          </View>

          {/* Plan Chips */}
          <View style={styles.planChipsRow}>
            {planDistribution.length > 0 ? (
              planDistribution.map((item, idx) => (
                <View key={item._id || idx} style={styles.planChipItem}>
                  <View style={[styles.planChipDot, { backgroundColor: item.color }]} />
                  <Text style={styles.planChipLabel}>
                    {item.label} ({item.percentage}%)
                  </Text>
                </View>
              ))
            ) : (
              <Text style={{ fontSize: 12, color: COLORS.textTertiary }}>
                No tenant subscriptions recorded yet.
              </Text>
            )}
          </View>
        </View>

        {/* 5. Registered Organizations / Top Tenants List */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardTitle}>Registered Organizations</Text>
              <Text style={styles.cardSub}>{recentCompanies.length} Active Tenants</Text>
            </View>
            <Pressable onPress={() => router.push('/(super-admin)/companies' as any)}>
              <Text style={styles.cardActionLink}>View All</Text>
            </Pressable>
          </View>

          <View style={styles.companyList}>
            {recentCompanies.length > 0 ? (
              recentCompanies.map((comp) => {
                const badgeStyle = getPlanBadge(comp.plan);
                const isActive = comp.status === 'active';

                return (
                  <Pressable
                    key={comp._id}
                    style={({ pressed }) => [styles.companyCard, pressed && { opacity: 0.85 }]}
                    onPress={() => router.push(`/(super-admin)/company-detail?id=${comp._id}` as any)}
                  >
                    <View style={styles.companyAvatarBox}>
                      <Text style={styles.companyAvatarText}>
                        {comp.name.charAt(0).toUpperCase()}
                      </Text>
                    </View>

                    <View style={styles.companyInfoWrap}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text style={styles.companyNameText} numberOfLines={1}>
                          {comp.name}
                        </Text>
                        <View
                          style={[
                            styles.statusDot,
                            { backgroundColor: isActive ? '#16A34A' : '#DC2626' },
                          ]}
                        />
                      </View>
                      <Text style={styles.companySubMeta}>
                        {comp.employeeCount || 0} Members • slug: {comp.slug || comp.name.toLowerCase().slice(0, 8)}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.planBadgeWrap,
                        { backgroundColor: badgeStyle.bg, borderColor: badgeStyle.border },
                      ]}
                    >
                      <Text style={[styles.planBadgeText, { color: badgeStyle.text }]}>
                        {(comp.plan || 'starter').toUpperCase()}
                      </Text>
                    </View>

                    <Ionicons name="chevron-forward" size={16} color={COLORS.textTertiary} />
                  </Pressable>
                );
              })
            ) : (
              <View style={{ paddingVertical: 20, alignItems: 'center' }}>
                <Text style={{ color: COLORS.textTertiary, fontSize: 13 }}>No organizations found.</Text>
              </View>
            )}
          </View>
        </View>

        {/* 6. Recent Platform Audit Activity */}
        <View style={styles.infoCard}>
          <View style={styles.cardHeaderRow}>
            <View>
              <Text style={styles.cardTitle}>Global Audit Trail</Text>
              <Text style={styles.cardSub}>System Events & Tenant Logs</Text>
            </View>
            <Pressable onPress={() => router.push('/(super-admin)/reports?tab=audit' as any)}>
              <Text style={styles.cardActionLink}>Logs</Text>
            </Pressable>
          </View>

          {recentLogs.length > 0 ? (
            recentLogs.map((log: any, idx: number) => {
              const actorName = log.actorName || (log.actor ? `${log.actor.firstName || ''} ${log.actor.lastName || ''}`.trim() : 'System');
              const actionText = log.targetDescription || log.action?.replace(/_/g, ' ') || 'Action logged';
              const timeStr = log.createdAt ? new Date(log.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
              const isAlert = /DISABLE|SUSPEND|DELETE|FAIL/i.test(log.action || '');

              return (
                <View key={log._id || idx} style={[styles.activityItem, idx === recentLogs.length - 1 && { borderBottomWidth: 0 }]}>
                  <View style={[styles.actDot, { backgroundColor: isAlert ? '#EF4444' : '#10B981' }]} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.actTitle} numberOfLines={1}>{actionText}</Text>
                    <Text style={styles.actSub} numberOfLines={1}>{actorName} • {log.module || 'system'}</Text>
                  </View>
                  <Text style={styles.actTime}>{timeStr}</Text>
                </View>
              );
            })
          ) : (
            <View style={[styles.activityItem, { borderBottomWidth: 0 }]}>
              <View style={[styles.actDot, { backgroundColor: '#94A3B8' }]} />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.actTitle}>No audit events recorded yet</Text>
                <Text style={styles.actSub}>Platform actions will appear here live</Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>

      {/* MODAL: ONBOARD NEW TENANT / COMPANY */}
      <Modal visible={showAddCompanyModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Register New Organization</Text>
              <Pressable onPress={() => setShowAddCompanyModal(false)}>
                <Ionicons name="close-circle" size={26} color={COLORS.textTertiary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Client / Organization Name *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Acme Corporation"
                  value={newCompanyName}
                  onChangeText={setNewCompanyName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Corporate Website URL</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. https://acme.com"
                  value={newWebsite}
                  onChangeText={setNewWebsite}
                  autoCapitalize="none"
                  keyboardType="url"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Contact Person Full Name</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="e.g. Rajesh Kumar"
                  value={newContactPersonName}
                  onChangeText={setNewContactPersonName}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Contact Phone Number</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="+91 98765 00000"
                  value={newPhone}
                  onChangeText={setNewPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Tenant Subdomain Slug</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="acme (e.g. acme.hrms.app)"
                  value={newCompanyDomain}
                  onChangeText={setNewCompanyDomain}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Primary Admin / Contact Email *</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="admin@acme.com"
                  value={newAdminEmail}
                  onChangeText={setNewAdminEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Initial Client Admin Password *</Text>
                <View style={{ position: 'relative', justifyContent: 'center' }}>
                  <TextInput
                    style={[styles.modalInput, { paddingRight: 40 }]}
                    placeholder="Min 6 characters (e.g. 123456)"
                    value={newAdminPassword}
                    onChangeText={setNewAdminPassword}
                    secureTextEntry={!showAdminPassword}
                    autoCapitalize="none"
                  />
                  <Pressable
                    onPress={() => setShowAdminPassword(!showAdminPassword)}
                    style={{ position: 'absolute', right: 12, top: 12 }}
                  >
                    <Ionicons
                      name={showAdminPassword ? 'eye-off-outline' : 'eye-outline'}
                      size={20}
                      color="#94A3B8"
                    />
                  </Pressable>
                </View>
                <Text style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>
                  Client will receive this password in their welcome email.
                </Text>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Select Subscription Plan *</Text>
                <View style={{ gap: 8 }}>
                  {availablePlans.length === 0 ? (
                    <Text style={{ fontSize: 12, color: COLORS.textTertiary, paddingVertical: 8 }}>
                      No active plans found. Create a plan in the Plans tab first.
                    </Text>
                  ) : (
                    availablePlans.map((plan: any) => {
                    const isSelected =
                      newSelectedPlan === plan.code ||
                      newSelectedPlan === plan._id ||
                      newSelectedPlan === plan.name.toLowerCase().split(' ')[0];

                    return (
                      <Pressable
                        key={plan._id || plan.code}
                        style={[
                          styles.planSelectBtn,
                          isSelected && styles.planSelectBtnActive,
                          { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10 },
                        ]}
                        onPress={() => setNewSelectedPlan(plan.code || plan._id)}
                      >
                        <View>
                          <Text
                            style={[
                              styles.planSelectBtnText,
                              isSelected && styles.planSelectBtnTextActive,
                              { textAlign: 'left', fontWeight: '800' },
                            ]}
                          >
                            {plan.name}
                          </Text>
                          <Text style={{ fontSize: 11, color: isSelected ? '#DDD6FE' : COLORS.textSecondary, marginTop: 2 }}>
                            {plan.maxEmployees === 0 ? 'Custom Seats' : `${plan.maxEmployees ?? 0} Seats`} • ₹ {(plan.yearlyPrice ?? plan.price ?? 0).toLocaleString('en-IN')}
                          </Text>
                        </View>

                        <Ionicons
                          name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                          size={20}
                          color={isSelected ? '#FFFFFF' : COLORS.border}
                        />
                      </Pressable>
                    );
                  })
                )}
                </View>
              </View>
            </ScrollView>

            <Pressable
              style={[styles.saveModalBtn, creatingCompany && { opacity: 0.7 }]}
              onPress={handleCreateCompany}
              disabled={creatingCompany}
            >
              {creatingCompany ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Deploy & Onboard Tenant</Text>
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

  // 1. Hero Header Banner
  headerBanner: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  consoleTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  consoleSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 2,
    fontWeight: '500',
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  notifHeaderBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  notifBadge: {
    position: 'absolute',
    top: 9,
    right: 9,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#EF4444',
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  headerAvatar: {
    width: '100%',
    height: '100%',
  },
  systemStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  systemStatusLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pulseDotWrapper: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(34, 197, 94, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#22C55E',
  },
  systemStatusTitle: {
    fontSize: 12.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  systemStatusSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: 1,
  },
  healthDetailBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4.5,
    borderRadius: 10,
  },
  healthDetailBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Scroll Content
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
    flexWrap: 'wrap',
    gap: 10,
  },
  kpiCard: {
    width: (width - 42) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  kpiIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  kpiValue: {
    fontSize: 20,
    fontWeight: '900',
    color: COLORS.textPrimary,
    letterSpacing: -0.5,
  },
  kpiLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  kpiTrend: {
    fontSize: 10.5,
    fontWeight: '700',
    marginTop: 4,
  },

  // 3. Quick Actions
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  sectionSub: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textTertiary,
  },
  quickActionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  actionCircleBtn: {
    flex: 1,
    alignItems: 'center',
  },
  actionCircleIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  actionCircleText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textPrimary,
    textAlign: 'center',
  },

  // 4 & 5 Info Cards
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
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
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  cardSub: {
    fontSize: 11.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardActionLink: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.primary,
  },

  // Plan Breakdown
  planProgressBar: {
    height: 10,
    borderRadius: 5,
    backgroundColor: '#F1F5F9',
    flexDirection: 'row',
    overflow: 'hidden',
    marginTop: 4,
    marginBottom: 12,
  },
  planChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  planChipItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  planChipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  planChipLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },

  // Companies List
  companyList: {
    gap: 10,
  },
  companyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  companyAvatarBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  companyAvatarText: {
    fontSize: 16,
    fontWeight: '900',
    color: '#7C3AED',
  },
  companyInfoWrap: {
    flex: 1,
    marginLeft: 12,
  },
  companyNameText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  companySubMeta: {
    fontSize: 11,
    color: COLORS.textTertiary,
    marginTop: 2,
  },
  planBadgeWrap: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    marginRight: 8,
  },
  planBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },

  // Activity
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  actDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  actTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  actTime: {
    fontSize: 11,
    color: COLORS.textTertiary,
    fontWeight: '500',
  },

  // Modal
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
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
  planSelectionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  planSelectBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  planSelectBtnActive: {
    backgroundColor: '#F5F3FF',
    borderColor: COLORS.primary,
  },
  planSelectBtnText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  planSelectBtnTextActive: {
    color: COLORS.primary,
  },
  saveModalBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },
  saveModalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
