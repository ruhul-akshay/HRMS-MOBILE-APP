import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  TextInput,
  Alert,
  StatusBar,
  Modal,
  ActivityIndicator,
  Linking,
  Switch,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import * as ImagePicker from 'expo-image-picker';
import { userService } from '@/src/services/user.service';
import api from '@/src/services/api';
import { ENDPOINTS } from '@/src/constants/api';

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

export default function AdminProfileScreen() {
  const router = useRouter();
  const { user, logout, updateUser } = useAuth();
  const insets = useSafeAreaInsets();

  const [loading, setLoading] = useState(false);
  const [profileData, setProfileData] = useState<any>(null);

  // Modals
  const [showEditModal, setShowEditModal] = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showOrgModal, setShowOrgModal] = useState(false);

  // Edit Profile Form State
  const [editPhone, setEditPhone] = useState('');
  const [editStreet, setEditStreet] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editState, setEditState] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [updatingAvatar, setUpdatingAvatar] = useState(false);

  const pickAvatarImage = async (source: 'camera' | 'gallery') => {
    try {
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Camera access is required to take a profile photo.');
          return;
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Gallery access is required to select a profile photo.');
          return;
        }
      }

      const options: ImagePicker.ImagePickerOptions = {
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      };

      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setUpdatingAvatar(true);
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        if (user) {
          updateUser({
            ...user,
            avatar: dataUri,
          });
        }
        setEditAvatar(dataUri);

        try {
          await userService.updateMyProfile({ avatar: dataUri });
        } catch (serverErr) {
          console.warn('[AdminProfile] Failed to persist avatar to server:', serverErr);
        }

        Alert.alert('Photo Updated', 'Profile photo updated successfully!');
      }
    } catch (err: any) {
      console.warn('[AdminProfile] Avatar update error:', err);
      Alert.alert('Error', err?.message || 'Could not update profile photo.');
    } finally {
      setUpdatingAvatar(false);
    }
  };

  const handleEditAvatar = () => {
    Alert.alert(
      'Update Profile Photo',
      'Select how you would like to set your profile photo:',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '📷 Take Photo', onPress: () => pickAvatarImage('camera') },
        { text: '🖼️ Choose from Gallery', onPress: () => pickAvatarImage('gallery') },
      ]
    );
  };

  // Change Password Form State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [changingPass, setChangingPass] = useState(false);

  // Security Toggles
  const [twoFactorAuth, setTwoFactorAuth] = useState(true);
  const [biometricLogin, setBiometricLogin] = useState(true);

  const fetchProfile = async () => {
    try {
      setLoading(true);
      const res = await api.get(ENDPOINTS.AUTH.ME);
      if (res?.data?.data) {
        const u = res.data.data;
        setProfileData(u);
        setEditPhone(u.phone || '');
        setEditStreet(u.address?.street || '');
        setEditCity(u.address?.city || '');
        setEditState(u.address?.state || '');
        setEditAvatar(u.avatar || '');
      }
    } catch (_) {
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleSaveProfile = async () => {
    try {
      setSavingProfile(true);
      const updatePayload = {
        phone: editPhone,
        address: {
          street: editStreet,
          city: editCity,
          state: editState,
          country: 'India',
        },
        avatar: editAvatar || profileData?.avatar,
      };

      const res = await api.put(ENDPOINTS.USERS.MY_PROFILE, updatePayload);
      if (res?.data?.data) {
        const updated = res.data.data;
        setProfileData(updated);
        updateUser(updated);
        Alert.alert('Profile Updated', 'Your profile details have been successfully updated.');
        setShowEditModal(false);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!currentPassword || !newPassword) {
      Alert.alert('Validation Error', 'Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Validation Error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Validation Error', 'New password and confirm password do not match.');
      return;
    }

    try {
      setChangingPass(true);
      await api.put(ENDPOINTS.AUTH.CHANGE_PASSWORD, {
        currentPassword,
        newPassword,
      });
      Alert.alert('Password Changed', 'Your password has been changed successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordModal(false);
    } catch (err: any) {
      Alert.alert('Error', err?.response?.data?.message || 'Incorrect current password or error changing password.');
    } finally {
      setChangingPass(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to sign out of your account?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Sign Out',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/(auth)/login' as any);
          },
        },
      ]
    );
  };

  const fullName = profileData?.firstName
    ? `${profileData.firstName} ${profileData.lastName || ''}`.trim()
    : (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Rohit Verma');
  
  const designation = profileData?.designation || user?.designation || 'Engineering VP & HR Director';
  const email = profileData?.email || user?.email || 'admin@astpl.com';
  const phone = profileData?.phone || user?.phone || '+91 98765 43200';
  const employeeId = profileData?.employeeId || user?.employeeId || 'EMP00100';
  const avatar = profileData?.avatar || user?.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=300';
  const departmentName = profileData?.department?.name || (typeof profileData?.department === 'string' ? profileData?.department : 'Development & HR');
  const addressText = profileData?.address?.street
    ? `${profileData.address.street}, ${profileData.address.city || ''}, ${profileData.address.state || ''} ${profileData.address.zipCode || ''}`.trim()
    : '100 Feet Rd, Indiranagar, Bangalore, Karnataka 560038';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* 1. Profile Hero Gradient Banner */}
      <LinearGradient
        colors={THEME.headerGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.headerBanner, { paddingTop: Math.max(insets.top + 6, 18) }]}
      >
        {/* Top Header Row */}
        <View style={styles.headerTopRow}>
          <Pressable
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          </Pressable>

          <Text style={styles.headerTitle}>Admin Profile</Text>

          <Pressable
            style={styles.editHeaderBtn}
            onPress={() => setShowEditModal(true)}
            hitSlop={10}
          >
            <Ionicons name="create-outline" size={20} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Profile Identity Details */}
        <View style={styles.profileIdentityWrap}>
          <Pressable
            style={styles.avatarContainer}
            onPress={handleEditAvatar}
            disabled={updatingAvatar}
          >
            <Image source={{ uri: avatar }} style={styles.avatarImg} />
            <View style={styles.cameraIconBadge}>
              {updatingAvatar ? (
                <ActivityIndicator size="small" color={THEME.primary} />
              ) : (
                <Ionicons name="camera" size={14} color={THEME.primary} />
              )}
            </View>
          </Pressable>

          <Text style={styles.profileFullName}>{fullName}</Text>
          <Text style={styles.profileRoleText}>{designation}</Text>

          {/* Role & ID Row */}
          <View style={styles.roleBadgeRow}>
            <View style={styles.adminRolePill}>
              <Text style={styles.adminRolePillText}>Active Admin</Text>
            </View>
            <Text style={styles.idNumberText}>{employeeId}</Text>
          </View>
        </View>
      </LinearGradient>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 36 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 2. Quick Actions 4-Card Row */}
        <View style={styles.quickGrid}>
          {/* Edit Profile */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() => setShowEditModal(true)}
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#F5F3FF' }]}>
              <Ionicons name="person-outline" size={20} color="#7C3AED" />
            </View>
            <Text style={styles.quickCardLabel}>Edit Profile</Text>
          </Pressable>

          {/* Change Password */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() => setShowPasswordModal(true)}
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#EFF6FF' }]}>
              <Ionicons name="key-outline" size={20} color="#2563EB" />
            </View>
            <Text style={styles.quickCardLabel}>Password</Text>
          </Pressable>

          {/* Company Info */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() => setShowOrgModal(true)}
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#ECFDF5' }]}>
              <Ionicons name="business-outline" size={20} color="#10B981" />
            </View>
            <Text style={styles.quickCardLabel}>Company</Text>
          </Pressable>

          {/* Subscription */}
          <Pressable
            style={({ pressed }) => [styles.quickCard, pressed && { opacity: 0.8 }]}
            onPress={() => router.push('/(admin)/subscription' as any)}
          >
            <View style={[styles.quickIconBox, { backgroundColor: '#FFF7ED' }]}>
              <Ionicons name="shield-checkmark-outline" size={20} color="#F97316" />
            </View>
            <Text style={styles.quickCardLabel}>Plan</Text>
          </Pressable>
        </View>

        {/* 3. Section 1: Role & Personal Information */}
        <View style={styles.infoCard}>
          <Text style={styles.cardSectionTitle}>Role & Organization</Text>

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="person-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Full Name</Text>
            <Text style={styles.infoValue}>{fullName}</Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="pricetag-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Designation</Text>
            <Text style={styles.infoValue}>{designation}</Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="business-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Department</Text>
            <Text style={styles.infoValue}>{departmentName}</Text>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="ribbon-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Access Level</Text>
            <Text style={[styles.infoValue, { color: '#15803D' }]}>Administrator (Super HR)</Text>
          </View>

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="calendar-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Date of Joining</Text>
            <Text style={styles.infoValue}>10 Jan 2020</Text>
          </View>
        </View>

        {/* 4. Section 2: Contact Information */}
        <View style={styles.infoCard}>
          <Text style={styles.cardSectionTitle}>Contact Information</Text>

          <Pressable
            style={styles.infoRow}
            onPress={() => Linking.openURL(`mailto:${email}`)}
          >
            <View style={styles.infoIconWrap}>
              <Ionicons name="mail-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={[styles.infoValue, { color: THEME.primary }]}>{email}</Text>
          </Pressable>

          <Pressable
            style={styles.infoRow}
            onPress={() => Linking.openURL(`tel:${phone}`)}
          >
            <View style={styles.infoIconWrap}>
              <Ionicons name="call-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Phone</Text>
            <Text style={styles.infoValue}>{phone}</Text>
          </Pressable>

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="location-outline" size={17} color={THEME.primary} />
            </View>
            <Text style={styles.infoLabel}>Address</Text>
            <Text style={styles.infoValue}>{addressText}</Text>
          </View>
        </View>

        {/* 5. Section 3: Security & Login Preferences */}
        <View style={styles.infoCard}>
          <Text style={styles.cardSectionTitle}>Security & Credentials</Text>

          <Pressable
            style={styles.infoRow}
            onPress={() => setShowPasswordModal(true)}
          >
            <View style={styles.infoIconWrap}>
              <Ionicons name="lock-closed-outline" size={17} color={THEME.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Account Password</Text>
              <Text style={styles.subHintText}>Last updated 30 days ago</Text>
            </View>
            <View style={styles.changePassPill}>
              <Text style={styles.changePassPillText}>Change</Text>
              <Ionicons name="chevron-forward" size={12} color="#6366F1" />
            </View>
          </Pressable>

          <View style={styles.infoRow}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="shield-checkmark-outline" size={17} color="#16A34A" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Two-Factor Authentication</Text>
              <Text style={styles.subHintText}>SMS & Authenticator verification</Text>
            </View>
            <Switch
              value={twoFactorAuth}
              onValueChange={setTwoFactorAuth}
              trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
              thumbColor={twoFactorAuth ? THEME.primary : '#FFFFFF'}
            />
          </View>

          <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
            <View style={styles.infoIconWrap}>
              <Ionicons name="finger-print-outline" size={17} color="#2563EB" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.infoLabel}>Biometric Access</Text>
              <Text style={styles.subHintText}>FaceID / TouchID unlock</Text>
            </View>
            <Switch
              value={biometricLogin}
              onValueChange={setBiometricLogin}
              trackColor={{ false: '#E2E8F0', true: '#C7D2FE' }}
              thumbColor={biometricLogin ? THEME.primary : '#FFFFFF'}
            />
          </View>
        </View>

        {/* 6. Logout Action Button */}
        <Pressable
          style={({ pressed }) => [styles.logoutCardBtn, pressed && { opacity: 0.85 }]}
          onPress={handleLogout}
        >
          <Ionicons name="log-out-outline" size={20} color="#DC2626" />
          <Text style={styles.logoutCardBtnText}>Sign Out from HR Portal</Text>
        </Pressable>

        <Text style={styles.versionFooter}>
          ASTPL HRMS Security Engine • Version 2.4.0 • Logged in securely
        </Text>
      </ScrollView>

      {/* MODAL 1: EDIT PROFILE MODAL */}
      <Modal visible={showEditModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Edit HR Profile</Text>
              <Pressable onPress={() => setShowEditModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 400 }}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Phone Number</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="+91 98765 43200"
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Street / Building</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="100 Feet Rd, Indiranagar"
                  value={editStreet}
                  onChangeText={setEditStreet}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>City</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Bangalore"
                  value={editCity}
                  onChangeText={setEditCity}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>State</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="Karnataka"
                  value={editState}
                  onChangeText={setEditState}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Avatar Image URL</Text>
                <TextInput
                  style={styles.modalInput}
                  placeholder="https://images.unsplash.com/..."
                  value={editAvatar}
                  onChangeText={setEditAvatar}
                  autoCapitalize="none"
                />
              </View>
            </ScrollView>

            <Pressable
              style={[styles.saveModalBtn, savingProfile && { opacity: 0.7 }]}
              onPress={handleSaveProfile}
              disabled={savingProfile}
            >
              {savingProfile ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Save Profile Changes</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: CHANGE PASSWORD MODAL */}
      <Modal visible={showPasswordModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Change Password</Text>
              <Pressable onPress={() => setShowPasswordModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Current Password</Text>
              <View style={styles.passInputWrapper}>
                <TextInput
                  style={styles.passInput}
                  placeholder="Enter current password"
                  secureTextEntry={!showCurrentPass}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                />
                <Pressable onPress={() => setShowCurrentPass(!showCurrentPass)}>
                  <Ionicons
                    name={showCurrentPass ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={THEME.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>New Password</Text>
              <View style={styles.passInputWrapper}>
                <TextInput
                  style={styles.passInput}
                  placeholder="Enter new password (min 6 chars)"
                  secureTextEntry={!showNewPass}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <Pressable onPress={() => setShowNewPass(!showNewPass)}>
                  <Ionicons
                    name={showNewPass ? 'eye-off-outline' : 'eye-outline'}
                    size={20}
                    color={THEME.textMuted}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Confirm New Password</Text>
              <TextInput
                style={styles.modalInput}
                placeholder="Re-enter new password"
                secureTextEntry={!showNewPass}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
            </View>

            <Pressable
              style={[styles.saveModalBtn, changingPass && { opacity: 0.7 }]}
              onPress={handleChangePassword}
              disabled={changingPass}
            >
              {changingPass ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={styles.saveModalBtnText}>Update Password</Text>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* MODAL 3: ORGANIZATION INFO MODAL */}
      <Modal visible={showOrgModal} transparent animationType="fade">
        <Pressable style={styles.modalBackdrop} onPress={() => setShowOrgModal(false)}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Organization Details</Text>
              <Pressable onPress={() => setShowOrgModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <View style={styles.orgDetailBox}>
              <View style={styles.orgRow}>
                <Text style={styles.orgKey}>Company Name</Text>
                <Text style={styles.orgVal}>
                  {(typeof user?.companyId === 'object' && user?.companyId !== null && 'name' in user.companyId
                    ? user.companyId.name
                    : null) || 'Organization'}
                </Text>
              </View>
              <View style={styles.orgRow}>
                <Text style={styles.orgKey}>Industry</Text>
                <Text style={styles.orgVal}>
                  {(typeof user?.companyId === 'object' && user?.companyId !== null && 'industry' in user.companyId
                    ? user.companyId.industry
                    : null) || '—'}
                </Text>
              </View>
              <View style={styles.orgRow}>
                <Text style={styles.orgKey}>Company Size</Text>
                <Text style={styles.orgVal}>
                  {(typeof user?.companyId === 'object' && user?.companyId !== null && 'size' in user.companyId
                    ? user.companyId.size
                    : null) || '—'}
                </Text>
              </View>
              <View style={styles.orgRow}>
                <Text style={styles.orgKey}>Working Schedule</Text>
                <Text style={styles.orgVal}>
                  {typeof user?.companyId === 'object' &&
                  user?.companyId !== null &&
                  'settings' in user.companyId &&
                  user.companyId.settings?.workingHours
                    ? `${user.companyId.settings.workingHours.start} - ${user.companyId.settings.workingHours.end}`
                    : '—'}
                </Text>
              </View>
              <View style={[styles.orgRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.orgKey}>Plan</Text>
                <Text style={styles.orgVal}>
                  {(typeof user?.companyId === 'object' && user?.companyId !== null && 'plan' in user.companyId
                    ? user.companyId.plan
                    : null) || '—'}
                </Text>
              </View>
            </View>
          </View>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },

  // 1. Header Banner
  headerBanner: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  headerTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  editHeaderBtn: {
    padding: 4,
  },
  profileIdentityWrap: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 12,
  },
  avatarImg: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  cameraIconBadge: {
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
  profileFullName: {
    fontSize: 22,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  profileRoleText: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
    fontWeight: '500',
  },
  roleBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  adminRolePill: {
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 2.5,
    borderRadius: 8,
  },
  adminRolePillText: {
    fontSize: 11,
    fontWeight: '800',
    color: '#15803D',
  },
  idNumberText: {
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

  // 2. Quick Grid
  quickGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  quickCard: {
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
  quickIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickCardLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: THEME.textPrimary,
    textAlign: 'center',
  },

  // 3-5 Info Cards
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
  cardSectionTitle: {
    fontSize: 14.5,
    fontWeight: '800',
    color: THEME.textPrimary,
    marginBottom: 12,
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
  subHintText: {
    fontSize: 10.5,
    color: THEME.textMuted,
    marginTop: 1,
  },
  changePassPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: '#F5F3FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  changePassPillText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#6366F1',
  },

  // Logout Card Btn
  logoutCardBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FEE2E2',
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 4,
  },
  logoutCardBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#DC2626',
  },
  versionFooter: {
    textAlign: 'center',
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 4,
    marginBottom: 8,
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingBottom: 36,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
    marginBottom: 6,
  },
  modalInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13.5,
    color: THEME.textPrimary,
  },
  passInputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  passInput: {
    flex: 1,
    fontSize: 13.5,
    color: THEME.textPrimary,
    padding: 0,
  },
  saveModalBtn: {
    backgroundColor: THEME.primary,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveModalBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  orgDetailBox: {
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    paddingHorizontal: 14,
  },
  orgRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  orgKey: {
    fontSize: 12,
    color: THEME.textMuted,
    fontWeight: '600',
  },
  orgVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
    maxWidth: '60%',
    textAlign: 'right',
  },
});
