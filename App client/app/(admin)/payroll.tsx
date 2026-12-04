import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { payrollService } from '@/src/services/payroll.service';
import { PaySlip, User } from '@/src/types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const STATUS_CONFIG = {
  draft: { color: '#F59E0B', bg: '#FEF3C7', label: 'Draft' },
  published: { color: '#3B82F6', bg: '#DBEAFE', label: 'Published' },
  paid: { color: '#22C55E', bg: '#DCFCE7', label: 'Paid' },
};

function fmt(n: number) {
  return '₹' + Math.round(n || 0).toLocaleString('en-IN');
}

function PayrollCard({
  item,
  busyId,
  onAction,
}: {
  item: PaySlip;
  busyId: string | null;
  onAction: (item: PaySlip) => void;
}) {
  const cfg = STATUS_CONFIG[item.status as keyof typeof STATUS_CONFIG] || STATUS_CONFIG.draft;
  const emp = typeof item.userId === 'object' && item.userId !== null ? (item.userId as Partial<User>) : null;
  const fullName = emp ? `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Employee' : 'Employee';
  const designationRaw = emp?.designation as any;
  const roleLabel =
    typeof designationRaw === 'object' && designationRaw !== null
      ? designationRaw.title || designationRaw.name || 'Staff Member'
      : designationRaw || 'Staff Member';
  const employeeCode = emp?.employeeId || 'EMP';
  const presentDays = item.attendance?.presentDays ?? 0;
  const workingDays = item.attendance?.workingDays ?? 0;
  const isBusy = busyId === item._id;

  return (
    <View style={styles.pCard}>
      <View style={styles.pCardTop}>
        <View style={{ flex: 1, paddingRight: 10 }}>
          <Text style={styles.pName}>{fullName}</Text>
          <Text style={styles.pRole}>{roleLabel}</Text>
          <Text style={styles.pId}>{employeeCode}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: cfg.bg }]}>
          <Text style={[styles.statusText, { color: cfg.color }]}>{cfg.label}</Text>
        </View>
      </View>

      <View style={styles.pCardAmounts}>
        <View style={styles.amtCol}>
          <Text style={styles.amtLabel}>Gross</Text>
          <Text style={styles.amtVal}>{fmt(item.grossSalary)}</Text>
        </View>
        <View style={[styles.amtCol, styles.amtBorder]}>
          <Text style={styles.amtLabel}>Deductions</Text>
          <Text style={[styles.amtVal, { color: '#EF4444' }]}>-{fmt(item.totalDeductions)}</Text>
        </View>
        <View style={[styles.amtCol, styles.amtBorder]}>
          <Text style={styles.amtLabel}>Net Pay</Text>
          <Text style={[styles.amtVal, { color: '#22C55E' }]}>{fmt(item.netPay)}</Text>
        </View>
      </View>

      <View style={styles.pCardFooter}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="calendar-outline" size={13} color="#94A3B8" />
          <Text style={styles.pFootText}>
            {presentDays}/{workingDays} days
          </Text>
        </View>
        {item.status === 'draft' && (
          <Pressable
            style={[styles.publishBtn, isBusy && { opacity: 0.6 }]}
            disabled={isBusy}
            onPress={() => onAction(item)}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.publishBtnText}>Publish</Text>
            )}
          </Pressable>
        )}
        {item.status === 'published' && (
          <Pressable
            style={[styles.publishBtn, { backgroundColor: '#22C55E' }, isBusy && { opacity: 0.6 }]}
            disabled={isBusy}
            onPress={() => onAction(item)}
          >
            {isBusy ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Text style={styles.publishBtnText}>Mark Paid</Text>
            )}
          </Pressable>
        )}
        {item.status === 'paid' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="checkmark-circle" size={14} color="#22C55E" />
            <Text style={{ fontSize: 12, color: '#22C55E', fontWeight: '600' }}>Disbursed</Text>
          </View>
        )}
      </View>
    </View>
  );
}

export default function AdminPayrollScreen() {
  const { user } = useAuth();
  const insets = useSafeAreaInsets();
  const now = new Date();
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth());
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [payroll, setPayroll] = useState<PaySlip[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const companyName =
    typeof user?.companyId === 'object' && user?.companyId !== null && 'name' in user.companyId
      ? user.companyId.name
      : 'Organization Payroll';

  const fetchPayroll = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setErrorMsg(null);
      const res: any = await payrollService.getAllPayroll({
        month: selectedMonth + 1,
        year: selectedYear,
      });
      const list = res?.data?.data;
      setPayroll(Array.isArray(list) ? list : []);
    } catch (err: any) {
      setPayroll([]);
      setErrorMsg(err?.response?.data?.message || 'Unable to load payroll records.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [selectedMonth, selectedYear]);

  useEffect(() => {
    fetchPayroll(false);
  }, [fetchPayroll]);

  const totalGross = payroll.reduce((s, p) => s + (p.grossSalary || 0), 0);
  const totalNet = payroll.reduce((s, p) => s + (p.netPay || 0), 0);
  const publishedCount = payroll.filter((p) => p.status !== 'draft').length;

  const handleAction = (item: PaySlip) => {
    const isDraft = item.status === 'draft';
    const label = isDraft ? 'publish' : 'mark as paid';
    Alert.alert('Confirm', `Are you sure you want to ${label} this payslip?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Confirm',
        onPress: async () => {
          try {
            setBusyId(item._id);
            if (isDraft) {
              await payrollService.publish(item._id);
            } else {
              await payrollService.markPaid(item._id);
            }
            await fetchPayroll(true);
          } catch (err: any) {
            Alert.alert('Error', err?.response?.data?.message || `Failed to ${label} payslip.`);
          } finally {
            setBusyId(null);
          }
        },
      },
    ]);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      <LinearGradient colors={['#1D4ED8', '#2563EB']} style={styles.header}>
        <View style={styles.headerTop}>
          <View>
            <Text style={styles.headerTitle}>Payroll Management</Text>
            <Text style={styles.headerSub}>
              {MONTHS[selectedMonth]} {selectedYear} · {companyName}
            </Text>
          </View>
          <View style={styles.yearControl}>
            <Pressable
              style={styles.yearBtn}
              onPress={() => setSelectedYear((y) => y - 1)}
              hitSlop={8}
            >
              <Ionicons name="chevron-back" size={16} color="#FFFFFF" />
            </Pressable>
            <Text style={styles.yearText}>{selectedYear}</Text>
            <Pressable
              style={styles.yearBtn}
              onPress={() => setSelectedYear((y) => y + 1)}
              hitSlop={8}
            >
              <Ionicons name="chevron-forward" size={16} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Month Selector */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 14 }} contentContainerStyle={{ gap: 8 }}>
          {MONTHS.map((m, i) => (
            <Pressable key={i} style={[styles.monthChip, i === selectedMonth && styles.monthChipActive]} onPress={() => setSelectedMonth(i)}>
              <Text style={[styles.monthChipText, i === selectedMonth && styles.monthChipTextActive]}>{m}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </LinearGradient>

      {/* Summary Bar */}
      <View style={styles.summaryBar}>
        <View style={styles.summaryItem}>
          <Text style={styles.summaryVal}>{payroll.length}</Text>
          <Text style={styles.summaryLabel}>Employees</Text>
        </View>
        <View style={[styles.summaryItem, styles.summaryBorder]}>
          <Text style={styles.summaryVal}>{fmt(totalGross)}</Text>
          <Text style={styles.summaryLabel}>Total Gross</Text>
        </View>
        <View style={[styles.summaryItem, styles.summaryBorder]}>
          <Text style={[styles.summaryVal, { color: '#22C55E' }]}>{fmt(totalNet)}</Text>
          <Text style={styles.summaryLabel}>Total Net</Text>
        </View>
        <View style={[styles.summaryItem, styles.summaryBorder]}>
          <Text style={styles.summaryVal}>
            {publishedCount}/{payroll.length}
          </Text>
          <Text style={styles.summaryLabel}>Published</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => fetchPayroll(true)} tintColor="#2563EB" />
        }
      >
        {loading ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="large" color="#2563EB" />
            <Text style={styles.emptySub}>Loading payroll records...</Text>
          </View>
        ) : errorMsg ? (
          <View style={styles.emptyCard}>
            <Ionicons name="alert-circle-outline" size={34} color="#EF4444" />
            <Text style={styles.emptyTitle}>Failed to load payroll</Text>
            <Text style={styles.emptySub}>{errorMsg}</Text>
            <Pressable style={styles.retryBtn} onPress={() => fetchPayroll(false)}>
              <Text style={styles.retryBtnText}>Retry</Text>
            </Pressable>
          </View>
        ) : payroll.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="wallet-outline" size={36} color="#94A3B8" />
            <Text style={styles.emptyTitle}>No payslips for {MONTHS[selectedMonth]} {selectedYear}</Text>
            <Text style={styles.emptySub}>Generate payroll from the web console or pull down to refresh.</Text>
          </View>
        ) : (
          payroll.map((item) => (
            <PayrollCard key={item._id} item={item} busyId={busyId} onAction={handleAction} />
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '500', marginTop: 3 },
  yearControl: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  yearBtn: { padding: 2 },
  yearText: { fontSize: 13, fontWeight: '700', color: '#FFFFFF' },
  monthChip: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: 20, backgroundColor: 'rgba(255,255,255,0.2)' },
  monthChipActive: { backgroundColor: '#FFFFFF' },
  monthChipText: { fontSize: 12, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  monthChipTextActive: { color: '#2563EB', fontWeight: '700' },
  summaryBar: { flexDirection: 'row', backgroundColor: '#FFFFFF', borderBottomWidth: 1, borderBottomColor: '#F1F5F9' },
  summaryItem: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  summaryBorder: { borderLeftWidth: 1, borderLeftColor: '#F1F5F9' },
  summaryVal: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  summaryLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '500', marginTop: 2 },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
  pCard: { backgroundColor: '#FFFFFF', borderRadius: 16, overflow: 'hidden', shadowColor: '#0F172A', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.06, shadowRadius: 8, elevation: 3 },
  pCardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', padding: 16 },
  pName: { fontSize: 15, fontWeight: '700', color: '#0F172A' },
  pRole: { fontSize: 12, color: '#64748B', marginTop: 2 },
  pId: { fontSize: 11, color: '#94A3B8', marginTop: 1, fontWeight: '500' },
  statusBadge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 4 },
  statusText: { fontSize: 11, fontWeight: '700' },
  pCardAmounts: { flexDirection: 'row', borderTopWidth: 1, borderBottomWidth: 1, borderColor: '#F1F5F9' },
  amtCol: { flex: 1, alignItems: 'center', paddingVertical: 12 },
  amtBorder: { borderLeftWidth: 1, borderLeftColor: '#F1F5F9' },
  amtLabel: { fontSize: 10, color: '#94A3B8', fontWeight: '500', marginBottom: 3 },
  amtVal: { fontSize: 14, fontWeight: '800', color: '#0F172A' },
  pCardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  pFootText: { fontSize: 12, color: '#94A3B8', fontWeight: '500' },
  publishBtn: { backgroundColor: '#2563EB', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 6, minWidth: 74, alignItems: 'center' },
  publishBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  emptyTitle: { fontSize: 15, fontWeight: '700', color: '#0F172A', textAlign: 'center' },
  emptySub: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  retryBtn: {
    marginTop: 8,
    backgroundColor: '#2563EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  retryBtnText: { fontSize: 12, fontWeight: '700', color: '#FFFFFF' },
});
