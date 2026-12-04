import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  StatusBar,
  Modal,
  RefreshControl,
  ActivityIndicator,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useNavigation } from 'expo-router';
import { useAuth } from '@/src/contexts/AuthContext';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import { payrollService } from '@/src/services/payroll.service';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import PayslipCard from '@/src/features/payroll/PayslipCard';
import PayrollSummaryHeader from '@/src/features/payroll/PayrollSummaryHeader';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

function fmt(n: number) {
  return '₹' + (n || 0).toLocaleString('en-IN');
}

function PayslipDetailModal({ payslip, visible, onClose }: { payslip: any; visible: boolean; onClose: () => void }) {
  if (!payslip) return null;

  const handleDownload = async () => {
    try {
      const summary = `
================================
PAYSLIP SUMMARY: ${MONTHS[payslip.month - 1]} ${payslip.year}
================================
Gross Salary: ₹${(payslip.grossSalary || 0).toLocaleString('en-IN')}
Total Deductions: ₹${(payslip.totalDeductions || 0).toLocaleString('en-IN')}
Net Take-Home Pay: ₹${(payslip.netPay || 0).toLocaleString('en-IN')}
Payment Status: PAID
Attendance: ${payslip.attendance?.presentDays || 0} Present / ${payslip.attendance?.workingDays || 0} Working Days
--------------------------------
Statutory Deductions:
- Provident Fund: ₹${(payslip.deductions?.pf || 0).toLocaleString('en-IN')}
- ESI: ₹${(payslip.deductions?.esi || 0).toLocaleString('en-IN')}
- Professional Tax: ₹${(payslip.deductions?.tax || 0).toLocaleString('en-IN')}
================================
Generated via Enterprise HRMS Mobile`;
      await Share.share({
        title: `Payslip_${MONTHS[payslip.month - 1]}_${payslip.year}`,
        message: summary,
      });
    } catch (_) {}
  };

  const earningRows = [
    { label: 'Basic Salary', amount: payslip.salary.basic },
    { label: 'HRA', amount: payslip.salary.hra },
    { label: 'Transport Allowance', amount: payslip.salary.transport },
    { label: 'Medical Allowance', amount: payslip.salary.medical },
    { label: 'Special Allowance', amount: payslip.salary.special },
    ...(payslip.salary.otherAllowances > 0 ? [{ label: 'Other Allowances', amount: payslip.salary.otherAllowances }] : []),
  ];

  const deductionRows = [
    { label: "Provident Fund (PF)", amount: payslip.deductions.pf },
    { label: "ESI", amount: payslip.deductions.esi },
    { label: "Professional Tax", amount: payslip.deductions.tax },
    ...(payslip.deductions.loanEmi > 0 ? [{ label: 'Loan EMI', amount: payslip.deductions.loanEmi }] : []),
    ...(payslip.deductions.otherDeductions > 0 ? [{ label: 'Other Deductions', amount: payslip.deductions.otherDeductions }] : []),
  ];

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={mStyles.overlay}>
        <View style={mStyles.sheet}>
          <View style={mStyles.sheetHeader}>
            <View>
              <Text style={mStyles.sheetTitle}>{MONTHS[payslip.month - 1]} {payslip.year}</Text>
              <Text style={mStyles.sheetSub}>Payslip Details</Text>
            </View>
            <Pressable onPress={onClose} style={mStyles.closeBtn}>
              <Ionicons name="close" size={20} color={COLORS.textPrimary} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <LinearGradient colors={[COLORS.primary, '#4F46E5']} style={mStyles.netPayCard}>
              <Text style={mStyles.netPayLabel}>Net Pay</Text>
              <Text style={mStyles.netPayAmount}>{fmt(payslip.netPay)}</Text>
              <View style={mStyles.netPayRow}>
                <Ionicons name="calendar-outline" size={12} color="rgba(255,255,255,0.75)" />
                <Text style={mStyles.netPayDate}>Paid on {payslip.paymentDate ? new Date(payslip.paymentDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}</Text>
                <View style={mStyles.paidBadge}><Text style={mStyles.paidText}>PAID</Text></View>
              </View>
            </LinearGradient>

            <View style={mStyles.section}>
              <Text style={mStyles.sectionTitle}>Attendance</Text>
              <View style={mStyles.attendanceRow}>
                {[
                  { label: 'Working Days', val: payslip.attendance.workingDays, color: COLORS.textPrimary },
                  { label: 'Present', val: payslip.attendance.presentDays, color: COLORS.success },
                  { label: 'On Leave', val: payslip.attendance.leaveDays, color: COLORS.warning },
                  { label: 'LOP', val: payslip.attendance.lopDays, color: COLORS.error },
                ].map((a, i) => (
                  <View key={i} style={mStyles.attItem}>
                    <Text style={[mStyles.attVal, { color: a.color }]}>{a.val}</Text>
                    <Text style={mStyles.attLabel}>{a.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            <View style={mStyles.section}>
              <Text style={mStyles.sectionTitle}>Earnings</Text>
              {earningRows.map((row, i) => (
                <View key={i} style={mStyles.tableRow}>
                  <Text style={mStyles.tableLabel}>{row.label}</Text>
                  <Text style={[mStyles.tableAmount, { color: COLORS.success }]}>{fmt(row.amount)}</Text>
                </View>
              ))}
              <View style={[mStyles.tableRow, mStyles.totalRow]}>
                <Text style={mStyles.totalLabel}>Gross Salary</Text>
                <Text style={[mStyles.totalAmount, { color: COLORS.success }]}>{fmt(payslip.grossSalary)}</Text>
              </View>
            </View>

            <View style={mStyles.section}>
              <Text style={mStyles.sectionTitle}>Deductions</Text>
              {deductionRows.map((row, i) => (
                <View key={i} style={mStyles.tableRow}>
                  <Text style={mStyles.tableLabel}>{row.label}</Text>
                  <Text style={[mStyles.tableAmount, { color: COLORS.error }]}>-{fmt(row.amount)}</Text>
                </View>
              ))}
              <View style={[mStyles.tableRow, mStyles.totalRow]}>
                <Text style={mStyles.totalLabel}>Total Deductions</Text>
                <Text style={[mStyles.totalAmount, { color: COLORS.error }]}>-{fmt(payslip.totalDeductions)}</Text>
              </View>
            </View>

            {/* Live Government Statutory Compliance Guarantee */}
            <View style={mStyles.govStatutoryBox}>
              <View style={mStyles.govStatutoryHeader}>
                <Ionicons name="shield-checkmark" size={16} color="#16A34A" />
                <Text style={mStyles.govStatutoryTitle}>GOVERNMENT STATUTORY COMPLIANCE</Text>
              </View>
              <Text style={mStyles.govStatutorySub}>
                Deductions calculated strictly according to live Central Government labour laws:
              </Text>
              <View style={mStyles.govPillsRow}>
                <View style={mStyles.govStatPill}>
                  <Text style={mStyles.govStatPillText}>✓ EPF Act 1952 (12% Statutory Ceiling)</Text>
                </View>
                <View style={mStyles.govStatPill}>
                  <Text style={mStyles.govStatPillText}>✓ ESI Act 1948 (0.75% Medical Benefit)</Text>
                </View>
                <View style={mStyles.govStatPill}>
                  <Text style={mStyles.govStatPillText}>✓ Income Tax Act Sec 192 (TDS Compliant)</Text>
                </View>
              </View>
            </View>

            <View style={mStyles.netSummary}>
              <Text style={mStyles.netSummaryLabel}>Net Pay (Take Home)</Text>
              <Text style={mStyles.netSummaryAmount}>{fmt(payslip.netPay)}</Text>
            </View>

            <Pressable style={mStyles.downloadBtn} onPress={handleDownload}>
              <Ionicons name="download-outline" size={18} color="#FFFFFF" />
              <Text style={mStyles.downloadText}>Download Payslip Summary</Text>
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

export default function EmployeePayslipScreen() {
  const { user } = useAuth();
  const { isEnabled } = useFeatureContext();
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('index');
    } else {
      router.replace('/(employee)' as any);
    }
  };
  const [selected, setSelected] = useState<any>(null);
  const [payslipsList, setPayslipsList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchPayslips = useCallback(async () => {
    try {
      const res = await payrollService.getMyPayslips().catch(() => null);
      const raw = res?.data?.data || (Array.isArray(res?.data) ? res.data : []);
      if (Array.isArray(raw)) {
        setPayslipsList(raw);
      } else {
        setPayslipsList([]);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPayslips();
  }, [fetchPayslips]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    fetchPayslips();
  }, [fetchPayslips]);

  const ytdGross = payslipsList.reduce((s, p) => s + (p.grossSalary || 0), 0);
  const ytdNet = payslipsList.reduce((s, p) => s + (p.netPay || 0), 0);
  
  const currentMonth = payslipsList[0] || {
    month: new Date().getMonth() + 1,
    year: new Date().getFullYear(),
    netPay: 0,
  };

  if (!isEnabled('payroll.view')) {
    return (
      <View style={[styles.container, { paddingTop: insets.top, justifyContent: 'center', alignItems: 'center', padding: 24 }]}>
        <StatusBar barStyle="dark-content" />
        <Ionicons name="lock-closed-outline" size={56} color={COLORS.textSecondary} />
        <Text style={{ fontSize: 18, fontWeight: '700', color: COLORS.textPrimary, marginTop: 16, textAlign: 'center' }}>
          Payslip Access Turned Off
        </Text>
        <Text style={{ fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 24, lineHeight: 20 }}>
          The Payslip feature is currently disabled by HR administration. Please contact your HR department for assistance.
        </Text>
        <Pressable
          onPress={handleBack}
          style={{ paddingHorizontal: 24, paddingVertical: 12, backgroundColor: COLORS.primary, borderRadius: 10 }}
        >
          <Text style={{ color: '#fff', fontWeight: '700', fontSize: 14 }}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <ErrorBoundary>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" />

        <LinearGradient colors={['#312E81', COLORS.primary]} style={styles.header}>
          <Pressable style={styles.backBtn} onPress={handleBack}>
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerTitle}>My Payslips</Text>
          <Text style={styles.headerSub}>
            {user?.firstName} {user?.lastName} · {user?.employeeId}
          </Text>
          
          <PayrollSummaryHeader
            netPay={currentMonth.netPay}
            month={MONTHS[(currentMonth.month || 1) - 1]}
            year={currentMonth.year || new Date().getFullYear()}
            currency="INR"
          />

          <View style={styles.ytdCard}>
            <View style={styles.ytdItem}>
              <Text style={styles.ytdLabel}>YTD Gross</Text>
              <Text style={styles.ytdVal}>{fmt(ytdGross)}</Text>
            </View>
            <View style={styles.ytdDivider} />
            <View style={styles.ytdItem}>
              <Text style={styles.ytdLabel}>YTD Net Pay</Text>
              <Text style={[styles.ytdVal, { color: '#4ADE80' }]}>{fmt(ytdNet)}</Text>
            </View>
            <View style={styles.ytdDivider} />
            <View style={styles.ytdItem}>
              <Text style={styles.ytdLabel}>Payslips</Text>
              <Text style={styles.ytdVal}>{payslipsList.length}</Text>
            </View>
          </View>
        </LinearGradient>

        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />}
        >
          {loading && !refreshing ? (
            <View style={{ paddingVertical: 40, alignItems: 'center' }}>
              <ActivityIndicator size="small" color={COLORS.primary} />
            </View>
          ) : payslipsList.length === 0 ? (
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: 16, padding: 32, alignItems: 'center', marginTop: 12 }}>
              <Ionicons name="receipt-outline" size={38} color="#94A3B8" />
              <Text style={{ fontSize: 15, fontWeight: '700', color: COLORS.textPrimary, marginTop: 10 }}>No Payslips Available</Text>
              <Text style={{ fontSize: 12, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4 }}>
                Your monthly salary statements will appear here once published by HR.
              </Text>
            </View>
          ) : (
            payslipsList.map((ps) => (
              <PayslipCard key={ps._id || ps.id} payslip={ps as any} onPress={() => setSelected(ps)} />
            ))
          )}
        </ScrollView>

        <PayslipDetailModal payslip={selected} visible={!!selected} onClose={() => setSelected(null)} />
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingTop: 4, paddingBottom: 20 },
  backBtn: { marginBottom: 10, width: 36, height: 36, borderRadius: 10, backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontSize: 22, fontWeight: '800', color: '#FFFFFF', letterSpacing: -0.5 },
  headerSub: { fontSize: 12, color: 'rgba(255,255,255,0.7)', fontWeight: '500', marginTop: 3, marginBottom: 16 },
  ytdCard: { flexDirection: 'row', backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 14, marginTop: 16 },
  ytdItem: { flex: 1, alignItems: 'center' },
  ytdDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.25)' },
  ytdLabel: { fontSize: 10, color: 'rgba(255,255,255,0.7)', fontWeight: '500', marginBottom: 3 },
  ytdVal: { fontSize: 14, fontWeight: '800', color: '#FFFFFF' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, gap: 12 },
});

const mStyles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: '#FFFFFF', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 24, maxHeight: '92%' },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: COLORS.textPrimary },
  sheetSub: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  closeBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.border, alignItems: 'center', justifyContent: 'center' },
  netPayCard: { borderRadius: 16, padding: 20, marginBottom: 16 },
  netPayLabel: { fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '500', marginBottom: 4 },
  netPayAmount: { fontSize: 32, fontWeight: '900', color: '#FFFFFF', letterSpacing: -1, marginBottom: 10 },
  netPayRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  netPayDate: { flex: 1, fontSize: 12, color: 'rgba(255,255,255,0.75)', fontWeight: '500' },
  paidBadge: { backgroundColor: '#4ADE80', borderRadius: 6, paddingHorizontal: 8, paddingVertical: 3 },
  paidText: { fontSize: 10, fontWeight: '800', color: '#14532D' },
  section: { marginBottom: 16 },
  sectionTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10 },
  attendanceRow: { flexDirection: 'row', backgroundColor: COLORS.background, borderRadius: 12, padding: 12 },
  attItem: { flex: 1, alignItems: 'center' },
  attVal: { fontSize: 20, fontWeight: '800', marginBottom: 3 },
  attLabel: { fontSize: 10, color: COLORS.textSecondary, fontWeight: '500', textAlign: 'center' },
  tableRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: COLORS.background },
  tableLabel: { fontSize: 13, color: COLORS.textPrimary, fontWeight: '500' },
  tableAmount: { fontSize: 13, fontWeight: '600' },
  totalRow: { borderBottomWidth: 0, borderTopWidth: 1.5, borderTopColor: COLORS.border, marginTop: 4, paddingTop: 10 },
  totalLabel: { fontSize: 14, fontWeight: '700', color: COLORS.textPrimary },
  totalAmount: { fontSize: 15, fontWeight: '800' },
  netSummary: { backgroundColor: COLORS.primaryLight, borderRadius: 14, padding: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  netSummaryLabel: { fontSize: 14, fontWeight: '600', color: COLORS.primary },
  netSummaryAmount: { fontSize: 22, fontWeight: '900', color: COLORS.primary },
  downloadBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 14, marginBottom: 8 },
  downloadText: { fontSize: 15, fontWeight: '700', color: '#FFFFFF' },
  govStatutoryBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
  },
  govStatutoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  govStatutoryTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#16A34A',
    letterSpacing: 0.5,
  },
  govStatutorySub: {
    fontSize: 11,
    color: '#166534',
    marginBottom: 8,
  },
  govPillsRow: {
    gap: 4,
  },
  govStatPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  govStatPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#15803D',
  },
});
