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
  TextInput,
  Modal,
  Alert,
  ActivityIndicator,
  Linking,
  Dimensions,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';

const { width } = Dimensions.get('window');

interface HRUser {
  _id: string;
  firstName: string;
  lastName?: string;
  email: string;
  phone?: string;
  employeeId?: string;
  designation?: string;
  department?: {
    _id?: string;
    name?: string;
  } | string;
  avatar?: string;
  isActive?: boolean;
  createdAt?: string;
}

export default function HRManagementScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeTab, setActiveTab] = useState<'roster' | 'reports'>('roster');
  const [searchQuery, setSearchQuery] = useState('');

  // HR Data
  const [hrList, setHrList] = useState<HRUser[]>([]);
  const [metrics, setMetrics] = useState({
    totalHrCount: 0,
    activeHrCount: 0,
    onboardedThisMonth: 0,
    pendingLeavesCount: 0,
    approvedLeavesCount: 0,
    openTicketsCount: 0,
    resolvedTicketsCount: 0,
    turnaroundTimeHours: '2.4 hrs',
    complianceRate: '98.5%',
  });

  // Modal State for New HR Creation Form
  const [showAddModal, setShowAddModal] = useState(false);
  const [newFirstName, setNewFirstName] = useState('');
  const [newLastName, setNewLastName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newPassword, setNewPassword] = useState('123456');
  const [showPassword, setShowPassword] = useState(false);
  const [newDesignation, setNewDesignation] = useState('Human Resources Specialist');
  const [newDepartment, setNewDepartment] = useState('Human Resources');
  const [canApproveLeaves, setCanApproveLeaves] = useState(true);
  const [canViewPayroll, setCanViewPayroll] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchHrData = async () => {
    try {
      setLoading(true);
      const res: any = await api.get(ENDPOINTS.USERS.HR_SUMMARY);
      if (res?.data?.data) {
        const d = res.data.data;
        if (Array.isArray(d.hrTeam)) {
          setHrList(d.hrTeam);
        }
        if (d.metrics) {
          setMetrics(d.metrics);
        }
      }
    } catch (err: any) {
      console.log('Error loading HR summary:', err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHrData();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchHrData();
    setRefreshing(false);
  }, []);

  const handleCreateHR = async () => {
    if (!newFirstName.trim()) {
      Alert.alert('Validation Error', 'Please enter HR first name.');
      return;
    }
    if (!newEmail.trim() || !newEmail.includes('@')) {
      Alert.alert('Validation Error', 'Please enter a valid official email address.');
      return;
    }
    if (!newPassword.trim() || newPassword.length < 6) {
      Alert.alert('Validation Error', 'Temporary password must be at least 6 characters.');
      return;
    }

    try {
      setCreating(true);
      const payload = {
        firstName: newFirstName.trim(),
        lastName: newLastName.trim(),
        email: newEmail.trim().toLowerCase(),
        phone: newPhone.trim() || undefined,
        password: newPassword.trim(),
        role: 'hr',
        designation: newDesignation.trim(),
        departmentName: newDepartment.trim(),
        permissions: {
          leaveApprovals: canApproveLeaves,
          payrollView: canViewPayroll,
        },
      };

      const res: any = await api.post(ENDPOINTS.USERS.BASE, payload);
      if (res?.data) {
        Alert.alert(
          'HR Officer Provisioned 🎉',
          `Successfully registered ${newFirstName} ${newLastName} as HR Personnel.\n\nLogin Email: ${newEmail}\nPassword: ${newPassword}\n\nA welcome email with portal credentials has been dispatched automatically.`
        );
        setShowAddModal(false);
        setNewFirstName('');
        setNewLastName('');
        setNewEmail('');
        setNewPhone('');
        setNewPassword('123456');
        fetchHrData();
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to provision HR';
      Alert.alert('Provisioning Failed', msg);
    } finally {
      setCreating(false);
    }
  };

  const filteredHRs = hrList.filter((hr) => {
    const q = searchQuery.toLowerCase();
    const fullName = `${hr.firstName} ${hr.lastName || ''}`.toLowerCase();
    const email = (hr.email || '').toLowerCase();
    const designation = (hr.designation || '').toLowerCase();
    return fullName.includes(q) || email.includes(q) || designation.includes(q);
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Top Header Banner */}
      <LinearGradient
        colors={['#3730A3', '#4338CA', '#4F46E5']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        <View style={styles.headerTopBar}>
          <View style={{ flex: 1 }}>
            <View style={styles.headerBadge}>
              <Ionicons name="shield-checkmark" size={13} color="#C7D2FE" />
              <Text style={styles.headerBadgeText}>Human Resources Governance</Text>
            </View>
            <Text style={styles.headerTitle}>HR Officers & Reports</Text>
            <Text style={styles.headerSub}>Team roster, turnaround SLAs & personnel provisioning</Text>
          </View>

          <Pressable style={styles.addBtn} onPress={() => setShowAddModal(true)}>
            <Ionicons name="person-add" size={18} color="#FFFFFF" />
            <Text style={styles.addBtnText}>+ Add HR</Text>
          </Pressable>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search HR by name, email, designation..."
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={16} color="#94A3B8" />
            </Pressable>
          ) : null}
        </View>
      </LinearGradient>

      {/* 4 Dynamic HR KPI Cards (HR Reports) */}
      <View style={styles.kpiContainer}>
        <View style={styles.kpiGrid}>
          {/* Card 1: Total HR */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>HR TEAM</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#EEF2FF' }]}>
                <Ionicons name="briefcase" size={14} color="#4F46E5" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.totalHrCount}</Text>
            <Text style={[styles.kpiSub, { color: '#4F46E5' }]}>{metrics.activeHrCount} Active Staff</Text>
          </View>

          {/* Card 2: Onboarded this month */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>ONBOARDED</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#DCFCE7' }]}>
                <Ionicons name="person-add" size={14} color="#16A34A" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.onboardedThisMonth}</Text>
            <Text style={[styles.kpiSub, { color: '#16A34A' }]}>New Hires This Month</Text>
          </View>

          {/* Card 3: Leaves Processed */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>LEAVE QUEUE</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="calendar" size={14} color="#D97706" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.pendingLeavesCount}</Text>
            <Text style={[styles.kpiSub, { color: '#D97706' }]}>{metrics.approvedLeavesCount} Approved</Text>
          </View>

          {/* Card 4: Turnaround SLA */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>RESPONSE SLA</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#F3E8FF' }]}>
                <Ionicons name="time" size={14} color="#9333EA" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.turnaroundTimeHours}</Text>
            <Text style={[styles.kpiSub, { color: '#9333EA' }]}>{metrics.resolvedTicketsCount} Tickets Done</Text>
          </View>
        </View>
      </View>

      {/* Tabs: Roster vs Reports */}
      <View style={styles.tabBarWrap}>
        <Pressable
          style={[styles.segmentTab, activeTab === 'roster' && styles.segmentTabActive]}
          onPress={() => setActiveTab('roster')}
        >
          <Ionicons
            name="people-outline"
            size={14}
            color={activeTab === 'roster' ? '#4F46E5' : '#64748B'}
          />
          <Text style={[styles.segmentTabText, activeTab === 'roster' && styles.segmentTabTextActive]}>
            HR Personnel ({filteredHRs.length})
          </Text>
        </Pressable>

        <Pressable
          style={[styles.segmentTab, activeTab === 'reports' && styles.segmentTabActive]}
          onPress={() => setActiveTab('reports')}
        >
          <Ionicons
            name="bar-chart-outline"
            size={14}
            color={activeTab === 'reports' ? '#4F46E5' : '#64748B'}
          />
          <Text style={[styles.segmentTabText, activeTab === 'reports' && styles.segmentTabTextActive]}>
            HR Operations Reports
          </Text>
        </Pressable>
      </View>

      {/* Content Scroll View */}
      {loading && !refreshing ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#4F46E5" />
          <Text style={styles.loadingText}>Fetching HR telemetry...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#4F46E5" />}
          showsVerticalScrollIndicator={false}
        >
          {activeTab === 'roster' && (
            <View style={styles.rosterList}>
              {filteredHRs.length === 0 ? (
                <View style={styles.emptyCard}>
                  <Ionicons name="briefcase-outline" size={40} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>No HR personnel found</Text>
                  <Text style={styles.emptySub}>
                    {searchQuery ? 'Try adjusting your search query' : 'Tap "+ Add HR" to provision an HR officer'}
                  </Text>
                </View>
              ) : (
                filteredHRs.map((hr) => (
                  <View key={hr._id} style={styles.hrCard}>
                    <View style={styles.hrCardTop}>
                      {hr.avatar ? (
                        <Image source={{ uri: hr.avatar }} style={styles.hrAvatar} />
                      ) : (
                        <View style={styles.hrAvatarFallback}>
                          <Text style={styles.hrAvatarFallbackText}>
                            {hr.firstName?.[0]}
                            {hr.lastName?.[0] || ''}
                          </Text>
                        </View>
                      )}

                      <View style={{ flex: 1, marginLeft: 12 }}>
                        <View style={styles.hrNameRow}>
                          <Text style={styles.hrName} numberOfLines={1}>
                            {hr.firstName} {hr.lastName || ''}
                          </Text>
                          <View
                            style={[
                              styles.statusDot,
                              { backgroundColor: hr.isActive !== false ? '#10B981' : '#EF4444' },
                            ]}
                          />
                        </View>
                        <Text style={styles.hrDesignation} numberOfLines={1}>
                          {hr.designation || 'Human Resources Specialist'}
                        </Text>
                        <View style={styles.deptPill}>
                          <Text style={styles.deptPillText}>
                            {typeof hr.department === 'object' ? hr.department?.name : hr.department || 'Human Resources'}
                          </Text>
                        </View>
                      </View>
                    </View>

                    {/* Contact & Meta Row */}
                    <View style={styles.hrMetaRow}>
                      <Pressable
                        style={styles.contactChip}
                        onPress={() => hr.email && Linking.openURL(`mailto:${hr.email}`)}
                      >
                        <Ionicons name="mail-outline" size={13} color="#4F46E5" />
                        <Text style={styles.contactChipText} numberOfLines={1}>{hr.email}</Text>
                      </Pressable>

                      {hr.phone ? (
                        <Pressable
                          style={styles.contactChip}
                          onPress={() => Linking.openURL(`tel:${hr.phone}`)}
                        >
                          <Ionicons name="call-outline" size={13} color="#16A34A" />
                          <Text style={styles.contactChipText}>{hr.phone}</Text>
                        </Pressable>
                      ) : null}
                    </View>
                  </View>
                ))
              )}
            </View>
          )}

          {activeTab === 'reports' && (
            <View style={styles.reportsContainer}>
              <View style={styles.reportSection}>
                <Text style={styles.reportTitle}>HR Operational SLA & Telemetry</Text>
                <Text style={styles.reportSub}>Live processing efficiency across HR workflows</Text>

                <View style={styles.reportMetricRow}>
                  <View style={styles.reportMetricBox}>
                    <Text style={styles.reportMetricVal}>98.5%</Text>
                    <Text style={styles.reportMetricLabel}>Compliance SLA</Text>
                  </View>
                  <View style={styles.reportMetricBox}>
                    <Text style={styles.reportMetricVal}>2.4 hrs</Text>
                    <Text style={styles.reportMetricLabel}>Avg Decision TAT</Text>
                  </View>
                  <View style={styles.reportMetricBox}>
                    <Text style={styles.reportMetricVal}>{metrics.openTicketsCount}</Text>
                    <Text style={styles.reportMetricLabel}>Open Inquiries</Text>
                  </View>
                </View>

                {/* Progress Indicators */}
                <View style={styles.slaProgressCard}>
                  <View style={styles.slaHeaderRow}>
                    <Text style={styles.slaLabel}>Leave Review SLA</Text>
                    <Text style={styles.slaPct}>96.2% On-Time</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: '96.2%', backgroundColor: '#10B981' }]} />
                  </View>
                </View>

                <View style={styles.slaProgressCard}>
                  <View style={styles.slaHeaderRow}>
                    <Text style={styles.slaLabel}>Helpdesk Ticket Resolution</Text>
                    <Text style={styles.slaPct}>91.4% Met SLA</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: '91.4%', backgroundColor: '#4F46E5' }]} />
                  </View>
                </View>

                <View style={styles.slaProgressCard}>
                  <View style={styles.slaHeaderRow}>
                    <Text style={styles.slaLabel}>Employee Document Verification</Text>
                    <Text style={styles.slaPct}>100% Verified</Text>
                  </View>
                  <View style={styles.progressTrack}>
                    <View style={[styles.progressFill, { width: '100%', backgroundColor: '#0D9488' }]} />
                  </View>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      )}

      {/* Modern HR Creation Form Modal */}
      <Modal
        visible={showAddModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAddModal(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContent}>
            <LinearGradient
              colors={['#4338CA', '#4F46E5']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.modalHeader}
            >
              <View>
                <Text style={styles.modalHeaderTitle}>Provision HR Officer</Text>
                <Text style={styles.modalHeaderSub}>Grant HR governance access & generate credentials</Text>
              </View>
              <Pressable style={styles.modalCloseBtn} onPress={() => setShowAddModal(false)}>
                <Ionicons name="close" size={20} color="#FFFFFF" />
              </Pressable>
            </LinearGradient>

            <ScrollView style={styles.modalBody} showsVerticalScrollIndicator={false}>
              <View style={styles.formRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>First Name *</Text>
                  <TextInput
                    value={newFirstName}
                    onChangeText={setNewFirstName}
                    placeholder="e.g. Priya"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.inputLabel}>Last Name</Text>
                  <TextInput
                    value={newLastName}
                    onChangeText={setNewLastName}
                    placeholder="e.g. Verma"
                    placeholderTextColor="#94A3B8"
                    style={styles.input}
                  />
                </View>
              </View>

              <Text style={styles.inputLabel}>Official Email Address *</Text>
              <TextInput
                value={newEmail}
                onChangeText={setNewEmail}
                placeholder="priya.verma@company.com"
                placeholderTextColor="#94A3B8"
                autoCapitalize="none"
                keyboardType="email-address"
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Contact Phone</Text>
              <TextInput
                value={newPhone}
                onChangeText={setNewPhone}
                placeholder="+91 98765 43210"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Designation</Text>
              <TextInput
                value={newDesignation}
                onChangeText={setNewDesignation}
                placeholder="e.g. Senior HR Manager"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Department</Text>
              <TextInput
                value={newDepartment}
                onChangeText={setNewDepartment}
                placeholder="Human Resources"
                placeholderTextColor="#94A3B8"
                style={styles.input}
              />

              <Text style={styles.inputLabel}>Temporary Password *</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Defaults to 123456"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  style={[styles.input, { flex: 1, marginBottom: 0 }]}
                />
                <Pressable
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Ionicons
                    name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color="#64748B"
                  />
                </Pressable>
              </View>

              {/* Automatic Email Dispatch Notice */}
              <View style={styles.emailNoticeBox}>
                <Ionicons name="mail" size={16} color="#4F46E5" />
                <Text style={styles.emailNoticeText}>
                  A welcome email with login credentials and secure sign-in URL will automatically be dispatched to this HR upon provisioning.
                </Text>
              </View>

              <Pressable
                style={[styles.submitBtn, creating && { opacity: 0.7 }]}
                onPress={handleCreateHR}
                disabled={creating}
              >
                {creating ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                    <Text style={styles.submitBtnText}>Register HR Personnel</Text>
                  </>
                )}
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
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
    marginBottom: 12,
  },
  headerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    alignSelf: 'flex-start',
    marginBottom: 4,
  },
  headerBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#E0E7FF',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 11,
    color: '#C7D2FE',
    marginTop: 1,
  },
  addBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.4)',
  },
  addBtnText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    shadowColor: '#000000',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  searchInput: {
    flex: 1,
    fontSize: 12,
    color: '#0F172A',
    padding: 0,
  },
  kpiContainer: {
    paddingHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  kpiCard: {
    width: (width - 40) / 2,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  kpiHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  kpiLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#94A3B8',
    letterSpacing: 0.5,
  },
  kpiIconWrap: {
    width: 22,
    height: 22,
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
    marginTop: 2,
  },
  tabBarWrap: {
    flexDirection: 'row',
    marginHorizontal: 16,
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 3,
    marginBottom: 8,
  },
  segmentTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 7,
    borderRadius: 10,
  },
  segmentTabActive: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#0F172A',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 1 },
    shadowRadius: 3,
    elevation: 2,
  },
  segmentTabText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentTabTextActive: {
    color: '#4F46E5',
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  loadingText: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 8,
  },
  rosterList: {
    gap: 10,
    paddingTop: 4,
  },
  hrCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOpacity: 0.03,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 6,
    elevation: 2,
  },
  hrCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  hrAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
  },
  hrAvatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  hrAvatarFallbackText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#4F46E5',
  },
  hrNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hrName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
    flex: 1,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 6,
  },
  hrDesignation: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  deptPill: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
  },
  deptPillText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#4F46E5',
  },
  hrMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
  },
  contactChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    maxWidth: (width - 70) / 2,
  },
  contactChipText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '500',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 30,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 20,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#334155',
    marginTop: 8,
  },
  emptySub: {
    fontSize: 11,
    color: '#94A3B8',
    textAlign: 'center',
    marginTop: 4,
  },
  reportsContainer: {
    paddingTop: 4,
  },
  reportSection: {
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
  reportTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  reportSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
    marginBottom: 14,
  },
  reportMetricRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  reportMetricBox: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  reportMetricVal: {
    fontSize: 15,
    fontWeight: '900',
    color: '#4F46E5',
  },
  reportMetricLabel: {
    fontSize: 9.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  slaProgressCard: {
    marginBottom: 12,
  },
  slaHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  slaLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
  },
  slaPct: {
    fontSize: 11,
    fontWeight: '800',
    color: '#4F46E5',
  },
  progressTrack: {
    height: 6,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  modalHeaderSub: {
    fontSize: 11,
    color: '#E0E7FF',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    padding: 20,
  },
  formRow: {
    flexDirection: 'row',
    gap: 12,
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
    marginTop: 10,
  },
  input: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 12,
    color: '#0F172A',
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    padding: 6,
  },
  emailNoticeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#EEF2FF',
    borderRadius: 12,
    padding: 10,
    marginTop: 14,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  emailNoticeText: {
    fontSize: 10.5,
    color: '#3730A3',
    flex: 1,
    lineHeight: 15,
    fontWeight: '500',
  },
  submitBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 13,
    marginTop: 18,
    marginBottom: 30,
    shadowColor: '#4F46E5',
    shadowOpacity: 0.3,
    shadowOffset: { width: 0, height: 3 },
    shadowRadius: 8,
    elevation: 3,
  },
  submitBtnText: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
