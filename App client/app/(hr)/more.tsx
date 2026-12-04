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
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const THEME = {
  headerGradient: ['#1E1B4B', '#312E81', '#4338CA'] as const,
  primary: '#4F46E5',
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

export default function HRMoreScreen() {
  const router = useRouter();
  const { logout, user } = useAuth();
  const insets = useSafeAreaInsets();

  const [stats, setStats] = useState({
    employeesCount: 0,
    departmentsCount: 0,
    pendingLeaves: 0,
  });

  useEffect(() => {
    const fetchQuickStats = async () => {
      try {
        const res = await api.get(ENDPOINTS.DASHBOARD.ADMIN);
        if (res?.data?.data) {
          const d = res.data.data;
          setStats({
            employeesCount: d.totalEmployees || 0,
            departmentsCount: d.totalDepartments || 0,
            pendingLeaves: d.pendingLeaves || 0,
          });
        }
      } catch (_) {}
    };
    fetchQuickStats();
  }, []);

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to sign out of your HR account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login');
          },
        },
      ]
    );
  };

  const sections: MenuSection[] = [
    {
      title: 'Workforce Operations',
      items: [
        {
          id: 'onboard',
          title: 'Onboard Staff Member',
          subtitle: 'Create employee/manager account with full profile',
          icon: 'person-add',
          color: '#7C3AED',
          bg: '#F5F3FF',
          action: () => router.push('/(hr)/add-employee' as any),
        },
        {
          id: 'leave',
          title: 'Leave',
          subtitle: 'Types, balance quotas, approvals & carry-forward',
          icon: 'calendar',
          color: '#0D6548',
          bg: '#ECFDF5',
          badge: stats.pendingLeaves > 0 ? `${stats.pendingLeaves} Pending` : undefined,
          badgeBg: '#DCFCE7',
          badgeColor: '#16A34A',
          action: () => router.push('/(hr)/admin-leaves' as any),
        },
        {
          id: 'attendance',
          title: 'Attendance Monitoring',
          subtitle: 'Check-in times, work modes & regularization',
          icon: 'time',
          color: THEME.info,
          bg: THEME.infoLight,
          action: () => router.push('/(hr)/admin-attendance' as any),
        },
        {
          id: 'attendance-rules',
          title: 'Attendance & Geofence Rules',
          subtitle: 'Office GPS, live selfie, radius & work mode policies',
          icon: 'location',
          color: '#0284C7',
          bg: '#E0F2FE',
          action: () => router.push('/(hr)/attendance-rules' as any),
        },
        {
          id: 'helpdesk',
          title: 'HR Helpdesk & Grievances',
          subtitle: 'Resolve employee inquiries and support tickets',
          icon: 'chatbubbles',
          color: '#0284C7',
          bg: '#E0F2FE',
          action: () => router.push('/(hr)/admin-helpdesk' as any),
        },
        {
          id: 'reports',
          title: 'HR Analytics & Reports',
          subtitle: 'Workforce turnaround, attendance & SLA reports',
          icon: 'stats-chart',
          color: THEME.purple,
          bg: THEME.purpleLight,
          action: () => router.push('/(hr)/reports' as any),
        },
      ],
    },
    {
      title: 'Organization & Compliance',
      items: [
        {
          id: 'features',
          title: 'Module & Feature Switches',
          subtitle: 'Turn on/off employee self-service modules & features',
          icon: 'toggle',
          color: '#6366F1',
          bg: '#EEF2FF',
          action: () => router.push('/(hr)/features' as any),
        },
        {
          id: 'departments',
          title: 'Departments Directory',
          subtitle: `${stats.departmentsCount} active business divisions`,
          icon: 'business',
          color: '#D97706',
          bg: '#FEF3C7',
          action: () => router.push('/(hr)/departments' as any),
        },
        {
          id: 'payroll',
          title: 'Payroll & Salary Records',
          subtitle: 'Disbursements and monthly salary slips',
          icon: 'wallet',
          color: '#059669',
          bg: '#D1FAE5',
          action: () => router.push('/(hr)/payroll' as any),
        },
        {
          id: 'announcements',
          title: 'Push Notifications & Alerts',
          subtitle: 'Broadcast to all, departments, or specific staff',
          icon: 'megaphone',
          color: '#EA580C',
          bg: '#FFEDD5',
          action: () => router.push('/(hr)/announcements' as any),
        },
        {
          id: 'holidays',
          title: 'Holiday Calendar',
          subtitle: 'Statutory and optional holidays list',
          icon: 'sunny',
          color: '#CA8A04',
          bg: '#FEF9C3',
          action: () => router.push('/(hr)/holidays' as any),
        },
        {
          id: 'policies',
          title: 'Statutory Policies',
          subtitle: 'Labor policies, compliance & guidelines',
          icon: 'document-text',
          color: '#4F46E5',
          bg: '#EEF2FF',
          action: () => router.push('/(hr)/government-policies' as any),
        },
      ],
    },
    {
      title: 'My HR Account',
      items: [
        {
          id: 'my-attendance',
          title: 'My Attendance & Check-in',
          subtitle: 'Clock in/out, selfie verification & daily hours',
          icon: 'finger-print',
          color: '#10B981',
          bg: '#ECFDF5',
          action: () => router.push('/(hr)/attendance' as any),
        },
        {
          id: 'profile',
          title: 'My Profile & Credentials',
          subtitle: 'View HR specialist account details',
          icon: 'person',
          color: '#4F46E5',
          bg: '#EEF2FF',
          action: () => router.push('/(hr)/admin-profile' as any),
        },
      ],
    },
  ];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Top Banner */}
      <LinearGradient
        colors={['#1E1B4B', '#312E81', '#4338CA']}
        style={[styles.headerBanner, { paddingTop: insets.top + 16 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <Pressable
          style={styles.profileRow}
          onPress={() => router.push('/(hr)/admin-profile' as any)}
          android_ripple={{ color: 'rgba(255,255,255,0.1)' }}
        >
          <Image
            source={{
              uri: user?.avatar || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150',
            }}
            style={styles.profileAvatar}
          />
          <View style={styles.profileInfo}>
            <View style={styles.roleTag}>
              <Text style={styles.roleTagText}>HR OPERATIONS</Text>
            </View>
            <Text style={styles.profileName}>
              {user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'HR Specialist'}
            </Text>
            <Text style={styles.profileEmail}>{user?.email || 'hr@company.com'}</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="rgba(255,255,255,0.7)" />
        </Pressable>
      </LinearGradient>

      {/* Menu List */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
      >
        {sections.map((sec, sIdx) => (
          <View key={sIdx} style={styles.menuSection}>
            <Text style={styles.sectionHeaderTitle}>{sec.title}</Text>
            <View style={styles.cardContainer}>
              {sec.items.map((item, iIdx) => (
                <Pressable
                  key={item.id}
                  style={[
                    styles.menuItemRow,
                    iIdx < sec.items.length - 1 && styles.menuItemBorder,
                  ]}
                  onPress={item.action}
                >
                  <View style={[styles.itemIconBox, { backgroundColor: item.bg }]}>
                    <Ionicons name={item.icon} size={20} color={item.color} />
                  </View>
                  <View style={styles.itemTextBox}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    <Text style={styles.itemSub}>{item.subtitle}</Text>
                  </View>
                  {item.badge && (
                    <View style={[styles.badgeBox, { backgroundColor: item.badgeBg }]}>
                      <Text style={[styles.badgeText, { color: item.badgeColor }]}>
                        {item.badge}
                      </Text>
                    </View>
                  )}
                  <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
                </Pressable>
              ))}
            </View>
          </View>
        ))}

        {/* Sign Out Button */}
        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutText}>Sign Out of HR Account</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBanner: {
    paddingHorizontal: 20,
    paddingBottom: 22,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  profileAvatar: {
    width: 54,
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
    borderColor: '#818CF8',
  },
  profileInfo: {
    flex: 1,
  },
  roleTag: {
    backgroundColor: 'rgba(129, 140, 248, 0.3)',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
    marginBottom: 4,
  },
  roleTagText: {
    color: '#E0E7FF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  profileName: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  profileEmail: {
    fontSize: 12,
    color: '#C7D2FE',
    marginTop: 1,
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 16,
  },
  menuSection: {
    gap: 8,
  },
  sectionHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginLeft: 4,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  menuItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  menuItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  itemIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTextBox: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0F172A',
  },
  itemSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  badgeBox: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    marginRight: 4,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEE2E2',
    paddingVertical: 14,
    borderRadius: 14,
    gap: 8,
    marginTop: 8,
  },
  logoutText: {
    color: '#DC2626',
    fontSize: 14,
    fontWeight: '700',
  },
});
