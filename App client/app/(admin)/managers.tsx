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
  ActivityIndicator,
  Linking,
  Dimensions,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const { width } = Dimensions.get('window');

interface TeamMember {
  _id: string;
  firstName: string;
  lastName?: string;
  employeeId?: string;
  avatar?: string;
  designation?: string;
  email?: string;
  phone?: string;
  department?: {
    name?: string;
  };
}

interface ManagerItem {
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
  role?: string;
  directReportsCount?: number;
  teamMembers?: TeamMember[];
}

export default function ManagersScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedManagerIds, setExpandedManagerIds] = useState<Record<string, boolean>>({});

  const [managers, setManagers] = useState<ManagerItem[]>([]);
  const [metrics, setMetrics] = useState({
    totalManagers: 0,
    totalSupervisedEmployees: 0,
    avgTeamSize: '0',
    pendingManagerApprovals: 0,
  });

  const fetchManagersData = async () => {
    try {
      setLoading(true);
      const res: any = await api.get(ENDPOINTS.USERS.MANAGERS_SUMMARY);
      if (res?.data?.data) {
        const d = res.data.data;
        if (Array.isArray(d.managers)) {
          setManagers(d.managers);
        }
        if (d.metrics) {
          setMetrics(d.metrics);
        }
      }
    } catch (err: any) {
      console.log('Error fetching managers summary:', err?.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchManagersData();
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchManagersData();
    setRefreshing(false);
  }, []);

  const toggleExpand = (managerId: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedManagerIds((prev) => ({
      ...prev,
      [managerId]: !prev[managerId],
    }));
  };

  const filteredManagers = managers.filter((m) => {
    const q = searchQuery.toLowerCase();
    const fullName = `${m.firstName} ${m.lastName || ''}`.toLowerCase();
    const email = (m.email || '').toLowerCase();
    const designation = (m.designation || '').toLowerCase();
    const dept = (typeof m.department === 'object' && m.department ? (m.department as any)?.name || '' : (m.department as any) || '').toLowerCase();
    return fullName.includes(q) || email.includes(q) || designation.includes(q) || dept.includes(q);
  });

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* Top Header Banner */}
      <LinearGradient
        colors={['#115E59', '#0F766E', '#14B8A6']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        <View style={styles.headerTopBar}>
          <View style={{ flex: 1 }}>
            <View style={styles.headerBadge}>
              <Ionicons name="people" size={13} color="#CCFBF1" />
              <Text style={styles.headerBadgeText}>Hierarchical Leadership</Text>
            </View>
            <Text style={styles.headerTitle}>Reporting Managers</Text>
            <Text style={styles.headerSub}>Team supervision, direct reports & approvals pipeline</Text>
          </View>
        </View>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color="#94A3B8" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search manager by name, department, role..."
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

      {/* 4 Dynamic Manager Telemetry Cards */}
      <View style={styles.kpiContainer}>
        <View style={styles.kpiGrid}>
          {/* KPI 1: Total Managers */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>MANAGERS</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#CCFBF1' }]}>
                <Ionicons name="people" size={14} color="#0D9488" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.totalManagers}</Text>
            <Text style={[styles.kpiSub, { color: '#0D9488' }]}>Active Leads</Text>
          </View>

          {/* KPI 2: Supervised Staff */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>TEAM MEMBERS</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#EEF2FF' }]}>
                <Ionicons name="git-network" size={14} color="#4F46E5" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.totalSupervisedEmployees}</Text>
            <Text style={[styles.kpiSub, { color: '#4F46E5' }]}>Direct Reports</Text>
          </View>

          {/* KPI 3: Avg Team Size */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>AVG TEAM SIZE</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#FEF3C7' }]}>
                <Ionicons name="pie-chart" size={14} color="#D97706" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.avgTeamSize}</Text>
            <Text style={[styles.kpiSub, { color: '#D97706' }]}>Members / Lead</Text>
          </View>

          {/* KPI 4: Pending Approvals */}
          <View style={styles.kpiCard}>
            <View style={styles.kpiHeader}>
              <Text style={styles.kpiLabel}>STEP-1 QUEUE</Text>
              <View style={[styles.kpiIconWrap, { backgroundColor: '#FFE4E6' }]}>
                <Ionicons name="time" size={14} color="#E11D48" />
              </View>
            </View>
            <Text style={styles.kpiValue}>{metrics.pendingManagerApprovals}</Text>
            <Text style={[styles.kpiSub, { color: '#E11D48' }]}>Awaiting Review</Text>
          </View>
        </View>
      </View>

      {/* Managers List */}
      {loading && !refreshing ? (
        <View style={styles.loadingBox}>
          <ActivityIndicator size="large" color="#0F766E" />
          <Text style={styles.loadingText}>Loading team hierarchies...</Text>
        </View>
      ) : (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={{ paddingBottom: insets.bottom + 40 }}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#0F766E" />}
          showsVerticalScrollIndicator={false}
        >
          {filteredManagers.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="people-outline" size={40} color="#CBD5E1" />
              <Text style={styles.emptyTitle}>No reporting managers found</Text>
              <Text style={styles.emptySub}>
                {searchQuery ? 'Try adjusting your search keywords' : 'Managers assigned to employees will be listed here'}
              </Text>
            </View>
          ) : (
            filteredManagers.map((manager) => {
              const isExpanded = !!expandedManagerIds[manager._id];
              const reportsCount = manager.directReportsCount || 0;
              const team = manager.teamMembers || [];

              return (
                <View key={manager._id} style={styles.managerCard}>
                  {/* Top Profile Summary */}
                  <View style={styles.managerHeaderRow}>
                    {manager.avatar ? (
                      <Image source={{ uri: manager.avatar }} style={styles.managerAvatar} />
                    ) : (
                      <View style={styles.avatarFallback}>
                        <Text style={styles.avatarFallbackText}>
                          {manager.firstName?.[0]}
                          {manager.lastName?.[0] || ''}
                        </Text>
                      </View>
                    )}

                    <View style={{ flex: 1, marginLeft: 12 }}>
                      <Text style={styles.managerName} numberOfLines={1}>
                        {manager.firstName} {manager.lastName || ''}
                      </Text>
                      <Text style={styles.managerDesignation} numberOfLines={1}>
                        {manager.designation || 'Team Lead / Manager'}
                      </Text>
                      <View style={styles.deptBadge}>
                        <Text style={styles.deptBadgeText}>
                          {typeof manager.department === 'object' ? manager.department?.name : manager.department || 'Operations'}
                        </Text>
                      </View>
                    </View>

                    {/* Direct Reports Count Badge (Toggles Team View) */}
                    <Pressable
                      style={[styles.reportsToggleBadge, isExpanded && styles.reportsToggleBadgeActive]}
                      onPress={() => toggleExpand(manager._id)}
                    >
                      <Ionicons
                        name="people"
                        size={12}
                        color={isExpanded ? '#FFFFFF' : '#0F766E'}
                      />
                      <Text style={[styles.reportsToggleText, isExpanded && { color: '#FFFFFF' }]}>
                        {reportsCount} {reportsCount === 1 ? 'Report' : 'Reports'}
                      </Text>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={12}
                        color={isExpanded ? '#FFFFFF' : '#0F766E'}
                      />
                    </Pressable>
                  </View>

                  {/* Manager Contacts */}
                  <View style={styles.contactBar}>
                    <Pressable
                      style={styles.contactChip}
                      onPress={() => manager.email && Linking.openURL(`mailto:${manager.email}`)}
                    >
                      <Ionicons name="mail-outline" size={12} color="#0F766E" />
                      <Text style={styles.contactText} numberOfLines={1}>{manager.email}</Text>
                    </Pressable>

                    {manager.phone ? (
                      <Pressable
                        style={styles.contactChip}
                        onPress={() => Linking.openURL(`tel:${manager.phone}`)}
                      >
                        <Ionicons name="call-outline" size={12} color="#16A34A" />
                        <Text style={styles.contactText}>{manager.phone}</Text>
                      </Pressable>
                    ) : null}
                  </View>

                  {/* Expandable Direct Reports Section */}
                  {isExpanded && (
                    <View style={styles.teamContainer}>
                      <View style={styles.teamHeader}>
                        <Text style={styles.teamHeaderTitle}>Direct Reports Under {manager.firstName}</Text>
                        <Text style={styles.teamHeaderCount}>({team.length} members)</Text>
                      </View>

                      {team.length === 0 ? (
                        <Text style={styles.noTeamText}>
                          No active employees currently assigned to this reporting manager.
                        </Text>
                      ) : (
                        team.map((member) => (
                          <View key={member._id} style={styles.teamMemberRow}>
                            {member.avatar ? (
                              <Image source={{ uri: member.avatar }} style={styles.memberAvatar} />
                            ) : (
                              <View style={styles.memberAvatarFallback}>
                                <Text style={styles.memberAvatarText}>
                                  {member.firstName?.[0]}
                                </Text>
                              </View>
                            )}

                            <View style={{ flex: 1, marginLeft: 10 }}>
                              <Text style={styles.memberName}>
                                {member.firstName} {member.lastName || ''}
                              </Text>
                              <Text style={styles.memberDesignation}>
                                {member.designation || 'Staff'} • {member.employeeId || 'EMP'}
                              </Text>
                            </View>

                            {member.phone ? (
                              <Pressable
                                style={styles.memberCallBtn}
                                onPress={() => Linking.openURL(`tel:${member.phone}`)}
                              >
                                <Ionicons name="call-outline" size={14} color="#0D9488" />
                              </Pressable>
                            ) : null}
                          </View>
                        ))
                      )}
                    </View>
                  )}
                </View>
              );
            })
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
    color: '#CCFBF1',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '900',
    color: '#FFFFFF',
  },
  headerSub: {
    fontSize: 11,
    color: '#CCFBF1',
    marginTop: 1,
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
    marginBottom: 10,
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
  managerCard: {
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
    marginBottom: 10,
  },
  managerHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  managerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#CCFBF1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarFallbackText: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F766E',
  },
  managerName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  managerDesignation: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 1,
  },
  deptBadge: {
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    alignSelf: 'flex-start',
    marginTop: 4,
    borderWidth: 1,
    borderColor: '#CCFBF1',
  },
  deptBadgeText: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#0F766E',
  },
  reportsToggleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#F0FDFA',
    borderWidth: 1,
    borderColor: '#99F6E4',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
  },
  reportsToggleBadgeActive: {
    backgroundColor: '#0F766E',
    borderColor: '#0F766E',
  },
  reportsToggleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#0F766E',
  },
  contactBar: {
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
  },
  contactText: {
    fontSize: 11,
    color: '#334155',
    fontWeight: '500',
  },
  teamContainer: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 10,
  },
  teamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 8,
  },
  teamHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#0F766E',
  },
  teamHeaderCount: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
  },
  noTeamText: {
    fontSize: 11,
    color: '#94A3B8',
    fontStyle: 'italic',
    paddingVertical: 6,
  },
  teamMemberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  memberAvatar: {
    width: 28,
    height: 28,
    borderRadius: 9,
  },
  memberAvatarFallback: {
    width: 28,
    height: 28,
    borderRadius: 9,
    backgroundColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberAvatarText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
  },
  memberName: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#1E293B',
  },
  memberDesignation: {
    fontSize: 10,
    color: '#64748B',
  },
  memberCallBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: '#CCFBF1',
  },
});
