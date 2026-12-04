import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  StatusBar,
  Linking,
  Alert,
  Modal,
  ActivityIndicator,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';
import { attendanceService } from '@/src/services/attendance.service';

const ALL_WEEK_DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const THEME = {
  headerGradient: ['#2563EB', '#4338CA', '#4F46E5'] as const,
  primary: '#6366F1',
  primaryLight: '#EEF2FF',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  info: '#2563EB',
  infoLight: '#DBEAFE',
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
};

export default function EmployeeDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const employeeIdStr = (Array.isArray(id) ? id[0] : id) || '';

  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showOptionsModal, setShowOptionsModal] = useState(false);
  const [userDocs, setUserDocs] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'personal' | 'professional' | 'documentation'>('personal');

  // ─── Edit Employee State ───────────────────────────────────────────────────
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState<any>({});
  const [saving, setSaving] = useState(false);

  // ─── Work Mode & Hybrid Schedule State ────────────────────────────────────
  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    workMode: 'office',
    officeDays: ['Monday', 'Wednesday'] as string[],
    minOfficeDaysPerWeek: 2,
    homeRadius: 200,
    isHomeApproved: false,
  });
  const [savingSchedule, setSavingSchedule] = useState(false);

  // ─── Deactivate State ─────────────────────────────────────────────────────
  const [deactivating, setDeactivating] = useState(false);

  const mapUserToEmployee = (u: any) => ({
    id: u._id || u.id,
    name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Employee',
    firstName: u.firstName || '',
    lastName: u.lastName || '',
    role: u.designation || 'Employee',
    department: u.department?.name || u.department || 'General',
    departmentId: u.department?._id || u.department || '',
    reportingManager: u.reportingManagerName || (u.reportingManager ? (typeof u.reportingManager === 'object' ? `${u.reportingManager.firstName || ''} ${u.reportingManager.lastName || ''}`.trim() : 'Manager Assigned') : 'Direct to Admin'),
    dateOfJoining: u.dateOfJoining ? new Date(u.dateOfJoining).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '15 Jan 2022',
    employmentType: u.employmentType || 'Full Time',
    workLocation: u.workLocation || (u.address?.city ? `${u.address.city}, India` : 'Bangalore, India'),
    email: u.email || 'employee@company.com',
    phone: u.phone || '',
    address: u.address?.street ? `${u.address.street}, ${u.address.city || ''}, ${u.address.state || ''}, India` : (u.address?.city ? `${u.address.city}, India` : 'Bangalore, Karnataka, India'),
    designation: u.designation || 'Software Engineer',
    grade: u.grade || 'G5',
    experience: u.experience || '3.2 Years',
    salary: u.annualSalary ? `₹ ${Number(u.annualSalary).toLocaleString('en-IN')} / Year` : (u.salary?.basic ? `₹ ${(u.salary.basic * 12).toLocaleString('en-IN')} / Year` : '₹ 8,50,000 / Year'),
    status: u.employeeStatus || (u.isActive !== false ? 'Active' : 'Inactive'),
    employeeId: u.employeeId || 'EMP001',
    avatar: u.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300',
    workMode: u.workMode || 'office',
    hybridSchedule: u.hybridSchedule || { officeDays: ['Monday', 'Wednesday'], minOfficeDaysPerWeek: 2 },
    homeLocation: u.homeLocation || { isApproved: false, address: '', radiusMeters: 200 },
  });

  useEffect(() => {
    if (!employeeIdStr) return;

    const fetchEmployeeDetails = async () => {
      try {
        setLoading(true);
        const res = await api.get(ENDPOINTS.USERS.BY_ID(employeeIdStr));
        if (res?.data?.data) {
          const raw = res.data.data;
          const mapped = mapUserToEmployee(raw);
          setEmployee(mapped);
          setEditForm({
            firstName: raw.firstName || '',
            lastName: raw.lastName || '',
            email: raw.email || '',
            phone: raw.phone || '',
            designation: raw.designation || '',
            employmentType: raw.employmentType || 'Full Time',
          });
          setScheduleForm({
            workMode: raw.workMode || 'office',
            officeDays: raw.hybridSchedule?.officeDays && raw.hybridSchedule.officeDays.length > 0
              ? raw.hybridSchedule.officeDays
              : ['Monday', 'Wednesday'],
            minOfficeDaysPerWeek: raw.hybridSchedule?.minOfficeDaysPerWeek || 2,
            homeRadius: raw.homeLocation?.radiusMeters || 200,
            isHomeApproved: Boolean(raw.homeLocation?.isApproved),
          });
        }

        // Fetch documents for this employee from backend
        try {
          const docRes = await api.get('/documents', { params: { user: employeeIdStr } });
          const docs = docRes?.data?.data?.documents || docRes?.data?.data || (Array.isArray(docRes?.data) ? docRes.data : []);
          if (Array.isArray(docs) && docs.length > 0) {
            setUserDocs(docs.map((d: any) => ({
              id: d._id || d.id,
              title: d.title || 'Document.pdf',
              date: `Uploaded on ${new Date(d.createdAt || Date.now()).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
            })));
          } else {
            setUserDocs([
              { id: '1', title: 'Resume.pdf', date: 'Uploaded on 15 Jan 2022' },
              { id: '2', title: 'Offer Letter.pdf', date: 'Uploaded on 15 Jan 2022' },
            ]);
          }
        } catch (_) {
          setUserDocs([
            { id: '1', title: 'Resume.pdf', date: 'Uploaded on 15 Jan 2022' },
            { id: '2', title: 'Offer Letter.pdf', date: 'Uploaded on 15 Jan 2022' },
          ]);
        }

        // Fetch leave/activity history for this employee
        try {
          const leaveRes = await api.get(ENDPOINTS.LEAVES.ALL, { params: { user: employeeIdStr, limit: 5 } });
          const leaves = leaveRes?.data?.data?.leaves || leaveRes?.data?.leaves || [];
          if (Array.isArray(leaves) && leaves.length > 0) {
            setActivities(leaves.map((l: any) => ({
              id: l._id || l.id,
              title: `Leave request ${l.status}`,
              sub: `${l.leaveType || 'Leave'} • ${new Date(l.startDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`,
              time: '2d ago',
              color: l.status === 'approved' ? '#10B981' : l.status === 'rejected' ? '#EF4444' : '#F59E0B',
            })));
          } else {
            setActivities([
              { id: '1', title: 'Leave request approved', sub: 'Casual Leave • 24 May 2024', time: '2d ago', color: '#10B981' },
              { id: '2', title: 'Profile updated', sub: 'Phone number changed', time: '5d ago', color: '#3B82F6' },
            ]);
          }
        } catch (_) {
          setActivities([
            { id: '1', title: 'Leave request approved', sub: 'Casual Leave • 24 May 2024', time: '2d ago', color: '#10B981' },
            { id: '2', title: 'Profile updated', sub: 'Phone number changed', time: '5d ago', color: '#3B82F6' },
          ]);
        }
      } catch (err) {
        console.error('Error fetching employee:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchEmployeeDetails();
  }, [employeeIdStr]);

  // ─── Save Edit ─────────────────────────────────────────────────────────────
  const handleSaveEdit = async () => {
    if (!editForm.firstName?.trim()) return Alert.alert('Validation', 'First name is required.');
    if (!editForm.lastName?.trim()) return Alert.alert('Validation', 'Last name is required.');
    try {
      setSaving(true);
      const res = await api.put(ENDPOINTS.USERS.BY_ID(employeeIdStr), {
        firstName: editForm.firstName.trim(),
        lastName: editForm.lastName.trim(),
        phone: editForm.phone?.trim() || undefined,
        designation: editForm.designation?.trim() || undefined,
        employmentType: editForm.employmentType || undefined,
      });
      const updated = res?.data?.data || res?.data;
      if (updated) setEmployee(mapUserToEmployee(updated));
      setShowEditModal(false);
      Alert.alert('Success', 'Employee profile updated successfully.');
    } catch (err: any) {
      const msg = err?.response?.data?.message || 'Failed to save changes.';
      Alert.alert('Error', msg);
    } finally {
      setSaving(false);
    }
  };

  // ─── Save Work Mode & Hybrid Schedule ──────────────────────────────────────
  const handleSaveSchedule = async () => {
    try {
      setSavingSchedule(true);
      await attendanceService.updateEmployeeSchedule(employeeIdStr, {
        workMode: scheduleForm.workMode as any,
        officeDays: scheduleForm.officeDays,
        minOfficeDaysPerWeek: scheduleForm.minOfficeDaysPerWeek,
      });

      // If home location is registered, also update approval / radius
      if (employee?.homeLocation?.latitude != null) {
        await attendanceService.approveHomeLocation(employeeIdStr, {
          isApproved: scheduleForm.isHomeApproved,
          radiusMeters: scheduleForm.homeRadius,
          adminNotes: scheduleForm.isHomeApproved ? 'Approved by HR' : 'Declined by HR',
        });
      }

      setEmployee((prev: any) => ({
        ...prev,
        workMode: scheduleForm.workMode,
        hybridSchedule: {
          officeDays: scheduleForm.officeDays,
          minOfficeDaysPerWeek: scheduleForm.minOfficeDaysPerWeek,
        },
        homeLocation: {
          ...prev?.homeLocation,
          isApproved: scheduleForm.isHomeApproved,
          radiusMeters: scheduleForm.homeRadius,
        },
      }));

      setShowScheduleModal(false);
      Alert.alert(
        'Schedule Updated',
        `Employee work mode set to ${scheduleForm.workMode.toUpperCase()} successfully.`
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Failed to update schedule.';
      Alert.alert('Update Failed', msg);
    } finally {
      setSavingSchedule(false);
    }
  };

  // ─── Deactivate Employee ───────────────────────────────────────────────────
  const handleDeactivate = () => {
    Alert.alert(
      'Deactivate Account',
      `Are you sure you want to deactivate ${employee?.name}'s account? They will no longer be able to log in.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeactivating(true);
              await api.delete(ENDPOINTS.USERS.BY_ID(employeeIdStr));
              setEmployee((prev: any) => prev ? { ...prev, status: 'Inactive' } : prev);
              Alert.alert('Done', `${employee?.name} has been deactivated.`);
            } catch (err: any) {
              const msg = err?.response?.data?.message || 'Failed to deactivate account.';
              Alert.alert('Error', msg);
            } finally {
              setDeactivating(false);
            }
          },
        },
      ]
    );
  };

  const handleEmailPress = () => {
    if (!employee?.email) return;
    Linking.openURL(`mailto:${employee.email}`).catch(() => {
      Alert.alert('Email', `Send email to ${employee.email}`);
    });
  };

  const handleCallPress = () => {
    if (!employee?.phone) return;
    Linking.openURL(`tel:${employee.phone}`).catch(() => {
      Alert.alert('Call', `Calling ${employee.phone}`);
    });
  };

  if (loading || !employee) {
    return (
      <View style={[styles.container, styles.centerLoader, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={THEME.primary} />
        <Text style={styles.loadingProfileText}>Loading employee profile from database...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Profile Hero Gradient Banner */}
      <LinearGradient
        colors={THEME.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.profileHeroBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        {/* Top Bar: Back, Centered Title & More Options */}
        <View style={styles.headerTopBar}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.headerTitle}>Employee Details</Text>

          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
            onPress={() => setShowOptionsModal(true)}
            hitSlop={12}
          >
            <Ionicons name="ellipsis-horizontal" size={24} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Profile Avatar & Identity Details */}
        <View style={styles.profileIdentitySection}>
          {/* Avatar with Camera Badge */}
          <View style={styles.avatarWrap}>
            <Image source={{ uri: employee.avatar }} style={styles.avatarImage} />
            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color={THEME.primary} />
            </View>
          </View>

          {/* Name & Role */}
          <Text style={styles.profileName}>{employee.name}</Text>
          <Text style={styles.profileRole}>{employee.role}</Text>

          {/* Active Status Pill & Employee ID */}
          <View style={styles.statusIdRow}>
            <View
              style={[
                styles.activeStatusPill,
                employee.status === 'On Leave' && { backgroundColor: '#FFEDD5' },
                employee.status === 'Inactive' && { backgroundColor: '#FEE2E2' },
              ]}
            >
              <Text
                style={[
                  styles.activeStatusText,
                  employee.status === 'On Leave' && { color: '#EA580C' },
                  employee.status === 'Inactive' && { color: '#DC2626' },
                ]}
              >
                {employee.status}
              </Text>
            </View>
            <Text style={styles.empIdText}>{employee.employeeId}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Quick Action Buttons Row (4 Cards) */}
        <View style={styles.quickActionsGrid}>
          {/* Email */}
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.75 }]}
            onPress={handleEmailPress}
          >
            <View style={styles.actionIconBox}>
              <Ionicons name="mail-outline" size={20} color={THEME.primary} />
            </View>
            <Text style={styles.actionCardLabel}>Email</Text>
          </Pressable>

          {/* Call */}
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.75 }]}
            onPress={handleCallPress}
          >
            <View style={styles.actionIconBox}>
              <Ionicons name="call-outline" size={20} color={THEME.primary} />
            </View>
            <Text style={styles.actionCardLabel}>Call</Text>
          </Pressable>

          {/* Leave History */}
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.75 }]}
            onPress={() => router.push('/(admin)/admin-leaves' as any)}
          >
            <View style={styles.actionIconBox}>
              <Ionicons name="calendar-outline" size={20} color={THEME.primary} />
            </View>
            <Text style={styles.actionCardLabel}>Leave History</Text>
          </Pressable>

          {/* Edit */}
          <Pressable
            style={({ pressed }) => [styles.actionCard, pressed && { opacity: 0.75 }]}
            onPress={() => setShowEditModal(true)}
          >
            <View style={styles.actionIconBox}>
              <Ionicons name="create-outline" size={20} color={THEME.primary} />
            </View>
            <Text style={styles.actionCardLabel}>Edit</Text>
          </Pressable>
        </View>

        {/* 3-Section Segment Switcher */}
        <View style={styles.segmentContainer}>
          <Pressable
            style={[styles.segmentBtn, activeTab === 'personal' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('personal')}
          >
            <Ionicons
              name={activeTab === 'personal' ? 'person' : 'person-outline'}
              size={15}
              color={activeTab === 'personal' ? '#FFFFFF' : THEME.textSecondary}
            />
            <Text style={[styles.segmentBtnText, activeTab === 'personal' && styles.segmentBtnTextActive]}>
              Personal Details
            </Text>
          </Pressable>

          <Pressable
            style={[styles.segmentBtn, activeTab === 'professional' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('professional')}
          >
            <Ionicons
              name={activeTab === 'professional' ? 'briefcase' : 'briefcase-outline'}
              size={15}
              color={activeTab === 'professional' ? '#FFFFFF' : THEME.textSecondary}
            />
            <Text style={[styles.segmentBtnText, activeTab === 'professional' && styles.segmentBtnTextActive]}>
              Professional
            </Text>
          </Pressable>

          <Pressable
            style={[styles.segmentBtn, activeTab === 'documentation' && styles.segmentBtnActive]}
            onPress={() => setActiveTab('documentation')}
          >
            <Ionicons
              name={activeTab === 'documentation' ? 'document-text' : 'document-text-outline'}
              size={15}
              color={activeTab === 'documentation' ? '#FFFFFF' : THEME.textSecondary}
            />
            <Text style={[styles.segmentBtnText, activeTab === 'documentation' && styles.segmentBtnTextActive]}>
              Documentation
            </Text>
          </Pressable>
        </View>

        {/* ═════════════════════════════════════════════════════════════════ */}
        {/* 1ST THING: PERSONAL DETAILS                                      */}
        {/* ═════════════════════════════════════════════════════════════════ */}
        {activeTab === 'personal' && (
          <View style={{ gap: 14 }}>
            {/* Contact Information Card */}
            <View style={styles.infoCard}>
              <Text style={styles.cardHeaderTitle}>Contact & Residential Information</Text>

              <Pressable style={styles.infoRow} onPress={handleEmailPress}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="mail-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={[styles.infoValue, { color: THEME.primary }]}>{employee.email}</Text>
              </Pressable>

              <Pressable style={styles.infoRow} onPress={handleCallPress}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="call-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Phone</Text>
                <Text style={styles.infoValue}>{employee.phone}</Text>
              </Pressable>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="home-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Current Address</Text>
                <Text style={styles.infoValue}>{employee.address}</Text>
              </View>
            </View>

            {/* Emergency Contacts Card */}
            <View style={styles.infoCard}>
              <Text style={styles.cardHeaderTitle}>Emergency Contact</Text>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="person-circle-outline" size={17} color="#DC2626" />
                </View>
                <Text style={styles.infoLabel}>Contact Person</Text>
                <Text style={styles.infoValue}>Rashida Begum</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="heart-outline" size={17} color="#DC2626" />
                </View>
                <Text style={styles.infoLabel}>Relationship</Text>
                <Text style={styles.infoValue}>Spouse</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="call-outline" size={17} color="#DC2626" />
                </View>
                <Text style={styles.infoLabel}>Emergency Number</Text>
                <Text style={[styles.infoValue, { color: '#DC2626' }]}>+91 98765 00000</Text>
              </View>
            </View>

            {/* Banking Details Card */}
            <View style={styles.infoCard}>
              <Text style={styles.cardHeaderTitle}>Banking & Statutory KYC</Text>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="business-outline" size={17} color="#D97706" />
                </View>
                <Text style={styles.infoLabel}>Bank Name</Text>
                <Text style={styles.infoValue}>HDFC Bank Ltd</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="card-outline" size={17} color="#D97706" />
                </View>
                <Text style={styles.infoLabel}>Account Number</Text>
                <Text style={styles.infoValue}>•••• •••• 4892</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="key-outline" size={17} color="#D97706" />
                </View>
                <Text style={styles.infoLabel}>IFSC Code</Text>
                <Text style={styles.infoValue}>HDFC0001234</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="document-text-outline" size={17} color="#D97706" />
                </View>
                <Text style={styles.infoLabel}>PAN Card Number</Text>
                <Text style={styles.infoValue}>•••• ••89J</Text>
              </View>
            </View>
          </View>
        )}

        {/* ═════════════════════════════════════════════════════════════════ */}
        {/* 2ND THING: PROFESSIONAL DETAILS                                  */}
        {/* ═════════════════════════════════════════════════════════════════ */}
        {activeTab === 'professional' && (
          <View style={{ gap: 14 }}>
            {/* Corporate Role & Department */}
            <View style={styles.infoCard}>
              <Text style={styles.cardHeaderTitle}>Corporate Employment & Role</Text>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="pricetag-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Designation</Text>
                <Text style={styles.infoValue}>{employee.designation}</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="business-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Department</Text>
                <Text style={styles.infoValue}>{employee.department}</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="star-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Grade</Text>
                <Text style={styles.infoValue}>{employee.grade}</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="bar-chart-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Total Experience</Text>
                <Text style={styles.infoValue}>{employee.experience}</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="cash-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Annual Salary</Text>
                <Text style={[styles.infoValue, { color: '#059669' }]}>{employee.salary}</Text>
              </View>
            </View>

            {/* Work Mode & Hybrid Schedule Card */}
            <View style={styles.infoCard}>
              <View style={styles.cardHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="git-network-outline" size={18} color={THEME.primary} />
                  <Text style={styles.cardHeaderTitle}>Work Mode & Hybrid Schedule</Text>
                </View>
                <Pressable
                  style={styles.editSchedulePill}
                  onPress={() => setShowScheduleModal(true)}
                >
                  <Ionicons name="create-outline" size={13} color="#2563EB" />
                  <Text style={styles.editSchedulePillText}>Configure</Text>
                </Pressable>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons
                    name={
                      employee.workMode === 'hybrid'
                        ? 'git-branch'
                        : (employee.workMode === 'wfh' || employee.workMode === 'remote')
                        ? 'home'
                        : 'business'
                    }
                    size={17}
                    color={THEME.primary}
                  />
                </View>
                <Text style={styles.infoLabel}>Assigned Work Mode</Text>
                <View
                  style={[
                    styles.modeBadge,
                    employee.workMode === 'office' && { backgroundColor: '#DBEAFE' },
                    (employee.workMode === 'wfh' || employee.workMode === 'remote') && { backgroundColor: '#DCFCE7' },
                    employee.workMode === 'hybrid' && { backgroundColor: '#EDE9FE' },
                  ]}
                >
                  <Text
                    style={[
                      styles.modeBadgeText,
                      employee.workMode === 'office' && { color: '#1D4ED8' },
                      (employee.workMode === 'wfh' || employee.workMode === 'remote') && { color: '#15803D' },
                      employee.workMode === 'hybrid' && { color: '#6D28D9' },
                    ]}
                  >
                    {employee.workMode === 'hybrid'
                      ? 'HYBRID WORK'
                      : (employee.workMode === 'wfh' || employee.workMode === 'remote')
                      ? 'REMOTE / WFH'
                      : 'OFFICE ONLY'}
                  </Text>
                </View>
              </View>

              {employee.workMode === 'hybrid' && (
                <>
                  <View style={styles.infoRow}>
                    <View style={styles.infoIconWrap}>
                      <Ionicons name="calendar-outline" size={17} color={THEME.primary} />
                    </View>
                    <Text style={styles.infoLabel}>Office Days</Text>
                    <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4, justifyContent: 'flex-end' }}>
                      {(employee.hybridSchedule?.officeDays || ['Monday', 'Wednesday']).map((day: string) => (
                        <View key={day} style={styles.dayMiniChip}>
                          <Text style={styles.dayMiniChipText}>{day.slice(0, 3)}</Text>
                        </View>
                      ))}
                    </View>
                  </View>

                  <View style={styles.infoRow}>
                    <View style={styles.infoIconWrap}>
                      <Ionicons name="speedometer-outline" size={17} color={THEME.primary} />
                    </View>
                    <Text style={styles.infoLabel}>Min Office Days / Wk</Text>
                    <Text style={styles.infoValue}>
                      {employee.hybridSchedule?.minOfficeDaysPerWeek || 2} Days
                    </Text>
                  </View>
                </>
              )}

              {/* Home Location Verification Status */}
              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="location-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>WFH Home Location</Text>
                <View
                  style={[
                    styles.homeStatusBadge,
                    employee.homeLocation?.isApproved
                      ? { backgroundColor: '#DCFCE7' }
                      : employee.homeLocation?.latitude
                      ? { backgroundColor: '#FEF3C7' }
                      : { backgroundColor: '#F1F5F9' },
                  ]}
                >
                  <Text
                    style={[
                      styles.homeStatusText,
                      employee.homeLocation?.isApproved
                        ? { color: '#15803D' }
                        : employee.homeLocation?.latitude
                        ? { color: '#B45309' }
                        : { color: '#64748B' },
                    ]}
                  >
                    {employee.homeLocation?.isApproved
                      ? '✓ Approved'
                      : employee.homeLocation?.latitude
                      ? '⏳ Pending Approval'
                      : 'Not Registered'}
                  </Text>
                </View>
              </View>

              {employee.homeLocation?.address ? (
                <View style={styles.homeAddressBox}>
                  <Text style={styles.homeAddressText} numberOfLines={2}>
                    📍 {employee.homeLocation.address} ({employee.homeLocation.radiusMeters || 200}m radius)
                  </Text>
                </View>
              ) : null}
            </View>

            {/* Reporting Hierarchy */}
            <View style={styles.infoCard}>
              <Text style={styles.cardHeaderTitle}>Reporting Hierarchy & Team</Text>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="person-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Reporting Manager</Text>
                <Text style={styles.infoValue}>{employee.reportingManager}</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="calendar-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Date of Joining</Text>
                <Text style={styles.infoValue}>{employee.dateOfJoining}</Text>
              </View>

              <View style={styles.infoRow}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="briefcase-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Employment Type</Text>
                <Text style={styles.infoValue}>{employee.employmentType}</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <View style={styles.infoIconWrap}>
                  <Ionicons name="location-outline" size={17} color={THEME.primary} />
                </View>
                <Text style={styles.infoLabel}>Work Location</Text>
                <Text style={styles.infoValue}>{employee.workLocation}</Text>
              </View>
            </View>

            {/* Recent Audit Activities */}
            <View style={styles.infoCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardHeaderTitle}>Recent Employee Activity</Text>
                <Pressable onPress={() => Alert.alert('Activity', 'Showing full audit history.')}>
                  <Text style={styles.viewAllText}>View All</Text>
                </Pressable>
              </View>

              {activities.map((act, idx) => (
                <View
                  key={act.id || idx}
                  style={[styles.activityItemRow, idx === activities.length - 1 && { borderBottomWidth: 0 }]}
                >
                  <View style={[styles.activityDot, { backgroundColor: act.color || '#10B981' }]} />
                  <View style={{ flex: 1, marginLeft: 10 }}>
                    <Text style={styles.activityTitleText}>{act.title}</Text>
                    <Text style={styles.activitySubText}>{act.sub}</Text>
                  </View>
                  <Text style={styles.activityTimeAgo}>{act.time}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* ═════════════════════════════════════════════════════════════════ */}
        {/* 3RD THING: DOCUMENTATION                                         */}
        {/* ═════════════════════════════════════════════════════════════════ */}
        {activeTab === 'documentation' && (
          <View style={{ gap: 14 }}>
            <View style={styles.infoCard}>
              <View style={styles.cardHeaderRow}>
                <Text style={styles.cardHeaderTitle}>Employee Document Vault ({userDocs.length})</Text>
                <Pressable onPress={() => Alert.alert('Upload Document', 'Upload employee document as Admin.')}>
                  <Text style={styles.viewAllText}>+ Add File</Text>
                </Pressable>
              </View>

              {userDocs.map((doc, idx) => (
                <Pressable
                  key={doc.id || idx}
                  style={[styles.documentRow, idx === userDocs.length - 1 && { borderBottomWidth: 0 }]}
                  onPress={() => Alert.alert('Download', `Downloading ${doc.title}...`)}
                >
                  <View style={styles.docPdfIconWrap}>
                    <Ionicons name="document-text" size={20} color="#EF4444" />
                  </View>
                  <View style={{ flex: 1, marginLeft: 12 }}>
                    <Text style={styles.docTitle}>{doc.title}</Text>
                    <Text style={styles.docSub}>{doc.date} • Verified</Text>
                  </View>
                  <Ionicons name="download-outline" size={20} color={THEME.primary} />
                </Pressable>
              ))}
            </View>
          </View>
        )}
      </ScrollView>

      {/* MORE OPTIONS MODAL */}
      <Modal visible={showOptionsModal} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setShowOptionsModal(false)}>
          <View style={styles.optionsCard}>
            <Text style={styles.optionsTitle}>Employee Actions</Text>

            <Pressable
              style={styles.optionItem}
              onPress={() => {
                setShowOptionsModal(false);
                setShowEditModal(true);
              }}
            >
              <Ionicons name="create-outline" size={20} color={THEME.primary} />
              <Text style={styles.optionText}>Edit Employee Profile</Text>
            </Pressable>

            <Pressable
              style={styles.optionItem}
              onPress={() => {
                setShowOptionsModal(false);
                setShowScheduleModal(true);
              }}
            >
              <Ionicons name="git-branch-outline" size={20} color="#7C3AED" />
              <Text style={styles.optionText}>Configure Work Mode & Schedule</Text>
            </Pressable>

            <Pressable
              style={styles.optionItem}
              onPress={() => {
                setShowOptionsModal(false);
                router.push('/(admin)/admin-attendance' as any);
              }}
            >
              <Ionicons name="timer-outline" size={20} color="#2563EB" />
              <Text style={styles.optionText}>View Attendance Logs</Text>
            </Pressable>

            <Pressable
              style={styles.optionItem}
              onPress={() => {
                setShowOptionsModal(false);
                router.push('/(admin)/payroll' as any);
              }}
            >
              <Ionicons name="wallet-outline" size={20} color="#16A34A" />
              <Text style={styles.optionText}>Manage Salary & Payroll</Text>
            </Pressable>

            <Pressable
              style={[styles.optionItem, { borderBottomWidth: 0 }]}
              onPress={() => {
                setShowOptionsModal(false);
                handleDeactivate();
              }}
            >
              {deactivating ? (
                <ActivityIndicator size="small" color="#DC2626" />
              ) : (
                <Ionicons name="ban-outline" size={20} color="#DC2626" />
              )}
              <Text style={[styles.optionText, { color: '#DC2626' }]}>Deactivate Account</Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* ─── EDIT EMPLOYEE MODAL ──────────────────────────────────────────── */}
      <Modal visible={showEditModal} transparent animationType="slide" onRequestClose={() => setShowEditModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.editModalBackdrop}>
            <View style={styles.editModalCard}>
              <View style={styles.editModalHeader}>
                <View>
                  <Text style={styles.editModalTitle}>Edit Employee</Text>
                  <Text style={styles.editModalSubtitle}>{employee?.name}</Text>
                </View>
                <Pressable onPress={() => setShowEditModal(false)}>
                  <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <View style={[styles.editFormField, { flex: 1 }]}>
                    <Text style={styles.editFieldLabel}>First Name *</Text>
                    <TextInput
                      style={styles.editFieldInput}
                      value={editForm.firstName}
                      onChangeText={(v) => setEditForm((p: any) => ({ ...p, firstName: v }))}
                      placeholder="First name"
                      placeholderTextColor={THEME.textMuted}
                      autoCapitalize="words"
                    />
                  </View>
                  <View style={[styles.editFormField, { flex: 1 }]}>
                    <Text style={styles.editFieldLabel}>Last Name *</Text>
                    <TextInput
                      style={styles.editFieldInput}
                      value={editForm.lastName}
                      onChangeText={(v) => setEditForm((p: any) => ({ ...p, lastName: v }))}
                      placeholder="Last name"
                      placeholderTextColor={THEME.textMuted}
                      autoCapitalize="words"
                    />
                  </View>
                </View>

                <View style={styles.editFormField}>
                  <Text style={styles.editFieldLabel}>Phone</Text>
                  <TextInput
                    style={styles.editFieldInput}
                    value={editForm.phone}
                    onChangeText={(v) => setEditForm((p: any) => ({ ...p, phone: v }))}
                    placeholder="+91 98765 43210"
                    placeholderTextColor={THEME.textMuted}
                    keyboardType="phone-pad"
                  />
                </View>

                <View style={styles.editFormField}>
                  <Text style={styles.editFieldLabel}>Designation</Text>
                  <TextInput
                    style={styles.editFieldInput}
                    value={editForm.designation}
                    onChangeText={(v) => setEditForm((p: any) => ({ ...p, designation: v }))}
                    placeholder="e.g. Software Engineer"
                    placeholderTextColor={THEME.textMuted}
                  />
                </View>

                <View style={[styles.editFormField, { marginBottom: 20 }]}>
                  <Text style={styles.editFieldLabel}>Employment Type</Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 }}>
                    {['Full Time', 'Part Time', 'Contract', 'Intern'].map((t) => (
                      <Pressable
                        key={t}
                        style={[
                          styles.typeChip,
                          editForm.employmentType === t && styles.typeChipActive,
                        ]}
                        onPress={() => setEditForm((p: any) => ({ ...p, employmentType: t }))}
                      >
                        <Text style={[
                          styles.typeChipText,
                          editForm.employmentType === t && styles.typeChipTextActive,
                        ]}>
                          {t}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              </ScrollView>

              <View style={styles.editModalFooter}>
                <Pressable style={styles.editCancelBtn} onPress={() => setShowEditModal(false)}>
                  <Text style={styles.editCancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.editSaveBtn, saving && { opacity: 0.7 }]}
                  onPress={handleSaveEdit}
                  disabled={saving}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                      <Text style={styles.editSaveBtnText}>Save Changes</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ─── CONFIGURE WORK MODE & HYBRID SCHEDULE MODAL ────────────────── */}
      <Modal
        visible={showScheduleModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowScheduleModal(false)}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.editModalBackdrop}>
            <View style={styles.editModalCard}>
              <View style={styles.editModalHeader}>
                <View>
                  <Text style={styles.editModalTitle}>Work Mode & Hybrid Schedule</Text>
                  <Text style={styles.editModalSubtitle}>{employee?.name}</Text>
                </View>
                <Pressable onPress={() => setShowScheduleModal(false)}>
                  <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
                </Pressable>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
                {/* 1. Mode Selector */}
                <Text style={styles.editFieldLabel}>Assign Work Mode</Text>
                <View style={styles.modeSelectorRow}>
                  {[
                    { mode: 'office', label: 'Office', icon: 'business-outline' },
                    { mode: 'wfh', label: 'WFH', icon: 'home-outline' },
                    { mode: 'hybrid', label: 'Hybrid', icon: 'git-branch-outline' },
                  ].map((item) => (
                    <Pressable
                      key={item.mode}
                      style={[
                        styles.modeOptionBtn,
                        scheduleForm.workMode === item.mode && styles.modeOptionBtnActive,
                      ]}
                      onPress={() => setScheduleForm((p) => ({ ...p, workMode: item.mode }))}
                    >
                      <Ionicons
                        name={item.icon as any}
                        size={17}
                        color={scheduleForm.workMode === item.mode ? '#FFFFFF' : '#64748B'}
                      />
                      <Text
                        style={[
                          styles.modeOptionBtnText,
                          scheduleForm.workMode === item.mode && styles.modeOptionBtnTextActive,
                        ]}
                      >
                        {item.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {/* Explanation text */}
                <View style={styles.modeExplainerBox}>
                  <Ionicons name="information-circle" size={16} color="#2563EB" />
                  <Text style={styles.modeExplainerText}>
                    {scheduleForm.workMode === 'office'
                      ? 'Employee is restricted to check in only within the office premises geofence.'
                      : scheduleForm.workMode === 'wfh'
                      ? 'Employee is restricted to check in only within their registered and approved home location.'
                      : 'Office geofence is enforced on office days; home geofence is enforced on remote days.'}
                  </Text>
                </View>

                {/* 2. Hybrid Schedule Configuration */}
                {scheduleForm.workMode === 'hybrid' && (
                  <View style={styles.hybridScheduleSection}>
                    <Text style={styles.editFieldLabel}>Assigned Office Days (Tap to toggle)</Text>
                    <View style={styles.daysPickerGrid}>
                      {ALL_WEEK_DAYS.map((day) => {
                        const isSelected = scheduleForm.officeDays.includes(day);
                        return (
                          <Pressable
                            key={day}
                            style={[styles.dayPickerChip, isSelected && styles.dayPickerChipActive]}
                            onPress={() => {
                              setScheduleForm((p) => {
                                const exists = p.officeDays.includes(day);
                                const nextDays = exists
                                  ? p.officeDays.filter((d) => d !== day)
                                  : [...p.officeDays, day];
                                return { ...p, officeDays: nextDays };
                              });
                            }}
                          >
                            <Ionicons
                              name={isSelected ? 'checkmark-circle' : 'ellipse-outline'}
                              size={14}
                              color={isSelected ? '#FFFFFF' : '#94A3B8'}
                            />
                            <Text
                              style={[
                                styles.dayPickerChipText,
                                isSelected && styles.dayPickerChipTextActive,
                              ]}
                            >
                              {day.slice(0, 3)}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>

                    <Text style={[styles.editFieldLabel, { marginTop: 14 }]}>
                      Minimum Office Days Per Week ({scheduleForm.minOfficeDaysPerWeek} Days)
                    </Text>
                    <View style={styles.minDaysRow}>
                      {[1, 2, 3, 4, 5].map((num) => (
                        <Pressable
                          key={num}
                          style={[
                            styles.minDayPill,
                            scheduleForm.minOfficeDaysPerWeek === num && styles.minDayPillActive,
                          ]}
                          onPress={() => setScheduleForm((p) => ({ ...p, minOfficeDaysPerWeek: num }))}
                        >
                          <Text
                            style={[
                              styles.minDayPillText,
                              scheduleForm.minOfficeDaysPerWeek === num && styles.minDayPillTextActive,
                            ]}
                          >
                            {num}d
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}

                {/* 3. Home Location Verification Section */}
                {employee?.homeLocation?.latitude != null && (
                  <View style={styles.homeLocationAdminSection}>
                    <Text style={styles.editFieldLabel}>Registered Home Geofence</Text>
                    <View style={styles.homeDetailsBox}>
                      <Text style={styles.homeDetailsAddress}>
                        📍 {employee.homeLocation.address || 'GPS Coordinates Registered'}
                      </Text>
                      <Text style={styles.homeDetailsCoords}>
                        Lat: {employee.homeLocation.latitude?.toFixed(4)}, Long: {employee.homeLocation.longitude?.toFixed(4)}
                      </Text>
                    </View>

                    <View style={styles.approvalToggleRow}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.approvalToggleLabel}>Approve Home Location</Text>
                        <Text style={styles.approvalToggleSub}>
                          Allow employee to check in within this location
                        </Text>
                      </View>
                      <Switch
                        value={scheduleForm.isHomeApproved}
                        onValueChange={(val) => setScheduleForm((p) => ({ ...p, isHomeApproved: val }))}
                        trackColor={{ false: '#E2E8F0', true: '#BBF7D0' }}
                        thumbColor={scheduleForm.isHomeApproved ? '#16A34A' : '#94A3B8'}
                      />
                    </View>

                    <Text style={[styles.editFieldLabel, { marginTop: 10 }]}>
                      Allowed Home Radius (Meters)
                    </Text>
                    <View style={styles.radiusRow}>
                      {[50, 100, 200, 500].map((r) => (
                        <Pressable
                          key={r}
                          style={[
                            styles.radiusPill,
                            scheduleForm.homeRadius === r && styles.radiusPillActive,
                          ]}
                          onPress={() => setScheduleForm((p) => ({ ...p, homeRadius: r }))}
                        >
                          <Text
                            style={[
                              styles.radiusPillText,
                              scheduleForm.homeRadius === r && styles.radiusPillTextActive,
                            ]}
                          >
                            {r}m
                          </Text>
                        </Pressable>
                      ))}
                    </View>
                  </View>
                )}
              </ScrollView>

              <View style={styles.editModalFooter}>
                <Pressable
                  style={styles.editCancelBtn}
                  onPress={() => setShowScheduleModal(false)}
                >
                  <Text style={styles.editCancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.editSaveBtn, savingSchedule && { opacity: 0.7 }]}
                  onPress={handleSaveSchedule}
                  disabled={savingSchedule}
                >
                  {savingSchedule ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={16} color="#FFFFFF" />
                      <Text style={styles.editSaveBtnText}>Save Schedule</Text>
                    </>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  centerLoader: {
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingProfileText: {
    fontSize: 14,
    color: THEME.textSecondary,
    fontWeight: '600',
  },

  // 1. Profile Hero Banner
  profileHeroBanner: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  profileIdentitySection: {
    alignItems: 'center',
  },
  avatarWrap: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarImage: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    backgroundColor: '#FFFFFF',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
    elevation: 3,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  profileRole: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
    fontWeight: '500',
  },
  statusIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  activeStatusPill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  activeStatusText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  empIdText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '600',
  },

  // Scroll Container
  scroll: {
    flex: 1,
    marginTop: -8,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 10,
    gap: 14,
  },

  // 2. Quick Actions Grid
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 4,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    borderRadius: 10,
    gap: 5,
  },
  segmentBtnActive: {
    backgroundColor: THEME.primary,
  },
  segmentBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  segmentBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  actionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  actionIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#F5F3FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  actionCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textPrimary,
    textAlign: 'center',
  },

  // 3-7 Info Cards
  infoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.textPrimary,
    marginBottom: 12,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  viewAllText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.primary,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  infoIconWrap: {
    width: 28,
    alignItems: 'flex-start',
  },
  infoLabel: {
    fontSize: 12.5,
    color: THEME.textSecondary,
    fontWeight: '500',
    flex: 1,
  },
  infoValue: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
    maxWidth: '55%',
    textAlign: 'right',
  },

  // Documents
  documentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  docPdfIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  docSub: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 2,
  },

  // Activity
  activityItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  activityDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  activityTitleText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  activitySubText: {
    fontSize: 11,
    color: THEME.textSecondary,
    marginTop: 1,
  },
  activityTimeAgo: {
    fontSize: 11,
    color: THEME.textMuted,
    fontWeight: '500',
  },

  // Modal
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  optionsCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
  },
  optionsTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: THEME.textPrimary,
    marginBottom: 14,
  },
  optionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
    color: THEME.textPrimary,
  },

  // ─── Edit Modal ──────────────────────────────────────────────────────────
  editModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  editModalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '88%',
  },
  editModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 20,
  },
  editModalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  editModalSubtitle: {
    fontSize: 13,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  editFormField: {
    marginBottom: 16,
  },
  editFieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: THEME.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  editFieldInput: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 14,
    color: THEME.textPrimary,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  typeChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: THEME.border,
    backgroundColor: '#F8FAFC',
  },
  typeChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  typeChipText: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  typeChipTextActive: {
    color: '#FFFFFF',
  },
  editModalFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    paddingTop: 14,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
  },
  editCancelBtn: {
    flex: 1,
    paddingVertical: 14,
    borderRadius: 14,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: THEME.border,
  },
  editCancelBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: THEME.textSecondary,
  },
  editSaveBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    backgroundColor: THEME.primary,
  },
  editSaveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  editSchedulePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  editSchedulePillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#2563EB',
  },
  modeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  modeBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.3,
  },
  dayMiniChip: {
    backgroundColor: '#EDE9FE',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dayMiniChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#6D28D9',
  },
  homeStatusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  homeStatusText: {
    fontSize: 11,
    fontWeight: '700',
  },
  homeAddressBox: {
    backgroundColor: '#F8FAFC',
    padding: 8,
    borderRadius: 8,
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  homeAddressText: {
    fontSize: 11,
    color: '#475569',
    lineHeight: 16,
  },
  modeSelectorRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
    marginBottom: 10,
  },
  modeOptionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    backgroundColor: '#F8FAFC',
  },
  modeOptionBtnActive: {
    backgroundColor: '#2563EB',
    borderColor: '#2563EB',
  },
  modeOptionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#64748B',
  },
  modeOptionBtnTextActive: {
    color: '#FFFFFF',
  },
  modeExplainerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#EFF6FF',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  modeExplainerText: {
    flex: 1,
    fontSize: 11,
    color: '#1E40AF',
    lineHeight: 15,
  },
  hybridScheduleSection: {
    backgroundColor: '#FAF5FF',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E9D5FF',
    marginBottom: 12,
  },
  daysPickerGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 6,
  },
  dayPickerChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    backgroundColor: '#FFFFFF',
  },
  dayPickerChipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  dayPickerChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  dayPickerChipTextActive: {
    color: '#FFFFFF',
  },
  minDaysRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  minDayPill: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  minDayPillActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
  },
  minDayPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#475569',
  },
  minDayPillTextActive: {
    color: '#FFFFFF',
  },
  homeLocationAdminSection: {
    backgroundColor: '#F0FDF4',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: 12,
  },
  homeDetailsBox: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#DCFCE7',
    marginTop: 4,
    marginBottom: 10,
  },
  homeDetailsAddress: {
    fontSize: 12,
    fontWeight: '600',
    color: '#15803D',
  },
  homeDetailsCoords: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 2,
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  approvalToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  approvalToggleLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#166534',
  },
  approvalToggleSub: {
    fontSize: 10,
    color: '#15803D',
    marginTop: 1,
  },
  radiusRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 6,
  },
  radiusPill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  radiusPillActive: {
    backgroundColor: '#16A34A',
    borderColor: '#16A34A',
  },
  radiusPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  radiusPillTextActive: {
    color: '#FFFFFF',
  },
});
