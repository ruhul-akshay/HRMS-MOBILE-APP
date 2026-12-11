import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  RefreshControl,
  StatusBar,
  Image,
  Alert,
  ActivityIndicator,
  Dimensions,
  Share,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS, SHADOWS } from '@/src/constants/theme';

const { width } = Dimensions.get('window');

type ReportTab = 'overview' | 'licenses' | 'revenue' | 'attendance' | 'features' | 'audit';

export default function SuperAdminReportsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const validTabs: ReportTab[] = ['overview', 'licenses', 'revenue', 'attendance', 'features', 'audit'];
  const initialTab = params.tab && validTabs.includes(params.tab as ReportTab) ? (params.tab as ReportTab) : 'overview';
  const [activeTab, setActiveTab] = useState<ReportTab>(initialTab);
  const [timeRange, setTimeRange] = useState<'7d' | '30d' | 'quarter' | 'year'>('30d');

  useEffect(() => {
    if (params.tab && validTabs.includes(params.tab as ReportTab)) {
      setActiveTab(params.tab as ReportTab);
    }
  }, [params.tab]);

  const [reportData, setReportData] = useState<any>(null);

  const fetchReports = async () => {
    try {
      setLoading(true);
      const res: any = await api.get(`${ENDPOINTS.SUPERADMIN.REPORTS}?range=${timeRange}`);
      if (res?.data?.data) {
        setReportData(res.data.data);
      }
    } catch (err) {
      console.log('Error fetching superadmin reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [timeRange]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchReports();
    setRefreshing(false);
  }, [timeRange]);

  const handleShareReport = async () => {
    if (!reportData) return;
    const summary = reportData.summary || {};
    const text = `📊 ASTPL HRMS Super Admin Report (${timeRange})
-----------------------------------------
• Total Clients: ${summary.totalClients || 0} (${summary.activeClients || 0} Active)
• Platform Workforce: ${summary.totalEmployees || 0} Members
• Monthly Run-Rate (MRR): ₹${(summary.totalMRR || 0).toLocaleString()}
• Projected ARR: ₹${(summary.totalARR || 0).toLocaleString()}
• Seat Capacity Utilization: ${summary.overallSeatUtilization || 0}%
• Today's Attendance Rate: ${reportData.workforceAttendance?.attendanceRate || 0}%`;

    try {
      await Share.share({ message: text, title: 'Super Admin Executive Report' });
    } catch (_) {}
  };

  const summary = reportData?.summary || {
    totalClients: 0,
    activeClients: 0,
    totalEmployees: 0,
    totalMRR: 0,
    totalARR: 0,
    overallSeatUtilization: 0,
    totalProvisionedSeats: 0,
    totalUtilizedSeats: 0,
    avgRevenuePerClient: 0,
  };

  const licenseReport = reportData?.licenseReport || { clientLicenses: [] };
  const revenueReport = reportData?.revenueReport || { planRevenueBreakdown: {}, monthlyGrowth: [] };
  const workforceAttendance = reportData?.workforceAttendance || {
    attendanceRate: 0,
    todayPresents: 0,
    todayLate: 0,
    todayOnLeave: 0,
    punchChannels: {},
  };
  const featureAdoption = reportData?.featureAdoption || [];
  const recentAuditLogs = reportData?.recentAuditLogs || [];

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Top Header Banner */}
      <LinearGradient
        colors={['#4C1D95', '#6D28D9', '#7C3AED']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        {/* Top Bar: Profile Avatar on Top Left, Title, and Actions */}
        <View style={styles.headerTopBar}>
          <View style={styles.topBarLeft}>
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
                <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 14 }}>
                  {`${user?.firstName?.[0] || 'S'}${user?.lastName?.[0] || 'A'}`.toUpperCase()}
                </Text>
              )}
            </Pressable>

            <View style={styles.headerTitles}>
              <Text style={styles.consoleTitle} numberOfLines={1}>Reports & Analytics</Text>
              <Text style={styles.consoleSub} numberOfLines={1}>Multi-Tenant SaaS Telemetry</Text>
            </View>
          </View>

          <View style={styles.headerRightActions}>
            <Pressable style={styles.actionBtn} onPress={handleShareReport}>
              <Ionicons name="share-social-outline" size={18} color="#FFFFFF" />
            </Pressable>
            <Pressable style={styles.actionBtn} onPress={onRefresh}>
              <Ionicons name="refresh-outline" size={18} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Time Range Chips */}
        <View style={styles.timeRangeBar}>
          {(['7d', '30d', 'quarter', 'year'] as const).map((r) => {
            const active = timeRange === r;
            const labelMap = { '7d': '7 Days', '30d': '30 Days', quarter: 'Quarter', year: 'Full Year' };
            return (
              <Pressable
                key={r}
                style={[styles.timeChip, active && styles.timeChipActive]}
                onPress={() => setTimeRange(r)}
              >
                <Text style={[styles.timeChipText, active && styles.timeChipTextActive]}>
                  {labelMap[r]}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </LinearGradient>

      {/* Main Body */}
      {loading && !refreshing ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={styles.loadingText}>Synthesizing platform telemetry...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.contentScroll}
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#7C3AED" />}
          showsVerticalScrollIndicator={false}
        >
          {/* 4 Executive KPI Cards */}
          <View style={styles.kpiGrid}>
            {/* KPI 1: MRR */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiHeaderRow}>
                <Text style={styles.kpiLabel}>MONTHLY MRR</Text>
                <View style={[styles.kpiIconWrap, { backgroundColor: '#DCFCE7' }]}>
                  <Ionicons name="trending-up" size={14} color="#16A34A" />
                </View>
              </View>
              <Text style={styles.kpiValue}>₹{(summary.totalMRR || 0).toLocaleString()}</Text>
              <Text style={[styles.kpiSub, { color: '#16A34A' }]}>
                ARR: ₹{Math.round((summary.totalARR || 0) / 100000)}L
              </Text>
            </View>

            {/* KPI 2: Active Clients */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiHeaderRow}>
                <Text style={styles.kpiLabel}>CLIENTS</Text>
                <View style={[styles.kpiIconWrap, { backgroundColor: '#EEF2FF' }]}>
                  <Ionicons name="briefcase" size={14} color="#4F46E5" />
                </View>
              </View>
              <Text style={styles.kpiValue}>{summary.totalClients}</Text>
              <Text style={[styles.kpiSub, { color: '#4F46E5' }]}>
                {summary.activeClients} Active • {summary.totalClients - summary.activeClients} Off
              </Text>
            </View>

            {/* KPI 3: Seat Capacity */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiHeaderRow}>
                <Text style={styles.kpiLabel}>SEAT CAPACITY</Text>
                <View style={[styles.kpiIconWrap, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name="pie-chart" size={14} color="#D97706" />
                </View>
              </View>
              <Text style={styles.kpiValue}>{summary.overallSeatUtilization}%</Text>
              <Text style={[styles.kpiSub, { color: '#D97706' }]}>
                {summary.totalUtilizedSeats}/{summary.totalProvisionedSeats} seats
              </Text>
            </View>

            {/* KPI 4: Attendance Rate */}
            <View style={styles.kpiCard}>
              <View style={styles.kpiHeaderRow}>
                <Text style={styles.kpiLabel}>ATTENDANCE</Text>
                <View style={[styles.kpiIconWrap, { backgroundColor: '#CCFBF1' }]}>
                  <Ionicons name="checkmark-circle" size={14} color="#0D9488" />
                </View>
              </View>
              <Text style={styles.kpiValue}>{workforceAttendance.attendanceRate}%</Text>
              <Text style={[styles.kpiSub, { color: '#0D9488' }]}>
                {workforceAttendance.todayPresents} Present today
              </Text>
            </View>
          </View>

          {/* Section Category Tabs */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabScrollWrap}
          >
            {[
              { key: 'overview', label: 'Growth Trend', icon: 'analytics-outline' },
              { key: 'licenses', label: 'Seat Licenses', icon: 'layers-outline' },
              { key: 'revenue', label: 'MRR & Billing', icon: 'card-outline' },
              { key: 'attendance', label: 'Workforce', icon: 'people-outline' },
              { key: 'features', label: 'Module Matrix', icon: 'sparkles-outline' },
              { key: 'audit', label: 'Audit Trail', icon: 'shield-checkmark-outline' },
            ].map((t) => {
              const active = activeTab === t.key;
              return (
                <Pressable
                  key={t.key}
                  style={[styles.categoryTab, active && styles.categoryTabActive]}
                  onPress={() => setActiveTab(t.key as ReportTab)}
                >
                  <Ionicons
                    name={t.icon as any}
                    size={14}
                    color={active ? '#FFFFFF' : '#64748B'}
                  />
                  <Text style={[styles.categoryTabText, active && styles.categoryTabTextActive]}>
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {/* TAB 1: OVERVIEW & GROWTH */}
          {activeTab === 'overview' && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Client Growth Velocity</Text>
              <Text style={styles.sectionSubtitle}>Monthly provisioned organizations trend</Text>

              <View style={styles.growthList}>
                {(revenueReport.monthlyGrowth || []).length === 0 ? (
                  <Text style={styles.emptyAuditText}>
                    No client organizations onboarded yet. Growth velocity will populate once clients are added.
                  </Text>
                ) : (
                  (revenueReport.monthlyGrowth || []).map((m: any, idx: number) => {
                    const maxClients = Math.max(...(revenueReport.monthlyGrowth || []).map((g: any) => g.clients || 0), 1);
                    const widthPct = m.clients > 0 ? Math.max(4, Math.round((m.clients / maxClients) * 100)) : 0;
                    return (
                      <View key={idx} style={styles.growthRow}>
                        <View style={styles.growthMeta}>
                          <Text style={styles.growthMonth}>{m.month}</Text>
                          <Text style={styles.growthCount}>
                            {m.clients} clients{m.newClients > 0 ? ` (+${m.newClients} new)` : ''} • ₹{(m.revenue || 0).toLocaleString()}
                          </Text>
                        </View>
                        <View style={styles.growthBarTrack}>
                          <LinearGradient
                            colors={['#6366F1', '#8B5CF6']}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 0 }}
                            style={[styles.growthBarFill, { width: `${widthPct}%` }]}
                          />
                        </View>
                      </View>
                    );
                  })
                )}
              </View>
            </View>
          )}

          {/* TAB 2: SEATS & LICENSES */}
          {activeTab === 'licenses' && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Client Seat Capacity Matrix</Text>
              <Text style={styles.sectionSubtitle}>Enrolled members vs provisioned limits per tenant</Text>

              <View style={styles.licenseList}>
                {(licenseReport.clientLicenses || []).map((c: any) => (
                  <View key={c.companyId} style={styles.licenseItem}>
                    <View style={styles.licenseItemHeader}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.licenseClientName} numberOfLines={1}>{c.name}</Text>
                        <Text style={styles.licensePlanText}>Plan: {c.plan?.toUpperCase()} • {c.currentEmployees}/{c.maxEmployees} Seats</Text>
                      </View>
                      <View
                        style={[
                          styles.healthBadge,
                          {
                            backgroundColor:
                              c.healthStatus === 'Near Capacity'
                                ? '#FFE4E6'
                                : c.healthStatus === 'Under-utilized'
                                ? '#FEF3C7'
                                : '#DCFCE7',
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.healthBadgeText,
                            {
                              color:
                                c.healthStatus === 'Near Capacity'
                                  ? '#E11D48'
                                  : c.healthStatus === 'Under-utilized'
                                  ? '#D97706'
                                  : '#16A34A',
                            },
                          ]}
                        >
                          {c.healthStatus}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.licenseBarWrap}>
                      <View style={styles.growthBarTrack}>
                        <View
                          style={[
                            styles.growthBarFill,
                            {
                              width: `${Math.min(c.utilizationRate, 100)}%`,
                              backgroundColor:
                                c.utilizationRate >= 90
                                  ? '#EF4444'
                                  : c.utilizationRate >= 70
                                  ? '#F59E0B'
                                  : '#10B981',
                            },
                          ]}
                        />
                      </View>
                      <Text style={styles.licensePctText}>{c.utilizationRate}%</Text>
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* TAB 3: REVENUE & MRR */}
          {activeTab === 'revenue' && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Subscription Run-Rate</Text>
              <Text style={styles.sectionSubtitle}>Plan distribution breakdown & yield</Text>

              <View style={styles.planRevenueGrid}>
                {Object.entries(revenueReport.planRevenueBreakdown || {}).map(([plan, amt]: [string, any]) => (
                  <View key={plan} style={styles.planRevBox}>
                    <Text style={styles.planRevTitle}>{plan.toUpperCase()}</Text>
                    <Text style={styles.planRevAmount}>₹{amt.toLocaleString()}</Text>
                    <Text style={styles.planRevSub}>Monthly Billing</Text>
                  </View>
                ))}
              </View>

              <View style={styles.arrBanner}>
                <View>
                  <Text style={styles.arrBannerLabel}>Projected Annualized ARR</Text>
                  <Text style={styles.arrBannerVal}>₹{(summary.totalARR || 0).toLocaleString()}</Text>
                </View>
                <View style={styles.arrPill}>
                  <Text style={styles.arrPillText}>12x MRR</Text>
                </View>
              </View>
            </View>
          )}

          {/* TAB 4: WORKFORCE & CHANNELS */}
          {activeTab === 'attendance' && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Verification Channels</Text>
              <Text style={styles.sectionSubtitle}>Punch channels utilized across all organizations</Text>

              <View style={styles.channelRow}>
                <View style={[styles.channelIconBox, { backgroundColor: '#E0F2FE' }]}>
                  <Ionicons name="location" size={20} color="#0284C7" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.channelTitle}>Mobile Geo-Fencing GPS</Text>
                  <Text style={styles.channelSub}>Radius verified attendance</Text>
                </View>
                <Text style={styles.channelPunches}>{workforceAttendance.punchChannels?.geoFenceMobile || 0} hits</Text>
              </View>

              <View style={styles.channelRow}>
                <View style={[styles.channelIconBox, { backgroundColor: '#CCFBF1' }]}>
                  <Ionicons name="finger-print" size={20} color="#0D9488" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.channelTitle}>Biometric Hardware</Text>
                  <Text style={styles.channelSub}>Fingerprint / Face ID scanner sync</Text>
                </View>
                <Text style={styles.channelPunches}>{workforceAttendance.punchChannels?.biometricHardware || 0} hits</Text>
              </View>

              <View style={styles.channelRow}>
                <View style={[styles.channelIconBox, { backgroundColor: '#EEF2FF' }]}>
                  <Ionicons name="globe-outline" size={20} color="#4F46E5" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Text style={styles.channelTitle}>Web Dashboard Portal</Text>
                  <Text style={styles.channelSub}>Desktop browser punch</Text>
                </View>
                <Text style={styles.channelPunches}>{workforceAttendance.punchChannels?.webPortal || 0} hits</Text>
              </View>
            </View>
          )}

          {/* TAB 5: MODULE MATRIX */}
          {activeTab === 'features' && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Enterprise Feature Adoption</Text>
              <Text style={styles.sectionSubtitle}>Active percentage of clients using each module</Text>

              <View style={{ marginTop: 12 }}>
                {featureAdoption.map((f: any) => (
                  <View key={f.feature} style={styles.featureItem}>
                    <View style={styles.featureItemHeader}>
                      <Text style={styles.featureName}>
                        {f.feature.replace(/([A-Z])/g, ' $1').toUpperCase()}
                      </Text>
                      <Text style={styles.featurePct}>{f.percentage}% ({f.count} clients)</Text>
                    </View>
                    <View style={styles.growthBarTrack}>
                      <View style={[styles.growthBarFill, { width: `${Math.min(f.percentage, 100)}%`, backgroundColor: '#7C3AED' }]} />
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* TAB 6: AUDIT TRAIL */}
          {activeTab === 'audit' && (
            <View style={styles.sectionCard}>
              <Text style={styles.sectionTitle}>Recent Security Events</Text>
              <Text style={styles.sectionSubtitle}>Audit log of platform operations</Text>

              {recentAuditLogs.length === 0 ? (
                <Text style={styles.emptyAuditText}>No critical audit events recorded recently.</Text>
              ) : (
                <View style={{ marginTop: 12 }}>
                  {recentAuditLogs.map((log: any, idx: number) => {
                    const actorLabel = log.actorName || (log.actor ? `${log.actor.firstName || ''} ${log.actor.lastName || ''}`.trim() : 'System');
                    const timeStr = log.createdAt ? new Date(log.createdAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
                    return (
                      <View key={log._id || idx} style={styles.auditRow}>
                        <View style={styles.auditDot} />
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.auditActionText}>{log.targetDescription || log.action?.replace(/_/g, ' ')}</Text>
                          <Text style={styles.auditMetaText}>
                            {actorLabel}{log.module ? ` • ${log.module}` : ''}{log.ipAddress ? ` • ${log.ipAddress}` : ''}{timeStr ? ` • ${timeStr}` : ''}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              )}
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBanner: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  topBarLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  headerAvatar: {
    width: '100%',
    height: '100%',
  },
  headerTitles: {
    marginLeft: 10,
    flex: 1,
  },
  consoleTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  consoleSub: {
    fontSize: 11,
    color: '#E9D5FF',
    marginTop: 1,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  actionBtn: {
    width: 34,
    height: 34,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeRangeBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderRadius: 14,
    padding: 3,
  },
  timeChip: {
    flex: 1,
    paddingVertical: 6,
    alignItems: 'center',
    borderRadius: 11,
  },
  timeChipActive: {
    backgroundColor: '#FFFFFF',
  },
  timeChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E9D5FF',
  },
  timeChipTextActive: {
    color: '#7C3AED',
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 10,
    fontWeight: '500',
  },
  contentScroll: {
    flex: 1,
    padding: 16,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 16,
  },
  kpiCard: {
    width: (width - 42) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOpacity: 0.04,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  kpiHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  kpiLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  kpiIconWrap: {
    width: 24,
    height: 24,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  kpiValue: {
    fontSize: 17,
    fontWeight: '900',
    color: '#0F172A',
  },
  kpiSub: {
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
  },
  tabScrollWrap: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 14,
  },
  categoryTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryTabActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  categoryTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  categoryTabTextActive: {
    color: '#FFFFFF',
  },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 8,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  sectionSubtitle: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 12,
  },
  growthList: {
    gap: 12,
  },
  growthRow: {
    gap: 4,
  },
  growthMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  growthMonth: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  growthCount: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  growthBarTrack: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  growthBarFill: {
    height: '100%',
    borderRadius: 4,
  },
  licenseList: {
    gap: 12,
  },
  licenseItem: {
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  licenseItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  licenseClientName: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  licensePlanText: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  healthBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  healthBadgeText: {
    fontSize: 10,
    fontWeight: '700',
  },
  licenseBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  licensePctText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    width: 32,
    textAlign: 'right',
  },
  planRevenueGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  planRevBox: {
    flex: 1,
    padding: 12,
    borderRadius: 14,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  planRevTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#7C3AED',
  },
  planRevAmount: {
    fontSize: 14,
    fontWeight: '900',
    color: '#0F172A',
    marginTop: 2,
  },
  planRevSub: {
    fontSize: 9,
    color: '#94A3B8',
    marginTop: 2,
  },
  arrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F5F3FF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#EDE9FE',
  },
  arrBannerLabel: {
    fontSize: 11,
    color: '#6D28D9',
    fontWeight: '600',
  },
  arrBannerVal: {
    fontSize: 18,
    fontWeight: '900',
    color: '#4C1D95',
    marginTop: 2,
  },
  arrPill: {
    backgroundColor: '#7C3AED',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  arrPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  channelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  channelIconBox: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  channelTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  channelSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  channelPunches: {
    fontSize: 12,
    fontWeight: '800',
    color: '#7C3AED',
  },
  featureItem: {
    marginBottom: 10,
  },
  featureItemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  featureName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
  },
  featurePct: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  emptyAuditText: {
    fontSize: 12,
    color: '#94A3B8',
    textAlign: 'center',
    paddingVertical: 16,
  },
  auditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  auditDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7C3AED',
  },
  auditActionText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#1E293B',
  },
  auditMetaText: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
});
