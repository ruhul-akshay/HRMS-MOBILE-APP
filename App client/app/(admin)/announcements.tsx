import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  Modal,
  ActivityIndicator,
  RefreshControl,
  Switch,
  StatusBar,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { useAuth } from '@/src/contexts/AuthContext';
import { notificationService, SentBroadcastRecord } from '@/src/services/notification.service';
import { userService } from '@/src/services/user.service';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { User } from '@/src/types';

dayjs.extend(relativeTime);

const { width } = Dimensions.get('window');

const THEME = {
  headerGrad: ['#0284C7', '#0369A1', '#075985'] as const,
  primaryGrad: ['#0284C7', '#0EA5E9'] as const,
  primary: '#0284C7',
  primaryLight: '#E0F2FE',
  sky: '#0EA5E9',
  skyLight: '#BAE6FD',
  emerald: '#10B981',
  emeraldLight: '#D1FAE5',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  warning: '#F59E0B',
  warningLight: '#FEF3C7',
  danger: '#EF4444',
  dangerLight: '#FEE2E2',
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
};

const TEMPLATES = [
  {
    name: 'Townhall Meeting',
    icon: 'megaphone-outline' as const,
    title: 'Monthly Townhall Meeting',
    message: 'Join us for our monthly all-hands townhall meeting this Friday at 4:00 PM. We will review quarterly milestones and company roadmaps.',
    type: 'announcement',
    priority: 'medium' as const,
  },
  {
    name: 'Urgent Action',
    icon: 'warning-outline' as const,
    title: 'Urgent: Submit Timesheets & Declarations',
    message: 'Please complete and submit your pending attendance regularizations and payroll tax declarations before 6:00 PM today.',
    type: 'urgent',
    priority: 'urgent' as const,
  },
  {
    name: 'Holiday Notice',
    icon: 'calendar-outline' as const,
    title: 'Upcoming Company Holiday Notice',
    message: 'Please note that ASTPL offices will remain closed on the upcoming statutory holiday. Emergency on-call support will be available.',
    type: 'broadcast',
    priority: 'medium' as const,
  },
  {
    name: 'Policy Update',
    icon: 'shield-checkmark-outline' as const,
    title: 'Revised HR & Attendance Policy Update',
    message: 'The updated company handbook and work-from-home policy are now published. Kindly read and acknowledge the guidelines in your portal.',
    type: 'policy',
    priority: 'high' as const,
  },
];

export default function AnnouncementsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  // Data states
  const [history, setHistory] = useState<SentBroadcastRecord[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [employees, setEmployees] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Search & Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'all_staff' | 'department' | 'individual'>('all');

  // Push Notification Modal States
  const [showModal, setShowModal] = useState(false);
  const [pushing, setPushing] = useState(false);
  const [target, setTarget] = useState<'all' | 'department' | 'individual' | 'role'>('all');
  const [selectedDeptId, setSelectedDeptId] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedRole, setSelectedRole] = useState('manager');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifType, setNotifType] = useState('broadcast');
  const [notifPriority, setNotifPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');
  const [sendEmail, setSendEmail] = useState(false);
  const [empSearch, setEmpSearch] = useState('');

  // Details Modal
  const [selectedRecord, setSelectedRecord] = useState<SentBroadcastRecord | null>(null);

  // Fetch initial data
  const fetchData = useCallback(async () => {
    try {
      const [histRes, deptRes, empRes] = await Promise.allSettled([
        notificationService.getSentHistory({ limit: 50 }),
        api.get(ENDPOINTS.DEPARTMENTS.BASE),
        userService.getAll({ limit: 150 }),
      ]);

      if (histRes.status === 'fulfilled' && histRes.value?.data) {
        setHistory(Array.isArray(histRes.value.data) ? histRes.value.data : []);
      }

      if (deptRes.status === 'fulfilled' && deptRes.value?.data) {
        const rawDepts = deptRes.value.data?.data || deptRes.value.data;
        setDepartments(Array.isArray(rawDepts) ? rawDepts : []);
      }

      if (empRes.status === 'fulfilled' && empRes.value?.data) {
        const rawEmps =
          (empRes.value.data as any)?.users ||
          (Array.isArray(empRes.value.data) ? empRes.value.data : (empRes.value.data as any)?.data);
        setEmployees(Array.isArray(rawEmps) ? rawEmps : []);
      }
    } catch (e) {
      console.warn('[Announcements] load error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchData();
  };

  // Recipient count estimation
  const estimatedCount = useMemo(() => {
    if (target === 'all') return employees.length > 0 ? employees.length : 'All';
    if (target === 'department') {
      if (!selectedDeptId) return 0;
      return employees.filter((e) => {
        const deptId = typeof e.department === 'object' && e.department ? (e.department as any)._id : e.department;
        return deptId === selectedDeptId;
      }).length;
    }
    if (target === 'individual') return selectedUserIds.length;
    if (target === 'role') return employees.filter((e) => e.role === selectedRole).length;
    return 0;
  }, [target, selectedDeptId, selectedUserIds, selectedRole, employees]);

  // Filtered employees for employee picker inside modal
  const filteredModalEmployees = useMemo(() => {
    if (!empSearch.trim()) return employees;
    const q = empSearch.toLowerCase();
    return employees.filter(
      (e) =>
        e.firstName?.toLowerCase().includes(q) ||
        e.lastName?.toLowerCase().includes(q) ||
        e.email?.toLowerCase().includes(q) ||
        e.designation?.toLowerCase().includes(q) ||
        e.employeeId?.toLowerCase().includes(q)
    );
  }, [employees, empSearch]);

  const toggleSelectUser = (id: string) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const applyTemplate = (tpl: typeof TEMPLATES[0]) => {
    setNotifTitle(tpl.title);
    setNotifMessage(tpl.message);
    setNotifType(tpl.type);
    setNotifPriority(tpl.priority);
  };

  const handlePushNotification = async () => {
    if (!notifTitle.trim()) {
      Alert.alert('Required Field', 'Please enter a notification title.');
      return;
    }
    if (!notifMessage.trim()) {
      Alert.alert('Required Field', 'Please enter a notification message body.');
      return;
    }
    if (target === 'department' && !selectedDeptId) {
      Alert.alert('Select Department', 'Please choose a department to receive this notification.');
      return;
    }
    if (target === 'individual' && selectedUserIds.length === 0) {
      Alert.alert('Select Employees', 'Please choose at least one employee recipient.');
      return;
    }

    setPushing(true);
    try {
      const res = await notificationService.push({
        title: notifTitle.trim(),
        message: notifMessage.trim(),
        target,
        departmentId: target === 'department' ? selectedDeptId : undefined,
        recipientIds: target === 'individual' ? selectedUserIds : undefined,
        targetRole: target === 'role' ? selectedRole : undefined,
        type: notifType,
        priority: notifPriority,
        sendEmail,
      });

      setShowModal(false);
      // Reset form
      setNotifTitle('');
      setNotifMessage('');
      setSelectedUserIds([]);
      setSelectedDeptId('');
      setEmpSearch('');

      Alert.alert(
        'Notification Pushed! 🚀',
        res?.message || `Broadcast successfully delivered to ${estimatedCount} employee(s).`
      );

      // Refresh sent history
      fetchData();
    } catch (err: any) {
      Alert.alert('Delivery Failed', err?.response?.data?.message || err?.message || 'Could not push notification.');
    } finally {
      setPushing(false);
    }
  };

  // Filter sent history
  const filteredHistory = useMemo(() => {
    let list = history;
    if (activeFilter === 'all_staff') {
      list = list.filter((h) => h.targetAudience === 'all');
    } else if (activeFilter === 'department') {
      list = list.filter((h) => h.targetAudience === 'department');
    } else if (activeFilter === 'individual') {
      list = list.filter((h) => h.targetAudience === 'individual');
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (h) =>
          h.title.toLowerCase().includes(q) ||
          h.message.toLowerCase().includes(q) ||
          h.sender?.firstName?.toLowerCase().includes(q)
      );
    }
    return list;
  }, [history, activeFilter, searchQuery]);

  // Overall statistics
  const totalSentCount = useMemo(() => {
    return history.reduce((sum, h) => sum + (h.totalSent || 0), 0);
  }, [history]);

  const totalReadCount = useMemo(() => {
    return history.reduce((sum, h) => sum + (h.readCount || 0), 0);
  }, [history]);

  const overallReadRate = totalSentCount > 0 ? Math.round((totalReadCount / totalSentCount) * 100) : 0;

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Hero Header */}
      <LinearGradient colors={THEME.headerGrad} style={styles.heroHeader}>
        <View style={styles.navRow}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.back()}
            hitSlop={10}
          >
            <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.navTitle}>Push Notifications</Text>
            <Text style={styles.navSub}>Admin & HR Broadcast Center</Text>
          </View>
          <Pressable
            style={({ pressed }) => [styles.topPushBtn, pressed && { opacity: 0.85 }]}
            onPress={() => setShowModal(true)}
          >
            <Ionicons name="paper-plane" size={15} color="#0284C7" />
            <Text style={styles.topPushBtnText}>Push</Text>
          </Pressable>
        </View>

        {/* Stats Row */}
        <View style={styles.statsCard}>
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{history.length}</Text>
            <Text style={styles.statLabel}>Broadcasts</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={styles.statNumber}>{totalSentCount || employees.length}</Text>
            <Text style={styles.statLabel}>Deliveries</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statItem}>
            <Text style={[styles.statNumber, { color: THEME.emerald }]}>{overallReadRate}%</Text>
            <Text style={styles.statLabel}>Read Rate</Text>
          </View>
        </View>
      </LinearGradient>

      {/* Main Content Body */}
      <ScrollView
        style={styles.contentScroll}
        contentContainerStyle={[styles.contentContainer, { paddingBottom: insets.bottom + 80 }]}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.primary} />}
        showsVerticalScrollIndicator={false}
      >
        {/* Quick Launch Action Banner */}
        <Pressable
          style={({ pressed }) => [styles.launchBanner, pressed && { transform: [{ scale: 0.99 }] }]}
          onPress={() => setShowModal(true)}
        >
          <LinearGradient
            colors={['#0284C7', '#0EA5E9']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.launchBannerGrad}
          >
            <View style={styles.launchIconBox}>
              <Ionicons name="megaphone" size={24} color="#0284C7" />
            </View>
            <View style={{ flex: 1, marginLeft: 14 }}>
              <Text style={styles.launchTitle}>Create & Push Notification</Text>
              <Text style={styles.launchSub}>
                Send instant alerts to all staff, selected department, or specific employees
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
          </LinearGradient>
        </Pressable>

        {/* Audience Target Chips quick-preview */}
        <View style={styles.audienceChipsRow}>
          <Pressable
            style={styles.audienceChip}
            onPress={() => {
              setTarget('all');
              setShowModal(true);
            }}
          >
            <Ionicons name="globe-outline" size={16} color={THEME.primary} />
            <Text style={styles.audienceChipText}>All Staff ({employees.length})</Text>
          </Pressable>

          <Pressable
            style={styles.audienceChip}
            onPress={() => {
              setTarget('department');
              setShowModal(true);
            }}
          >
            <Ionicons name="business-outline" size={16} color={THEME.purple} />
            <Text style={styles.audienceChipText}>By Department ({departments.length})</Text>
          </Pressable>

          <Pressable
            style={styles.audienceChip}
            onPress={() => {
              setTarget('individual');
              setShowModal(true);
            }}
          >
            <Ionicons name="person-outline" size={16} color={THEME.emerald} />
            <Text style={styles.audienceChipText}>Specific Anyone</Text>
          </Pressable>
        </View>

        {/* Search & Filter Bar */}
        <View style={styles.searchBarWrap}>
          <Ionicons name="search" size={18} color={THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search sent broadcasts..."
            placeholderTextColor={THEME.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={THEME.textMuted} />
            </Pressable>
          )}
        </View>

        {/* Filter Pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.pillsScroll}>
          {[
            { id: 'all', label: 'All Messages' },
            { id: 'all_staff', label: '🌐 All Employees' },
            { id: 'department', label: '🏢 Departments' },
            { id: 'individual', label: '👤 Specific Anyone' },
          ].map((pill) => {
            const active = activeFilter === pill.id;
            return (
              <Pressable
                key={pill.id}
                onPress={() => setActiveFilter(pill.id as any)}
                style={[styles.pillItem, active && styles.pillItemActive]}
              >
                <Text style={[styles.pillText, active && styles.pillTextActive]}>{pill.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Broadcasts List Header */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionHeaderTitle}>Broadcast History</Text>
          <Text style={styles.sectionHeaderCount}>{filteredHistory.length} sent</Text>
        </View>

        {loading && !refreshing ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color={THEME.primary} />
            <Text style={styles.loadingText}>Loading notification history...</Text>
          </View>
        ) : filteredHistory.length === 0 ? (
          <View style={styles.emptyCard}>
            <View style={styles.emptyIconCircle}>
              <Ionicons name="notifications-outline" size={36} color={THEME.textMuted} />
            </View>
            <Text style={styles.emptyTitle}>No Broadcasts Yet</Text>
            <Text style={styles.emptySub}>
              Push your first announcement or notification to keep all employees or selected teams informed.
            </Text>
            <Pressable style={styles.emptyBtn} onPress={() => setShowModal(true)}>
              <Text style={styles.emptyBtnText}>Push First Notification</Text>
            </Pressable>
          </View>
        ) : (
          filteredHistory.map((item, idx) => {
            const isUrgent = item.priority === 'urgent';
            const audienceLabel =
              item.targetAudience === 'all'
                ? 'All Employees'
                : item.targetAudience === 'department'
                ? 'Department'
                : 'Specific Staff';
            const audienceIcon =
              item.targetAudience === 'all'
                ? 'globe-outline'
                : item.targetAudience === 'department'
                ? 'business-outline'
                : 'person-outline';

            return (
              <Pressable
                key={item.id || (typeof item._id === 'string' ? item._id : `${item._id?.title || item.title || 'history'}_${item.createdAt || ''}_${idx}`)}
                style={({ pressed }) => [styles.historyCard, pressed && { opacity: 0.9 }]}
                onPress={() => setSelectedRecord(item)}
              >
                <View style={styles.historyCardHeader}>
                  <View style={[styles.targetBadge, item.targetAudience === 'all' ? styles.badgeAll : styles.badgeTarget]}>
                    <Ionicons name={audienceIcon as any} size={12} color="#0284C7" />
                    <Text style={styles.targetBadgeText}>{audienceLabel}</Text>
                  </View>

                  {isUrgent && (
                    <View style={styles.urgentBadge}>
                      <Ionicons name="flash" size={11} color="#EF4444" />
                      <Text style={styles.urgentBadgeText}>URGENT</Text>
                    </View>
                  )}

                  <Text style={styles.historyTime}>
                    {dayjs(item.createdAt).fromNow()}
                  </Text>
                </View>

                <Text style={styles.historyTitle} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={styles.historyMessage} numberOfLines={2}>
                  {item.message}
                </Text>

                <View style={styles.historyFooter}>
                  <View style={styles.senderInfo}>
                    <Ionicons name="person-circle-outline" size={14} color={THEME.textMuted} />
                    <Text style={styles.senderText} numberOfLines={1}>
                      Sent by {item.sender?.firstName || 'Admin'}
                    </Text>
                  </View>

                  <View style={styles.statsPill}>
                    <Ionicons name="checkmark-done" size={14} color={THEME.emerald} />
                    <Text style={styles.statsPillText}>
                      {item.readCount || 0} / {item.totalSent} Read
                    </Text>
                  </View>
                </View>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* ============================================================== */}
      {/* MODAL: PUSH NOTIFICATION CREATION */}
      {/* ============================================================== */}
      <Modal visible={showModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '92%' }]}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Push Notification</Text>
                <Text style={styles.modalSub}>Broadcast instantly to workforce</Text>
              </View>
              <Pressable
                style={styles.closeBtn}
                onPress={() => setShowModal(false)}
                hitSlop={8}
              >
                <Ionicons name="close" size={20} color={THEME.textSecondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
              {/* 1. Quick Templates */}
              <Text style={styles.fieldSectionLabel}>Quick Templates</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.templateScroll}>
                {TEMPLATES.map((tpl, i) => (
                  <Pressable
                    key={i}
                    style={styles.templateChip}
                    onPress={() => applyTemplate(tpl)}
                  >
                    <Ionicons name={tpl.icon} size={14} color={THEME.primary} />
                    <Text style={styles.templateChipText}>{tpl.name}</Text>
                  </Pressable>
                ))}
              </ScrollView>

              {/* 2. Target Audience Selector */}
              <Text style={styles.fieldSectionLabel}>Target Audience *</Text>
              <View style={styles.audienceSelectorGrid}>
                {[
                  { id: 'all', label: 'All Employees', icon: 'globe-outline', desc: `All ${employees.length} staff` },
                  { id: 'department', label: 'By Department', icon: 'business-outline', desc: 'Single dept' },
                  { id: 'individual', label: 'Specific Anyone', icon: 'person-outline', desc: 'Select staff' },
                  { id: 'role', label: 'By Role', icon: 'shield-outline', desc: 'Managers/Staff' },
                ].map((opt) => {
                  const isSelected = target === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      style={[styles.audienceOptionBox, isSelected && styles.audienceOptionBoxActive]}
                      onPress={() => setTarget(opt.id as any)}
                    >
                      <Ionicons
                        name={opt.icon as any}
                        size={20}
                        color={isSelected ? THEME.primary : THEME.textSecondary}
                      />
                      <Text style={[styles.audienceOptionTitle, isSelected && styles.audienceOptionTitleActive]}>
                        {opt.label}
                      </Text>
                      <Text style={styles.audienceOptionDesc}>{opt.desc}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Dynamic Target Picker: By Department */}
              {target === 'department' && (
                <View style={styles.conditionalPickerBox}>
                  <Text style={styles.pickerLabel}>Choose Target Department</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptScroll}>
                    {departments.map((dept) => {
                      const deptId = dept._id || dept.id;
                      const isSel = selectedDeptId === deptId;
                      return (
                        <Pressable
                          key={deptId}
                          style={[styles.deptChip, isSel && styles.deptChipActive]}
                          onPress={() => setSelectedDeptId(deptId)}
                        >
                          <Text style={[styles.deptChipText, isSel && styles.deptChipTextActive]}>
                            {dept.name}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Dynamic Target Picker: Specific Anyone (Search & Multi-select) */}
              {target === 'individual' && (
                <View style={styles.conditionalPickerBox}>
                  <Text style={styles.pickerLabel}>
                    Select Employee(s) ({selectedUserIds.length} chosen)
                  </Text>
                  <View style={styles.empSearchBox}>
                    <Ionicons name="search" size={16} color={THEME.textMuted} />
                    <TextInput
                      style={styles.empSearchInput}
                      placeholder="Search employee by name, ID or role..."
                      placeholderTextColor={THEME.textMuted}
                      value={empSearch}
                      onChangeText={setEmpSearch}
                    />
                  </View>

                  <ScrollView style={styles.empListContainer} nestedScrollEnabled>
                    {filteredModalEmployees.slice(0, 15).map((emp) => {
                      const empId = emp._id || emp.id;
                      const isChecked = selectedUserIds.includes(empId);
                      return (
                        <Pressable
                          key={empId}
                          style={[styles.empRowItem, isChecked && styles.empRowItemActive]}
                          onPress={() => toggleSelectUser(empId)}
                        >
                          <View style={styles.empAvatarCircle}>
                            <Text style={styles.empAvatarInitials}>
                              {(emp.firstName?.[0] || 'E') + (emp.lastName?.[0] || '')}
                            </Text>
                          </View>
                          <View style={{ flex: 1, marginLeft: 10 }}>
                            <Text style={styles.empRowName}>
                              {emp.firstName} {emp.lastName}
                            </Text>
                            <Text style={styles.empRowSub}>
                              {emp.designation || 'Staff'} • {emp.employeeId || 'EMP'}
                            </Text>
                          </View>
                          <Ionicons
                            name={isChecked ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={isChecked ? THEME.primary : THEME.textMuted}
                          />
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              )}

              {/* Dynamic Target Picker: By Role */}
              {target === 'role' && (
                <View style={styles.conditionalPickerBox}>
                  <Text style={styles.pickerLabel}>Select Role Group</Text>
                  <View style={styles.roleChipsRow}>
                    {['employee', 'manager', 'hr'].map((r) => {
                      const isSel = selectedRole === r;
                      return (
                        <Pressable
                          key={r}
                          style={[styles.roleChip, isSel && styles.roleChipActive]}
                          onPress={() => setSelectedRole(r)}
                        >
                          <Text style={[styles.roleChipText, isSel && styles.roleChipTextActive]}>
                            {r.toUpperCase()}S
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              )}

              {/* 3. Notification Category & Priority */}
              <View style={styles.twoColRow}>
                <View style={{ flex: 1, marginRight: 8 }}>
                  <Text style={styles.fieldSectionLabel}>Category</Text>
                  <View style={styles.chipOptionContainer}>
                    {[
                      { key: 'broadcast', label: '📢 General' },
                      { key: 'urgent', label: '🚨 Urgent' },
                      { key: 'policy', label: '🛡️ Policy' },
                    ].map((c) => (
                      <Pressable
                        key={c.key}
                        style={[styles.smallChip, notifType === c.key && styles.smallChipActive]}
                        onPress={() => setNotifType(c.key)}
                      >
                        <Text style={[styles.smallChipText, notifType === c.key && styles.smallChipTextActive]}>
                          {c.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>

                <View style={{ flex: 1, marginLeft: 8 }}>
                  <Text style={styles.fieldSectionLabel}>Priority</Text>
                  <View style={styles.chipOptionContainer}>
                    {[
                      { key: 'medium', label: 'Normal' },
                      { key: 'high', label: 'High' },
                      { key: 'urgent', label: 'Urgent' },
                    ].map((p) => (
                      <Pressable
                        key={p.key}
                        style={[styles.smallChip, notifPriority === p.key && styles.smallChipActive]}
                        onPress={() => setNotifPriority(p.key as any)}
                      >
                        <Text style={[styles.smallChipText, notifPriority === p.key && styles.smallChipTextActive]}>
                          {p.label}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </View>

              {/* 4. Notification Title */}
              <Text style={styles.fieldSectionLabel}>Title *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Townhall Meeting or Important Policy Notice"
                placeholderTextColor={THEME.textMuted}
                value={notifTitle}
                onChangeText={setNotifTitle}
                maxLength={90}
              />

              {/* 5. Notification Message */}
              <View style={styles.messageLabelRow}>
                <Text style={styles.fieldSectionLabel}>Message Body *</Text>
                <Text style={styles.charCount}>{notifMessage.length}/500</Text>
              </View>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                placeholder="Type the message you want every recipient to see on their device..."
                placeholderTextColor={THEME.textMuted}
                value={notifMessage}
                onChangeText={setNotifMessage}
                multiline
                numberOfLines={4}
                maxLength={500}
                textAlignVertical="top"
              />

              {/* 6. Email Copy Toggle */}
              <View style={styles.switchRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.switchTitle}>Dispatch Email Copy</Text>
                  <Text style={styles.switchSub}>Also email this broadcast to the recipients' official email</Text>
                </View>
                <Switch
                  value={sendEmail}
                  onValueChange={setSendEmail}
                  trackColor={{ false: '#CBD5E1', true: THEME.primary }}
                  thumbColor="#FFFFFF"
                />
              </View>

              {/* 7. Live Preview Card */}
              {notifTitle.trim().length > 0 && (
                <View style={styles.previewBox}>
                  <Text style={styles.previewHeaderLabel}>Employee Notification Preview</Text>
                  <View style={styles.previewCard}>
                    <View style={styles.previewIconWrap}>
                      <Ionicons
                        name={notifType === 'urgent' ? 'warning-outline' : 'megaphone-outline'}
                        size={20}
                        color="#0284C7"
                      />
                    </View>
                    <View style={{ flex: 1, marginLeft: 10 }}>
                      <View style={styles.previewTitleRow}>
                        <Text style={styles.previewTitle} numberOfLines={1}>
                          {notifTitle}
                        </Text>
                        <Text style={styles.previewTime}>Just now</Text>
                      </View>
                      <Text style={styles.previewMessage} numberOfLines={2}>
                        {notifMessage || 'Notification description will appear here...'}
                      </Text>
                      <Text style={styles.previewSender}>
                        From: {user?.firstName || 'HR'} {user?.lastName || 'Admin'}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>

            {/* Modal Footer / Action Button */}
            <View style={styles.modalFooter}>
              <Pressable
                style={({ pressed }) => [
                  styles.submitBtn,
                  pushing && { opacity: 0.7 },
                  pressed && { opacity: 0.9 },
                ]}
                disabled={pushing}
                onPress={handlePushNotification}
              >
                <LinearGradient colors={THEME.primaryGrad} style={styles.submitBtnGrad}>
                  {pushing ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="paper-plane" size={18} color="#FFFFFF" style={{ marginRight: 8 }} />
                      <Text style={styles.submitBtnText}>
                        Push to {estimatedCount} Employee{estimatedCount !== 1 ? 's' : ''}
                      </Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* ============================================================== */}
      {/* MODAL: VIEW SENT BROADCAST DETAILS */}
      {/* ============================================================== */}
      {selectedRecord && (
        <Modal visible={!!selectedRecord} animationType="fade" transparent>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalSheet, { maxHeight: '75%' }]}>
              <View style={styles.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.modalTitle} numberOfLines={1}>
                    {selectedRecord.title}
                  </Text>
                  <Text style={styles.modalSub}>
                    Sent {dayjs(selectedRecord.createdAt).format('DD MMM YYYY, hh:mm A')}
                  </Text>
                </View>
                <Pressable
                  style={styles.closeBtn}
                  onPress={() => setSelectedRecord(null)}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={20} color={THEME.textSecondary} />
                </Pressable>
              </View>

              <ScrollView contentContainerStyle={styles.modalBody}>
                {/* Delivery Stats Box */}
                <View style={styles.detailStatsBox}>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatNum}>{selectedRecord.totalSent}</Text>
                    <Text style={styles.detailStatLbl}>Recipients</Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={[styles.detailStatNum, { color: THEME.emerald }]}>
                      {selectedRecord.readCount}
                    </Text>
                    <Text style={styles.detailStatLbl}>Read</Text>
                  </View>
                  <View style={styles.detailStatItem}>
                    <Text style={styles.detailStatNum}>
                      {selectedRecord.totalSent - (selectedRecord.readCount || 0)}
                    </Text>
                    <Text style={styles.detailStatLbl}>Unread</Text>
                  </View>
                </View>

                {/* Message Body */}
                <Text style={styles.fieldSectionLabel}>Broadcast Message</Text>
                <View style={styles.detailMessageBox}>
                  <Text style={styles.detailMessageText}>{selectedRecord.message}</Text>
                </View>

                {/* Target & Sender info */}
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailMetaLabel}>Target Audience:</Text>
                  <Text style={styles.detailMetaValue}>
                    {selectedRecord.targetAudience === 'all'
                      ? 'All Employees'
                      : selectedRecord.targetAudience === 'department'
                      ? 'Specific Department'
                      : 'Specific Individuals'}
                  </Text>
                </View>
                <View style={styles.detailMetaRow}>
                  <Text style={styles.detailMetaLabel}>Priority:</Text>
                  <Text style={styles.detailMetaValue}>
                    {selectedRecord.priority?.toUpperCase() || 'NORMAL'}
                  </Text>
                </View>
                {selectedRecord.sender?.firstName && (
                  <View style={styles.detailMetaRow}>
                    <Text style={styles.detailMetaLabel}>Sent by:</Text>
                    <Text style={styles.detailMetaValue}>
                      {selectedRecord.sender.firstName} {selectedRecord.sender.lastName || ''}
                    </Text>
                  </View>
                )}
              </ScrollView>

              <View style={styles.modalFooter}>
                <Pressable
                  style={styles.closeFullBtn}
                  onPress={() => setSelectedRecord(null)}
                >
                  <Text style={styles.closeFullBtnText}>Close</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  heroHeader: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  navSub: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 1,
  },
  topPushBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  topPushBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0284C7',
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  statLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.textMuted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  statDivider: {
    width: 1,
    height: 28,
    backgroundColor: THEME.border,
  },
  contentScroll: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
  },
  launchBanner: {
    borderRadius: 16,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#0284C7',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  launchBannerGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
  },
  launchIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  launchTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  launchSub: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.9)',
    marginTop: 2,
    lineHeight: 15,
  },
  audienceChipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  audienceChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 10,
    paddingHorizontal: 6,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 6,
  },
  audienceChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  searchBarWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontSize: 14,
    color: THEME.textPrimary,
  },
  pillsScroll: {
    marginBottom: 16,
  },
  pillItem: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.border,
    marginRight: 8,
  },
  pillItemActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  pillText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  pillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionHeaderTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  sectionHeaderCount: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textMuted,
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 13,
    color: THEME.textMuted,
    marginTop: 8,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    marginTop: 10,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  emptySub: {
    fontSize: 13,
    color: THEME.textMuted,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
    paddingHorizontal: 16,
  },
  emptyBtn: {
    marginTop: 16,
    backgroundColor: THEME.primary,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  emptyBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  historyCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  historyCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  targetBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    gap: 4,
  },
  badgeAll: {
    backgroundColor: '#E0F2FE',
  },
  badgeTarget: {
    backgroundColor: '#F3E8FF',
  },
  targetBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0284C7',
  },
  urgentBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 6,
    gap: 2,
  },
  urgentBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#EF4444',
  },
  historyTime: {
    marginLeft: 'auto',
    fontSize: 11,
    color: THEME.textMuted,
  },
  historyTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: THEME.textPrimary,
    marginBottom: 4,
  },
  historyMessage: {
    fontSize: 13,
    color: THEME.textSecondary,
    lineHeight: 18,
    marginBottom: 12,
  },
  historyFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: THEME.borderLight,
    paddingTop: 10,
  },
  senderInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  senderText: {
    fontSize: 11,
    color: THEME.textMuted,
    fontWeight: '500',
  },
  statsPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  statsPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    overflow: 'hidden',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderLight,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: THEME.textMuted,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: THEME.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  fieldSectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
    marginBottom: 8,
    marginTop: 4,
  },
  templateScroll: {
    marginBottom: 16,
  },
  templateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E0F2FE',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
    marginRight: 8,
    gap: 6,
  },
  templateChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0369A1',
  },
  audienceSelectorGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 14,
  },
  audienceOptionBox: {
    width: (width - 40 - 8) / 2,
    backgroundColor: THEME.bg,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: THEME.border,
    alignItems: 'flex-start',
  },
  audienceOptionBoxActive: {
    backgroundColor: '#E0F2FE',
    borderColor: THEME.primary,
  },
  audienceOptionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
    marginTop: 6,
  },
  audienceOptionTitleActive: {
    color: THEME.primary,
  },
  audienceOptionDesc: {
    fontSize: 10,
    color: THEME.textMuted,
    marginTop: 2,
  },
  conditionalPickerBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 14,
  },
  pickerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textSecondary,
    marginBottom: 8,
  },
  deptScroll: {
    flexDirection: 'row',
  },
  deptChip: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    marginRight: 8,
  },
  deptChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  deptChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  deptChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  empSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 8,
  },
  empSearchInput: {
    flex: 1,
    fontSize: 12,
    marginLeft: 6,
    color: THEME.textPrimary,
  },
  empListContainer: {
    maxHeight: 180,
  },
  empRowItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 8,
    marginBottom: 6,
    borderWidth: 1,
    borderColor: THEME.borderLight,
  },
  empRowItemActive: {
    backgroundColor: '#E0F2FE',
    borderColor: THEME.primary,
  },
  empAvatarCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#BAE6FD',
    alignItems: 'center',
    justifyContent: 'center',
  },
  empAvatarInitials: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0284C7',
  },
  empRowName: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  empRowSub: {
    fontSize: 11,
    color: THEME.textMuted,
  },
  roleChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  roleChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  roleChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  roleChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  roleChipTextActive: {
    color: '#FFFFFF',
  },
  twoColRow: {
    flexDirection: 'row',
    marginBottom: 14,
  },
  chipOptionContainer: {
    flexDirection: 'row',
    gap: 4,
  },
  smallChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  smallChipActive: {
    backgroundColor: '#E0F2FE',
    borderColor: THEME.primary,
  },
  smallChipText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  smallChipTextActive: {
    color: THEME.primary,
    fontWeight: '700',
  },
  textInput: {
    backgroundColor: THEME.bg,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
    color: THEME.textPrimary,
    marginBottom: 14,
  },
  messageLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  charCount: {
    fontSize: 11,
    color: THEME.textMuted,
  },
  textArea: {
    minHeight: 85,
    marginBottom: 14,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: THEME.bg,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 16,
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  switchSub: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 1,
  },
  previewBox: {
    marginTop: 4,
    marginBottom: 16,
  },
  previewHeaderLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textMuted,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  previewCard: {
    flexDirection: 'row',
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  previewIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E0F2FE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: THEME.textPrimary,
    flex: 1,
  },
  previewTime: {
    fontSize: 10,
    color: THEME.textMuted,
    marginLeft: 6,
  },
  previewMessage: {
    fontSize: 12,
    color: THEME.textSecondary,
    lineHeight: 16,
    marginTop: 2,
  },
  previewSender: {
    fontSize: 10,
    color: THEME.primary,
    fontWeight: '600',
    marginTop: 4,
  },
  modalFooter: {
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.borderLight,
    backgroundColor: '#FFFFFF',
  },
  submitBtn: {
    borderRadius: 12,
    overflow: 'hidden',
  },
  submitBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
  },
  submitBtnText: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  // Detail Modal Styles
  detailStatsBox: {
    flexDirection: 'row',
    backgroundColor: THEME.bg,
    borderRadius: 12,
    padding: 14,
    justifyContent: 'space-around',
    marginBottom: 16,
  },
  detailStatItem: {
    alignItems: 'center',
  },
  detailStatNum: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  detailStatLbl: {
    fontSize: 11,
    color: THEME.textMuted,
    fontWeight: '600',
    marginTop: 2,
  },
  detailMessageBox: {
    backgroundColor: THEME.bg,
    padding: 14,
    borderRadius: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  detailMessageText: {
    fontSize: 14,
    lineHeight: 20,
    color: THEME.textPrimary,
  },
  detailMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: THEME.borderLight,
  },
  detailMetaLabel: {
    fontSize: 12,
    color: THEME.textMuted,
    fontWeight: '600',
  },
  detailMetaValue: {
    fontSize: 12,
    color: THEME.textPrimary,
    fontWeight: '700',
  },
  closeFullBtn: {
    backgroundColor: THEME.bg,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  closeFullBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
});
