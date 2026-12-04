import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { useFeatureContext } from '@/src/contexts/FeatureContext';

const { width } = Dimensions.get('window');

export default function QuickActionScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isEnabled } = useFeatureContext();

  const isManager = Boolean(
    user?.role === 'manager' ||
    user?.role === 'admin' ||
    (user?.designation && user.designation.toLowerCase().includes('manager')) ||
    user?.email === 'user.manager@akshay.com'
  );

  const applyRequestGrid = useMemo(() => [
    ...(isManager
      ? [
          {
            id: 'team-approvals',
            featureKey: 'attendance.checkin',
            title: 'Team & Approvals',
            icon: 'people-outline' as const,
            color: '#4F46E5',
            bg: '#EEF2FF',
            action: () => router.push('/(employee)/team'),
          },
        ]
      : []),
    {
      id: 'leave-apply',
      featureKey: 'leave.apply',
      title: 'Leave Apply',
      icon: 'calendar-outline' as const,
      color: '#10B981',
      bg: '#ECFDF5',
      action: () => router.push('/(employee)/apply-leave'),
    },
    {
      id: 'out-duty',
      featureKey: 'outduty.apply',
      title: 'Out-Duty',
      icon: 'briefcase-outline' as const,
      color: '#F97316',
      bg: '#FFF7ED',
      action: () => router.push('/(employee)/out-duty'),
    },
    {
      id: 'loan-apply',
      featureKey: 'loans.apply',
      title: 'Loan Apply',
      icon: 'cash-outline' as const,
      color: '#8B5CF6',
      bg: '#F5F3FF',
      action: () => router.push('/(employee)/loan-apply'),
    },
    {
      id: 'attendance-reg',
      featureKey: 'attendance.regularization',
      title: 'Attendance\nRegularization',
      icon: 'time-outline' as const,
      color: '#3B82F6',
      bg: '#EFF6FF',
      action: () => router.push('/(employee)/regularization'),
    },
    {
      id: 'allowance-claim',
      featureKey: 'allowance.claim',
      title: 'Allowance\nClaim',
      icon: 'receipt-outline' as const,
      color: '#0284C7',
      bg: '#E0F2FE',
      action: () => router.push('/(employee)/allowance'),
    },
    {
      id: 'doc-submit',
      featureKey: 'employee.documents',
      title: 'Document\nVault',
      icon: 'document-text-outline' as const,
      color: '#2563EB',
      bg: '#EFF6FF',
      action: () => router.push('/(employee)/documents'),
    },
    {
      id: 'permission-req',
      featureKey: 'leave.apply',
      title: 'Permission\nRequest',
      icon: 'people-outline' as const,
      color: '#EC4899',
      bg: '#FDF2F8',
      action: () => router.push('/(employee)/apply-leave'),
    },
    {
      id: 'wfh',
      featureKey: 'leave.apply',
      title: 'Work From\nHome',
      icon: 'home-outline' as const,
      color: '#06B6D4',
      bg: '#ECFEFF',
      action: () => router.push('/(employee)/apply-leave'),
    },
    {
      id: 'comp-off',
      featureKey: 'leave.apply',
      title: 'Comp-Off\nRequest',
      icon: 'timer-outline' as const,
      color: '#6366F1',
      bg: '#EEF2FF',
      action: () => router.push('/(employee)/apply-leave'),
    },
  ], [router, isManager]);

  const otherActionsList = useMemo(() => [
    {
      id: 'payslips',
      featureKey: 'payroll.view',
      title: 'Payslips & Salary',
      subtitle: 'View monthly statements and tax deductions',
      icon: 'wallet-outline' as const,
      color: '#059669',
      bg: '#ECFDF5',
      action: () => router.push('/(employee)/payslip'),
    },
    {
      id: 'helpdesk',
      featureKey: 'helpdesk.tickets',
      title: 'HR Helpdesk & Queries',
      subtitle: 'Submit inquiries and track support tickets',
      icon: 'chatbubbles-outline' as const,
      color: '#2563EB',
      bg: '#EFF6FF',
      action: () => router.push('/(employee)/helpdesk'),
    },
    {
      id: 'download-docs',
      featureKey: 'employee.documents',
      title: 'Document Center',
      subtitle: 'Company letters, ID cards & certificates',
      icon: 'folder-outline' as const,
      color: '#8B5CF6',
      bg: '#F5F3FF',
      action: () => router.push('/(employee)/documents'),
    },
    {
      id: 'update-profile',
      title: 'Update Profile',
      subtitle: 'Update your personal details',
      icon: 'person-outline' as const,
      color: '#8B5CF6',
      bg: '#F5F3FF',
      action: () => router.push('/(employee)/edit-profile'),
    },
  ], [router]);

  const visibleApplyGrid = useMemo(() => {
    return applyRequestGrid.filter(item => !item.featureKey || isEnabled(item.featureKey));
  }, [applyRequestGrid, isEnabled]);

  const visibleOtherActions = useMemo(() => {
    return otherActionsList.filter(item => !item.featureKey || isEnabled(item.featureKey));
  }, [otherActionsList, isEnabled]);

  return (
    <View style={[styles.screenWrapper, { paddingTop: Math.max(insets.top, 16) }]}>
      {/* Header */}
      <View style={styles.headerBar}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </Pressable>
        <Text style={styles.headerTitle}>Quick Action</Text>
        <View style={{ width: 36 }} />
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Section 1: Apply / Request Grid */}
        <Text style={styles.sectionTitle}>Apply / Request</Text>

        <View style={styles.gridContainer}>
          {visibleApplyGrid.map((item) => (
            <Pressable
              key={item.id}
              style={({ pressed }) => [
                styles.gridCard,
                pressed && { transform: [{ scale: 0.96 }], backgroundColor: '#F8FAFC' },
              ]}
              onPress={item.action}
            >
              <View style={[styles.gridIconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={24} color={item.color} />
              </View>
              <Text style={styles.gridCardTitle}>{item.title}</Text>
            </Pressable>
          ))}
        </View>

        {/* Section 2: Other Actions */}
        <Text style={[styles.sectionTitle, { marginTop: 24 }]}>Other Actions</Text>

        <View style={styles.listContainer}>
          {visibleOtherActions.map((item, index) => (
            <Pressable
              key={item.id}
              style={({ pressed }) => [
                styles.listItemCard,
                index < otherActionsList.length - 1 && styles.borderBottom,
                pressed && { backgroundColor: '#F8FAFC' },
              ]}
              onPress={item.action}
            >
              <View style={[styles.listIconBox, { backgroundColor: item.bg }]}>
                <Ionicons name={item.icon} size={20} color={item.color} />
              </View>

              <View style={styles.listContent}>
                <Text style={styles.listTitle}>{item.title}</Text>
                <Text style={styles.listSubtitle}>{item.subtitle}</Text>
              </View>

              <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 36,
  },

  // Section Header
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 14,
  },

  // Grid
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
  },
  gridCard: {
    width: (width - 36 - 24) / 3,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 6,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  gridIconBox: {
    width: 46,
    height: 46,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  gridCardTitle: {
    fontSize: 11,
    fontWeight: '600',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 14,
  },

  // List
  listContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  listItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  listIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  listContent: {
    flex: 1,
  },
  listTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  listSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
});
