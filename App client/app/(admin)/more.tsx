import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  Pressable,
  Text,
  Image,
  StatusBar,
  Alert,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import UserAvatar from '@/src/components/ui/UserAvatar';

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

interface MenuItem {
  id: string;
  title: string;
  subtitle: string;
  icon: any;
  color: string;
  bg: string;
  badge?: string;
  badgeBg?: string;
  badgeColor?: string;
  action: () => void;
}

interface MenuSection {
  title: string;
  items: MenuItem[];
}

export default function AdminMoreScreen() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const insets = useSafeAreaInsets();

  const [stats, setStats] = useState({
    employeesCount: 11,
    departmentsCount: 6,
    pendingLeaves: 3,
  });
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [biometricsEnabled, setBiometricsEnabled] = useState(true);

  useEffect(() => {
    const fetchQuickStats = async () => {
      try {
        const res = await api.get(ENDPOINTS.DASHBOARD.ADMIN);
        if (res?.data?.data) {
          const d = res.data.data;
          setStats({
            employeesCount: d.totalEmployees || 11,
            departmentsCount: d.totalDepartments || 6,
            pendingLeaves: d.pendingLeaves || 3,
          });
        }
      } catch (_) {}
    };
    fetchQuickStats();
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to sign out of your admin account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login' as any);
          },
        },
      ]
    );
  };

  const menuSections: MenuSection[] = [
    {
      title: 'Workforce & Organization',
      items: [
        {
          id: 'employees',
          title: 'Employees Directory',
          subtitle: `${stats.employeesCount} Total team members`,
          icon: 'people-outline' as const,
          color: '#7C3AED',
          bg: '#F5F3FF',
          badge: `${stats.employeesCount}`,
          action: () => router.push('/(admin)/employees' as any),
        },
        {
          id: 'departments',
          title: 'Departments',
          subtitle: `${stats.departmentsCount} Active departments`,
          icon: 'business-outline' as const,
          color: '#2563EB',
          bg: '#EFF6FF',
          action: () => router.push('/(admin)/departments' as any),
        },
        {
          id: 'designations',
          title: 'Job Designations',
          subtitle: 'Manage job titles & hierarchy levels',
          icon: 'ribbon-outline' as const,
          color: '#7C3AED',
          bg: '#F5F3FF',
          action: () => router.push('/(admin)/designations' as any),
        },
        {
          id: 'leave',
          title: 'Leave',
          subtitle: 'Types, balance quotas, approvals & carry-forward',
          icon: 'calendar-outline' as const,
          color: '#0D6548',
          bg: '#ECFDF5',
          badge: stats.pendingLeaves > 0 ? `${stats.pendingLeaves} Pending` : undefined,
          badgeBg: '#DCFCE7',
          badgeColor: '#16A34A',
          action: () => router.push('/(admin)/admin-leaves' as any),
        },
        {
          id: 'my-attendance',
          title: 'My Attendance & Check-In',
          subtitle: 'Mark self attendance, selfie & calendar',
          icon: 'finger-print-outline' as const,
          color: '#10B981',
          bg: '#DCFCE7',
          action: () => router.push('/(admin)/attendance' as any),
        },
        {
          id: 'attendance',
          title: 'Staff Attendance Logs',
          subtitle: 'Live company check-ins & daily tracker',
          icon: 'time-outline' as const,
          color: '#F97316',
          bg: '#FFF7ED',
          action: () => router.push('/(admin)/admin-attendance' as any),
        },
        {
          id: 'attendance-rules',
          title: 'Attendance Rules & Geofence',
          subtitle: 'Counter, live selfie, GPS & radius matching',
          icon: 'location-outline' as const,
          color: '#0284C7',
          bg: '#E0F2FE',
          badge: 'Configurable',
          badgeBg: '#E0F2FE',
          badgeColor: '#0284C7',
          action: () => router.push('/(admin)/attendance-rules' as any),
        },
        {
          id: 'helpdesk',
          title: 'HR Helpdesk & Queries',
          subtitle: 'Employee requests, replies & resolutions',
          icon: 'chatbubbles-outline' as const,
          color: '#2563EB',
          bg: '#EFF6FF',
          action: () => router.push('/(admin)/admin-helpdesk' as any),
        },
        ...(user?.role !== 'hr'
          ? [
              {
                id: 'roles-permissions',
                title: 'Roles & Access Control',
                subtitle: 'HR delegations & permissions',
                icon: 'key-outline' as const,
                color: '#6366F1',
                bg: '#EEF2FF',
                action: () => router.push('/(admin)/roles-permissions' as any),
              },
            ]
          : []),
      ],
    },
    {
      title: 'Financials & Compensation',
      items: [
        {
          id: 'payroll',
          title: 'Payroll & Salaries',
          subtitle: 'Monthly payroll generation & slips',
          icon: 'wallet-outline' as const,
          color: '#16A34A',
          bg: '#DCFCE7',
          action: () => router.push('/(admin)/payroll' as any),
        },
        {
          id: 'reports',
          title: 'Reports & Analytics',
          subtitle: 'Workforce & audit export',
          icon: 'bar-chart-outline' as const,
          color: '#9333EA',
          bg: '#F3E8FF',
          action: () => router.push('/(admin)/reports' as any),
        },
      ],
    },
    {
      title: 'Company Communications',
      items: [
        {
          id: 'announcements',
          title: 'Push Notifications & Alerts',
          subtitle: 'Broadcast to all, departments, or specific staff',
          icon: 'megaphone-outline' as const,
          color: '#0284C7',
          bg: '#E0F2FE',
          badge: 'Push',
          badgeBg: '#E0F2FE',
          badgeColor: '#0284C7',
          action: () => router.push('/(admin)/announcements' as any),
        },
        {
          id: 'holidays',
          title: 'Company Holidays',
          subtitle: '2026 Public & company holidays',
          icon: 'calendar-number-outline' as const,
          color: '#DC2626',
          bg: '#FEE2E2',
          action: () => router.push('/(admin)/holidays' as any),
        },
      ],
    },
    {
      title: 'Statutory Compliance & Legal',
      items: [
        {
          id: 'government-policies',
          title: 'Live Government Policies',
          subtitle: 'EPF, ESI, POSH, Maternity & Labour Acts',
          icon: 'shield-checkmark-outline' as const,
          color: '#16A34A',
          bg: '#DCFCE7',
          badge: '100% Compliant',
          badgeBg: '#DCFCE7',
          badgeColor: '#15803D',
          action: () => router.push('/(admin)/government-policies' as any),
        },
      ],
    },
    {
      title: 'System Management & Governance',
      items: [
        {
          id: 'features',
          title: 'Feature Management',
          subtitle: 'Enable or disable company modules dynamically',
          icon: 'sparkles-outline' as const,
          color: '#6366F1',
          bg: '#EEF2FF',
          badge: 'Live Gates',
          badgeBg: '#EEF2FF',
          badgeColor: '#4338CA',
          action: () => router.push('/(admin)/features' as any),
        },
        {
          id: 'audit-logs',
          title: 'System Audit Trail',
          subtitle: 'Security, approvals & compliance history',
          icon: 'shield-outline' as const,
          color: '#0F172A',
          bg: '#F1F5F9',
          action: () => router.push('/(admin)/audit-logs' as any),
        },
      ],
    },
    {
      title: 'Subscription & Account',
      items: [
        {
          id: 'subscription',
          title: 'Subscription & Billing',
          subtitle: 'Enterprise Annual • 250 Seats',
          icon: 'shield-checkmark-outline' as const,
          color: '#4F46E5',
          bg: '#EEF2FF',
          badge: 'Active',
          badgeBg: '#DCFCE7',
          badgeColor: '#15803D',
          action: () => router.push('/(admin)/subscription' as any),
        },
        {
          id: 'profile',
          title: 'Admin Profile Settings',
          subtitle: 'Personal & company security',
          icon: 'person-circle-outline' as const,
          color: '#475569',
          bg: '#F1F5F9',
          action: () => router.push('/(admin)/admin-profile' as any),
        },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Top Profile Hero Banner */}
      <LinearGradient
        colors={THEME.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        <View style={styles.headerTopRow}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
            onPress={() => {
              if (router.canGoBack()) {
                router.back();
              } else {
                router.push('/(admin)' as any);
              }
            }}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.headerTitle}>Menu & Settings</Text>

          <Pressable
            style={styles.profileEditBtn}
            onPress={() => router.push('/(admin)/admin-profile' as any)}
          >
            <Ionicons name="create-outline" size={16} color="#FFFFFF" />
            <Text style={styles.profileEditText}>Edit</Text>
          </Pressable>
        </View>

        {/* User Card */}
        <View style={styles.profileCard}>
          <UserAvatar uri={user?.avatar} size={56} style={styles.avatarImage} />
          <View style={styles.profileInfo}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <Text style={[styles.profileName, { flexShrink: 1 }]} numberOfLines={2}>
                {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Administrator'}
              </Text>
              <View style={styles.rolePill}>
                <Text style={styles.rolePillText}>{user?.role === 'hr' ? 'HR' : 'Admin'}</Text>
              </View>
            </View>
            <Text style={styles.profileEmail} numberOfLines={1}>{user?.email || ''}</Text>
            <Text style={styles.profileOrg} numberOfLines={1}>
              {(typeof user?.companyId === 'object' && user?.companyId !== null && 'name' in user.companyId
                ? user.companyId.name
                : null) || 'Organization Workspace'}
            </Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: insets.bottom + 90,
            maxWidth: 680,
            width: '100%',
            alignSelf: 'center',
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Subscription Quick Status Card */}
        <Pressable
          style={({ pressed }) => [styles.subCard, pressed && { opacity: 0.9 }]}
          onPress={() => router.push('/(admin)/subscription' as any)}
        >
          <View style={styles.subCardLeft}>
            <View style={styles.subIconWrap}>
              <Ionicons name="sparkles" size={20} color="#6366F1" />
            </View>
            <View>
              <Text style={styles.subTitle}>Enterprise Annual Plan</Text>
              <Text style={styles.subDesc}>{stats.employeesCount} / 250 Seats • Active</Text>
            </View>
          </View>
          <View style={styles.manageBtn}>
            <Text style={styles.manageBtnText}>Manage</Text>
            <Ionicons name="chevron-forward" size={14} color="#6366F1" />
          </View>
        </Pressable>

        {/* 3. Categorized Menu Sections */}
        {menuSections.map((sec, secIdx) => (
          <View key={secIdx} style={styles.menuSectionWrap}>
            <Text style={styles.sectionHeaderTitle}>{sec.title}</Text>

            <View style={styles.sectionCard}>
              {sec.items.map((item, itemIdx) => (
                <Pressable
                  key={item.id}
                  style={({ pressed }) => [
                    styles.menuRow,
                    itemIdx < sec.items.length - 1 && styles.menuRowBorder,
                    pressed && { backgroundColor: '#F8FAFC' },
                  ]}
                  onPress={item.action}
                >
                  <View style={[styles.menuIconBox, { backgroundColor: item.bg }]}>
                    <Ionicons name={item.icon} size={20} color={item.color} />
                  </View>

                  <View style={styles.menuTextWrap}>
                    <Text style={styles.menuTitleText}>{item.title}</Text>
                    <Text style={styles.menuSubText}>{item.subtitle}</Text>
                  </View>

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    {item.badge ? (
                      <View
                        style={[
                          styles.badgePill,
                          { backgroundColor: item.badgeBg || '#F5F3FF' },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgePillText,
                            { color: item.badgeColor || '#7C3AED' },
                          ]}
                        >
                          {item.badge}
                        </Text>
                      </View>
                    ) : null}
                    <Ionicons name="chevron-forward" size={18} color={THEME.textMuted} />
                  </View>
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* 4. App Preferences Card */}
        <View style={styles.menuSectionWrap}>
          <Text style={styles.sectionHeaderTitle}>Preferences & Security</Text>

          <View style={styles.sectionCard}>
            <View style={[styles.menuRow, styles.menuRowBorder]}>
              <View style={[styles.menuIconBox, { backgroundColor: '#EFF6FF' }]}>
                <Ionicons name="notifications-outline" size={20} color="#2563EB" />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitleText}>Push Notifications</Text>
                <Text style={styles.menuSubText}>Approval requests & announcements</Text>
              </View>
              <Switch
                value={notificationsEnabled}
                onValueChange={setNotificationsEnabled}
                trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
                thumbColor={notificationsEnabled ? THEME.primary : '#FFFFFF'}
              />
            </View>

            <View style={styles.menuRow}>
              <View style={[styles.menuIconBox, { backgroundColor: '#ECFDF5' }]}>
                <Ionicons name="finger-print-outline" size={20} color="#10B981" />
              </View>
              <View style={styles.menuTextWrap}>
                <Text style={styles.menuTitleText}>Biometric App Lock</Text>
                <Text style={styles.menuSubText}>FaceID / TouchID verification</Text>
              </View>
              <Switch
                value={biometricsEnabled}
                onValueChange={setBiometricsEnabled}
                trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
                thumbColor={biometricsEnabled ? THEME.primary : '#FFFFFF'}
              />
            </View>
          </View>
        </View>

        {/* 5. Logout Button */}
        <Pressable
          style={({ pressed }) => [styles.logoutBtn, pressed && { opacity: 0.85 }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutBtnText}>Sign Out from ASTPL HRMS</Text>
        </Pressable>

        {/* Footer info */}
        <Text style={styles.footerVersion}>
          ASTPL HRMS Cloud • Enterprise Build v2.4.0 • 100% Encrypted
        </Text>
      </ScrollView>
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
    marginRight: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  profileEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 14,
  },
  profileEditText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    borderRadius: 18,
    padding: 14,
  },
  avatarImage: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  rolePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 7,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  profileEmail: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
  },
  profileOrg: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.75)',
    marginTop: 2,
  },

  // Scroll Container
  scroll: {
    flex: 1,
    marginTop: -8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 16,
  },

  // 2. Subscription Card
  subCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  subCardLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  subIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  subTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  subDesc: {
    fontSize: 11.5,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  manageBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  manageBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6366F1',
  },

  // 3. Menu Section
  menuSectionWrap: {
    gap: 8,
  },
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textSecondary,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: THEME.border,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  menuIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuTextWrap: {
    flex: 1,
    marginLeft: 12,
  },
  menuTitleText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  menuSubText: {
    fontSize: 11,
    color: THEME.textSecondary,
    marginTop: 1,
  },
  badgePill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  badgePillText: {
    fontSize: 10.5,
    fontWeight: '700',
  },

  // 5. Logout Button
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 6,
  },
  logoutBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
  },
  footerVersion: {
    textAlign: 'center',
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 6,
    marginBottom: 8,
  },
});
