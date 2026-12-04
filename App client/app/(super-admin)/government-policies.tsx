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
  Platform,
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

export default function SuperAdminGovernmentPoliciesScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [policies, setPolicies] = useState<GovernmentPolicy[]>([]);
  const [summary, setSummary] = useState<ComplianceSummary | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Add Policy Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newActName, setNewActName] = useState('');
  const [newCategory, setNewCategory] = useState('statutory_benefits');
  const [newSummary, setNewSummary] = useState('');
  const [newGuidelines, setNewGuidelines] = useState('');
  const [newMandatory, setNewMandatory] = useState(true);
  const [newSourceUrl, setNewSourceUrl] = useState('https://labour.gov.in');
  const [creatingPolicy, setCreatingPolicy] = useState(false);

  // Edit Policy Modal
  const [selectedPolicy, setSelectedPolicy] = useState<GovernmentPolicy | null>(null);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editActName, setEditActName] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editLiveStatus, setEditLiveStatus] = useState<'active' | 'revised' | 'upcoming_amendment'>('active');
  const [editMandatory, setEditMandatory] = useState(true);
  const [savingEdit, setSavingEdit] = useState(false);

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
      Alert.alert('Error', err?.message || 'Failed to load statutory government policies');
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
      Alert.alert('Ministry Portal Sync', res?.data?.message || 'Government regulations updated with live statutory standards.');
      await fetchData();
    } catch (err: any) {
      Alert.alert('Sync Error', err?.message || 'Could not synchronize with Ministry portals.');
    } finally {
      setSyncing(false);
    }
  };

  const handleCreatePolicy = async () => {
    if (!newCode.trim() || !newTitle.trim() || !newActName.trim() || !newSummary.trim()) {
      Alert.alert('Validation Error', 'Please fill in Policy Code, Title, Act Name, and Summary.');
      return;
    }

    try {
      setCreatingPolicy(true);
      const guidelinesList = newGuidelines
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      await governmentPolicyService.createPolicy({
        policyCode: newCode.trim().toUpperCase(),
        title: newTitle.trim(),
        actName: newActName.trim(),
        category: newCategory as any,
        summary: newSummary.trim(),
        fullGuidelines: guidelinesList.length > 0 ? guidelinesList : [newSummary.trim()],
        mandatory: newMandatory,
        liveStatus: 'active',
        sourceUrl: newSourceUrl.trim() || 'https://labour.gov.in',
      });

      Alert.alert('Policy Created', 'New statutory government policy published successfully.');
      setShowAddModal(false);
      // Reset form
      setNewCode('');
      setNewTitle('');
      setNewActName('');
      setNewSummary('');
      setNewGuidelines('');
      fetchData();
    } catch (err: any) {
      Alert.alert('Creation Failed', err?.response?.data?.message || err?.message || 'Unable to create policy.');
    } finally {
      setCreatingPolicy(false);
    }
  };

  const openEditModal = (policy: GovernmentPolicy) => {
    setSelectedPolicy(policy);
    setEditTitle(policy.title);
    setEditActName(policy.actName);
    setEditSummary(policy.summary);
    setEditLiveStatus(policy.liveStatus);
    setEditMandatory(policy.mandatory);
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!selectedPolicy) return;
    try {
      setSavingEdit(true);
      await governmentPolicyService.updatePolicy(selectedPolicy._id, {
        title: editTitle.trim(),
        actName: editActName.trim(),
        summary: editSummary.trim(),
        liveStatus: editLiveStatus,
        mandatory: editMandatory,
      });

      Alert.alert('Updated', 'Statutory policy specifications updated.');
      setShowEditModal(false);
      fetchData();
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Unable to update policy.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDeletePolicy = (policy: GovernmentPolicy) => {
    Alert.alert(
      'Delete Policy',
      `Are you sure you want to remove "${policy.title}" (${policy.policyCode})? This will unpublish it across all client organizations.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await governmentPolicyService.deletePolicy(policy._id);
              Alert.alert('Deleted', 'Policy removed from platform.');
              fetchData();
            } catch (err: any) {
              Alert.alert('Delete Failed', err?.message || 'Could not delete policy.');
            }
          },
        },
      ]
    );
  };

  const handleQuickToggleMandatory = async (policy: GovernmentPolicy, nextVal: boolean) => {
    try {
      setPolicies((prev) =>
        prev.map((p) => (p._id === policy._id ? { ...p, mandatory: nextVal } : p))
      );
      await governmentPolicyService.updatePolicy(policy._id, { mandatory: nextVal });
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
        subtitle="Global Platform Statutory & Labour Compliance Control"
        colors={['#7C3AED', '#6D28D9', '#4F46E5']}
        showBack
        rightAction={
          <Pressable style={styles.addBtn} onPress={() => setShowAddModal(true)}>
            <Ionicons name="add" size={20} color="#FFFFFF" />
            <Text style={styles.addBtnText}>Add</Text>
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
                <Text style={styles.liveIndicatorText}>PLATFORM COMPLIANCE RADAR</Text>
              </View>
              <Text style={styles.heroTitle}>Statutory Labour Code</Text>
              <Text style={styles.heroSub}>
                {summary?.portalAuthority || 'Ministry of Labour & Employment'}
              </Text>
            </View>
            <View style={styles.scoreCircle}>
              <Text style={styles.scoreNumber}>{summary?.complianceScore ?? 100}%</Text>
              <Text style={styles.scoreLabel}>Compliant</Text>
            </View>
          </View>

          <View style={styles.heroDivider} />

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statVal}>{summary?.totalPolicies ?? policies.length}</Text>
              <Text style={styles.statLbl}>Statutory Acts</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: '#16A34A' }]}>
                {policies.filter((p) => p.mandatory).length}
              </Text>
              <Text style={styles.statLbl}>Mandatory</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statBox}>
              <Text style={[styles.statVal, { color: '#7C3AED' }]}>
                {policies.filter((p) => p.liveStatus === 'active').length}
              </Text>
              <Text style={styles.statLbl}>Active Live</Text>
            </View>
            <View style={styles.statDivider} />
            <Pressable style={styles.syncBtn} onPress={handleSyncLive} disabled={syncing}>
              {syncing ? (
                <ActivityIndicator size="small" color="#7C3AED" />
              ) : (
                <>
                  <Ionicons name="cloud-download-outline" size={16} color="#7C3AED" />
                  <Text style={styles.syncBtnText}>Live Sync</Text>
                </>
              )}
            </Pressable>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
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

        {/* Category Tabs */}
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
                style={[styles.categoryPill, active && styles.categoryPillActive]}
                onPress={() => setSelectedCategory(cat.key)}
              >
                <Text style={[styles.categoryText, active && styles.categoryTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Policies List */}
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.loadingText}>Loading government policies...</Text>
          </View>
        ) : filteredPolicies.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="document-text-outline" size={48} color={COLORS.textTertiary} />
            <Text style={styles.emptyTitle}>No Policies Found</Text>
            <Text style={styles.emptySub}>Try adjusting your search query or category filter</Text>
          </View>
        ) : (
          filteredPolicies.map((policy) => {
            return (
              <View key={policy._id} style={styles.policyCard}>
                {/* Header */}
                <View style={styles.policyHeader}>
                  <View style={{ flex: 1, marginRight: 8 }}>
                    <View style={styles.tagRow}>
                      <View style={styles.codeBadge}>
                        <Text style={styles.codeBadgeText}>{policy.policyCode}</Text>
                      </View>
                      {policy.mandatory && (
                        <View style={styles.mandatoryBadge}>
                          <Text style={styles.mandatoryText}>MANDATORY</Text>
                        </View>
                      )}
                      <StatusBadge status={policy.liveStatus} size="sm" />
                    </View>
                    <Text style={styles.policyTitle}>{policy.title}</Text>
                    <Text style={styles.actName}>{policy.actName}</Text>
                  </View>
                  <View style={styles.toggleColumn}>
                    <Text style={styles.toggleLabel}>Mandatory</Text>
                    <Switch
                      value={policy.mandatory}
                      onValueChange={(val) => handleQuickToggleMandatory(policy, val)}
                      trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
                      thumbColor={policy.mandatory ? '#4F46E5' : '#94A3B8'}
                    />
                  </View>
                </View>

                {/* Summary */}
                <Text style={styles.policySummary}>{policy.summary}</Text>

                {/* Key Statutory Rules Grid */}
                {policy.statutoryRules && Object.keys(policy.statutoryRules).length > 0 && (
                  <View style={styles.rulesContainer}>
                    <Text style={styles.rulesHeader}>Statutory Parameters:</Text>
                    <View style={styles.rulesGrid}>
                      {Object.entries(policy.statutoryRules).map(([k, v]) => (
                        <View key={k} style={styles.ruleBadge}>
                          <Text style={styles.ruleKey}>{k.replace(/([A-Z])/g, ' $1')}:</Text>
                          <Text style={styles.ruleVal}>{String(v)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Guidelines preview */}
                {Array.isArray(policy.fullGuidelines) && policy.fullGuidelines.length > 0 && (
                  <View style={styles.guidelinesBox}>
                    <Text style={styles.guidelinesTitle}>Key Directives:</Text>
                    {policy.fullGuidelines.slice(0, 3).map((g, idx) => (
                      <View key={idx} style={styles.guidelineBulletRow}>
                        <Text style={styles.guidelineBullet}>•</Text>
                        <Text style={styles.guidelineText}>{g}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Card Actions */}
                <View style={styles.policyFooter}>
                  {policy.sourceUrl && (
                    <Pressable
                      style={styles.sourceBtn}
                      onPress={() => Linking.openURL(policy.sourceUrl)}
                    >
                      <Ionicons name="open-outline" size={14} color="#7C3AED" />
                      <Text style={styles.sourceBtnText}>Ministry Portal</Text>
                    </Pressable>
                  )}

                  <View style={styles.actionButtonsRow}>
                    <Pressable
                      style={styles.editBtn}
                      onPress={() => openEditModal(policy)}
                    >
                      <Ionicons name="create-outline" size={15} color="#4F46E5" />
                      <Text style={styles.editBtnText}>Edit</Text>
                    </Pressable>

                    <Pressable
                      style={styles.deleteBtn}
                      onPress={() => handleDeletePolicy(policy)}
                    >
                      <Ionicons name="trash-outline" size={15} color="#DC2626" />
                    </Pressable>
                  </View>
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>

      {/* Add Policy Modal */}
      <Modal visible={showAddModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Add Statutory Policy</Text>
              <Pressable onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 520 }}>
              <Text style={styles.inputLabel}>Policy Code * (e.g. GOV-NEW-2024)</Text>
              <TextInput
                style={styles.textInput}
                placeholder="GOV-POLICY-CODE"
                value={newCode}
                onChangeText={setNewCode}
                autoCapitalize="characters"
              />

              <Text style={styles.inputLabel}>Policy Title *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Statutory Maternity Benefit Act"
                value={newTitle}
                onChangeText={setNewTitle}
              />

              <Text style={styles.inputLabel}>Act / Regulation Name *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Maternity Benefit Act, 1961"
                value={newActName}
                onChangeText={setNewActName}
              />

              <Text style={styles.inputLabel}>Category *</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 12 }}>
                {CATEGORIES.filter((c) => c.key !== 'all').map((cat) => (
                  <Pressable
                    key={cat.key}
                    style={[
                      styles.categoryPill,
                      newCategory === cat.key && styles.categoryPillActive,
                      { marginRight: 6 },
                    ]}
                    onPress={() => setNewCategory(cat.key)}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        newCategory === cat.key && styles.categoryTextActive,
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>

              <Text style={styles.inputLabel}>Summary *</Text>
              <TextInput
                style={[styles.textInput, { height: 70, textAlignVertical: 'top' }]}
                placeholder="Statutory executive summary..."
                multiline
                value={newSummary}
                onChangeText={setNewSummary}
              />

              <Text style={styles.inputLabel}>Directives / Guidelines (1 per line)</Text>
              <TextInput
                style={[styles.textInput, { height: 90, textAlignVertical: 'top' }]}
                placeholder="Line 1: Directives&#10;Line 2: Coverage criteria"
                multiline
                value={newGuidelines}
                onChangeText={setNewGuidelines}
              />

              <View style={styles.switchRow}>
                <View>
                  <Text style={styles.switchTitle}>Mandatory Enforced</Text>
                  <Text style={styles.switchSub}>Compulsory under central labour code</Text>
                </View>
                <Switch
                  value={newMandatory}
                  onValueChange={setNewMandatory}
                  trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
                  thumbColor={newMandatory ? '#4F46E5' : '#94A3B8'}
                />
              </View>

              <Text style={styles.inputLabel}>Official Ministry Portal URL</Text>
              <TextInput
                style={styles.textInput}
                placeholder="https://labour.gov.in"
                value={newSourceUrl}
                onChangeText={setNewSourceUrl}
                keyboardType="url"
              />
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowAddModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[styles.modalBtn, styles.saveBtn, creatingPolicy && { opacity: 0.6 }]}
                onPress={handleCreatePolicy}
                disabled={creatingPolicy}
              >
                {creatingPolicy ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Publish Policy</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* Edit Policy Modal */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Statutory Policy</Text>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Ionicons name="close" size={24} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 480 }}>
              <Text style={styles.inputLabel}>Title</Text>
              <TextInput
                style={styles.textInput}
                value={editTitle}
                onChangeText={setEditTitle}
              />

              <Text style={styles.inputLabel}>Act Name</Text>
              <TextInput
                style={styles.textInput}
                value={editActName}
                onChangeText={setEditActName}
              />

              <Text style={styles.inputLabel}>Summary</Text>
              <TextInput
                style={[styles.textInput, { height: 80, textAlignVertical: 'top' }]}
                multiline
                value={editSummary}
                onChangeText={setEditSummary}
              />

              <Text style={styles.inputLabel}>Live Status</Text>
              <View style={styles.statusSelectRow}>
                {(['active', 'revised', 'upcoming_amendment'] as const).map((st) => (
                  <Pressable
                    key={st}
                    style={[
                      styles.statusSelectBtn,
                      editLiveStatus === st && styles.statusSelectBtnActive,
                    ]}
                    onPress={() => setEditLiveStatus(st)}
                  >
                    <Text
                      style={[
                        styles.statusSelectText,
                        editLiveStatus === st && styles.statusSelectTextActive,
                      ]}
                    >
                      {st === 'upcoming_amendment' ? 'Amendment' : st.toUpperCase()}
                    </Text>
                  </Pressable>
                ))}
              </View>

              <View style={[styles.switchRow, { marginTop: 14 }]}>
                <View>
                  <Text style={styles.switchTitle}>Mandatory Enforced</Text>
                  <Text style={styles.switchSub}>Compulsory under central labour code</Text>
                </View>
                <Switch
                  value={editMandatory}
                  onValueChange={setEditMandatory}
                  trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
                  thumbColor={editMandatory ? '#4F46E5' : '#94A3B8'}
                />
              </View>
            </ScrollView>

            <View style={styles.modalFooter}>
              <Pressable
                style={[styles.modalBtn, styles.cancelBtn]}
                onPress={() => setShowEditModal(false)}
              >
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </Pressable>

              <Pressable
                style={[styles.modalBtn, styles.saveBtn, savingEdit && { opacity: 0.6 }]}
                onPress={handleSaveEdit}
                disabled={savingEdit}
              >
                {savingEdit ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.saveBtnText}>Save Changes</Text>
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
    backgroundColor: '#F8FAFC',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 4,
  },
  addBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  heroCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 3,
  },
  heroTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    backgroundColor: '#7C3AED',
  },
  liveIndicatorText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#7C3AED',
    letterSpacing: 0.8,
  },
  heroTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  heroSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  scoreCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F5F3FF',
    borderWidth: 3,
    borderColor: '#7C3AED',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNumber: {
    fontSize: 16,
    fontWeight: '800',
    color: '#7C3AED',
  },
  scoreLabel: {
    fontSize: 9,
    fontWeight: '600',
    color: '#6D28D9',
  },
  heroDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
    marginVertical: 14,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statVal: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
  },
  statLbl: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 4,
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  syncBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#7C3AED',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: Platform.OS === 'ios' ? 10 : 6,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#0F172A',
  },
  categoryScroll: {
    gap: 8,
    paddingBottom: 12,
  },
  categoryPill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  categoryPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  categoryText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  categoryTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  loadingContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    color: '#64748B',
    fontSize: 13,
  },
  emptyContainer: {
    paddingVertical: 48,
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 12,
  },
  emptySub: {
    fontSize: 13,
    color: '#64748B',
    marginTop: 4,
  },
  policyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  policyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
    flexWrap: 'wrap',
  },
  codeBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  codeBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#475569',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  mandatoryBadge: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  mandatoryText: {
    fontSize: 9,
    fontWeight: '800',
    color: '#DC2626',
    letterSpacing: 0.4,
  },
  policyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
    lineHeight: 20,
  },
  actName: {
    fontSize: 12,
    fontWeight: '500',
    color: '#64748B',
    marginTop: 2,
  },
  toggleColumn: {
    alignItems: 'center',
    marginLeft: 6,
  },
  toggleLabel: {
    fontSize: 10,
    color: '#64748B',
    marginBottom: 2,
  },
  policySummary: {
    fontSize: 13,
    color: '#334155',
    lineHeight: 18,
    marginBottom: 10,
  },
  rulesContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  rulesHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 6,
  },
  rulesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  ruleBadge: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  ruleKey: {
    fontSize: 10,
    color: '#64748B',
    textTransform: 'capitalize',
  },
  ruleVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0F172A',
  },
  guidelinesBox: {
    marginBottom: 12,
  },
  guidelinesTitle: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
    marginBottom: 4,
  },
  guidelineBulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 3,
  },
  guidelineBullet: {
    fontSize: 13,
    color: '#7C3AED',
    marginRight: 6,
    lineHeight: 16,
  },
  guidelineText: {
    flex: 1,
    fontSize: 12,
    color: '#475569',
    lineHeight: 16,
  },
  policyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  sourceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  sourceBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#7C3AED',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  editBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
  deleteBtn: {
    backgroundColor: '#FEE2E2',
    padding: 6,
    borderRadius: 8,
  },
  // Modals
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    padding: 20,
    paddingBottom: Platform.OS === 'ios' ? 36 : 24,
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
  inputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 4,
    marginTop: 8,
  },
  textInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: '#0F172A',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12,
    padding: 12,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  statusSelectRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  statusSelectBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  statusSelectBtnActive: {
    backgroundColor: '#7C3AED',
  },
  statusSelectText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  statusSelectTextActive: {
    color: '#FFFFFF',
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 18,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  cancelBtn: {
    backgroundColor: '#F1F5F9',
  },
  cancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#475569',
  },
  saveBtn: {
    backgroundColor: '#7C3AED',
  },
  saveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
