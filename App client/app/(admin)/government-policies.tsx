import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Switch,
  Modal,
  TextInput,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import GradientHeader from '@/src/components/ui/GradientHeader';
import StatusBadge from '@/src/components/common/StatusBadge';
import { governmentPolicyService } from '@/src/services/governmentPolicy.service';
import { GovernmentPolicy, ComplianceSummary } from '@/src/types';

const CATEGORIES = [
  { key: 'all', label: 'All Statutory Policies' },
  { key: 'statutory_benefits', label: 'EPF, ESI & Gratuity' },
  { key: 'labor_code', label: 'Working Hours & OT' },
  { key: 'leave_statutory', label: 'Maternity & Leaves' },
  { key: 'prevention_harassment', label: 'POSH Act 2013' },
  { key: 'minimum_wages', label: 'Code on Wages' },
  { key: 'wfh_remote', label: 'Remote / WFH Rules' },
  { key: 'taxation', label: 'Income Tax TDS' },
];

export default function AdminGovernmentPoliciesScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [policies, setPolicies] = useState<GovernmentPolicy[]>([]);
  const [summary, setSummary] = useState<ComplianceSummary | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Edit Control Modal
  const [selectedPolicy, setSelectedPolicy] = useState<GovernmentPolicy | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [modalEnabled, setModalEnabled] = useState(true);
  const [modalStatus, setModalStatus] = useState<'compliant' | 'in_progress' | 'exempted' | 'audit_pending'>('compliant');
  const [modalCustomRate, setModalCustomRate] = useState('');
  const [modalNotes, setModalNotes] = useState('');
  const [modalAckReq, setModalAckReq] = useState(false);
  const [savingControl, setSavingControl] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const [policiesRes, summaryRes] = await Promise.all([
        governmentPolicyService.getPolicies(),
        governmentPolicyService.getSummary(),
      ]);
      if (policiesRes?.data) setPolicies(policiesRes.data);
      if (summaryRes?.data) setSummary(summaryRes.data);
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load government compliance policies');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleSyncLive = async () => {
    try {
      setSyncing(true);
      const res = await governmentPolicyService.syncLivePolicies();
      Alert.alert('Live Sync Complete', res?.data?.message || 'Live government regulations synchronized.');
      await fetchData();
    } catch (err: any) {
      Alert.alert('Sync Error', err?.message || 'Could not sync with government portal.');
    } finally {
      setSyncing(false);
    }
  };

  const openControlModal = (policy: GovernmentPolicy) => {
    setSelectedPolicy(policy);
    setModalEnabled(policy.companyControl?.isEnabled ?? true);
    setModalStatus(policy.companyControl?.complianceStatus ?? 'compliant');
    setModalCustomRate(policy.companyControl?.customRate || '');
    setModalNotes(policy.companyControl?.adminNotes || '');
    setModalAckReq(policy.companyControl?.acknowledgementRequired ?? policy.mandatory);
    setModalVisible(true);
  };

  const handleSaveControl = async () => {
    if (!selectedPolicy) return;
    try {
      setSavingControl(true);
      await governmentPolicyService.updateCompanyControl(selectedPolicy._id, {
        isEnabled: modalEnabled,
        complianceStatus: modalStatus,
        customRate: modalCustomRate,
        adminNotes: modalNotes,
        acknowledgementRequired: modalAckReq,
      });

      // Optimistic state update
      setPolicies((prev) =>
        prev.map((p) =>
          p._id === selectedPolicy._id
            ? {
                ...p,
                companyControl: {
                  ...p.companyControl,
                  isEnabled: modalEnabled,
                  complianceStatus: modalStatus,
                  customRate: modalCustomRate,
                  adminNotes: modalNotes,
                  acknowledgementRequired: modalAckReq,
                },
              }
            : p
        )
      );

      Alert.alert('Saved', 'Company statutory policy controls updated.');
      setModalVisible(false);
      fetchData();
    } catch (err: any) {
      Alert.alert('Save Failed', err?.message || 'Unable to update policy control.');
    } finally {
      setSavingControl(false);
    }
  };

  const handleTogglePolicyQuick = async (policy: GovernmentPolicy, nextVal: boolean) => {
    try {
      // Optimistic
      setPolicies((prev) =>
        prev.map((p) =>
          p._id === policy._id
            ? { ...p, companyControl: { ...p.companyControl, isEnabled: nextVal } }
            : p
        )
      );
      await governmentPolicyService.updateCompanyControl(policy._id, {
        isEnabled: nextVal,
      });
    } catch (_) {
      fetchData();
    }
  };

  const filteredPolicies = policies.filter((p) => {
    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesQuery =
      !searchQuery.trim() ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.actName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.policyCode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesQuery;
  });

  return (
    <View style={styles.container}>
      <GradientHeader
        title="Live Government Policies"
        subtitle="Statutory Labour Law Compliance & Company Controls"
        showBack
        rightAction={
          <Pressable
            style={styles.syncBtn}
            onPress={handleSyncLive}
            disabled={syncing}
          >
            {syncing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View style={styles.syncInner}>
                <Ionicons name="cloud-download-outline" size={16} color="#FFFFFF" />
                <Text style={styles.syncText}>Live Sync</Text>
              </View>
            )}
          </Pressable>
        }
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Compliance Score Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroTop}>
            <View>
              <View style={styles.liveIndicatorRow}>
                <View style={styles.pulseDot} />
                <Text style={styles.liveIndicatorText}>LIVE STATUTORY RADAR</Text>
              </View>
              <Text style={styles.heroTitle}>Statutory Compliance Score</Text>
              <Text style={styles.heroSub}>
                {summary?.portalAuthority || 'Ministry of Labour & Employment'}
              </Text>
            </View>
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreNumber}>{summary?.complianceScore ?? 100}%</Text>
              <Text style={styles.scoreLabel}>Compliant</Text>
            </View>
          </View>

          <View style={styles.heroMetricsRow}>
            <View style={styles.metricItem}>
              <Text style={styles.metricVal}>{summary?.activeEnforced ?? policies.length}</Text>
              <Text style={styles.metricLbl}>Active Acts</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: COLORS.success }]}>
                {summary?.compliantCount ?? policies.length}
              </Text>
              <Text style={styles.metricLbl}>Fully Met</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: COLORS.warning }]}>
                {summary?.inProgressCount ?? 0}
              </Text>
              <Text style={styles.metricLbl}>Under Review</Text>
            </View>
            <View style={styles.metricDivider} />
            <View style={styles.metricItem}>
              <Text style={[styles.metricVal, { color: COLORS.info }]}>0</Text>
              <Text style={styles.metricLbl}>Violations</Text>
            </View>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={18} color={COLORS.textSecondary} style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search Acts, EPF, POSH, Maternity, Wages..."
            placeholderTextColor={COLORS.textTertiary}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
            </Pressable>
          )}
        </View>

        {/* Category Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryScroll}
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.key;
            return (
              <Pressable
                key={cat.key}
                style={[styles.catPill, active && styles.catPillActive]}
                onPress={() => setSelectedCategory(cat.key)}
              >
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Policy Count Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>
            Mandatory Acts & Regulations ({filteredPolicies.length})
          </Text>
          <Text style={styles.adminNote}>Admin Control Enabled</Text>
        </View>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading Live Statutory Policies...</Text>
          </View>
        ) : filteredPolicies.length === 0 ? (
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.emptyTitle}>No Policies Found</Text>
            <Text style={styles.emptySub}>Try adjusting your search or category filter.</Text>
          </View>
        ) : (
          filteredPolicies.map((policy) => {
            const isEnabled = policy.companyControl?.isEnabled ?? true;
            const status = policy.companyControl?.complianceStatus ?? 'compliant';

            return (
              <View
                key={policy._id}
                style={[styles.policyCard, !isEnabled && styles.policyCardDisabled]}
              >
                {/* Top Row: Code, Live status, and Admin Toggle */}
                <View style={styles.cardTopRow}>
                  <View style={styles.codeRow}>
                    <View style={styles.codeTag}>
                      <Text style={styles.codeText}>{policy.policyCode}</Text>
                    </View>
                    {policy.mandatory && (
                      <View style={styles.mandatoryTag}>
                        <Text style={styles.mandatoryText}>Statutory Mandatory</Text>
                      </View>
                    )}
                    <View
                      style={[
                        styles.livePill,
                        policy.liveStatus === 'revised'
                          ? { backgroundColor: '#FEF3C7' }
                          : { backgroundColor: '#DCFCE7' },
                      ]}
                    >
                      <Text
                        style={[
                          styles.livePillText,
                          policy.liveStatus === 'revised'
                            ? { color: '#B45309' }
                            : { color: '#15803D' },
                        ]}
                      >
                        {policy.liveStatus === 'revised' ? 'Revised 2024' : 'Active Live'}
                      </Text>
                    </View>
                  </View>

                  {/* Quick Admin Toggle */}
                  <View style={styles.toggleWrap}>
                    <Text style={styles.toggleLabel}>{isEnabled ? 'Enforced' : 'Off'}</Text>
                    <Switch
                      value={isEnabled}
                      onValueChange={(val) => handleTogglePolicyQuick(policy, val)}
                      trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
                      thumbColor={isEnabled ? COLORS.primary : '#FFFFFF'}
                    />
                  </View>
                </View>

                {/* Title and Act */}
                <Text style={styles.policyTitle}>{policy.title}</Text>
                <Text style={styles.actName}>{policy.actName}</Text>

                {/* Summary */}
                <Text style={styles.summaryText}>{policy.summary}</Text>

                {/* Statutory Key Rules Chips */}
                {policy.statutoryRules && (
                  <View style={styles.statRulesWrap}>
                    {Object.entries(policy.statutoryRules)
                      .slice(0, 3)
                      .map(([key, val]) => (
                        <View key={key} style={styles.rulePill}>
                          <Ionicons name="checkmark-done" size={12} color={COLORS.primary} />
                          <Text style={styles.rulePillText}>
                            {key.replace(/([A-Z])/g, ' $1').toLowerCase()}:{' '}
                            <Text style={{ fontWeight: '700' }}>{String(val)}</Text>
                          </Text>
                        </View>
                      ))}
                  </View>
                )}

                {/* Bottom Bar: Compliance Status & Control Button */}
                <View style={styles.cardBottomBar}>
                  <View style={styles.statusGroup}>
                    <Text style={styles.statusLabel}>Company Status:</Text>
                    <StatusBadge status={status} size="sm" />
                  </View>

                  <Pressable
                    style={styles.configureBtn}
                    onPress={() => openControlModal(policy)}
                  >
                    <Ionicons name="options-outline" size={14} color={COLORS.primary} />
                    <Text style={styles.configureBtnText}>Admin Control</Text>
                  </Pressable>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Admin Control Configuration Modal */}
      <Modal visible={modalVisible} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalSubHeader}>ADMIN STATUTORY CONTROL</Text>
                <Text style={styles.modalTitle} numberOfLines={2}>
                  {selectedPolicy?.title}
                </Text>
              </View>
              <Pressable onPress={() => setModalVisible(false)} style={styles.modalCloseBtn}>
                <Ionicons name="close" size={22} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 420 }}>
              {/* Enforce Switch */}
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Enforce in Company</Text>
                  <Text style={styles.formHint}>
                    Active monitoring & calculation in employee payroll/leaves
                  </Text>
                </View>
                <Switch
                  value={modalEnabled}
                  onValueChange={setModalEnabled}
                  trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
                  thumbColor={modalEnabled ? COLORS.primary : '#FFFFFF'}
                />
              </View>

              {/* Compliance Status Selector */}
              <Text style={[styles.formLabel, { marginTop: 12 }]}>Company Compliance Status</Text>
              <View style={styles.statusSelectRow}>
                {(['compliant', 'in_progress', 'exempted', 'audit_pending'] as const).map((st) => (
                  <Pressable
                    key={st}
                    style={[
                      styles.statusOption,
                      modalStatus === st && styles.statusOptionActive,
                    ]}
                    onPress={() => setModalStatus(st)}
                  >
                    <Text
                      style={[
                        styles.statusOptionText,
                        modalStatus === st && styles.statusOptionTextActive,
                      ]}
                    >
                      {st.replace('_', ' ').toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>

              {/* Custom Rate / Ceiling */}
              <Text style={[styles.formLabel, { marginTop: 12 }]}>
                Custom Company Contribution Rate / Ceiling (Optional)
              </Text>
              <TextInput
                style={styles.modalInput}
                placeholder="e.g., 12% standard, or voluntary higher 15%"
                placeholderTextColor={COLORS.textTertiary}
                value={modalCustomRate}
                onChangeText={setModalCustomRate}
              />

              {/* Admin Notes */}
              <Text style={[styles.formLabel, { marginTop: 12 }]}>
                Internal Compliance Audit Notes & Ref Number
              </Text>
              <TextInput
                style={[styles.modalInput, { height: 60, textAlignVertical: 'top' }]}
                placeholder="e.g. Registered under PF Code DL/123456; Annual POSH return filed on 31 Jan"
                placeholderTextColor={COLORS.textTertiary}
                multiline
                value={modalNotes}
                onChangeText={setModalNotes}
              />

              {/* Acknowledgement required */}
              <View style={[styles.formRow, { marginTop: 12 }]}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.formLabel}>Require Employee Sign-off</Text>
                  <Text style={styles.formHint}>
                    Prompt employees to acknowledge reading this statutory policy
                  </Text>
                </View>
                <Switch
                  value={modalAckReq}
                  onValueChange={setModalAckReq}
                  trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
                  thumbColor={modalAckReq ? COLORS.primary : '#FFFFFF'}
                />
              </View>

              {/* Official Source Link */}
              {selectedPolicy?.sourceUrl && (
                <Pressable
                  style={styles.officialLink}
                  onPress={() => Linking.openURL(selectedPolicy.sourceUrl)}
                >
                  <Ionicons name="open-outline" size={16} color={COLORS.primary} />
                  <Text style={styles.officialLinkText}>
                    View Official Ministry Portal ({selectedPolicy.sourceUrl})
                  </Text>
                </Pressable>
              )}
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.cancelBtn}
                onPress={() => setModalVisible(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.saveBtn}
                onPress={handleSaveControl}
                disabled={savingControl}
              >
                {savingControl ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Controls</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  syncBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: BORDER_RADIUS.md,
  },
  syncInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  syncText: {
    ...TYPOGRAPHY.labelSmall,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.lg,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  liveIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  pulseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#16A34A',
  },
  liveIndicatorText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#16A34A',
    letterSpacing: 0.5,
  },
  heroTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  heroSub: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  scoreCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#DCFCE7',
    borderWidth: 3,
    borderColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 18,
    fontWeight: '800',
    color: '#15803D',
  },
  scoreLabel: {
    fontSize: 9,
    fontWeight: '700',
    color: '#15803D',
    textTransform: 'uppercase',
  },
  heroMetricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricVal: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  metricLbl: {
    fontSize: 10,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  metricDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    marginBottom: SPACING.md,
  },
  searchIcon: {
    marginRight: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  categoryScroll: {
    gap: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  catPill: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 3,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  catPillActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  catPillText: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textSecondary,
  },
  catPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
    marginTop: 4,
  },
  sectionTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  adminNote: {
    fontSize: 11,
    color: COLORS.primary,
    fontWeight: '600',
  },
  policyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  policyCardDisabled: {
    opacity: 0.6,
    backgroundColor: '#F8FAFC',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  codeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
    flex: 1,
  },
  codeTag: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  codeText: {
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  mandatoryTag: {
    backgroundColor: '#FEF2F2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mandatoryText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#DC2626',
  },
  livePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  livePillText: {
    fontSize: 10,
    fontWeight: '700',
  },
  toggleWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  toggleLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  policyTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  actName: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  summaryText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  statRulesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: SPACING.sm,
  },
  rulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
  },
  rulePillText: {
    fontSize: 11,
    color: COLORS.primaryDark,
  },
  cardBottomBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
  },
  statusGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  configureBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    backgroundColor: COLORS.primaryLight,
    borderRadius: BORDER_RADIUS.sm,
  },
  configureBtnText: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.primary,
    fontWeight: '700',
  },
  loadingBox: {
    padding: SPACING.xxl,
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  emptyBox: {
    alignItems: 'center',
    padding: SPACING.xxl,
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  emptyTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginTop: SPACING.sm,
  },
  emptySub: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: SPACING.xl,
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingBottom: SPACING.sm,
  },
  modalSubHeader: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.primary,
    letterSpacing: 0.5,
  },
  modalTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  formRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.xs,
  },
  formLabel: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  formHint: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statusSelectRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  statusOption: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  statusOptionActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  statusOptionText: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  statusOptionTextActive: {
    color: '#FFFFFF',
  },
  modalInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    marginTop: 6,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
  },
  officialLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: SPACING.md,
    paddingVertical: SPACING.xs,
  },
  officialLinkText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  cancelBtnText: {
    ...TYPOGRAPHY.label,
    color: COLORS.textSecondary,
  },
  saveBtn: {
    flex: 2,
    backgroundColor: COLORS.primary,
    paddingVertical: SPACING.md,
    alignItems: 'center',
    borderRadius: BORDER_RADIUS.md,
  },
  saveBtnText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
