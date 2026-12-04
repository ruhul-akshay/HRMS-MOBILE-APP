import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  RefreshControl,
  Dimensions,
  Modal,
  ActivityIndicator,
  TextInput,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useRouter, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { useFetch } from '@/src/hooks/useFetch';
import { useRefresh } from '@/src/hooks/useRefresh';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import ErrorState from '@/src/components/ui/ErrorState';
import EmployeeCard, { EmployeeInfo } from '@/src/features/employees/EmployeeCard';
import EmployeeFilters from '@/src/features/employees/EmployeeFilters';
import SideMenuDrawer from '@/src/components/common/SideMenuDrawer';

const { width } = Dimensions.get('window');

const FALLBACK_EMPLOYEES: EmployeeInfo[] = [
  { id: 'ADM-0001', name: 'Akshay Admin', role: 'Executive Director & Chief Admin', department: 'Engineering', status: 'Active', avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150', email: 'admin@akshay.com', phone: '+91 98765 00001', employeeId: 'ADM-0001' },
  { id: 'HR-0001', name: 'Akshay HR', role: 'HR Operations Lead', department: 'Human Resources', status: 'Active', avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150', email: 'hr@akshay.com', phone: '+91 98765 00002', employeeId: 'HR-0001' },
  { id: 'MGR-0001', name: 'Akshay Manager', role: 'Engineering & Delivery Manager', department: 'Engineering', status: 'Active', avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150', email: 'user.manager@akshay.com', phone: '+91 98765 00003', employeeId: 'MGR-0001' },
  { id: 'EMP-0001', name: 'Akshay User', role: 'Senior Software Engineer', department: 'Engineering', status: 'Active', avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150', email: 'user@akshay.com', phone: '+91 98765 00004', employeeId: 'EMP-0001' },
];

// ─── Add Employee Form State ────────────────────────────────────────────────
interface AddEmployeeForm {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone: string;
  designation: string;
  department: string;
  role: 'employee' | 'hr' | 'manager';
  reportingManager?: string;
  employmentType: string;
}

const DEFAULT_DESIGNATIONS = [
  { _id: 'd1', title: 'Software Engineer', department: 'Engineering', level: 'Mid' },
  { _id: 'd2', title: 'Senior Software Engineer', department: 'Engineering', level: 'Senior' },
  { _id: 'd3', title: 'Frontend Developer', department: 'Engineering', level: 'Mid' },
  { _id: 'd4', title: 'Backend Engineer', department: 'Engineering', level: 'Mid' },
  { _id: 'd5', title: 'Technical Team Lead', department: 'Engineering', level: 'Lead' },
  { _id: 'd6', title: 'Engineering Manager', department: 'Engineering', level: 'Manager' },
  { _id: 'd7', title: 'Product Manager', department: 'Product', level: 'Senior' },
  { _id: 'd8', title: 'UI / UX Designer', department: 'Design', level: 'Mid' },
  { _id: 'd9', title: 'QA Engineer', department: 'Quality Assurance', level: 'Mid' },
  { _id: 'd10', title: 'HR Operations Lead', department: 'Human Resources', level: 'Senior' },
  { _id: 'd11', title: 'HR Generalist / Executive', department: 'Human Resources', level: 'Mid' },
  { _id: 'd12', title: 'Operations Associate', department: 'Operations', level: 'Junior' },
  { _id: 'd13', title: 'Business Analyst', department: 'Business', level: 'Mid' },
  { _id: 'd14', title: 'Sales Executive', department: 'Sales', level: 'Mid' },
  { _id: 'd15', title: 'Marketing Specialist', department: 'Marketing', level: 'Mid' },
];

const EMPTY_FORM: AddEmployeeForm = {
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  phone: '',
  designation: 'Software Engineer',
  department: 'Engineering',
  role: 'employee',
  reportingManager: '',
  employmentType: 'Full Time',
};

function EmployeesContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDept, setSelectedDept] = useState('All Departments');
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [showMgrDropdown, setShowMgrDropdown] = useState(false);
  const [showDesignationDropdown, setShowDesignationDropdown] = useState(false);
  const [showAddPassword, setShowAddPassword] = useState(false);
  const [sortBy, setSortBy] = useState<'name' | 'dept' | 'status'>('name');
  const [drawerVisible, setDrawerVisible] = useState(false);

  // ─── Add Employee Modal State ──────────────────────────────────────────────
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState<AddEmployeeForm>(EMPTY_FORM);
  const [addingEmployee, setAddingEmployee] = useState(false);
  const [designationsList, setDesignationsList] = useState<any[]>(DEFAULT_DESIGNATIONS);

  useEffect(() => {
    api.get(ENDPOINTS.DESIGNATIONS.BASE)
      .then((res: any) => {
        const list = res?.data?.data || [];
        if (Array.isArray(list) && list.length > 0) {
          setDesignationsList(list);
        }
      })
      .catch((err) => {
        console.warn('Could not fetch designations in admin employees:', err?.message);
      });
  }, []);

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
          department: typeof u?.department === 'object' && u?.department ? u?.department?.name : (u?.department || 'Development'),
          status: (u?.employeeStatus as any) || (u?.isActive !== false ? 'Active' : 'Inactive'),
          avatar: u?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150',
          email: u?.email || 'employee@company.com',
          phone: u?.phone || '+91 98765 43210',
          employeeId: u?.employeeId || 'EMP000',
        }));
      }
      return FALLBACK_EMPLOYEES;
    } catch (err: any) {
      console.warn('[Employees] API fetch error:', err?.message);
      return FALLBACK_EMPLOYEES;
    }
  });

  const { refreshing, onRefresh } = useRefresh(refetch);

  // Auto-refresh employee list when navigating back
  useFocusEffect(
    useCallback(() => {
      refetch();
    }, [refetch])
  );
  const employees = Array.isArray(data) && data.length > 0 ? data : FALLBACK_EMPLOYEES;

  const availableDepartments = useMemo(() => {
    const set = new Set<string>();
    set.add('All Departments');
    employees.forEach((emp) => {
      if (emp?.department && emp?.department !== 'General') set.add(emp.department);
    });
    return Array.from(set);
  }, [employees]);

  const totalCount = employees.length;
  const activeCount = employees.filter((e) => e?.status === 'Active').length;
  const onLeaveCount = employees.filter((e) => e?.status === 'On Leave').length;
  const inactiveCount = employees.filter((e) => e?.status === 'Inactive').length;

  const filteredEmployees = employees
    .filter((emp) => {
      const matchesDept = selectedDept === 'All Departments' || emp?.department === selectedDept;
      const matchesSearch =
        emp?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp?.role?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp?.department?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp?.employeeId?.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesDept && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'name') return (a?.name || '').localeCompare(b?.name || '');
      if (sortBy === 'dept') return (a?.department || '').localeCompare(b?.department || '');
      return (a?.status || '').localeCompare(b?.status || '');
    });

  // ─── Add Employee Handler ──────────────────────────────────────────────────
  const handleAddEmployee = async () => {
    const { firstName, lastName, email, password, designation } = addForm;
    if (!firstName.trim()) return Alert.alert('Validation', 'First name is required.');
    if (!lastName.trim()) return Alert.alert('Validation', 'Last name is required.');
    if (!email.trim()) return Alert.alert('Validation', 'Email is required.');
    if (!password.trim() || password.length < 6) return Alert.alert('Validation', 'Password must be at least 6 characters.');
    if (!designation.trim()) return Alert.alert('Validation', 'Designation is required.');

    try {
      setAddingEmployee(true);
      const selectedMgr = employees.find((e) => e.id === addForm.reportingManager);

      await api.post(ENDPOINTS.USERS.BASE, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        phone: addForm.phone.trim() || undefined,
        designation: designation.trim(),
        department: addForm.department.trim() || undefined,
        role: addForm.role,
        reportingManager: addForm.reportingManager || undefined,
        reportingManagerName: selectedMgr ? selectedMgr.name : undefined,
        employmentType: addForm.employmentType,
      });
      setShowAddModal(false);
      setAddForm(EMPTY_FORM);
      Alert.alert('Success', `${firstName} ${lastName} created successfully! Welcome email with login credentials has been dispatched.`);
      refetch();
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to add employee. Please try again.';
      Alert.alert('Error', msg);
    } finally {
      setAddingEmployee(false);
    }
  };

  const updateField = (field: keyof AddEmployeeForm, value: string) =>
    setAddForm((prev) => ({ ...prev, [field]: value }));

  if (error) {
    return <ErrorState message={error} onRetry={refetch} />;
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={[COLORS.primary, '#4338CA', '#4F46E5']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        <View style={styles.headerTopRow}>
          <Pressable
            style={({ pressed }) => [styles.menuBtn, pressed && { opacity: 0.7 }]}
            onPress={() => setDrawerVisible(true)}
            hitSlop={10}
          >
            <Ionicons name="menu" size={26} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.headerTitle}>Employees</Text>

          {/* Add Employee button in header */}
          <Pressable
            style={styles.addHeaderBtn}
            onPress={() => router.push('/(admin)/add-employee' as any)}
            hitSlop={10}
          >
            <Ionicons name="person-add-outline" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        <View style={{ backgroundColor: COLORS.surface, borderRadius: BORDER_RADIUS.md, padding: SPACING.sm }}>
          <EmployeeFilters 
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            departments={availableDepartments}
            selectedDept={selectedDept}
            onDeptChange={setSelectedDept}
          />
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.kpiRow}>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="people" size={16} color="#9333EA" />
            </View>
            <Text style={styles.kpiValue}>{totalCount}</Text>
            <Text style={styles.kpiLabel}>Total</Text>
          </View>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: COLORS.successLight }]}>
              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
            </View>
            <Text style={styles.kpiValue}>{activeCount}</Text>
            <Text style={styles.kpiLabel}>Active</Text>
          </View>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: COLORS.warningLight }]}>
              <Ionicons name="calendar" size={16} color={COLORS.warning} />
            </View>
            <Text style={styles.kpiValue}>{onLeaveCount}</Text>
            <Text style={styles.kpiLabel}>On Leave</Text>
          </View>
          <View style={styles.kpiCard}>
            <View style={[styles.kpiIconWrap, { backgroundColor: COLORS.errorLight }]}>
              <Ionicons name="people" size={16} color={COLORS.error} />
            </View>
            <Text style={styles.kpiValue}>{inactiveCount}</Text>
            <Text style={styles.kpiLabel}>Inactive</Text>
          </View>
        </View>

        <View style={styles.filterActionsRow}>
          <Pressable style={styles.deptDropdown} onPress={() => setShowDeptModal(true)}>
            <Text style={styles.deptDropdownText}>{selectedDept}</Text>
            <Ionicons name="chevron-down" size={14} color={COLORS.primary} />
          </Pressable>

          <Pressable
            style={styles.sortBtn}
            onPress={() => setSortBy(sortBy === 'name' ? 'dept' : sortBy === 'dept' ? 'status' : 'name')}
          >
            <Text style={styles.sortBtnText}>Sort</Text>
            <Ionicons name="swap-vertical" size={14} color={COLORS.primary} />
          </Pressable>
        </View>

        {loading && !refreshing && employees.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading employees...</Text>
          </View>
        ) : filteredEmployees.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="people-outline" size={44} color={COLORS.textMuted} />
            <Text style={styles.emptyTitle}>No Employees Found</Text>
            <Text style={styles.emptySub}>
              {searchQuery ? `No matches for "${searchQuery}"` : 'No employees found.'}
            </Text>
            <Pressable style={styles.addFromEmptyBtn} onPress={() => setShowAddModal(true)}>
              <Ionicons name="person-add-outline" size={16} color="#FFFFFF" />
              <Text style={styles.addFromEmptyText}>Add First Employee</Text>
            </Pressable>
          </View>
        ) : (
          <View style={styles.employeeList}>
            {filteredEmployees.map((item) => (
              <EmployeeCard 
                key={item?.id} 
                employee={item} 
                onPress={() => router.push(`/(admin)/employee/${item?.id}` as any)} 
              />
            ))}
          </View>
        )}

        {!loading && (
          <Text style={styles.footerCount}>
            Showing {filteredEmployees.length} of {totalCount} employees
          </Text>
        )}
      </ScrollView>

      {/* ─── Floating Add Employee Button ─────────────────────────────────── */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 24 }]}
        onPress={() => setShowAddModal(true)}
      >
        <Ionicons name="person-add" size={22} color="#FFFFFF" />
        <Text style={styles.fabText}>Add Employee</Text>
      </Pressable>

      {/* ─── Department Filter Modal ──────────────────────────────────────── */}
      <Modal visible={showDeptModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Filter by Department</Text>
              <Pressable onPress={() => setShowDeptModal(false)}>
                <Ionicons name="close-circle" size={24} color={COLORS.textMuted} />
              </Pressable>
            </View>
            {availableDepartments.map((dept) => (
              <Pressable
                key={dept}
                style={[styles.deptOption, selectedDept === dept && styles.deptOptionActive]}
                onPress={() => {
                  setSelectedDept(dept);
                  setShowDeptModal(false);
                }}
              >
                <Text style={[styles.deptOptionText, selectedDept === dept && styles.deptOptionTextActive]}>
                  {dept}
                </Text>
                {selectedDept === dept && (
                  <Ionicons name="checkmark-circle" size={20} color={COLORS.primary} />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* Side Menu Drawer */}
      <SideMenuDrawer
        visible={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        role="admin"
      />
    </View>
  );
}

export default function EmployeesScreen() {
  return (
    <ErrorBoundary>
      <EmployeesContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  headerBanner: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.lg,
    borderBottomLeftRadius: BORDER_RADIUS.xl,
    borderBottomRightRadius: BORDER_RADIUS.xl,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  menuBtn: {
    padding: SPACING.xs,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.surface,
    letterSpacing: -0.3,
  },
  addHeaderBtn: {
    padding: SPACING.xs,
  },
  scroll: {
    flex: 1,
    marginTop: -8,
  },
  scrollContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  kpiIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  kpiValue: {
    ...TYPOGRAPHY.h3,
    fontWeight: '900',
    color: COLORS.textPrimary,
    marginTop: 1,
  },
  kpiLabel: {
    ...TYPOGRAPHY.caption,
    fontSize: 10.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
    marginTop: 1,
  },
  filterActionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    paddingHorizontal: 2,
  },
  deptDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deptDropdownText: {
    ...TYPOGRAPHY.body,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sortBtnText: {
    ...TYPOGRAPHY.body,
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.primary,
  },
  employeeList: {
    gap: SPACING.sm,
  },
  footerCount: {
    textAlign: 'center',
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: SPACING.lg,
    fontWeight: '500',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    ...TYPOGRAPHY.body,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  emptyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 8,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h3,
    fontSize: 15,
    color: COLORS.textPrimary,
    marginTop: 10,
  },
  emptySub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textMuted,
    marginTop: 4,
  },
  addFromEmptyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.lg,
    marginTop: 8,
  },
  addFromEmptyText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  // ─── FAB ────────────────────────────────────────────────────────────────────
  fab: {
    position: 'absolute',
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 28,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 10,
    elevation: 8,
  },
  fabText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  // ─── Dept Filter Modal ────────────────────────────────────────────────────
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: BORDER_RADIUS.xl,
    borderTopRightRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    paddingBottom: 36,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  deptOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 10,
    borderRadius: BORDER_RADIUS.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.background,
  },
  deptOptionActive: {
    backgroundColor: COLORS.primaryLight,
  },
  deptOptionText: {
    ...TYPOGRAPHY.body,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  deptOptionTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  // ─── Add Employee Modal ────────────────────────────────────────────────────
  addModalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: SPACING.lg,
    maxHeight: '92%',
  },
  addModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.lg,
  },
  addModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  addModalSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  formRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  formField: {
    marginBottom: SPACING.md,
  },
  fieldLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fieldInput: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  rolePicker: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  roleChipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  roleChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  roleChipTextActive: {
    color: '#FFFFFF',
  },
  addModalFooter: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  submitBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.lg,
    backgroundColor: COLORS.primary,
  },
  submitBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  inlineDropdown: {
    marginTop: 6,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1.5,
    borderColor: COLORS.primaryLight,
    overflow: 'hidden',
    shadowColor: COLORS.primary,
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
    backgroundColor: COLORS.primaryLight,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  inlineDropdownTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: COLORS.primary,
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
    borderBottomColor: COLORS.border,
  },
  dropdownRowActive: {
    backgroundColor: COLORS.primaryLight,
  },
  dropdownRowTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dropdownRowTitleActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
  dropdownRowSub: {
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  leadershipNotice: {
    flexDirection: 'row',
    backgroundColor: COLORS.primaryLight,
    borderRadius: BORDER_RADIUS.md,
    padding: 12,
    gap: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  leadershipNoticeText: {
    flex: 1,
    fontSize: 11.5,
    color: COLORS.primary,
    lineHeight: 16,
    fontWeight: '500',
  },
});
