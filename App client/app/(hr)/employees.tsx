import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  RefreshControl,
  Dimensions,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import EmployeeCard, { EmployeeInfo } from '@/src/features/employees/EmployeeCard';
import EmployeeFilters from '@/src/features/employees/EmployeeFilters';
import { useTheme } from '@/src/contexts/ThemeContext';

const { width } = Dimensions.get('window');

function HREmployeesScreenContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'dept' | 'status'>('name');

  // Fetch employees
  const { data, loading, error, refetch } = useFetch<EmployeeInfo[]>(async () => {
    try {
      const res: any = await api.get(ENDPOINTS.USERS.BASE, { params: { limit: 100 } });
      const payload = res?.data?.data || res?.data;
      const userList = payload?.users || (Array.isArray(payload) ? payload : []);
      if (Array.isArray(userList) && userList.length > 0) {
        return userList.map((u: any) => ({
          id: u?._id || u?.id,
          name: `${u?.firstName || ''} ${u?.lastName || ''}`.trim() || 'Employee',
          role: u?.designation || 'Staff Member',
          department:
            typeof u?.department === 'object' && u?.department
              ? u?.department?.name
              : u?.department || 'General',
          status: (u?.employeeStatus as any) || (u?.isActive !== false ? 'Active' : 'Inactive'),
          avatar: u?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
          email: u?.email || 'employee@company.com',
          phone: u?.phone || '+91 98765 43210',
          employeeId: u?.employeeId || 'EMP-001',
          reportingManagerName: u?.reportingManagerName || '',
        }));
      }
      return [];
    } catch (err: any) {
      console.warn('[HREmployees] fetch error:', err?.message);
      return [];
    }
  });

  const { refreshing, onRefresh } = useRefresh(refetch);

  // Auto-refresh employee list when navigating back to this screen
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );

  // Filter employees
  const employees = data || [];
  const filteredEmployees = employees
    .filter((emp) => {
      const matchesSearch =
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (emp.employeeId || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.role.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesDept =
        selectedDept === 'All Departments' || emp.department === selectedDept;

      return matchesSearch && matchesDept;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'dept') return a.department.localeCompare(b.department);
      return a.status.localeCompare(b.status);
    });

  const departments = ['All Departments', ...new Set(employees.map((e) => e.department).filter(Boolean))];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Header Banner */}
      <LinearGradient
        colors={['#1E1B4B', '#312E81', '#4338CA']}
        style={[styles.headerBanner, { paddingTop: insets.top + 12 }]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.headerRow}>
          <View>
            <View style={styles.badgeRow}>
              <Text style={styles.headerSubtitle}>WORKFORCE MANAGEMENT</Text>
            </View>
            <Text style={styles.headerTitle}>Employees Directory</Text>
          </View>
          <Pressable
            style={styles.addBtn}
            onPress={() => router.push('/(hr)/add-employee' as any)}
          >
            <Ionicons name="person-add" size={16} color="#4338CA" />
            <Text style={styles.addBtnText}>+ Add Staff</Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search by name, ID, or designation..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </Pressable>
          )}
        </View>

        {/* Quick Stats Pill */}
        <View style={styles.statsStrip}>
          <View style={styles.statPill}>
            <Text style={styles.statPillLabel}>Total Staff:</Text>
            <Text style={styles.statPillValue}>{employees.length}</Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillLabel}>Active:</Text>
            <Text style={[styles.statPillValue, { color: '#86EFAC' }]}>
              {employees.filter((e) => e.status === 'Active').length}
            </Text>
          </View>
          <View style={styles.statPill}>
            <Text style={styles.statPillLabel}>Showing:</Text>
            <Text style={styles.statPillValue}>{filteredEmployees.length}</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Filter and Content */}
      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 80 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4338CA" />}
      >
        <EmployeeFilters
          departments={departments}
          selectedDept={selectedDept}
          onSelectDept={setSelectedDept}
          sortBy={sortBy}
          onSelectSort={setSortBy}
        />

        {/* Employee Cards List */}
        {filteredEmployees.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={48} color="#94A3B8" />
            <Text style={[styles.emptyStateTitle, { color: colors.textPrimary }]}>No Employees Found</Text>
            <Text style={[styles.emptyStateSub, { color: colors.textSecondary }]}>
              Try adjusting your search criteria or onboard a new team member.
            </Text>
            <Pressable
              style={[styles.addBtn, { marginTop: 14 }]}
              onPress={() => router.push('/(hr)/add-employee' as any)}
            >
              <Ionicons name="person-add" size={16} color="#4338CA" />
              <Text style={styles.addBtnText}>+ Onboard Staff Member</Text>
            </Pressable>
          </View>
        ) : (
          filteredEmployees.map((emp) => (
            <EmployeeCard
              key={emp.id}
              employee={emp}
              onPress={() => router.push(`/(hr)/employee/${emp.id}` as any)}
            />
          ))
        )}
      </ScrollView>


    </View>
  );
}

export default function HREmployeesScreen() {
  return (
    <ErrorBoundary>
      <HREmployeesScreenContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  headerBanner: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  headerSubtitle: {
    fontSize: 10,
    color: '#A5B4FC',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 2,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4338CA',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: '#1E293B',
  },
  statsStrip: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 12,
  },
  statPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 4,
  },
  statPillLabel: {
    color: '#C7D2FE',
    fontSize: 11,
  },
  statPillValue: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  scrollArea: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    gap: 12,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    gap: 8,
  },
  emptyStateTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyStateSub: {
    fontSize: 13,
    textAlign: 'center',
    maxWidth: 260,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    padding: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  modalBody: {
    maxHeight: 400,
  },
  infoBanner: {
    flexDirection: 'row',
    backgroundColor: '#EEF2FF',
    padding: 12,
    borderRadius: 12,
    gap: 10,
    alignItems: 'center',
    marginBottom: 16,
  },
  infoBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#3730A3',
    lineHeight: 16,
  },
  formRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  formCol: {
    flex: 1,
  },
  fieldGroup: {
    marginBottom: 12,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  passwordWrapper: {
    flexDirection: 'row',
  },
  pwToggle: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: '#E2E8F0',
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rolePickerRow: {
    flexDirection: 'row',
    gap: 10,
  },
  roleChoiceBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
  },
  roleChoiceBtnActive: {
    borderColor: '#4338CA',
    backgroundColor: '#EEF2FF',
  },
  roleChoiceText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  roleChoiceTextActive: {
    color: '#4338CA',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  submitBtn: {
    flex: 2,
    backgroundColor: '#4338CA',
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  pickerTrigger: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: '#F8FAFC',
    flexDirection: 'row',
    alignItems: 'center',
  },
  pickerTriggerText: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '500',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  modalSheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalSheetTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  inlineDropdown: {
    marginTop: 6,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#C7D2FE',
    overflow: 'hidden',
    shadowColor: '#4338CA',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  inlineDropdownHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#EEF2FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E0E7FF',
  },
  inlineDropdownTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#3730A3',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dropdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  dropdownRowActive: {
    backgroundColor: '#EEF2FF',
  },
  dropdownRowTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  dropdownRowTitleActive: {
    color: '#4338CA',
    fontWeight: '700',
  },
  dropdownRowSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  managerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  managerItemActive: {
    backgroundColor: '#EEF2FF',
  },
  managerItemName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  managerItemSub: {
    fontSize: 11,
    color: '#64748B',
  },
  leadershipNotice: {
    flexDirection: 'row',
    backgroundColor: '#EEF2FF',
    borderRadius: 10,
    padding: 10,
    gap: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#C7D2FE',
    marginBottom: 12,
  },
  leadershipNoticeText: {
    flex: 1,
    fontSize: 11,
    color: '#4338CA',
    lineHeight: 15,
  },
});
