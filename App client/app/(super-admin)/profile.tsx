import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  StatusBar,
  Image,
  Modal,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

const PURPLE = '#7C3AED';
const PURPLE_LIGHT = '#EDE9FE';
const PURPLE_DARK = '#5B21B6';

interface MenuItem {
  icon: string;
  iconColor: string;
  iconBg: string;
  label: string;
  sub?: string;
  onPress: () => void;
  danger?: boolean;
}

export default function SuperAdminProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const { isDark, colors, toggleMode } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [avatarFailed, setAvatarFailed] = useState(false);
  const [savingAvatar, setSavingAvatar] = useState(false);

  // Edit Profile Modal
  const [showEditModal, setShowEditModal] = useState(false);
  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [designation, setDesignation] = useState(user?.designation || 'Master Platform Super Administrator');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change Password Modal
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  // Activity Log Modal
  const [showLogsModal, setShowLogsModal] = useState(false);
  const [logsLoading, setLogsLoading] = useState(false);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  useEffect(() => {
    setAvatarFailed(false);
    setFirstName(user?.firstName || '');
    setLastName(user?.lastName || '');
    setPhone(user?.phone || '');
    setDesignation(user?.designation || 'Master Platform Super Administrator');
  }, [user]);

  const handlePickAvatar = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Allow photo library access to update your profile picture.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.55,
        base64: true,
      });

      if (result.canceled || !result.assets?.[0]) return;
      const asset = result.assets[0];
      const dataUri = asset.base64
        ? `data:image/jpeg;base64,${asset.base64}`
        : asset.uri;

      setSavingAvatar(true);
      const res = await api.put(ENDPOINTS.USERS.MY_PROFILE, { avatar: dataUri });
      if (res.data?.data) {
        updateUser(res.data.data);
        setAvatarFailed(false);
        Alert.alert('Updated', 'Your profile picture has been updated.');
      }
    } catch (err: any) {
      Alert.alert('Upload Failed', err?.response?.data?.message || err?.message || 'Could not update profile picture.');
    } finally {
      setSavingAvatar(false);
    }
  };

  const handleAvatarOptions = () => {
    if (user?.avatar && !avatarFailed) {
      Alert.alert('Profile Picture', 'Choose an action', [
        { text: 'Choose New Photo', onPress: handlePickAvatar },
        {
          text: 'Remove Photo',
          style: 'destructive',
          onPress: async () => {
            try {
              setSavingAvatar(true);
              const res = await api.put(ENDPOINTS.USERS.MY_PROFILE, { avatar: '' });
              if (res.data?.data) {
                updateUser(res.data.data);
                setAvatarFailed(false);
              }
            } catch (err: any) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to remove avatar');
            } finally {
              setSavingAvatar(false);
            }
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]);
    } else {
      void handlePickAvatar();
    }
  };

  const handleSaveProfile = async () => {
    if (!firstName.trim()) {
      Alert.alert('Required', 'First name is required.');
      return;
    }
    try {
      setSavingProfile(true);
      const res = await api.put(ENDPOINTS.USERS.MY_PROFILE, {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        designation: designation.trim(),
      });
      if (res.data?.data) {
        updateUser(res.data.data);
        setShowEditModal(false);
        Alert.alert('Saved', 'Super Admin profile updated.');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Required', 'Enter your current and new password.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Mismatch', 'New passwords do not match.');
      return;
    }

    try {
      setSavingPassword(true);
      await api.put(ENDPOINTS.AUTH.CHANGE_PASSWORD, { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordModal(false);
      Alert.alert('Success', 'Your password has been changed.');
    } catch (err: any) {
      Alert.alert('Failed', err?.response?.data?.message || 'Incorrect current password.');
    } finally {
      setSavingPassword(false);
    }
  };

  const handleOpenActivityLogs = async () => {
    setShowLogsModal(true);
    try {
      setLogsLoading(true);
      const res = await api.get('/audit-logs?limit=15');
      const list = res.data?.data?.logs || res.data?.data || [];
      if (Array.isArray(list)) setAuditLogs(list);
    } catch {
      setAuditLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const menuItems: MenuItem[] = [
    {
      icon: 'person-outline',
      iconColor: PURPLE,
      iconBg: PURPLE_LIGHT,
      label: 'Edit Account Info',
      sub: 'Name, phone & designation',
      onPress: () => setShowEditModal(true),
    },
    {
      icon: 'camera-outline',
      iconColor: '#6366F1',
      iconBg: '#EEF2FF',
      label: 'Profile Picture',
      sub: user?.avatar ? 'Change or remove avatar' : 'Upload a profile photo',
      onPress: handleAvatarOptions,
    },
    {
      icon: 'key-outline',
      iconColor: '#F59E0B',
      iconBg: '#FEF3C7',
      label: 'Change Password',
      sub: 'Update your credentials',
      onPress: () => setShowPasswordModal(true),
    },
    {
      icon: 'settings-outline',
      iconColor: '#10B981',
      iconBg: '#D1FAE5',
      label: 'Platform Settings & Flags',
      sub: 'Maintenance mode, 2FA & feature toggles',
      onPress: () => router.push('/(super-admin)/settings' as any),
    },
    {
      icon: 'document-text-outline',
      iconColor: '#3B82F6',
      iconBg: '#DBEAFE',
      label: 'Government Policies',
      sub: 'Statutory compliance repository',
      onPress: () => router.push('/(super-admin)/government-policies' as any),
    },
    {
      icon: 'time-outline',
      iconColor: '#64748B',
      iconBg: '#F1F5F9',
      label: 'Console Activity Log',
      sub: 'View recent audit events',
      onPress: handleOpenActivityLogs,
    },
    {
      icon: isDark ? 'sunny-outline' : 'moon-outline',
      iconColor: '#8B5CF6',
      iconBg: '#F5F3FF',
      label: isDark ? 'Switch to Light Theme' : 'Switch to Dark Theme',
      sub: 'Customize app appearance',
      onPress: toggleMode,
    },
    {
      icon: 'log-out-outline',
      iconColor: '#EF4444',
      iconBg: '#FEE2E2',
      label: 'Sign Out',
      sub: 'End your session',
      onPress: handleLogout,
      danger: true,
    },
  ];

  const initials = `${user?.firstName?.[0] || 'S'}${user?.lastName?.[0] || 'A'}`.toUpperCase();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={[PURPLE_DARK, PURPLE, '#9333EA']}
        style={[styles.header, { paddingTop: Math.max(insets.top + 12, 24) }]}
      >
        <View style={styles.headerTopNav}>
          <Pressable
            style={({ pressed }) => [styles.headerBackBtn, pressed && { opacity: 0.7 }]}
            onPress={() => (router.canGoBack() ? router.back() : router.navigate('/(super-admin)' as any))}
            hitSlop={10}
            accessibilityLabel="Go back"
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </Pressable>
          <Text style={styles.headerNavTitle}>My Profile</Text>
          <Pressable
            style={({ pressed }) => [styles.headerBackBtn, pressed && { opacity: 0.7 }]}
            onPress={handleLogout}
            hitSlop={10}
            accessibilityLabel="Log Out"
          >
            <Ionicons name="log-out-outline" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        <Pressable onPress={handleAvatarOptions} style={styles.avatarOuter} disabled={savingAvatar}>
          <View style={styles.avatarWrap}>
            {user?.avatar && !avatarFailed ? (
              <Image
                source={{ uri: user.avatar }}
                style={styles.avatarImage}
                onError={() => setAvatarFailed(true)}
              />
            ) : (
              <Text style={styles.avatarText}>{initials}</Text>
            )}
            {savingAvatar && (
              <View style={styles.avatarLoader}>
                <ActivityIndicator color="#FFFFFF" />
              </View>
            )}
          </View>
          <View style={styles.cameraBadge}>
            <Ionicons name="camera" size={14} color="#FFFFFF" />
          </View>
        </Pressable>

        <Text style={styles.name}>
          {user?.firstName} {user?.lastName}
        </Text>
        <Text style={styles.email}>{user?.email}</Text>
        <View style={styles.roleBadge}>
          <Ionicons name="shield-checkmark" size={12} color={PURPLE} />
          <Text style={styles.roleBadgeText}>
            {user?.designation || 'Super Administrator'}
          </Text>
        </View>
        <Text style={styles.empId}>
          ID: {user?.employeeId || 'SA-0001'}
          {user?.phone ? ` · ${user.phone}` : ''}
        </Text>
      </LinearGradient>

      {/* Privilege Summary */}
      <View
        style={[
          styles.privilegeBar,
          { backgroundColor: colors.surface, borderBottomColor: colors.border },
        ]}
      >
        {[
          { icon: 'business', label: 'All Companies' },
          { icon: 'people', label: 'All Users' },
          { icon: 'settings', label: 'System Config' },
          { icon: 'key', label: 'Full Access' },
        ].map((p, i) => (
          <View key={i} style={styles.privilegeItem}>
            <Ionicons name={p.icon as any} size={16} color={PURPLE} />
            <Text style={[styles.privilegeText, { color: colors.textSecondary }]}>{p.label}</Text>
          </View>
        ))}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          {menuItems.map((item, i) => (
            <View key={i}>
              <Pressable
                style={({ pressed }) => [
                  styles.menuRow,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={item.onPress}
              >
                <View style={[styles.menuIcon, { backgroundColor: item.iconBg }]}>
                  <Ionicons name={item.icon as any} size={18} color={item.iconColor} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.menuLabel,
                      { color: item.danger ? '#EF4444' : colors.textPrimary },
                    ]}
                  >
                    {item.label}
                  </Text>
                  {item.sub && (
                    <Text style={[styles.menuSub, { color: colors.textSecondary }]}>
                      {item.sub}
                    </Text>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={16} color={colors.textTertiary} />
              </Pressable>
              {i < menuItems.length - 1 && (
                <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />
              )}
            </View>
          ))}
        </View>

        <Pressable
          style={({ pressed }) => [styles.logoutButton, pressed && { opacity: 0.85 }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutButtonText}>Log Out</Text>
        </Pressable>

        <Text style={[styles.versionText, { color: colors.textTertiary }]}>
          HRMS v1.0.0 · Super Admin Portal · Multi-Tenant Architecture
        </Text>
      </ScrollView>

      {/* Edit Profile Modal */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Edit Super Admin Profile
              </Text>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Ionicons name="close-circle" size={26} color={colors.textTertiary} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>First Name *</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={firstName}
              onChangeText={setFirstName}
              placeholder="First name"
              placeholderTextColor={colors.textTertiary}
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Last Name</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={lastName}
              onChangeText={setLastName}
              placeholder="Last name"
              placeholderTextColor={colors.textTertiary}
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Designation</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={designation}
              onChangeText={setDesignation}
              placeholder="Platform Super Administrator"
              placeholderTextColor={colors.textTertiary}
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Phone</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={phone}
              onChangeText={setPhone}
              placeholder="+91 99999 00001"
              keyboardType="phone-pad"
              placeholderTextColor={colors.textTertiary}
            />

            <Pressable
              style={[styles.primaryBtn, savingProfile && { opacity: 0.7 }]}
              onPress={handleSaveProfile}
              disabled={savingProfile}
            >
              {savingProfile ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Save Changes</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Change Password Modal */}
      <Modal visible={showPasswordModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Change Password
              </Text>
              <Pressable onPress={() => setShowPasswordModal(false)}>
                <Ionicons name="close-circle" size={26} color={colors.textTertiary} />
              </Pressable>
            </View>

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Current Password</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry={!showPasswords}
              placeholder="Enter current password"
              placeholderTextColor={colors.textTertiary}
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>New Password</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry={!showPasswords}
              placeholder="Min 6 characters"
              placeholderTextColor={colors.textTertiary}
            />

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Confirm New Password</Text>
            <TextInput
              style={[styles.input, { color: colors.textPrimary, borderColor: colors.border }]}
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showPasswords}
              placeholder="Re-enter new password"
              placeholderTextColor={colors.textTertiary}
            />

            <Pressable
              style={styles.showPwdRow}
              onPress={() => setShowPasswords((p) => !p)}
            >
              <Ionicons
                name={showPasswords ? 'eye-outline' : 'eye-off-outline'}
                size={16}
                color={PURPLE}
              />
              <Text style={{ fontSize: 12, color: PURPLE, fontWeight: '600' }}>
                {showPasswords ? 'Hide passwords' : 'Show passwords'}
              </Text>
            </Pressable>

            <Pressable
              style={[styles.primaryBtn, savingPassword && { opacity: 0.7 }]}
              onPress={handleChangePassword}
              disabled={savingPassword}
            >
              {savingPassword ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text style={styles.primaryBtnText}>Update Password</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Activity Logs Modal */}
      <Modal visible={showLogsModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={[styles.modalCard, { backgroundColor: colors.surface, maxHeight: '75%' }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: colors.textPrimary }]}>
                Console Activity Log
              </Text>
              <Pressable onPress={() => setShowLogsModal(false)}>
                <Ionicons name="close-circle" size={26} color={colors.textTertiary} />
              </Pressable>
            </View>

            {logsLoading ? (
              <ActivityIndicator color={PURPLE} style={{ marginVertical: 24 }} />
            ) : auditLogs.length === 0 ? (
              <Text style={{ color: colors.textSecondary, textAlign: 'center', paddingVertical: 24 }}>
                No audit events recorded yet.
              </Text>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false}>
                {auditLogs.map((log, idx) => (
                  <View
                    key={log._id || idx}
                    style={[styles.logItem, { borderBottomColor: colors.borderLight }]}
                  >
                    <Text style={[styles.logAction, { color: colors.textPrimary }]}>
                      {log.action?.replace(/_/g, ' ') || 'EVENT'}
                    </Text>
                    <Text style={[styles.logDesc, { color: colors.textSecondary }]}>
                      {log.targetDescription || log.module}
                    </Text>
                    <Text style={[styles.logTime, { color: colors.textTertiary }]}>
                      {new Date(log.createdAt).toLocaleString()}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { alignItems: 'center', paddingHorizontal: 20, paddingBottom: 22 },
  headerTopNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 10,
  },
  headerBackBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerNavTitle: { fontSize: 16, fontWeight: '700', color: '#FFFFFF' },
  avatarOuter: { position: 'relative', marginBottom: 12 },
  avatarWrap: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.4)',
    overflow: 'hidden',
  },
  avatarImage: { width: '100%', height: '100%' },
  avatarText: { fontSize: 28, fontWeight: '800', color: '#FFFFFF' },
  avatarLoader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,23,42,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#4F46E5',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontSize: 20, fontWeight: '700', color: '#FFFFFF', letterSpacing: -0.4 },
  email: { fontSize: 13, color: 'rgba(255,255,255,0.8)', marginTop: 3 },
  roleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: 10,
  },
  roleBadgeText: { fontSize: 11.5, fontWeight: '700', color: PURPLE },
  empId: { fontSize: 11, color: 'rgba(255,255,255,0.7)', marginTop: 6, fontWeight: '500' },
  privilegeBar: { flexDirection: 'row', borderBottomWidth: 1 },
  privilegeItem: { flex: 1, alignItems: 'center', paddingVertical: 12, gap: 4 },
  privilegeText: { fontSize: 9.5, fontWeight: '600', textAlign: 'center' },
  scroll: { flex: 1 },
  scrollContent: { padding: 16, maxWidth: 640, width: '100%', alignSelf: 'center' },
  card: {
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  menuRow: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, gap: 12 },
  menuIcon: { width: 40, height: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuLabel: { fontSize: 14, fontWeight: '600' },
  menuSub: { fontSize: 12, marginTop: 1 },
  divider: { height: 1, marginHorizontal: 16 },
  versionText: { fontSize: 11, textAlign: 'center', marginTop: 12 },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 14,
    paddingVertical: 14,
    marginBottom: 6,
  },
  logoutButtonText: { fontSize: 15, fontWeight: '700', color: '#DC2626' },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 32,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: { fontSize: 17, fontWeight: '700' },
  fieldLabel: { fontSize: 12, fontWeight: '600', marginBottom: 5, marginTop: 8 },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  showPwdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  primaryBtn: {
    marginTop: 18,
    backgroundColor: PURPLE,
    borderRadius: 14,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  logItem: {
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  logAction: { fontSize: 13, fontWeight: '700' },
  logDesc: { fontSize: 12, marginTop: 2 },
  logTime: { fontSize: 10.5, marginTop: 3 },
});
