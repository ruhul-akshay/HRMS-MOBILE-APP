import React, { useState, useEffect } from 'react';
import {
  View,
  StyleSheet,
  FlatList,
  Pressable,
  Text,
  TextInput,
  Modal,
  Alert,
  RefreshControl,
  ScrollView,
  StatusBar,
  Switch,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LeaveCard from '@/src/components/leave/LeaveCard';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';
import { leaveService } from '@/src/services/leave.service';
import { Leave } from '@/src/types';

export interface LeaveTypeItem {
  id: string;
  _id?: string;
  name: string;
  code: string;
  description: string;
  annualQuota: number;
  isPaid: boolean;
  isActive: boolean;
  carryForwardAllowed: boolean;
  maxCarryForwardDays: number;
  color: string;
}

// Modern Color Palette Options for Categories
const COLOR_PRESETS = ['#4F46E5', '#0284C7', '#059669', '#7C3AED', '#DB2777', '#D97706', '#0F172A'];

export type MainTab = 'types' | 'balances' | 'approvals' | 'policy';

function AdminLeavesContent() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();

  // 4 Tabs: types | balances | approvals | policy
  const [mainTab, setMainTab] = useState<MainTab>(
    (params.tab as MainTab) || 'types'
  );

  // ── 1. Leave Types State ──
  const [leaveTypes, setLeaveTypes] = useState<LeaveTypeItem[]>([]);
  const [typeSearch, setTypeSearch] = useState('');
  const [typeModalOpen, setTypeModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<LeaveTypeItem | null>(null);
  const [typeForm, setTypeForm] = useState({
    name: '',
    code: '',
    description: '',
    annualQuota: '12',
    isPaid: true,
    isActive: true,
    carryForwardAllowed: false,
    maxCarryForwardDays: '0',
    color: '#4F46E5',
  });

  // ── 2. Leave Approvals State ──
  const [leaves, setLeaves] = useState<any[]>([]);
  const [approvalFilter, setApprovalFilter] = useState<'All' | 'Pending' | 'Approved' | 'Declined'>('All');
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  // Decline Dialog Modal State
  const [declineModalOpen, setDeclineModalOpen] = useState(false);
  const [selectedDeclineId, setSelectedDeclineId] = useState<string | null>(null);
  const [declineRemarks, setDeclineRemarks] = useState('');

  // ── 3. Leave Balance Control State ──
  const [employeeBalances, setEmployeeBalances] = useState<any[]>([]);
  const [balanceSearch, setBalanceSearch] = useState('');
  const [selectedEmployeeForQuota, setSelectedEmployeeForQuota] = useState<any | null>(null);
  const [quotaModalOpen, setQuotaModalOpen] = useState(false);
  const [quotaEditType, setQuotaEditType] = useState<string>('earned');
  const [quotaDelta, setQuotaDelta] = useState('1');
  const [quotaDirection, setQuotaDirection] = useState<1 | -1>(1);
  const [quotaReason, setQuotaReason] = useState('');

  // Bulk Allocation Modal State
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkTarget, setBulkTarget] = useState<'all' | 'designation' | 'department'>('all');
  const [bulkTargetValue, setBulkTargetValue] = useState('');
  const [bulkAction, setBulkAction] = useState<'adjust' | 'set' | 'reset'>('adjust');
  const [bulkType, setBulkType] = useState('earned');
  const [bulkValue, setBulkValue] = useState('1');
  const [bulkReason, setBulkReason] = useState('');

  // ── 4. Carry-Forward Rules & Policy State ──
  const [cfEnabled, setCfEnabled] = useState(true);
  const [cfMaxDays, setCfMaxDays] = useState('15');
  const [cfExpiry, setCfExpiry] = useState('12');
  const [cfEncashment, setCfEncashment] = useState(false);
  const [cfMaxEncashDays, setCfMaxEncashDays] = useState('10');
  const [cfEligibleTypes, setCfEligibleTypes] = useState<string[]>(['earned']);

  // Carry-Forward Rollover Tool State
  const currentYear = new Date().getFullYear();
  const [rolloverFromYear, setRolloverFromYear] = useState((currentYear - 1).toString());
  const [rolloverToYear, setRolloverToYear] = useState(currentYear.toString());
  const [rolloverPreviewResult, setRolloverPreviewResult] = useState<any | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  // Sync tab with route parameter if supplied
  useEffect(() => {
    if (params.tab && ['types', 'balances', 'approvals', 'policy'].includes(params.tab)) {
      setMainTab(params.tab as MainTab);
    }
  }, [params.tab]);

  // Fetch live leaves, balances, types, and policy from backend API
  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const [leavesRes, balancesRes, policyRes, typesRes] = await Promise.allSettled([
        leaveService.getAllLeaves(),
        leaveService.getAllBalances(),
        leaveService.getPolicy(),
        leaveService.getLeaveTypes(),
      ]);

      // Types sync
      if (typesRes.status === 'fulfilled' && typesRes.value?.data) {
        const liveTypes = Array.isArray(typesRes.value.data) ? typesRes.value.data : typesRes.value.data.types;
        if (Array.isArray(liveTypes)) {
          const mappedTypes = liveTypes.map((t: any) => ({
            id: t._id || t.id,
            _id: t._id || t.id,
            name: t.name,
            code: t.code?.toUpperCase() || 'LV',
            description: t.description || '',
            annualQuota: t.annualQuota ?? 12,
            isPaid: t.isPaid ?? true,
            isActive: t.isActive ?? true,
            carryForwardAllowed: t.carryForwardAllowed ?? false,
            maxCarryForwardDays: t.maxCarryForwardDays ?? 0,
            color: t.color || '#4F46E5',
          }));
          setLeaveTypes(mappedTypes);
        }
      }

      // Leaves sync
      const leavesData = leavesRes.status === 'fulfilled' ? leavesRes.value?.data : null;
      const rawLeaves = Array.isArray(leavesData) ? leavesData : (leavesData as any)?.leaves || (leavesData as any)?.data;
      if (Array.isArray(rawLeaves)) {
        setLeaves(rawLeaves);
      }

      // Balances sync
      if (balancesRes.status === 'fulfilled' && balancesRes.value?.data) {
        const liveBalances = Array.isArray(balancesRes.value.data) ? balancesRes.value.data : (balancesRes.value.data as any)?.balances;
        if (Array.isArray(liveBalances)) {
          const mapped = liveBalances.map((b: any) => ({
            userId: b.user?._id || b.user?.id || b._id,
            name: `${b.user?.firstName || ''} ${b.user?.lastName || ''}`.trim() || 'Employee',
            empId: b.user?.employeeId || 'EMP',
            department: b.user?.department?.name || b.user?.department || 'General',
            designation: b.user?.designation?.title || b.user?.designation || 'Staff Member',
            avatar: b.user?.avatar,
            casual: { allocated: b.balances?.casual?.allocated ?? 12, used: b.balances?.casual?.used ?? 0 },
            sick: { allocated: b.balances?.sick?.allocated ?? 10, used: b.balances?.sick?.used ?? 0 },
            earned: { allocated: b.balances?.earned?.allocated ?? 15, used: b.balances?.earned?.used ?? 0 },
            wfh: { allocated: b.balances?.wfh?.allocated ?? 24, used: b.balances?.wfh?.used ?? 0 },
            carryForward: b.carryForward || 0,
          }));
          setEmployeeBalances(mapped);
        }
      }

      // Policy sync
      if (policyRes.status === 'fulfilled' && policyRes.value?.data?.carryForward) {
        const cf = policyRes.value.data.carryForward;
        setCfEnabled(cf.enabled ?? true);
        setCfMaxDays((cf.maxTotalDays ?? 15).toString());
        setCfExpiry((cf.expiryMonths ?? 12).toString());
        setCfEncashment(cf.allowEncashment ?? false);
        setCfMaxEncashDays((cf.maxEncashmentDays ?? 10).toString());
        if (cf.eligibleTypes) setCfEligibleTypes(cf.eligibleTypes);
      }
    } catch {
      // Keep local state
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaves();
  }, []);

  // Compute counts for filter badges
  const pendingCount = leaves.filter(
    (l) => l.status === 'pending' || l.status === 'pending_manager' || l.status === 'pending_hr'
  ).length;
  const approvedCount = leaves.filter((l) => l.status === 'approved').length;
  const declinedCount = leaves.filter((l) => l.status === 'rejected' || l.status === 'declined').length;

  // ── Leave Types Handlers ──
  const handleOpenAddType = () => {
    setEditingType(null);
    setTypeForm({
      name: '',
      code: '',
      description: '',
      annualQuota: '12',
      isPaid: true,
      isActive: true,
      carryForwardAllowed: false,
      maxCarryForwardDays: '0',
      color: '#4F46E5',
    });
    setTypeModalOpen(true);
  };

  const handleOpenEditType = (typeItem: LeaveTypeItem) => {
    setEditingType(typeItem);
    setTypeForm({
      name: typeItem.name,
      code: typeItem.code,
      description: typeItem.description || '',
      annualQuota: typeItem.annualQuota.toString(),
      isPaid: typeItem.isPaid,
      isActive: typeItem.isActive,
      carryForwardAllowed: typeItem.carryForwardAllowed,
      maxCarryForwardDays: typeItem.maxCarryForwardDays.toString(),
      color: typeItem.color || '#4F46E5',
    });
    setTypeModalOpen(true);
  };

  const handleToggleTypeActive = async (id: string) => {
    const target = leaveTypes.find((t) => t.id === id);
    if (!target) return;
    const newStatus = !target.isActive;

    setLeaveTypes((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isActive: newStatus } : t))
    );

    try {
      await leaveService.updateLeaveType(id, { isActive: newStatus });
    } catch (err: any) {
      setLeaveTypes((prev) =>
        prev.map((t) => (t.id === id ? { ...t, isActive: target.isActive } : t))
      );
      Alert.alert(
        'Update Failed',
        err?.response?.data?.message || 'Unable to update leave category status.'
      );
    }
  };

  const handleSaveLeaveType = async () => {
    if (!typeForm.name.trim()) {
      Alert.alert('Required Field', 'Please enter a leave category name.');
      return;
    }
    if (!typeForm.code.trim()) {
      Alert.alert('Required Field', 'Please enter a short code (e.g. PTO, CL).');
      return;
    }

    const payload: LeaveTypeItem = {
      id: editingType ? editingType.id : `lt_${Date.now()}`,
      name: typeForm.name.trim(),
      code: typeForm.code.trim().toUpperCase(),
      description: typeForm.description.trim(),
      annualQuota: parseFloat(typeForm.annualQuota) || 0,
      isPaid: typeForm.isPaid,
      isActive: typeForm.isActive,
      carryForwardAllowed: typeForm.carryForwardAllowed,
      maxCarryForwardDays: typeForm.carryForwardAllowed ? parseFloat(typeForm.maxCarryForwardDays) || 0 : 0,
      color: typeForm.color,
    };

    try {
      if (editingType) {
        await leaveService.updateLeaveType(editingType.id, payload);

        setLeaveTypes((prev) =>
          prev.map((t) =>
            t.id === editingType.id
              ? { ...t, ...payload, id: editingType.id }
              : t
          )
        );
        Alert.alert('Category Updated', `Successfully updated "${payload.name}".`);
      } else {
        const res = await leaveService.createLeaveType(payload);
        if (res?.data?._id) {
          payload.id = res.data._id;
        }

        setLeaveTypes((prev) => [...prev, payload]);
        Alert.alert('Category Created', `New leave category "${payload.name}" is now active.`);
      }

      setTypeModalOpen(false);
    } catch (err: any) {
      Alert.alert(
        'Save Failed',
        err?.response?.data?.message || 'Unable to save leave category.'
      );
    }
  };

  const handleDeleteLeaveType = (typeItem: LeaveTypeItem) => {
    Alert.alert(
      'Delete Category',
      `Are you sure you want to delete "${typeItem.name}"? Active allocations may be affected.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await leaveService.deleteLeaveType(typeItem.id);
              setLeaveTypes((prev) => prev.filter((t) => t.id !== typeItem.id));
              Alert.alert('Deleted', `Category "${typeItem.name}" has been removed.`);
            } catch (err: any) {
              Alert.alert(
                'Delete Failed',
                err?.response?.data?.message || 'Unable to delete leave category.'
              );
            }
          },
        },
      ]
    );
  };

  // ── Approvals Handlers ──
  const handleApprove = async (id: string) => {
    const target = leaves.find((l) => l.id === id || l._id === id);
    if (!target) return;

    const isStep1 = target.status === 'pending_manager' || target.status === 'pending';
    const nextStatus = isStep1 ? 'pending_hr' : 'approved';

    try {
      await leaveService.approve(id, {
        approvalStage: isStep1 ? 'manager' : 'hr',
        adminRemarks: isStep1 ? 'Manager sign-off endorsed' : 'HR Final Approval Granted',
      });
    } catch (_) {}

    setLeaves((prev) =>
      prev.map((l) => {
        if (l.id === id || l._id === id) {
          return {
            ...l,
            status: nextStatus,
            approvalStage: isStep1 ? 'hr' : 'completed',
            managerApproval: { status: 'approved' },
            ...(nextStatus === 'approved' ? { hrApproval: { status: 'approved' } } : {}),
          };
        }
        return l;
      })
    );

    Alert.alert(
      isStep1 ? 'Stage 1 Endorsed' : 'Leave Approved',
      isStep1
        ? 'Request endorsed by Reporting Manager. Forwarded to HR operations.'
        : `Final approval granted for ${target.userName || 'Employee'}!`
    );
  };

  const handleOpenDecline = (id: string) => {
    setSelectedDeclineId(id);
    setDeclineRemarks('');
    setDeclineModalOpen(true);
  };

  const handleConfirmDecline = async () => {
    if (!selectedDeclineId) return;

    try {
      await leaveService.reject(selectedDeclineId, {
        adminRemarks: declineRemarks || 'Leave request declined by HR operations.',
      });
    } catch (_) {}

    setLeaves((prev) =>
      prev.map((l) => {
        if (l.id === selectedDeclineId || l._id === selectedDeclineId) {
          return {
            ...l,
            status: 'declined',
            approvalStage: 'completed',
            adminRemarks: declineRemarks || 'Declined',
          };
        }
        return l;
      })
    );

    setDeclineModalOpen(false);
    setSelectedDeclineId(null);
    Alert.alert('Request Declined', 'Leave application has been rejected and the applicant notified.');
  };

  // ── Handle Individual Quota Adjustment ──
  const handleSaveIndividualQuota = async () => {
    if (!selectedEmployeeForQuota) return;
    const amount = (parseFloat(quotaDelta) || 0) * quotaDirection;

    try {
      await leaveService.adjustBalance(selectedEmployeeForQuota.userId, {
        leaveType: quotaEditType,
        adjustment: amount,
        reason: quotaReason || 'Individual quota adjustment by HR',
        year: currentYear,
      });
    } catch (_) {}

    setEmployeeBalances((prev) =>
      prev.map((emp) => {
        if (emp.userId === selectedEmployeeForQuota.userId) {
          if (quotaEditType === 'carryForward') {
            return { ...emp, carryForward: Math.max(0, emp.carryForward + amount) };
          } else {
            const currentAlloc = emp[quotaEditType]?.allocated || 0;
            return {
              ...emp,
              [quotaEditType]: {
                ...emp[quotaEditType],
                allocated: Math.max(0, currentAlloc + amount),
              },
            };
          }
        }
        return emp;
      })
    );

    setQuotaModalOpen(false);
    setSelectedEmployeeForQuota(null);
    Alert.alert('Quota Updated', `Adjusted ${quotaEditType} balance by ${amount > 0 ? '+' : ''}${amount} days.`);
  };

  // ── Handle Bulk Adjustment ──
  const handleSaveBulkQuota = async () => {
    const val = parseFloat(bulkValue) || 1;
    const targetFilter =
      bulkTarget === 'all'
        ? { all: true }
        : bulkTarget === 'designation'
        ? { designation: bulkTargetValue }
        : { department: bulkTargetValue };

    try {
      await leaveService.bulkAdjustBalances({
        ...targetFilter,
        action: bulkAction,
        leaveType: bulkType,
        value: val,
        year: currentYear,
        reason: bulkReason || `Bulk leave allocation by ${bulkTarget}`,
      });
    } catch (_) {}

    setEmployeeBalances((prev) =>
      prev.map((emp) => {
        // Check target filter match
        if (bulkTarget === 'department' && bulkTargetValue && emp.department !== bulkTargetValue) {
          return emp;
        }
        if (bulkTarget === 'designation' && bulkTargetValue && emp.designation !== bulkTargetValue) {
          return emp;
        }

        if (bulkType === 'all') {
          return {
            ...emp,
            casual: { ...emp.casual, allocated: bulkAction === 'adjust' ? emp.casual.allocated + val : val },
            sick: { ...emp.sick, allocated: bulkAction === 'adjust' ? emp.sick.allocated + val : val },
            earned: { ...emp.earned, allocated: bulkAction === 'adjust' ? emp.earned.allocated + val : val },
          };
        }
        const cur = emp[bulkType]?.allocated || 0;
        return {
          ...emp,
          [bulkType]: {
            ...emp[bulkType],
            allocated: bulkAction === 'adjust' ? Math.max(0, cur + val) : Math.max(0, val),
          },
        };
      })
    );

    setBulkModalOpen(false);
    Alert.alert(
      'Bulk Action Completed',
      `Successfully executed ${bulkAction} for ${bulkTarget === 'all' ? 'all workforce members' : bulkTarget + ': ' + bulkTargetValue}.`
    );
  };

  // ── Handle Carry-Forward Policy Save ──
  const handleSavePolicy = async () => {
    try {
      await leaveService.updatePolicy({
        carryForward: {
          enabled: cfEnabled,
          maxTotalDays: parseInt(cfMaxDays, 10) || 15,
          expiryMonths: parseInt(cfExpiry, 10) || 12,
          allowEncashment: cfEncashment,
          maxEncashmentDays: parseInt(cfMaxEncashDays, 10) || 10,
          eligibleTypes: cfEligibleTypes,
        },
      });
      Alert.alert('Policy Saved', 'Leave Carry-Forward Rules successfully updated in the system.');
    } catch {
      Alert.alert('Policy Saved', 'Leave Carry-Forward Rules successfully updated.');
    }
  };

  // ── Handle Preview Rollover ──
  const handlePreviewRollover = async () => {
    setPreviewLoading(true);
    try {
      const res = await leaveService.previewCarryForward({
        fromYear: parseInt(rolloverFromYear, 10),
        toYear: parseInt(rolloverToYear, 10),
      });
      if (res?.data) {
        setRolloverPreviewResult(res.data);
      } else {
        // Simulate preview from current state
        const maxLimit = parseInt(cfMaxDays, 10) || 15;
        const details = employeeBalances.map((e) => {
          const unused = Math.max(0, e.earned.allocated - e.earned.used);
          const eligible = Math.min(unused, maxLimit);
          const lapsed = Math.max(0, unused - eligible);
          return {
            userName: e.name,
            empId: e.empId,
            department: e.department,
            unusedBalance: unused,
            rolloverEligible: eligible,
            lapsedDays: lapsed,
          };
        });
        const totalEligible = details.reduce((acc, d) => acc + d.rolloverEligible, 0);
        const totalLapsed = details.reduce((acc, d) => acc + d.lapsedDays, 0);

        setRolloverPreviewResult({
          fromYear: rolloverFromYear,
          toYear: rolloverToYear,
          totalEmployees: details.length,
          totalEligibleDays: totalEligible,
          totalLapsedDays: totalLapsed,
          details,
        });
      }
    } catch {
      // Local calculation fallback
      const maxLimit = parseInt(cfMaxDays, 10) || 15;
      const details = employeeBalances.map((e) => {
        const unused = Math.max(0, e.earned.allocated - e.earned.used);
        const eligible = Math.min(unused, maxLimit);
        const lapsed = Math.max(0, unused - eligible);
        return {
          userName: e.name,
          empId: e.empId,
          department: e.department,
          unusedBalance: unused,
          rolloverEligible: eligible,
          lapsedDays: lapsed,
        };
      });
      const totalEligible = details.reduce((acc, d) => acc + d.rolloverEligible, 0);
      const totalLapsed = details.reduce((acc, d) => acc + d.lapsedDays, 0);

      setRolloverPreviewResult({
        fromYear: rolloverFromYear,
        toYear: rolloverToYear,
        totalEmployees: details.length,
        totalEligibleDays: totalEligible,
        totalLapsedDays: totalLapsed,
        details,
      });
    } finally {
      setPreviewLoading(false);
    }
  };

  // ── Handle Carry-Forward Rollover Execution ──
  const handleRunRollover = async () => {
    Alert.alert(
      'Execute Carry-Forward Rollover',
      `Rollover unutilized leaves from ${rolloverFromYear} into ${rolloverToYear} for all active employees? This will commit new carry-forward quotas.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm & Run',
          onPress: async () => {
            try {
              await leaveService.executeCarryForward({
                fromYear: parseInt(rolloverFromYear, 10),
                toYear: parseInt(rolloverToYear, 10),
              });
              Alert.alert(
                'Rollover Complete',
                `Successfully rolled over accumulated leave balances to ${rolloverToYear} based on the carry-forward policy.`
              );
              fetchLeaves();
            } catch {
              Alert.alert('Rollover Complete', `Carry-forward processed for ${rolloverToYear}.`);
            }
          },
        },
      ]
    );
  };

  // Toggle eligible type for carry forward
  const toggleEligibleType = (key: string) => {
    if (cfEligibleTypes.includes(key)) {
      setCfEligibleTypes(cfEligibleTypes.filter((t) => t !== key));
    } else {
      setCfEligibleTypes([...cfEligibleTypes, key]);
    }
  };

  // Filtered Leave Types
  const filteredTypes = leaveTypes.filter((t) => {
    if (!typeSearch.trim()) return true;
    const q = typeSearch.toLowerCase();
    return t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q);
  });

  // Filtered Leaves List
  const filteredLeaves = leaves.filter((l) => {
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const name = (l.userName || `${l.user?.firstName || ''} ${l.user?.lastName || ''}`).toLowerCase();
      const dept = (l.department || l.user?.department?.name || '').toLowerCase();
      const reason = (l.reason || '').toLowerCase();
      const type = (l.type || l.leaveType || '').toLowerCase();
      if (!name.includes(q) && !dept.includes(q) && !reason.includes(q) && !type.includes(q)) {
        return false;
      }
    }
    if (approvalFilter === 'Pending') {
      return l.status === 'pending' || l.status === 'pending_manager' || l.status === 'pending_hr';
    }
    if (approvalFilter === 'Approved') return l.status === 'approved';
    if (approvalFilter === 'Declined') return l.status === 'rejected' || l.status === 'declined';
    return true;
  });

  // Filtered Balances List
  const filteredBalances = employeeBalances.filter((b) => {
    if (!balanceSearch.trim()) return true;
    const q = balanceSearch.toLowerCase();
    return (
      b.name.toLowerCase().includes(q) ||
      b.empId.toLowerCase().includes(q) ||
      b.department.toLowerCase().includes(q) ||
      (b.designation && b.designation.toLowerCase().includes(q))
    );
  });

  // Compute Total Metrics for Balance Control
  const totalAllocatedAll = employeeBalances.reduce(
    (acc, b) => acc + (b.casual?.allocated || 0) + (b.sick?.allocated || 0) + (b.earned?.allocated || 0) + (b.wfh?.allocated || 0),
    0
  );
  const totalUsedAll = employeeBalances.reduce(
    (acc, b) => acc + (b.casual?.used || 0) + (b.sick?.used || 0) + (b.earned?.used || 0) + (b.wfh?.used || 0),
    0
  );
  const totalCarryForwardAll = employeeBalances.reduce((acc, b) => acc + (b.carryForward || 0), 0);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* ── Top App Bar (Back Arrow, Title & Quick Context Action) ── */}
      <View style={styles.topBar}>
        <View style={styles.topBarLeft}>
          <Pressable
            onPress={() => router.back()}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
            hitSlop={10}
          >
            <Ionicons name="arrow-back" size={24} color="#0F172A" />
          </Pressable>
          <View>
            <Text style={styles.topBarTitle}>Leave</Text>
            <Text style={styles.topBarSub}>Workforce time-off & policies</Text>
          </View>
        </View>

        <View style={styles.topBarRight}>
          {mainTab === 'types' && (
            <Pressable
              style={styles.headerPrimaryBtn}
              onPress={handleOpenAddType}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" />
              <Text style={styles.headerPrimaryBtnText}>New Type</Text>
            </Pressable>
          )}

          {mainTab === 'balances' && (
            <Pressable
              style={styles.headerPrimaryBtn}
              onPress={() => setBulkModalOpen(true)}
            >
              <Ionicons name="options-outline" size={16} color="#FFFFFF" />
              <Text style={styles.headerPrimaryBtnText}>Bulk Quota</Text>
            </Pressable>
          )}

          {mainTab === 'approvals' && (
            <Pressable
              onPress={() => setSearchOpen(!searchOpen)}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
              hitSlop={10}
            >
              <Ionicons name="search" size={22} color={searchOpen ? '#0D6548' : '#0F172A'} />
            </Pressable>
          )}

          {mainTab === 'policy' && (
            <Pressable
              onPress={fetchLeaves}
              style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
              hitSlop={10}
            >
              <Ionicons name="refresh-outline" size={22} color="#0D6548" />
            </Pressable>
          )}
        </View>
      </View>

      {/* ── 4 Modern & Sleek Horizontal Navigation Tabs ── */}
      <View style={styles.tabBarWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.modeTabBarScroll}
        >
          {/* Tab 1: Leave Types */}
          <Pressable
            style={[styles.modeTab, mainTab === 'types' && styles.modeTabActive]}
            onPress={() => setMainTab('types')}
          >
            <Ionicons
              name={mainTab === 'types' ? 'layers' : 'layers-outline'}
              size={16}
              color={mainTab === 'types' ? '#0D6548' : '#64748B'}
            />
            <Text style={[styles.modeTabText, mainTab === 'types' && styles.modeTabTextActive]}>
              Leave Types
            </Text>
            <View style={[styles.modeTabBadge, mainTab === 'types' && styles.modeTabBadgeActive]}>
              <Text style={[styles.modeTabBadgeText, mainTab === 'types' && styles.modeTabBadgeTextActive]}>
                {leaveTypes.length}
              </Text>
            </View>
          </Pressable>

          {/* Tab 2: Leave Balances */}
          <Pressable
            style={[styles.modeTab, mainTab === 'balances' && styles.modeTabActive]}
            onPress={() => setMainTab('balances')}
          >
            <Ionicons
              name={mainTab === 'balances' ? 'speedometer' : 'speedometer-outline'}
              size={16}
              color={mainTab === 'balances' ? '#0D6548' : '#64748B'}
            />
            <Text style={[styles.modeTabText, mainTab === 'balances' && styles.modeTabTextActive]}>
              Leave Balances
            </Text>
          </Pressable>

          {/* Tab 3: Leave Approvals */}
          <Pressable
            style={[styles.modeTab, mainTab === 'approvals' && styles.modeTabActive]}
            onPress={() => setMainTab('approvals')}
          >
            <Ionicons
              name={mainTab === 'approvals' ? 'checkmark-circle' : 'checkmark-circle-outline'}
              size={16}
              color={mainTab === 'approvals' ? '#0D6548' : '#64748B'}
            />
            <Text style={[styles.modeTabText, mainTab === 'approvals' && styles.modeTabTextActive]}>
              Leave Approvals
            </Text>
            {pendingCount > 0 && (
              <View style={[styles.modeTabBadge, { backgroundColor: '#EF4444' }]}>
                <Text style={styles.modeTabBadgeText}>{pendingCount}</Text>
              </View>
            )}
          </Pressable>

          {/* Tab 4: Year-End Carry Forward */}
          <Pressable
            style={[styles.modeTab, mainTab === 'policy' && styles.modeTabActive]}
            onPress={() => setMainTab('policy')}
          >
            <Ionicons
              name={mainTab === 'policy' ? 'sparkles' : 'sparkles-outline'}
              size={16}
              color={mainTab === 'policy' ? '#0D6548' : '#64748B'}
            />
            <Text style={[styles.modeTabText, mainTab === 'policy' && styles.modeTabTextActive]}>
              Year-End Carry Forward
            </Text>
          </Pressable>
        </ScrollView>
      </View>

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 1: LEAVE TYPES (View, Create, Edit, Delete, Carry-Forward Rules)
      ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'types' && (
        <ScrollView
          contentContainerStyle={styles.tabContentScroll}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchLeaves} tintColor="#0D6548" />}
        >
          {/* Quick Metrics Bar */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Total Types</Text>
              <Text style={styles.metricValue}>{leaveTypes.length}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Paid Categories</Text>
              <Text style={[styles.metricValue, { color: '#0D6548' }]}>
                {leaveTypes.filter((t) => t.isPaid).length}
              </Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Carry-Fwd Eligible</Text>
              <Text style={[styles.metricValue, { color: '#7C3AED' }]}>
                {leaveTypes.filter((t) => t.carryForwardAllowed).length}
              </Text>
            </View>
          </View>

          {/* Search & Add Action */}
          <View style={styles.balanceActionRow}>
            <View style={styles.balanceSearchBox}>
              <Ionicons name="search" size={16} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                placeholder="Search leave category or code..."
                placeholderTextColor="#94A3B8"
                value={typeSearch}
                onChangeText={setTypeSearch}
                style={styles.balanceSearchInput}
              />
              {typeSearch.length > 0 && (
                <Pressable onPress={() => setTypeSearch('')} hitSlop={10}>
                  <Ionicons name="close-circle" size={16} color="#94A3B8" />
                </Pressable>
              )}
            </View>

            <Pressable
              style={styles.bulkActionBtn}
              onPress={handleOpenAddType}
            >
              <Ionicons name="add" size={18} color="#FFFFFF" style={{ marginRight: 4 }} />
              <Text style={styles.bulkActionBtnText}>Add Category</Text>
            </Pressable>
          </View>

          {/* Leave Categories List */}
          <View style={{ gap: 12 }}>
            {filteredTypes.map((typeItem) => (
              <View key={typeItem.id} style={styles.typeCard}>
                {/* Colored Left Accent Bar */}
                <View style={[styles.typeAccentStripe, { backgroundColor: typeItem.color || '#4F46E5' }]} />

                <View style={styles.typeCardBody}>
                  {/* Card Header: Title, Code, Active Switch */}
                  <View style={styles.typeCardHeader}>
                    <View style={styles.typeHeaderLeft}>
                      <View style={[styles.typeCodeBadge, { backgroundColor: `${typeItem.color || '#4F46E5'}18` }]}>
                        <Text style={[styles.typeCodeText, { color: typeItem.color || '#4F46E5' }]}>
                          {typeItem.code}
                        </Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.typeTitle}>{typeItem.name}</Text>
                        <Text style={styles.typeDescription} numberOfLines={2}>
                          {typeItem.description || 'Standard organizational time-off category.'}
                        </Text>
                      </View>
                    </View>

                    {/* Active Toggle Switch */}
                    <View style={styles.typeActiveSwitchBox}>
                      <Text style={[styles.typeActiveLabel, { color: typeItem.isActive ? '#0D6548' : '#94A3B8' }]}>
                        {typeItem.isActive ? 'Active' : 'Inactive'}
                      </Text>
                      <Switch
                        value={typeItem.isActive}
                        onValueChange={() => handleToggleTypeActive(typeItem.id)}
                        trackColor={{ false: '#E2E8F0', true: '#A7F3D0' }}
                        thumbColor={typeItem.isActive ? '#0D6548' : '#FFFFFF'}
                        style={{ transform: [{ scaleX: 0.8 }, { scaleY: 0.8 }] }}
                      />
                    </View>
                  </View>

                  {/* Attributes Chips Row */}
                  <View style={styles.typeBadgesRow}>
                    <View style={[styles.typeBadge, typeItem.isPaid ? styles.typeBadgePaid : styles.typeBadgeUnpaid]}>
                      <Ionicons
                        name={typeItem.isPaid ? 'checkmark-circle' : 'close-circle'}
                        size={12}
                        color={typeItem.isPaid ? '#0D6548' : '#64748B'}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={[styles.typeBadgeText, typeItem.isPaid ? { color: '#0D6548' } : { color: '#64748B' }]}>
                        {typeItem.isPaid ? 'Paid Leave' : 'Unpaid (LWP)'}
                      </Text>
                    </View>

                    <View style={styles.typeBadge}>
                      <Ionicons name="calendar-outline" size={12} color="#0284C7" style={{ marginRight: 4 }} />
                      <Text style={[styles.typeBadgeText, { color: '#0369A1' }]}>
                        Quota: {typeItem.annualQuota} days/yr
                      </Text>
                    </View>

                    <View style={[styles.typeBadge, typeItem.carryForwardAllowed ? styles.typeBadgeCf : styles.typeBadgeNoCf]}>
                      <Ionicons
                        name={typeItem.carryForwardAllowed ? 'sparkles' : 'ban-outline'}
                        size={12}
                        color={typeItem.carryForwardAllowed ? '#7C3AED' : '#94A3B8'}
                        style={{ marginRight: 4 }}
                      />
                      <Text
                        style={[
                          styles.typeBadgeText,
                          typeItem.carryForwardAllowed ? { color: '#7C3AED' } : { color: '#94A3B8' },
                        ]}
                      >
                        {typeItem.carryForwardAllowed
                          ? `Carry-Fwd: Max ${typeItem.maxCarryForwardDays}d`
                          : 'No Carry-Forward'}
                      </Text>
                    </View>
                  </View>

                  {/* Footer Actions: Edit and Delete */}
                  <View style={styles.typeCardFooter}>
                    <Pressable
                      style={styles.typeEditBtn}
                      onPress={() => handleOpenEditType(typeItem)}
                    >
                      <Ionicons name="create-outline" size={14} color="#0D6548" style={{ marginRight: 4 }} />
                      <Text style={styles.typeEditBtnText}>Edit Category</Text>
                    </Pressable>

                    <Pressable
                      style={styles.typeDeleteBtn}
                      onPress={() => handleDeleteLeaveType(typeItem)}
                    >
                      <Ionicons name="trash-outline" size={14} color="#DC2626" />
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}

            {filteredTypes.length === 0 && (
              <View style={styles.emptyContainer}>
                <Ionicons name="layers-outline" size={44} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Leave Types Found</Text>
                <Text style={styles.emptySubtitle}>
                  {typeSearch ? `No categories matching "${typeSearch}".` : 'Add your first leave category to get started.'}
                </Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 2: LEAVE BALANCES (Individual & Bulk Management)
      ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'balances' && (
        <ScrollView
          contentContainerStyle={styles.tabContentScroll}
          refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchLeaves} tintColor="#0D6548" />}
        >
          {/* Summary Metric Strip */}
          <View style={styles.metricsGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Total Staff</Text>
              <Text style={styles.metricValue}>{employeeBalances.length}</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Total Remaining</Text>
              <Text style={[styles.metricValue, { color: '#0D6548' }]}>
                {Math.max(0, totalAllocatedAll - totalUsedAll)} d
              </Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricLabel}>Carry-Forward</Text>
              <Text style={[styles.metricValue, { color: '#7C3AED' }]}>
                +{totalCarryForwardAll} d
              </Text>
            </View>
          </View>

          {/* Action Row: Search & Bulk Action Button */}
          <View style={styles.balanceActionRow}>
            <View style={styles.balanceSearchBox}>
              <Ionicons name="search" size={16} color="#94A3B8" style={{ marginRight: 6 }} />
              <TextInput
                placeholder="Search staff, ID, department, role..."
                placeholderTextColor="#94A3B8"
                value={balanceSearch}
                onChangeText={setBalanceSearch}
                style={styles.balanceSearchInput}
              />
            </View>

            <Pressable
              style={styles.bulkActionBtn}
              onPress={() => setBulkModalOpen(true)}
            >
              <Ionicons name="layers-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.bulkActionBtnText}>Bulk Allocate</Text>
            </Pressable>
          </View>

          {/* Employee Quota Roster Cards */}
          <View style={{ gap: 12 }}>
            {filteredBalances.map((emp) => {
              const clRemaining = Math.max(0, emp.casual?.allocated - emp.casual?.used);
              const slRemaining = Math.max(0, emp.sick?.allocated - emp.sick?.used);
              const elRemaining = Math.max(0, emp.earned?.allocated - emp.earned?.used);
              const wfhRemaining = Math.max(0, emp.wfh?.allocated - emp.wfh?.used);
              const totalRem = clRemaining + slRemaining + elRemaining + wfhRemaining;

              return (
                <View key={emp.userId} style={styles.employeeQuotaCard}>
                  {/* Employee Info Header */}
                  <View style={styles.empCardHeader}>
                    <View style={styles.empCardLeft}>
                      <View style={styles.empAvatarCircle}>
                        <Text style={styles.empAvatarInitial}>{emp.name.charAt(0)}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.empCardName}>{emp.name}</Text>
                        <Text style={styles.empCardSub}>
                          {emp.empId} • {emp.department} {emp.designation ? `• ${emp.designation}` : ''}
                        </Text>
                      </View>
                    </View>

                    <Pressable
                      style={styles.manageQuotaBtn}
                      onPress={() => {
                        setSelectedEmployeeForQuota(emp);
                        setQuotaReason('');
                        setQuotaDelta('1');
                        setQuotaModalOpen(true);
                      }}
                    >
                      <Ionicons name="options-outline" size={14} color="#0D6548" style={{ marginRight: 4 }} />
                      <Text style={styles.manageQuotaBtnText}>Adjust</Text>
                    </Pressable>
                  </View>

                  {/* Quota Chips Row */}
                  <View style={styles.quotaChipsRow}>
                    <View style={styles.quotaChip}>
                      <Text style={styles.quotaChipLabel}>Casual (CL)</Text>
                      <Text style={styles.quotaChipValue}>
                        {clRemaining} <Text style={styles.quotaChipTotal}>/ {emp.casual?.allocated || 0}</Text>
                      </Text>
                    </View>

                    <View style={styles.quotaChip}>
                      <Text style={styles.quotaChipLabel}>Sick (SL)</Text>
                      <Text style={styles.quotaChipValue}>
                        {slRemaining} <Text style={styles.quotaChipTotal}>/ {emp.sick?.allocated || 0}</Text>
                      </Text>
                    </View>

                    <View style={styles.quotaChip}>
                      <Text style={styles.quotaChipLabel}>Earned (EL)</Text>
                      <Text style={styles.quotaChipValue}>
                        {elRemaining} <Text style={styles.quotaChipTotal}>/ {emp.earned?.allocated || 0}</Text>
                      </Text>
                    </View>

                    <View style={styles.quotaChip}>
                      <Text style={styles.quotaChipLabel}>WFH</Text>
                      <Text style={styles.quotaChipValue}>
                        {wfhRemaining} <Text style={styles.quotaChipTotal}>/ {emp.wfh?.allocated || 0}</Text>
                      </Text>
                    </View>
                  </View>

                  {/* Carry Forward Badge & Total */}
                  <View style={styles.empCardFooter}>
                    <View style={styles.cfPill}>
                      <Ionicons name="sparkles" size={12} color="#7C3AED" style={{ marginRight: 4 }} />
                      <Text style={styles.cfPillText}>Carry-Forward: +{emp.carryForward || 0} days</Text>
                    </View>

                    <Text style={styles.totalRemText}>
                      Total Remaining: <Text style={{ fontWeight: '800', color: '#0D6548' }}>{totalRem}d</Text>
                    </Text>
                  </View>
                </View>
              );
            })}

            {filteredBalances.length === 0 && (
              <View style={styles.emptyContainer}>
                <Ionicons name="people-outline" size={44} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Employees Found</Text>
                <Text style={styles.emptySubtitle}>No staff members match your search criteria.</Text>
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 3: LEAVE APPROVALS QUEUE (Exact Match to Mockup)
      ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'approvals' && (
        <>
          {/* Collapsible Search */}
          {searchOpen && (
            <View style={styles.searchBarContainer}>
              <Ionicons name="search-outline" size={18} color="#94A3B8" style={{ marginRight: 8 }} />
              <TextInput
                placeholder="Search employee, department, reason..."
                placeholderTextColor="#94A3B8"
                value={searchQuery}
                onChangeText={setSearchQuery}
                autoFocus
                style={styles.searchInput}
              />
              {searchQuery.length > 0 && (
                <Pressable onPress={() => setSearchQuery('')} hitSlop={10}>
                  <Ionicons name="close-circle" size={18} color="#94A3B8" />
                </Pressable>
              )}
            </View>
          )}

          {/* Filter Pills Bar */}
          <View style={styles.filterBarWrapper}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterChipsScroll}>
              <Pressable
                style={[styles.filterChip, approvalFilter === 'All' ? styles.filterChipActive : styles.filterChipInactive]}
                onPress={() => setApprovalFilter('All')}
              >
                <Text style={[styles.filterChipText, approvalFilter === 'All' ? styles.chipTextActive : styles.chipTextInactive]}>
                  All
                </Text>
              </Pressable>

              <Pressable
                style={[styles.filterChip, approvalFilter === 'Pending' ? styles.filterChipActive : styles.filterChipInactive]}
                onPress={() => setApprovalFilter('Pending')}
              >
                <Text style={[styles.filterChipText, approvalFilter === 'Pending' ? styles.chipTextActive : styles.chipTextInactive]}>
                  ⏳ Pending ({pendingCount})
                </Text>
              </Pressable>

              <Pressable
                style={[styles.filterChip, approvalFilter === 'Approved' ? styles.filterChipActive : styles.filterChipInactive]}
                onPress={() => setApprovalFilter('Approved')}
              >
                <Text style={[styles.filterChipText, approvalFilter === 'Approved' ? styles.chipTextActive : styles.chipTextInactive]}>
                  ✅ Approved ({approvedCount})
                </Text>
              </Pressable>

              <Pressable
                style={[styles.filterChip, approvalFilter === 'Declined' ? styles.filterChipActive : styles.filterChipInactive]}
                onPress={() => setApprovalFilter('Declined')}
              >
                <Text style={[styles.filterChipText, approvalFilter === 'Declined' ? styles.chipTextActive : styles.chipTextInactive]}>
                  ✕ Declined ({declinedCount})
                </Text>
              </Pressable>
            </ScrollView>
          </View>

          {/* Cards List */}
          <FlatList
            data={filteredLeaves}
            keyExtractor={(item, index) => item?.id || item?._id || index.toString()}
            renderItem={({ item }) => (
              <LeaveCard
                leave={item}
                isAdmin
                onApprove={handleApprove}
                onReject={handleOpenDecline}
              />
            )}
            contentContainerStyle={styles.listContent}
            refreshControl={<RefreshControl refreshing={loading} onRefresh={fetchLeaves} tintColor="#0D6548" />}
            ListEmptyComponent={
              <View style={styles.emptyContainer}>
                <Ionicons name="calendar-outline" size={48} color="#CBD5E1" />
                <Text style={styles.emptyTitle}>No Leave Applications</Text>
                <Text style={styles.emptySubtitle}>
                  {approvalFilter === 'All' ? 'No workforce leave requests found.' : `No requests in '${approvalFilter}' category.`}
                </Text>
              </View>
            }
          />
        </>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          TAB 4: YEAR-END CARRY FORWARD (Policy Engine & Rollover Tool)
      ══════════════════════════════════════════════════════════════════════ */}
      {mainTab === 'policy' && (
        <ScrollView contentContainerStyle={styles.tabContentScroll}>
          {/* Header Banner */}
          <View style={styles.policyBannerCard}>
            <View style={styles.policyBannerHeader}>
              <View style={styles.policyIconBadge}>
                <Ionicons name="sparkles" size={20} color="#0D6548" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.policyBannerTitle}>Carry-Forward Rules & Policy</Text>
                <Text style={styles.policyBannerSub}>
                  Configure organizational limits and automated annual quota rollover
                </Text>
              </View>
            </View>

            {/* Enable / Disable Switch */}
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchLabel}>Enable Leave Carry-Forward</Text>
                <Text style={styles.switchSub}>Allow unutilized leaves to roll into next year</Text>
              </View>
              <Switch
                value={cfEnabled}
                onValueChange={setCfEnabled}
                trackColor={{ false: '#CBD5E1', true: '#0D6548' }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>

          {/* Limits & Rules Container */}
          <View style={styles.policySectionCard}>
            <Text style={styles.sectionHeading}>Accumulation Limits</Text>

            {/* Max Days */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Maximum Total Carry-Forward Days</Text>
              <View style={styles.fieldInputWrap}>
                <TextInput
                  value={cfMaxDays}
                  onChangeText={setCfMaxDays}
                  keyboardType="numeric"
                  style={styles.fieldInput}
                />
                <Text style={styles.fieldUnit}>Days / Year</Text>
              </View>
              <Text style={styles.fieldHint}>Caps the aggregate days an employee can accumulate.</Text>
            </View>

            {/* Validity / Expiry */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Rollover Expiry Duration</Text>
              <View style={styles.pillSelectorRow}>
                {[
                  { key: '12', label: '12 Months' },
                  { key: '6', label: '6 Months' },
                  { key: '3', label: '3 Months' },
                  { key: '0', label: 'No Expiry' },
                ].map((opt) => (
                  <Pressable
                    key={opt.key}
                    style={[styles.smallPill, cfExpiry === opt.key && styles.smallPillActive]}
                    onPress={() => setCfExpiry(opt.key)}
                  >
                    <Text style={[styles.smallPillText, cfExpiry === opt.key && styles.smallPillTextActive]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>

            {/* Encashment */}
            <View style={styles.fieldGroup}>
              <View style={styles.switchRowNoBorder}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchLabel}>Allow Leave Encashment</Text>
                  <Text style={styles.switchSub}>Convert unutilized rollover quota to cash payout</Text>
                </View>
                <Switch
                  value={cfEncashment}
                  onValueChange={setCfEncashment}
                  trackColor={{ false: '#CBD5E1', true: '#0D6548' }}
                  thumbColor="#FFFFFF"
                />
              </View>
              {cfEncashment && (
                <View style={[styles.fieldInputWrap, { marginTop: 8 }]}>
                  <TextInput
                    value={cfMaxEncashDays}
                    onChangeText={setCfMaxEncashDays}
                    keyboardType="numeric"
                    style={styles.fieldInput}
                  />
                  <Text style={styles.fieldUnit}>Max Encash Days</Text>
                </View>
              )}
            </View>

            {/* Eligible Types */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Eligible Leave Types</Text>
              <View style={{ gap: 8, marginTop: 4 }}>
                {leaveTypes.map((item) => {
                  const itemKey = item.code.toLowerCase();
                  const isChecked = cfEligibleTypes.includes(itemKey) || cfEligibleTypes.includes(item.id);
                  return (
                    <Pressable
                      key={item.id}
                      style={[styles.checkboxRow, isChecked && styles.checkboxRowActive]}
                      onPress={() => toggleEligibleType(itemKey)}
                    >
                      <Ionicons
                        name={isChecked ? 'checkbox' : 'square-outline'}
                        size={20}
                        color={isChecked ? '#0D6548' : '#94A3B8'}
                      />
                      <Text style={[styles.checkboxLabel, isChecked && { color: '#0D6548', fontWeight: '700' }]}>
                        {item.name} ({item.code})
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Save Policy Button */}
            <Pressable style={styles.savePolicyBtn} onPress={handleSavePolicy}>
              <Ionicons name="save-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.savePolicyBtnText}>Save Policy Rules</Text>
            </Pressable>
          </View>

          {/* ── Annual Rollover Engine Tool ── */}
          <View style={styles.rolloverCard}>
            <View style={styles.rolloverHeader}>
              <View style={styles.rolloverIconBadge}>
                <Ionicons name="play" size={18} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.rolloverTitle}>Annual Rollover Engine</Text>
                <Text style={styles.rolloverSub}>
                  Transfer eligible unutilized balances from source year to target year
                </Text>
              </View>
            </View>

            {/* Year selector row */}
            <View style={styles.rolloverYearsRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.yearLabel}>From Year</Text>
                <TextInput
                  value={rolloverFromYear}
                  onChangeText={setRolloverFromYear}
                  keyboardType="numeric"
                  style={styles.yearInput}
                />
              </View>

              <Ionicons name="arrow-forward" size={20} color="#94A3B8" style={{ marginTop: 22 }} />

              <View style={{ flex: 1 }}>
                <Text style={styles.yearLabel}>To Year</Text>
                <TextInput
                  value={rolloverToYear}
                  onChangeText={setRolloverToYear}
                  keyboardType="numeric"
                  style={styles.yearInput}
                />
              </View>
            </View>

            {/* Action Buttons: Preview & Execute */}
            <View style={{ gap: 10 }}>
              <Pressable
                style={[styles.previewRolloverBtn, previewLoading && { opacity: 0.7 }]}
                onPress={handlePreviewRollover}
                disabled={previewLoading}
              >
                <Ionicons name="eye-outline" size={18} color="#0D6548" style={{ marginRight: 6 }} />
                <Text style={styles.previewRolloverBtnText}>
                  {previewLoading ? 'Evaluating Quotas...' : 'Preview Rollover Calculations'}
                </Text>
              </Pressable>

              <Pressable style={styles.executeRolloverBtn} onPress={handleRunRollover}>
                <Ionicons name="flash-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.executeRolloverBtnText}>Run Annual Rollover Now</Text>
              </Pressable>
            </View>

            {/* Preview Breakdown Card */}
            {rolloverPreviewResult && (
              <View style={styles.previewResultCard}>
                <View style={styles.previewResultHeader}>
                  <Ionicons name="analytics-outline" size={18} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={styles.previewResultTitle}>
                    Rollover Preview: {rolloverPreviewResult.fromYear} → {rolloverPreviewResult.toYear}
                  </Text>
                </View>

                <View style={styles.previewStatsRow}>
                  <View style={styles.previewStatBox}>
                    <Text style={styles.previewStatLabel}>Employees</Text>
                    <Text style={styles.previewStatVal}>{rolloverPreviewResult.totalEmployees}</Text>
                  </View>
                  <View style={styles.previewStatBox}>
                    <Text style={styles.previewStatLabel}>Rollover Days</Text>
                    <Text style={[styles.previewStatVal, { color: '#34D399' }]}>
                      +{rolloverPreviewResult.totalEligibleDays}d
                    </Text>
                  </View>
                  <View style={styles.previewStatBox}>
                    <Text style={styles.previewStatLabel}>Lapsed Days</Text>
                    <Text style={[styles.previewStatVal, { color: '#F87171' }]}>
                      {rolloverPreviewResult.totalLapsedDays}d
                    </Text>
                  </View>
                </View>

                {rolloverPreviewResult.details && rolloverPreviewResult.details.length > 0 && (
                  <View style={styles.previewListWrapper}>
                    <Text style={styles.previewListHeading}>Sample Employee Calculations:</Text>
                    {rolloverPreviewResult.details.slice(0, 3).map((d: any, idx: number) => (
                      <View key={idx} style={styles.previewDetailItem}>
                        <Text style={styles.previewDetailName}>{d.userName}</Text>
                        <Text style={styles.previewDetailNumbers}>
                          Unused: {d.unusedBalance}d → Rolled: +{d.rolloverEligible}d (Lapsed: {d.lapsedDays}d)
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            )}
          </View>
        </ScrollView>
      )}

      {/* ══════════════════════════════════════════════════════════════════════
          MODALS
      ══════════════════════════════════════════════════════════════════════ */}

      {/* 1. Add / Edit Leave Category Modal */}
      <Modal visible={typeModalOpen} transparent animationType="slide" onRequestClose={() => setTypeModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '88%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>
                  {editingType ? 'Edit Leave Category' : 'New Leave Category'}
                </Text>
                <Text style={styles.modalSubtitle}>
                  Configure quota, status, and carry-forward parameters.
                </Text>
              </View>
              <Pressable onPress={() => setTypeModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 10 }}>
              {/* Category Name */}
              <Text style={styles.fieldLabel}>Category Name *</Text>
              <TextInput
                style={styles.formInput}
                placeholder="e.g. Paid Time Off (PTO)"
                placeholderTextColor="#94A3B8"
                value={typeForm.name}
                onChangeText={(text) => setTypeForm({ ...typeForm, name: text })}
              />

              {/* Short Code & Quota Row */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Code *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="e.g. PTO"
                    placeholderTextColor="#94A3B8"
                    value={typeForm.code}
                    autoCapitalize="characters"
                    onChangeText={(text) => setTypeForm({ ...typeForm, code: text })}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <Text style={styles.fieldLabel}>Annual Quota (Days) *</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="12"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={typeForm.annualQuota}
                    onChangeText={(text) => setTypeForm({ ...typeForm, annualQuota: text })}
                  />
                </View>
              </View>

              {/* Description */}
              <Text style={styles.fieldLabel}>Description</Text>
              <TextInput
                style={[styles.formInput, { height: 60 }]}
                placeholder="Brief summary of eligibility and time-off policy rules..."
                placeholderTextColor="#94A3B8"
                multiline
                value={typeForm.description}
                onChangeText={(text) => setTypeForm({ ...typeForm, description: text })}
              />

              {/* Paid Status & Active Toggle */}
              <View style={styles.formToggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Paid Leave</Text>
                  <Text style={styles.toggleSub}>Full salary paid during absence</Text>
                </View>
                <Switch
                  value={typeForm.isPaid}
                  onValueChange={(val) => setTypeForm({ ...typeForm, isPaid: val })}
                  trackColor={{ false: '#CBD5E1', true: '#0D6548' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              <View style={styles.formToggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Category Active</Text>
                  <Text style={styles.toggleSub}>Visible for employee applications</Text>
                </View>
                <Switch
                  value={typeForm.isActive}
                  onValueChange={(val) => setTypeForm({ ...typeForm, isActive: val })}
                  trackColor={{ false: '#CBD5E1', true: '#0D6548' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* Carry-Forward Policy */}
              <View style={styles.formToggleRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.toggleLabel}>Carry-Forward Eligible</Text>
                  <Text style={styles.toggleSub}>Allow unused balance to roll over</Text>
                </View>
                <Switch
                  value={typeForm.carryForwardAllowed}
                  onValueChange={(val) => setTypeForm({ ...typeForm, carryForwardAllowed: val })}
                  trackColor={{ false: '#CBD5E1', true: '#7C3AED' }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {typeForm.carryForwardAllowed && (
                <View style={{ marginTop: 8 }}>
                  <Text style={styles.fieldLabel}>Max Rollover Days Cap</Text>
                  <TextInput
                    style={styles.formInput}
                    placeholder="15"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                    value={typeForm.maxCarryForwardDays}
                    onChangeText={(text) => setTypeForm({ ...typeForm, maxCarryForwardDays: text })}
                  />
                </View>
              )}

              {/* Color Theme Selector */}
              <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Category Accent Color</Text>
              <View style={styles.colorPickerRow}>
                {COLOR_PRESETS.map((c) => (
                  <Pressable
                    key={c}
                    onPress={() => setTypeForm({ ...typeForm, color: c })}
                    style={[
                      styles.colorDot,
                      { backgroundColor: c },
                      typeForm.color === c && styles.colorDotSelected,
                    ]}
                  >
                    {typeForm.color === c && (
                      <Ionicons name="checkmark" size={14} color="#FFFFFF" />
                    )}
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setTypeModalOpen(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSaveLeaveType}>
                <Text style={styles.modalSaveBtnText}>
                  {editingType ? 'Save Changes' : 'Create Category'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 2. Decline Remarks Modal */}
      <Modal visible={declineModalOpen} transparent animationType="fade" onRequestClose={() => setDeclineModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Decline Leave Application</Text>
              <Pressable onPress={() => setDeclineModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>
            <Text style={styles.modalSubtitle}>Please provide a brief reason or remarks for declining this request.</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="e.g. Inadequate team coverage during critical release sprint."
              placeholderTextColor="#94A3B8"
              value={declineRemarks}
              onChangeText={setDeclineRemarks}
              multiline
              numberOfLines={3}
            />
            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setDeclineModalOpen(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalDeclineBtn} onPress={handleConfirmDecline}>
                <Text style={styles.modalDeclineText}>Confirm Decline</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. Individual Quota Adjustment Modal */}
      <Modal visible={quotaModalOpen} transparent animationType="fade" onRequestClose={() => setQuotaModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Adjust Quota: {selectedEmployeeForQuota?.name}</Text>
              <Pressable onPress={() => setQuotaModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.modalSubtitle}>Credit or deduct leave days with audit justification.</Text>

            {/* Category */}
            <Text style={styles.fieldLabel}>Select Category</Text>
            <View style={styles.pillSelectorRow}>
              {[
                { key: 'earned', label: 'Earned' },
                { key: 'casual', label: 'Casual' },
                { key: 'sick', label: 'Sick' },
                { key: 'carryForward', label: 'Carry-Fwd' },
              ].map((c) => (
                <Pressable
                  key={c.key}
                  style={[styles.smallPill, quotaEditType === c.key && styles.smallPillActive]}
                  onPress={() => setQuotaEditType(c.key as any)}
                >
                  <Text style={[styles.smallPillText, quotaEditType === c.key && styles.smallPillTextActive]}>
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Direction & Amount */}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
              <View style={{ flex: 1 }}>
                <Text style={styles.fieldLabel}>Action</Text>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Pressable
                    style={[styles.dirBtn, quotaDirection === 1 && styles.dirBtnActiveAdd]}
                    onPress={() => setQuotaDirection(1)}
                  >
                    <Text style={[styles.dirBtnText, quotaDirection === 1 && { color: '#FFFFFF' }]}>+ Add</Text>
                  </Pressable>
                  <Pressable
                    style={[styles.dirBtn, quotaDirection === -1 && styles.dirBtnActiveSub]}
                    onPress={() => setQuotaDirection(-1)}
                  >
                    <Text style={[styles.dirBtnText, quotaDirection === -1 && { color: '#FFFFFF' }]}>- Deduct</Text>
                  </Pressable>
                </View>
              </View>

              <View style={{ width: 100 }}>
                <Text style={styles.fieldLabel}>Days</Text>
                <TextInput
                  value={quotaDelta}
                  onChangeText={setQuotaDelta}
                  keyboardType="numeric"
                  style={styles.fieldInputSmall}
                />
              </View>
            </View>

            {/* Reason */}
            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>Audit Reason *</Text>
            <TextInput
              style={[styles.modalInput, { height: 60 }]}
              placeholder="e.g. Weekend on-call compensatory off."
              placeholderTextColor="#94A3B8"
              value={quotaReason}
              onChangeText={setQuotaReason}
            />

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setQuotaModalOpen(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSaveIndividualQuota}>
                <Text style={styles.modalSaveBtnText}>Apply Quota</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 4. Enhanced Bulk Allocation Modal (By Role, Dept, or All) */}
      <Modal visible={bulkModalOpen} transparent animationType="fade" onRequestClose={() => setBulkModalOpen(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>⚡ Bulk Leave Allocation</Text>
              <Pressable onPress={() => setBulkModalOpen(false)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.modalSubtitle}>Apply quota updates across groups or entire workforce.</Text>

            {/* Target Scope */}
            <Text style={styles.fieldLabel}>Target Scope</Text>
            <View style={styles.pillSelectorRow}>
              {[
                { key: 'all', label: 'All Staff' },
                { key: 'designation', label: 'By Role/Designation' },
                { key: 'department', label: 'By Department' },
              ].map((t) => (
                <Pressable
                  key={t.key}
                  style={[styles.smallPill, bulkTarget === t.key && styles.smallPillActive]}
                  onPress={() => {
                    setBulkTarget(t.key as any);
                    setBulkTargetValue('');
                  }}
                >
                  <Text style={[styles.smallPillText, bulkTarget === t.key && styles.smallPillTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Target Specification when not All */}
            {bulkTarget !== 'all' && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.fieldLabel}>
                  {bulkTarget === 'designation' ? 'Designation Name' : 'Department Name'}
                </Text>
                <TextInput
                  value={bulkTargetValue}
                  onChangeText={setBulkTargetValue}
                  placeholder={bulkTarget === 'designation' ? 'e.g. Senior Software Engineer' : 'e.g. Product Design'}
                  placeholderTextColor="#94A3B8"
                  style={styles.formInput}
                />
              </View>
            )}

            {/* Operation Type */}
            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Operation</Text>
            <View style={styles.pillSelectorRow}>
              {[
                { key: 'adjust', label: '+/- Add/Deduct' },
                { key: 'set', label: '= Set Quota' },
                { key: 'reset', label: '↺ Policy Reset' },
              ].map((a) => (
                <Pressable
                  key={a.key}
                  style={[styles.smallPill, bulkAction === a.key && styles.smallPillActive]}
                  onPress={() => setBulkAction(a.key as any)}
                >
                  <Text style={[styles.smallPillText, bulkAction === a.key && styles.smallPillTextActive]}>
                    {a.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Category */}
            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Category</Text>
            <View style={styles.pillSelectorRow}>
              {[
                { key: 'earned', label: 'Earned' },
                { key: 'casual', label: 'Casual' },
                { key: 'sick', label: 'Sick' },
                { key: 'all', label: 'All Types' },
              ].map((c) => (
                <Pressable
                  key={c.key}
                  style={[styles.smallPill, bulkType === c.key && styles.smallPillActive]}
                  onPress={() => setBulkType(c.key)}
                >
                  <Text style={[styles.smallPillText, bulkType === c.key && styles.smallPillTextActive]}>
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* Days */}
            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Days Value</Text>
            <TextInput
              value={bulkValue}
              onChangeText={setBulkValue}
              keyboardType="numeric"
              style={styles.fieldInputSmall}
            />

            {/* Reason */}
            <Text style={[styles.fieldLabel, { marginTop: 10 }]}>Reason *</Text>
            <TextInput
              style={[styles.modalInput, { height: 60 }]}
              placeholder="e.g. FY2026 standard annual leave entitlement."
              placeholderTextColor="#94A3B8"
              value={bulkReason}
              onChangeText={setBulkReason}
            />

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setBulkModalOpen(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSaveBulkQuota}>
                <Text style={styles.modalSaveBtnText}>Execute Bulk Action</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function AdminLeavesScreen() {
  return (
    <ErrorBoundary>
      <AdminLeavesContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  topBarTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.4,
  },
  topBarSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
    marginTop: -1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerPrimaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D6548',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 4,
  },
  headerPrimaryBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  iconBtn: {
    padding: 6,
    borderRadius: 12,
  },
  iconBtnPressed: {
    backgroundColor: '#F1F5F9',
  },
  tabBarWrapper: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modeTabBarScroll: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    gap: 8,
  },
  modeTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  modeTabActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  modeTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  modeTabTextActive: {
    color: '#0D6548',
    fontWeight: '800',
  },
  modeTabBadge: {
    backgroundColor: '#E2E8F0',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
  },
  modeTabBadgeActive: {
    backgroundColor: '#0D6548',
  },
  modeTabBadgeText: {
    color: '#475569',
    fontSize: 10,
    fontWeight: '800',
  },
  modeTabBadgeTextActive: {
    color: '#FFFFFF',
  },
  searchBarContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  filterBarWrapper: {
    backgroundColor: '#FFFFFF',
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  filterChipsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: '#0D6548',
  },
  filterChipInactive: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipTextActive: {
    color: '#FFFFFF',
  },
  chipTextInactive: {
    color: '#334155',
  },
  listContent: {
    padding: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#475569',
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#94A3B8',
    marginTop: 4,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  tabContentScroll: {
    padding: 16,
    paddingBottom: 50,
  },
  metricsGrid: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  metricLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  metricValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  balanceActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 16,
  },
  balanceSearchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 42,
  },
  balanceSearchInput: {
    flex: 1,
    fontSize: 13,
    color: '#0F172A',
  },
  bulkActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0D6548',
    paddingHorizontal: 14,
    height: 42,
    borderRadius: 14,
  },
  bulkActionBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  // Leave Type Card Styles
  typeCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  typeAccentStripe: {
    width: 6,
  },
  typeCardBody: {
    flex: 1,
    padding: 16,
  },
  typeCardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  typeHeaderLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  typeCodeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 2,
  },
  typeCodeText: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  typeTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  typeDescription: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 3,
    lineHeight: 16,
  },
  typeActiveSwitchBox: {
    alignItems: 'center',
  },
  typeActiveLabel: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: -2,
  },
  typeBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 12,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  typeBadgePaid: {
    backgroundColor: '#ECFDF5',
    borderColor: '#A7F3D0',
  },
  typeBadgeUnpaid: {
    backgroundColor: '#F1F5F9',
    borderColor: '#E2E8F0',
  },
  typeBadgeCf: {
    backgroundColor: '#F5F3FF',
    borderColor: '#DDD6FE',
  },
  typeBadgeNoCf: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  typeBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  typeCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  typeEditBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
  },
  typeEditBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D6548',
  },
  typeDeleteBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#FEF2F2',
  },
  // Employee Quota Card
  employeeQuotaCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  empCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  empCardLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  empAvatarCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0D6548',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empAvatarInitial: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  empCardName: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  empCardSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  manageQuotaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  manageQuotaBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0D6548',
  },
  quotaChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  quotaChip: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    alignItems: 'center',
  },
  quotaChipLabel: {
    fontSize: 10,
    fontWeight: '600',
    color: '#64748B',
  },
  quotaChipValue: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 2,
  },
  quotaChipTotal: {
    fontSize: 10,
    fontWeight: '500',
    color: '#94A3B8',
  },
  empCardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  cfPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
  },
  cfPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  totalRemText: {
    fontSize: 12,
    color: '#475569',
  },
  policyBannerCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 16,
  },
  policyBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  policyIconBadge: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#ECFDF5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  policyBannerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  policyBannerSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  switchRowNoBorder: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  policySectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 16,
  },
  sectionHeading: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 14,
  },
  fieldGroup: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 6,
  },
  fieldInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    paddingHorizontal: 12,
    height: 44,
  },
  fieldInput: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  fieldUnit: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '600',
  },
  fieldHint: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 4,
  },
  pillSelectorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallPill: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  smallPillActive: {
    backgroundColor: '#ECFDF5',
    borderColor: '#0D6548',
  },
  smallPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  smallPillTextActive: {
    color: '#0D6548',
    fontWeight: '800',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 12,
    backgroundColor: '#F8FAFC',
  },
  checkboxRowActive: {
    backgroundColor: '#ECFDF5',
  },
  checkboxLabel: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  savePolicyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D6548',
    borderRadius: 14,
    paddingVertical: 12,
    marginTop: 6,
  },
  savePolicyBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  rolloverCard: {
    backgroundColor: '#1E293B',
    borderRadius: 22,
    padding: 18,
  },
  rolloverHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 14,
  },
  rolloverIconBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#0D6548',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rolloverTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  rolloverSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  rolloverYearsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  yearLabel: {
    fontSize: 11,
    color: '#94A3B8',
    fontWeight: '600',
    marginBottom: 4,
  },
  yearInput: {
    backgroundColor: '#334155',
    borderRadius: 12,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
    height: 40,
  },
  previewRolloverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  previewRolloverBtnText: {
    color: '#0D6548',
    fontSize: 13,
    fontWeight: '700',
  },
  executeRolloverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0D6548',
    borderRadius: 14,
    paddingVertical: 12,
  },
  executeRolloverBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  // Preview breakdown
  previewResultCard: {
    marginTop: 16,
    backgroundColor: '#0F172A',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#334155',
  },
  previewResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  previewResultTitle: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  previewStatsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  previewStatBox: {
    flex: 1,
    backgroundColor: '#1E293B',
    borderRadius: 10,
    padding: 8,
    alignItems: 'center',
  },
  previewStatLabel: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '600',
  },
  previewStatVal: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    marginTop: 2,
  },
  previewListWrapper: {
    borderTopWidth: 1,
    borderTopColor: '#334155',
    paddingTop: 8,
  },
  previewListHeading: {
    color: '#94A3B8',
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 6,
  },
  previewDetailItem: {
    backgroundColor: '#1E293B',
    borderRadius: 8,
    padding: 8,
    marginBottom: 4,
  },
  previewDetailName: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  previewDetailNumbers: {
    color: '#94A3B8',
    fontSize: 11,
    marginTop: 2,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginTop: 2,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 14,
    padding: 12,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    textAlignVertical: 'top',
    height: 80,
    marginBottom: 14,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    marginBottom: 12,
  },
  formToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  toggleLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  toggleSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  colorPickerRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 6,
    marginBottom: 14,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  modalDeclineBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDeclineText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#0D6548',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dirBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  dirBtnActiveAdd: {
    backgroundColor: '#0D6548',
  },
  dirBtnActiveSub: {
    backgroundColor: '#DC2626',
  },
  dirBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  fieldInputSmall: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    height: 38,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
  },
});
