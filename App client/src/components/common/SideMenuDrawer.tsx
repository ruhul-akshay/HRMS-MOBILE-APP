import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  Pressable,
  ScrollView,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter, useNavigation } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import UserAvatar from '@/src/components/ui/UserAvatar';
import {
  THEME_PALETTES,
  ThemeColorKey,
  SPACING,
  BORDER_RADIUS,
  TYPOGRAPHY,
} from '@/src/constants/theme';

interface MenuItem {
  id: string;
  title: string;
  subtitle?: string;
  icon: any;
  color: string;
  bg: string;
  badge?: string;
  badgeBg?: string;
  badgeColor?: string;
  featureKey?: string;
  action: () => void;
}

interface MenuSection {
  section: string;
  items: MenuItem[];
}

interface SideMenuDrawerProps {
  visible: boolean;
  onClose: () => void;
  role?: 'employee' | 'admin' | 'super_admin';
}

export default function SideMenuDrawer({
  visible,
  onClose,
  role = 'employee',
}: SideMenuDrawerProps) {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const drawerWidth = Math.min(width * 0.85, width >= 768 ? 380 : 340);
  const { user, logout } = useAuth();
  const { mode, isDark, colorTheme, palette, colors, setMode, setColorTheme } = useTheme();
  const { isEnabled } = useFeatureContext();

  const handleNavigate = (path: string) => {
    onClose();
    setTimeout(() => {
      try {
        router.push(path as any);
        return;
      } catch {
        // fallback
      }
      try {
        if (typeof (router as any).navigate === 'function') {
          (router as any).navigate(path as any);
          return;
        }
      } catch {
        // fallback
      }
      const cleanPath = path.replace('/(employee)/', '').replace(/^\//, '');
      try {
        if (role === 'employee' && cleanPath && navigation && typeof navigation.navigate === 'function') {
          navigation.navigate(cleanPath);
        }
      } catch (e) {
        console.warn('Navigation error:', e);
      }
    }, 150);
  };

  const handleLogout = () => {
    onClose();
    Alert.alert('Logout', 'Are you sure you want to log out from HRMS?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  const employeeName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'Ruhul Amin';
  const designation = user?.designation || (role === 'admin' ? 'HR / Admin' : 'Software Engineer');
  const employeeId = user?.employeeId || 'ASTPL1024';

  const employeeMenuItems: MenuSection[] = [
    {
      section: 'Workforce & Modules',
      items: [
        {
          id: 'home',
          title: 'Home Dashboard',
          icon: 'home-outline' as const,
          color: colors.primary,
          bg: colors.primaryLight,
          action: () => handleNavigate('/(employee)'),
        },
        {
          id: 'attendance',
          featureKey: 'attendance.checkin',
          title: 'Attendance & Punch',
          icon: 'time-outline' as const,
          color: '#0284C7',
          bg: isDark ? 'rgba(2, 132, 199, 0.2)' : '#E0F2FE',
          action: () => handleNavigate('/(employee)/attendance'),
        },
        {
          id: 'leaves',
          featureKey: 'leave.history',
          title: 'Leaves & Time Off',
          icon: 'calendar-outline' as const,
          color: '#10B981',
          bg: isDark ? 'rgba(16, 185, 129, 0.2)' : '#DCFCE7',
          action: () => handleNavigate('/(employee)/leaves'),
        },
        {
          id: 'payslip',
          featureKey: 'payroll.view',
          title: 'Payslips & Salary',
          icon: 'wallet-outline' as const,
          color: '#F59E0B',
          bg: isDark ? 'rgba(245, 158, 11, 0.2)' : '#FEF3C7',
          action: () => handleNavigate('/(employee)/payslip'),
        },
        {
          id: 'out-duty',
          featureKey: 'outduty.apply',
          title: 'Out-Duty Requests',
          icon: 'briefcase-outline' as const,
          color: '#DB2777',
          bg: isDark ? 'rgba(219, 39, 119, 0.2)' : '#FCE7F3',
          action: () => handleNavigate('/(employee)/out-duty'),
        },
        {
          id: 'loans',
          featureKey: 'loans.apply',
          title: 'Salary Advance & Loans',
          icon: 'cash-outline' as const,
          color: '#059669',
          bg: isDark ? 'rgba(5, 150, 105, 0.2)' : '#D1FAE5',
          action: () => handleNavigate('/(employee)/loan-apply'),
        },
        {
          id: 'allowances',
          featureKey: 'allowance.claim',
          title: 'Allowance & Expenses',
          icon: 'receipt-outline' as const,
          color: '#0284C7',
          bg: isDark ? 'rgba(2, 132, 199, 0.2)' : '#E0F2FE',
          action: () => handleNavigate('/(employee)/allowance'),
        },
        {
          id: 'documents',
          featureKey: 'employee.documents',
          title: 'Document Vault',
          icon: 'folder-outline' as const,
          color: '#8B5CF6',
          bg: isDark ? 'rgba(139, 92, 246, 0.2)' : '#F5F3FF',
          action: () => handleNavigate('/(employee)/documents'),
        },
        {
          id: 'helpdesk',
          featureKey: 'helpdesk.tickets',
          title: 'HR Helpdesk',
          subtitle: 'Raise & Track Queries',
          icon: 'chatbubbles-outline' as const,
          color: colors.primary,
          bg: colors.primaryLight,
          action: () => handleNavigate('/(employee)/helpdesk'),
        },
      ],
    },
    {
      section: 'Statutory Compliance & Legal',
      items: [
        {
          id: 'gov-policies',
          title: 'Government Policies & Laws',
          subtitle: 'Central Labour Code, EPF, ESI & Statutory Rights',
          icon: 'shield-checkmark-outline' as const,
          color: '#16A34A',
          bg: isDark ? 'rgba(22, 163, 74, 0.2)' : '#DCFCE7',
          badge: 'Statutory',
          badgeBg: isDark ? 'rgba(22, 163, 74, 0.25)' : '#DCFCE7',
          badgeColor: '#16A34A',
          action: () => handleNavigate('/(employee)/government-policies'),
        },
      ],
    },
    {
      section: 'Account & Preferences',
      items: [
        {
          id: 'profile',
          title: 'My Profile',
          icon: 'person-outline' as const,
          color: colors.primary,
          bg: colors.primaryLight,
          action: () => handleNavigate('/(employee)/profile'),
        },
        {
          id: 'notifications',
          title: 'Notifications',
          icon: 'notifications-outline' as const,
          color: '#EC4899',
          bg: isDark ? 'rgba(236, 72, 153, 0.2)' : '#FCE7F3',
          action: () => handleNavigate('/(employee)/notifications'),
        },
      ],
    },
  ];

  const adminMenuItems: MenuSection[] = [
    {
      section: 'Management',
      items: [
        {
          id: 'dashboard',
          title: 'Admin Dashboard',
          icon: 'grid-outline' as const,
          color: colors.primary,
          bg: colors.primaryLight,
          action: () => handleNavigate('/(admin)'),
        },
        {
          id: 'employees',
          title: 'Employees Directory',
          icon: 'people-outline' as const,
          color: '#0284C7',
          bg: isDark ? 'rgba(2, 132, 199, 0.2)' : '#E0F2FE',
          action: () => handleNavigate('/(admin)/employees'),
        },
        {
          id: 'admin-attendance',
          title: 'Attendance Records',
          icon: 'time-outline' as const,
          color: '#10B981',
          bg: isDark ? 'rgba(16, 185, 129, 0.2)' : '#DCFCE7',
          action: () => handleNavigate('/(admin)/admin-attendance'),
        },
        {
          id: 'attendance-rules',
          title: 'Attendance Rules & Geofence',
          icon: 'options-outline' as const,
          color: '#D97706',
          bg: isDark ? 'rgba(217, 119, 6, 0.2)' : '#FEF3C7',
          action: () => handleNavigate('/(admin)/attendance-rules'),
        },
        {
          id: 'payroll',
          title: 'Payroll Processing',
          icon: 'wallet-outline' as const,
          color: '#EA580C',
          bg: isDark ? 'rgba(234, 88, 12, 0.2)' : '#FFEDD5',
          action: () => handleNavigate('/(admin)/payroll'),
        },
        {
          id: 'admin-helpdesk',
          title: 'HR Helpdesk',
          subtitle: 'Workforce Queries & Tickets',
          icon: 'chatbubbles-outline' as const,
          color: colors.primary,
          bg: colors.primaryLight,
          action: () => handleNavigate('/(admin)/admin-helpdesk'),
        },
        {
          id: 'reports',
          title: 'Reports & Analytics',
          subtitle: user?.role === 'admin' ? 'Company Reports & HR Performance TAT' : 'Company Reports & Analytics',
          icon: 'bar-chart-outline' as const,
          color: '#6366F1',
          bg: isDark ? 'rgba(99, 102, 241, 0.2)' : '#EEF2FF',
          badge: user?.role === 'admin' ? 'HR SLA' : 'Reports',
          badgeBg: isDark ? 'rgba(99, 102, 241, 0.25)' : '#EEF2FF',
          badgeColor: '#6366F1',
          action: () => handleNavigate('/(admin)/reports'),
        },
      ],
    },
    {
      section: 'Statutory Compliance & Legal',
      items: [
        {
          id: 'gov-policies',
          title: 'Live Government Policies',
          subtitle: 'Statutory Labour Laws & Company Controls',
          icon: 'shield-checkmark-outline' as const,
          color: '#16A34A',
          bg: isDark ? 'rgba(22, 163, 74, 0.2)' : '#DCFCE7',
          badge: '100% Compliant',
          badgeBg: isDark ? 'rgba(22, 163, 74, 0.25)' : '#DCFCE7',
          badgeColor: '#16A34A',
          action: () => handleNavigate('/(admin)/government-policies'),
        },
      ],
    },
    {
      section: 'Organization & System',
      items: [
        {
          id: 'departments',
          title: 'Departments & Teams',
          icon: 'business-outline' as const,
          color: '#0D9488',
          bg: isDark ? 'rgba(13, 148, 136, 0.2)' : '#CCFBF1',
          action: () => handleNavigate('/(admin)/departments'),
        },
        {
          id: 'features',
          title: 'Feature Management',
          subtitle: 'Toggle Company Modules',
          icon: 'toggle-outline' as const,
          color: '#7C3AED',
          bg: isDark ? 'rgba(124, 58, 237, 0.2)' : '#F5F3FF',
          action: () => handleNavigate('/(admin)/features'),
        },
        {
          id: 'audit-logs',
          title: 'System Audit Logs',
          subtitle: 'Activity & Security Trail',
          icon: 'shield-outline' as const,
          color: '#EA580C',
          bg: isDark ? 'rgba(234, 88, 12, 0.2)' : '#FFEDD5',
          action: () => handleNavigate('/(admin)/audit-logs'),
        },
        {
          id: 'announcements',
          title: 'Announcements',
          icon: 'megaphone-outline' as const,
          color: '#2563EB',
          bg: isDark ? 'rgba(37, 99, 235, 0.2)' : '#DBEAFE',
          action: () => handleNavigate('/(admin)/announcements'),
        },
        {
          id: 'holidays',
          title: 'Company Holidays',
          icon: 'calendar-number-outline' as const,
          color: '#059669',
          bg: isDark ? 'rgba(5, 150, 105, 0.2)' : '#D1FAE5',
          action: () => handleNavigate('/(admin)/holidays'),
        },
        ...(user?.role !== 'hr'
          ? [
              {
                id: 'roles-permissions',
                title: 'Roles & Permissions',
                icon: 'key-outline' as const,
                color: '#8B5CF6',
                bg: isDark ? 'rgba(139, 92, 246, 0.2)' : '#F5F3FF',
                action: () => handleNavigate('/(admin)/roles-permissions'),
              },
            ]
          : []),
        {
          id: 'subscription',
          title: 'Subscription & Seats',
          icon: 'sparkles-outline' as const,
          color: '#DB2777',
          bg: isDark ? 'rgba(219, 39, 119, 0.2)' : '#FCE7F3',
          action: () => handleNavigate('/(admin)/subscription'),
        },
        {
          id: 'more',
          title: 'More Features & Settings',
          icon: 'settings-outline' as const,
          color: '#64748B',
          bg: isDark ? 'rgba(100, 116, 139, 0.2)' : '#F1F5F9',
          action: () => handleNavigate('/(admin)/more'),
        },
      ],
    },
  ];

  const filteredEmployeeMenuItems = React.useMemo(() => {
    return employeeMenuItems
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((item) => !item.featureKey || isEnabled(item.featureKey)),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [employeeMenuItems, isEnabled]);

  const menuSections = role === 'admin' ? adminMenuItems : filteredEmployeeMenuItems;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.modalOverlay}>
        <Pressable style={styles.backdropPressable} onPress={onClose} />

        <View
          style={[
            styles.drawerContainer,
            {
              width: drawerWidth,
              paddingTop: insets.top,
              paddingLeft: insets.left,
              backgroundColor: colors.drawerBg,
            },
          ]}
        >
          {/* Drawer Profile Header with Dynamic Palette Gradient */}
          <LinearGradient
            colors={palette.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.drawerHeader}
          >
            <View style={styles.headerProfileRow}>
              <View style={styles.avatarContainer}>
                <UserAvatar uri={user?.avatar} size={46} />
              </View>
              <View style={styles.profileInfo}>
                <Text style={styles.profileName} numberOfLines={1}>
                  {employeeName}
                </Text>
                <Text style={styles.profileRole} numberOfLines={1}>
                  {designation}
                </Text>
                <View style={styles.idPill}>
                  <Text style={styles.idPillText}>{employeeId}</Text>
                </View>
              </View>
              <Pressable style={styles.closeBtn} onPress={onClose} hitSlop={12}>
                <Ionicons name="close" size={22} color="#FFFFFF" />
              </Pressable>
            </View>
          </LinearGradient>

          {/* Drawer Menu Scroll List */}
          <ScrollView
            style={styles.drawerScroll}
            contentContainerStyle={[styles.drawerContent, { paddingBottom: insets.bottom + 24 }]}
            showsVerticalScrollIndicator={false}
          >
            {/* ═══════════════════════════════════════════════════════════════ */}
            {/* DAY & NIGHT MOOD AND THEME CONTROLLER SECTION                   */}
            {/* ═══════════════════════════════════════════════════════════════ */}
            <View style={styles.sectionBlock}>
              <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
                APPEARANCE & THEME
              </Text>

              <View
                style={[
                  styles.themeControlCard,
                  { backgroundColor: colors.surface, borderColor: colors.border },
                ]}
              >
                {/* 1. Day / Night Mood Segment */}
                <View style={styles.themeRowHeader}>
                  <View style={styles.themeLabelGroup}>
                    <Ionicons
                      name={isDark ? 'moon' : 'sunny'}
                      size={18}
                      color={isDark ? '#F59E0B' : '#EA580C'}
                    />
                    <Text style={[styles.themeLabelTitle, { color: colors.textPrimary }]}>
                      App Mood
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.moodIndicatorPill,
                      {
                        backgroundColor: isDark
                          ? 'rgba(245, 158, 11, 0.16)'
                          : 'rgba(234, 88, 12, 0.12)',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.moodIndicatorText,
                        { color: isDark ? '#F59E0B' : '#EA580C' },
                      ]}
                    >
                      {isDark ? '🌙 Night Mode' : '☀️ Day Mode'}
                    </Text>
                  </View>
                </View>

                {/* Day / Night Segment Toggle Buttons */}
                <View
                  style={[
                    styles.modeToggleBar,
                    { backgroundColor: isDark ? '#0F172A' : '#F1F5F9' },
                  ]}
                >
                  <Pressable
                    style={[
                      styles.modeToggleBtn,
                      !isDark && [
                        styles.modeToggleBtnActive,
                        { backgroundColor: colors.surface },
                      ],
                    ]}
                    onPress={() => setMode('light')}
                  >
                    <Ionicons
                      name="sunny"
                      size={16}
                      color={!isDark ? '#EA580C' : colors.textTertiary}
                    />
                    <Text
                      style={[
                        styles.modeToggleText,
                        {
                          color: !isDark ? colors.textPrimary : colors.textTertiary,
                          fontWeight: !isDark ? '700' : '500',
                        },
                      ]}
                    >
                      Day Mode
                    </Text>
                  </Pressable>

                  <Pressable
                    style={[
                      styles.modeToggleBtn,
                      isDark && [
                        styles.modeToggleBtnActive,
                        { backgroundColor: colors.surface },
                      ],
                    ]}
                    onPress={() => setMode('dark')}
                  >
                    <Ionicons
                      name="moon"
                      size={16}
                      color={isDark ? '#F59E0B' : colors.textTertiary}
                    />
                    <Text
                      style={[
                        styles.modeToggleText,
                        {
                          color: isDark ? colors.textPrimary : colors.textTertiary,
                          fontWeight: isDark ? '700' : '500',
                        },
                      ]}
                    >
                      Night Mode
                    </Text>
                  </Pressable>
                </View>

                {/* Sub-divider */}
                <View style={[styles.themeInnerDivider, { backgroundColor: colors.border }]} />

                {/* 2. Color Theme Palette Controller */}
                <View style={styles.themeRowHeader}>
                  <View style={styles.themeLabelGroup}>
                    <Ionicons name="color-palette-outline" size={18} color={colors.primary} />
                    <Text style={[styles.themeLabelTitle, { color: colors.textPrimary }]}>
                      Theme Accent
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.paletteNameBadge,
                      { backgroundColor: colors.primaryLight },
                    ]}
                  >
                    <Text style={[styles.paletteNameBadgeText, { color: colors.primary }]}>
                      {palette.name}
                    </Text>
                  </View>
                </View>

                {/* Color Swatch Circle Buttons */}
                <View style={styles.paletteSwatchesRow}>
                  {(Object.keys(THEME_PALETTES) as ThemeColorKey[]).map((key) => {
                    const item = THEME_PALETTES[key];
                    const isSelected = colorTheme === key;
                    return (
                      <Pressable
                        key={key}
                        style={[
                          styles.paletteCircleWrap,
                          isSelected && [
                            styles.paletteCircleWrapActive,
                            { borderColor: item.primary },
                          ],
                        ]}
                        onPress={() => setColorTheme(key)}
                        hitSlop={8}
                      >
                        <View style={[styles.paletteCircle, { backgroundColor: item.primary }]}>
                          {isSelected && (
                            <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                          )}
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Menu Items Sections */}
            {menuSections.map((sec, sIdx) => (
              <View key={sIdx} style={styles.sectionBlock}>
                <Text style={[styles.sectionTitle, { color: colors.textTertiary }]}>
                  {sec.section.toUpperCase()}
                </Text>
                <View
                  style={[
                    styles.sectionCard,
                    { backgroundColor: colors.surface, borderColor: colors.border },
                  ]}
                >
                  {sec.items.map((item, iIdx) => (
                    <Pressable
                      key={item.id}
                      style={({ pressed }) => [
                        styles.menuRow,
                        pressed && { backgroundColor: isDark ? '#334155' : '#F1F5F9' },
                        iIdx !== sec.items.length - 1 && [
                          styles.menuRowBorder,
                          { borderBottomColor: isDark ? '#334155' : '#F1F5F9' },
                        ],
                      ]}
                      onPress={item.action}
                    >
                      <View style={[styles.menuIconBox, { backgroundColor: item.bg }]}>
                        <Ionicons name={item.icon} size={18} color={item.color} />
                      </View>
                      <View style={styles.menuTextBlock}>
                        <View style={styles.menuTitleRow}>
                          <Text style={[styles.menuTitle, { color: colors.textPrimary }]}>
                            {item.title}
                          </Text>
                          {item.badge && (
                            <View style={[styles.badgePill, { backgroundColor: item.badgeBg }]}>
                              <Text style={[styles.badgeText, { color: item.badgeColor }]}>
                                {item.badge}
                              </Text>
                            </View>
                          )}
                        </View>
                        {item.subtitle ? (
                          <Text
                            style={[styles.menuSubtitle, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {item.subtitle}
                          </Text>
                        ) : null}
                      </View>
                      <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
                    </Pressable>
                  ))}
                </View>
              </View>
            ))}

            {/* Logout Row */}
            <Pressable
              style={({ pressed }) => [
                styles.logoutBtn,
                {
                  backgroundColor: isDark ? 'rgba(220, 38, 38, 0.15)' : '#FEF2F2',
                  borderColor: isDark ? 'rgba(220, 38, 38, 0.3)' : '#FEE2E2',
                },
                pressed && { opacity: 0.8 },
              ]}
              onPress={handleLogout}
            >
              <Ionicons name="log-out-outline" size={18} color="#DC2626" />
              <Text style={styles.logoutText}>Log Out</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
  },
  backdropPressable: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
  },
  drawerContainer: {
    height: '100%',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 20,
  },
  drawerHeader: {
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.lg,
  },
  headerProfileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    width: 50,
    height: 50,
    borderRadius: 25,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  profileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  profileName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  profileRole: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 1,
  },
  idPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  idPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerScroll: {
    flex: 1,
  },
  drawerContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.md,
  },
  sectionBlock: {
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 6,
    paddingHorizontal: 4,
  },

  // Appearance & Theme Card
  themeControlCard: {
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    padding: SPACING.md,
    marginBottom: 2,
  },
  themeRowHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  themeLabelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  themeLabelTitle: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  moodIndicatorPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  moodIndicatorText: {
    fontSize: 10,
    fontWeight: '700',
  },
  modeToggleBar: {
    flexDirection: 'row',
    borderRadius: BORDER_RADIUS.md,
    padding: 3,
    gap: 4,
  },
  modeToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.sm,
  },
  modeToggleBtnActive: {
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  modeToggleText: {
    fontSize: 12,
  },
  themeInnerDivider: {
    height: 1,
    marginVertical: 12,
  },
  paletteNameBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 10,
  },
  paletteNameBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  paletteSwatchesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 4,
  },
  paletteCircleWrap: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2,
    borderColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  paletteCircleWrapActive: {
    transform: [{ scale: 1.08 }],
  },
  paletteCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
    elevation: 2,
  },

  // Standard Section Card
  sectionCard: {
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md - 2,
  },
  menuRowBorder: {
    borderBottomWidth: 1,
  },
  menuIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  menuTextBlock: {
    flex: 1,
  },
  menuTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  menuTitle: {
    fontSize: 13,
    fontWeight: '600',
    flexShrink: 1,
  },
  badgePill: {
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 4,
  },
  badgeText: {
    fontSize: 9,
    fontWeight: '800',
  },
  menuSubtitle: {
    fontSize: 10.5,
    marginTop: 1,
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    paddingVertical: SPACING.md,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: SPACING.sm,
  },
  logoutText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#DC2626',
  },
});
