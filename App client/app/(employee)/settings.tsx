import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Switch,
  Modal,
  TextInput,
  Alert,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';

export default function SettingsScreen() {
  const { user, logout, updateUser } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  // Dynamic Preferences State
  const [language, setLanguage] = useState('English');
  const [theme, setTheme] = useState<'Light' | 'Dark' | 'System'>('Light');
  const [dateFormat, setDateFormat] = useState('DD MMM YYYY');

  // Modal Visibility States
  const [activeModal, setActiveModal] = useState<
    | null
    | 'language'
    | 'theme'
    | 'dateFormat'
    | 'password'
    | 'emailPrefs'
    | 'security'
    | 'notifSettings'
    | 'help'
    | 'terms'
    | 'privacy'
    | 'about'
  >(null);

  // Email Preferences Switches
  const [emailPrefs, setEmailPrefs] = useState({
    leaveUpdates: true,
    payslipAlerts: true,
    announcements: true,
    weeklyDigest: false,
  });

  // Security Switches
  const [securitySettings, setSecuritySettings] = useState({
    twoFactor: true,
    biometrics: true,
    smsAlerts: false,
  });

  // Notification Switches
  const [notifSettings, setNotifSettings] = useState({
    pushEnabled: true,
    soundEnabled: true,
    reminders: true,
    dnd: false,
  });

  // Password State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  // User Info
  const employeeName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'Ruhul Amin';
  const employeeId = user?.employeeId || 'ASTPL1024';
  const designation = user?.designation || 'Software Engineer';

  const handlePasswordChange = () => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      Alert.alert('Error', 'Please fill in all password fields.');
      return;
    }
    if (newPassword.length < 6) {
      Alert.alert('Error', 'New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Error', 'New passwords do not match.');
      return;
    }

    Alert.alert('Success', 'Your password has been successfully updated!', [
      {
        text: 'OK',
        onPress: () => {
          setCurrentPassword('');
          setNewPassword('');
          setConfirmPassword('');
          setActiveModal(null);
        },
      },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to sign out from your account?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await logout();
        },
      },
    ]);
  };

  return (
    <View style={[styles.screenWrapper, { paddingTop: Math.max(insets.top, 16) }]}>
      {/* Header Bar */}
      <View style={styles.headerBar}>
        <Pressable
          onPress={() => router.back()}
          style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.7 }]}
          hitSlop={8}
        >
          <Ionicons name="arrow-back" size={22} color="#0F172A" />
        </Pressable>

        <Text style={styles.headerTitle}>Settings</Text>

        <Pressable
          onPress={() => router.push('/(employee)/notifications')}
          style={styles.bellBtn}
          hitSlop={8}
        >
          <Ionicons name="notifications-outline" size={22} color="#0F172A" />
          <View style={styles.bellBadge}>
            <Text style={styles.bellBadgeText}>3</Text>
          </View>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom + 24, 36) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Profile Summary Card with Flowing Gradient Accents */}
        <Pressable
          style={({ pressed }) => [
            styles.profileCardWrapper,
            pressed && { opacity: 0.94, transform: [{ scale: 0.99 }] },
          ]}
          onPress={() => router.push('/(employee)/profile')}
        >
          <View style={styles.profileCard}>
            {/* Background Soft Purple Right Wave Accent */}
            <LinearGradient
              colors={['rgba(255,255,255,0)', 'rgba(238, 242, 255, 0.7)', 'rgba(224, 231, 255, 0.9)']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />

            {/* Avatar with Camera Icon */}
            <View style={styles.profileAvatarBox}>
              <Image
                source={{
                  uri:
                    user?.avatar ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&auto=format&fit=crop&q=80',
                }}
                style={styles.profileAvatar}
              />
              <View style={styles.cameraIconBadge}>
                <Ionicons name="camera" size={12} color="#4F46E5" />
              </View>
            </View>

            {/* User Info Column */}
            <View style={styles.profileInfoContent}>
              <Text style={styles.profileNameText}>{employeeName}</Text>
              <Text style={styles.profileDesignationText}>{designation}</Text>
              <View style={styles.profileIdPill}>
                <Text style={styles.profileIdText}>{employeeId}</Text>
              </View>
            </View>

            <Ionicons name="chevron-forward" size={20} color="#94A3B8" />
          </View>
        </Pressable>

        {/* Section 1: Account */}
        <Text style={styles.groupHeaderTitle}>Account</Text>
        <View style={styles.groupCard}>
          {/* Personal Information */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, pressed && styles.rowPressed]}
            onPress={() => router.push('/(employee)/edit-profile')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="person-outline" size={19} color="#7C3AED" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Personal Information</Text>
              <Text style={styles.rowSubtitle}>Update your personal details</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Change Password */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('password')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="shield-outline" size={19} color="#0284C7" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Change Password</Text>
              <Text style={styles.rowSubtitle}>Update your account password</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Email Preferences */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('emailPrefs')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="mail-outline" size={19} color="#16A34A" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Email Preferences</Text>
              <Text style={styles.rowSubtitle}>Manage your email notifications</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Phone & Security */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('security')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="call-outline" size={19} color="#E11D48" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Phone & Security</Text>
              <Text style={styles.rowSubtitle}>Manage your phone number & security</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>
        </View>

        {/* Section 2: Preferences */}
        <Text style={[styles.groupHeaderTitle, { marginTop: 22 }]}>Preferences</Text>
        <View style={styles.groupCard}>
          {/* Notification Settings */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('notifSettings')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#FFEDD5' }]}>
              <Ionicons name="notifications-outline" size={19} color="#EA580C" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Notification Settings</Text>
              <Text style={styles.rowSubtitle}>Customize how you receive notifications</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Language */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('language')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="globe-outline" size={19} color="#0284C7" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Language</Text>
              <Text style={styles.rowSubtitle}>Choose your preferred language</Text>
            </View>
            <Text style={styles.valueTagText}>{language}</Text>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Theme */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('theme')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="color-palette-outline" size={19} color="#9333EA" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Theme</Text>
              <Text style={styles.rowSubtitle}>Choose app theme</Text>
            </View>
            <Text style={styles.valueTagText}>{theme}</Text>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Date & Time Format */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('dateFormat')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#CCFBF1' }]}>
              <Ionicons name="time-outline" size={19} color="#0D9488" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Date & Time Format</Text>
              <Text style={styles.rowSubtitle}>Set your preferred date & time format</Text>
            </View>
            <Text style={styles.valueTagText}>{dateFormat}</Text>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>
        </View>

        {/* Section 3: App */}
        <Text style={[styles.groupHeaderTitle, { marginTop: 22 }]}>App</Text>
        <View style={styles.groupCard}>
          {/* Help & Support */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('help')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#E0F2FE' }]}>
              <Ionicons name="help-buoy-outline" size={19} color="#0284C7" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Help & Support</Text>
              <Text style={styles.rowSubtitle}>Get help and contact support</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Terms & Conditions */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('terms')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#DCFCE7' }]}>
              <Ionicons name="document-text-outline" size={19} color="#16A34A" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Terms & Conditions</Text>
              <Text style={styles.rowSubtitle}>Read our terms and conditions</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* Privacy Policy */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('privacy')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#F3E8FF' }]}>
              <Ionicons name="shield-checkmark-outline" size={19} color="#7C3AED" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>Privacy Policy</Text>
              <Text style={styles.rowSubtitle}>Read our privacy policy</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>

          {/* About HRMS */}
          <Pressable
            style={({ pressed }) => [styles.menuRow, styles.rowBorderTop, pressed && styles.rowPressed]}
            onPress={() => setActiveModal('about')}
          >
            <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="information-circle-outline" size={19} color="#E11D48" />
            </View>
            <View style={styles.rowContent}>
              <Text style={styles.rowTitle}>About HRMS</Text>
              <Text style={styles.rowSubtitle}>App version, build & more info</Text>
            </View>
            <Text style={styles.valueTagText}>v2.0.0</Text>
            <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
          </Pressable>
        </View>

        {/* Section 4: Logout */}
        <Pressable
          style={({ pressed }) => [
            styles.logoutCard,
            pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
          ]}
          onPress={handleLogout}
        >
          <View style={[styles.iconBox, { backgroundColor: '#FEE2E2' }]}>
            <Ionicons name="power-outline" size={19} color="#EF4444" />
          </View>
          <View style={styles.rowContent}>
            <Text style={[styles.rowTitle, { color: '#EF4444' }]}>Logout</Text>
            <Text style={styles.rowSubtitle}>Sign out from your account</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
        </Pressable>
      </ScrollView>

      {/* ========================================================================= */}
      {/* 1. Language Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'language'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Select Language</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            {['English', 'Hindi', 'Spanish', 'French', 'German', 'Arabic'].map((item) => (
              <Pressable
                key={item}
                style={styles.modalOptionRow}
                onPress={() => {
                  setLanguage(item);
                  setActiveModal(null);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    language === item && { color: '#4F46E5', fontWeight: '700' },
                  ]}
                >
                  {item}
                </Text>
                {language === item && (
                  <Ionicons name="checkmark-circle" size={20} color="#4F46E5" />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 2. Theme Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'theme'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Choose Theme</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            {[
              { id: 'Light', label: 'Light Mode', icon: 'sunny-outline' },
              { id: 'Dark', label: 'Dark Mode', icon: 'moon-outline' },
              { id: 'System', label: 'System Default', icon: 'phone-portrait-outline' },
            ].map((item) => (
              <Pressable
                key={item.id}
                style={styles.modalOptionRow}
                onPress={() => {
                  setTheme(item.id as any);
                  setActiveModal(null);
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Ionicons
                    name={item.icon as any}
                    size={20}
                    color="#4F46E5"
                    style={{ marginRight: 12 }}
                  />
                  <Text
                    style={[
                      styles.modalOptionText,
                      theme === item.id && { color: '#4F46E5', fontWeight: '700' },
                    ]}
                  >
                    {item.label}
                  </Text>
                </View>
                {theme === item.id && (
                  <Ionicons name="checkmark-circle" size={20} color="#4F46E5" />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 3. Date Format Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'dateFormat'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Date & Time Format</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            {['DD MMM YYYY', 'MM/DD/YYYY', 'DD/MM/YYYY', 'YYYY-MM-DD'].map((item) => (
              <Pressable
                key={item}
                style={styles.modalOptionRow}
                onPress={() => {
                  setDateFormat(item);
                  setActiveModal(null);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    dateFormat === item && { color: '#4F46E5', fontWeight: '700' },
                  ]}
                >
                  {item}
                </Text>
                {dateFormat === item && (
                  <Ionicons name="checkmark-circle" size={20} color="#4F46E5" />
                )}
              </Pressable>
            ))}
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 4. Change Password Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'password'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '85%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Change Password</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Current Password */}
              <Text style={styles.inputLabel}>Current Password</Text>
              <View style={styles.modalInputBox}>
                <TextInput
                  style={styles.modalTextInput}
                  placeholder="Enter current password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showCurrentPass}
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                />
                <Pressable onPress={() => setShowCurrentPass(!showCurrentPass)}>
                  <Ionicons
                    name={showCurrentPass ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#94A3B8"
                  />
                </Pressable>
              </View>

              {/* New Password */}
              <Text style={[styles.inputLabel, { marginTop: 12 }]}>New Password</Text>
              <View style={styles.modalInputBox}>
                <TextInput
                  style={styles.modalTextInput}
                  placeholder="Enter new password (min. 6 chars)"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showNewPass}
                  value={newPassword}
                  onChangeText={setNewPassword}
                />
                <Pressable onPress={() => setShowNewPass(!showNewPass)}>
                  <Ionicons
                    name={showNewPass ? 'eye-outline' : 'eye-off-outline'}
                    size={20}
                    color="#94A3B8"
                  />
                </Pressable>
              </View>

              {/* Confirm New Password */}
              <Text style={[styles.inputLabel, { marginTop: 12 }]}>Confirm New Password</Text>
              <View style={styles.modalInputBox}>
                <TextInput
                  style={styles.modalTextInput}
                  placeholder="Re-enter new password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showNewPass}
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                />
              </View>

              <Pressable style={styles.modalSubmitBtn} onPress={handlePasswordChange}>
                <LinearGradient
                  colors={['#7C3AED', '#6366F1', '#4F46E5']}
                  style={styles.modalSubmitGradient}
                >
                  <Text style={styles.modalSubmitText}>Update Password</Text>
                </LinearGradient>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 5. Email Preferences Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'emailPrefs'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Email Preferences</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Leave Status Updates</Text>
                <Text style={styles.switchSub}>Receive email when leaves are approved/rejected</Text>
              </View>
              <Switch
                value={emailPrefs.leaveUpdates}
                onValueChange={(val) => setEmailPrefs({ ...emailPrefs, leaveUpdates: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={emailPrefs.leaveUpdates ? '#4F46E5' : '#F1F5F9'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Payslip Generated</Text>
                <Text style={styles.switchSub}>Monthly payslip release alerts</Text>
              </View>
              <Switch
                value={emailPrefs.payslipAlerts}
                onValueChange={(val) => setEmailPrefs({ ...emailPrefs, payslipAlerts: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={emailPrefs.payslipAlerts ? '#4F46E5' : '#F1F5F9'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Company Announcements</Text>
                <Text style={styles.switchSub}>Important company-wide broadcast emails</Text>
              </View>
              <Switch
                value={emailPrefs.announcements}
                onValueChange={(val) => setEmailPrefs({ ...emailPrefs, announcements: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={emailPrefs.announcements ? '#4F46E5' : '#F1F5F9'}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 6. Phone & Security Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'security'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Phone & Security</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Two-Factor Authentication</Text>
                <Text style={styles.switchSub}>Require OTP code during new sign-ins</Text>
              </View>
              <Switch
                value={securitySettings.twoFactor}
                onValueChange={(val) => setSecuritySettings({ ...securitySettings, twoFactor: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={securitySettings.twoFactor ? '#4F46E5' : '#F1F5F9'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Biometric Authentication</Text>
                <Text style={styles.switchSub}>Unlock app with Face ID / Fingerprint</Text>
              </View>
              <Switch
                value={securitySettings.biometrics}
                onValueChange={(val) => setSecuritySettings({ ...securitySettings, biometrics: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={securitySettings.biometrics ? '#4F46E5' : '#F1F5F9'}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 7. Notification Settings Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'notifSettings'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Notification Settings</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Push Notifications</Text>
                <Text style={styles.switchSub}>Receive real-time push alerts on mobile</Text>
              </View>
              <Switch
                value={notifSettings.pushEnabled}
                onValueChange={(val) => setNotifSettings({ ...notifSettings, pushEnabled: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={notifSettings.pushEnabled ? '#4F46E5' : '#F1F5F9'}
              />
            </View>

            <View style={styles.switchRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.switchTitle}>Sound & Haptics</Text>
                <Text style={styles.switchSub}>Play audio and vibrations for alerts</Text>
              </View>
              <Switch
                value={notifSettings.soundEnabled}
                onValueChange={(val) => setNotifSettings({ ...notifSettings, soundEnabled: val })}
                trackColor={{ false: '#CBD5E1', true: '#818CF8' }}
                thumbColor={notifSettings.soundEnabled ? '#4F46E5' : '#F1F5F9'}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 8. Help & Support Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'help'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Help & Support</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.helpHeading}>Frequently Asked Questions</Text>
              <View style={styles.faqCard}>
                <Text style={styles.faqQ}>How do I apply for leave?</Text>
                <Text style={styles.faqA}>
                  Navigate to Quick Action or Home → Apply Leave. Fill out the dates and reason, then submit.
                </Text>
              </View>
              <View style={styles.faqCard}>
                <Text style={styles.faqQ}>How to regularize missed punch?</Text>
                <Text style={styles.faqA}>
                  Open Attendance Regularization under Quick Action and choose the date to adjust.
                </Text>
              </View>

              <Text style={[styles.helpHeading, { marginTop: 16 }]}>Contact HR Desk</Text>
              <Text style={styles.faqA}>
                Email: <Text style={{ color: '#4F46E5', fontWeight: '600' }}>hr.support@astpl.com</Text>
                {'\n'}Hotline: +91 (80) 4567 8900
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 9. Terms & Conditions Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'terms'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Terms & Conditions</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.legalBody}>
                Welcome to ASTPL HRMS. By accessing or using this application, you agree to comply with company workplace policies, data governance guidelines, and security protocols.
                {'\n\n'}
                1. <Text style={{ fontWeight: '700' }}>Account Security:</Text> You are responsible for keeping your login credentials confidential.
                {'\n\n'}
                2. <Text style={{ fontWeight: '700' }}>Attendance Integrity:</Text> Check-ins and check-outs must accurately reflect your actual work attendance.
                {'\n\n'}
                3. <Text style={{ fontWeight: '700' }}>Confidentiality:</Text> All internal organizational documents and compensation records are confidential.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 10. Privacy Policy Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'privacy'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalSheet, { maxHeight: '80%' }]}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>Privacy Policy</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.legalBody}>
                Your privacy is of utmost importance to ASTPL.
                {'\n\n'}
                • <Text style={{ fontWeight: '700' }}>Data Collected:</Text> Employee identification, attendance logs, leave balances, emergency contacts, and contact information.
                {'\n\n'}
                • <Text style={{ fontWeight: '700' }}>Data Usage:</Text> Strictly used for payroll processing, human resource operations, and corporate communications.
                {'\n\n'}
                • <Text style={{ fontWeight: '700' }}>Security:</Text> Encrypted in transit via SSL/TLS and stored with modern token-based authorization.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ========================================================================= */}
      {/* 11. About HRMS Modal */}
      {/* ========================================================================= */}
      <Modal visible={activeModal === 'about'} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeaderRow}>
              <Text style={styles.modalHeaderTitle}>About HRMS</Text>
              <Pressable onPress={() => setActiveModal(null)} hitSlop={8}>
                <Ionicons name="close-circle" size={24} color="#94A3B8" />
              </Pressable>
            </View>

            <View style={{ alignItems: 'center', paddingVertical: 14 }}>
              <View style={styles.aboutLogoBox}>
                <Ionicons name="people" size={32} color="#4F46E5" />
              </View>
              <Text style={styles.aboutAppName}>ASTPL HRMS Mobile</Text>
              <Text style={styles.aboutVersion}>Version 2.0.0 (Build 2026.08.15)</Text>
              <Text style={styles.aboutDesc}>
                Comprehensive Human Resource Management System built for modern enterprise workforces.
              </Text>
              <Pressable
                style={styles.updateCheckBtn}
                onPress={() => Alert.alert('Check for Updates', 'You are on the latest version of HRMS (v2.0.0).')}
              >
                <Text style={styles.updateCheckText}>Check for Updates</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    letterSpacing: -0.2,
  },
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  bellBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: '#EF4444',
    borderRadius: 7,
    minWidth: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  bellBadgeText: {
    color: '#FFFFFF',
    fontSize: 8.5,
    fontWeight: '800',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 16,
  },

  // Top Profile Card
  profileCardWrapper: {
    marginBottom: 20,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  profileAvatarBox: {
    position: 'relative',
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#EEF2FF',
    marginRight: 14,
  },
  profileAvatar: {
    width: '100%',
    height: '100%',
    borderRadius: 32,
  },
  cameraIconBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#EEF2FF',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  profileInfoContent: {
    flex: 1,
  },
  profileNameText: {
    fontSize: 16.5,
    fontWeight: '800',
    color: '#0F172A',
  },
  profileDesignationText: {
    fontSize: 12.5,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '400',
  },
  profileIdPill: {
    backgroundColor: '#EEF2FF',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 8,
    marginTop: 6,
  },
  profileIdText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#6366F1',
    letterSpacing: 0.3,
  },

  // Group Headers
  groupHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#64748B',
    marginBottom: 8,
    marginLeft: 4,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Group Cards
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    overflow: 'hidden',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 14,
  },
  rowPressed: {
    backgroundColor: '#F8FAFC',
  },
  rowBorderTop: {
    borderTopWidth: 1,
    borderTopColor: '#F8FAFC',
  },
  iconBox: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowContent: {
    flex: 1,
  },
  rowTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  rowSubtitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 1.5,
  },
  valueTagText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6366F1',
    marginRight: 6,
  },

  // Logout Card
  logoutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 14,
    marginTop: 22,
    borderWidth: 1,
    borderColor: '#FEE2E2',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalHeaderTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  modalOptionText: {
    fontSize: 14,
    color: '#334155',
    fontWeight: '500',
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
    marginBottom: 6,
  },
  modalInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    height: 46,
  },
  modalTextInput: {
    flex: 1,
    fontSize: 13.5,
    color: '#0F172A',
  },
  modalSubmitBtn: {
    marginTop: 20,
    borderRadius: 14,
    overflow: 'hidden',
  },
  modalSubmitGradient: {
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  switchTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  switchSub: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  helpHeading: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginBottom: 8,
  },
  faqCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
  },
  faqQ: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#334155',
  },
  faqA: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 4,
    lineHeight: 16,
  },
  legalBody: {
    fontSize: 12.5,
    color: '#475569',
    lineHeight: 18,
  },
  aboutLogoBox: {
    width: 60,
    height: 60,
    borderRadius: 20,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  aboutAppName: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  aboutVersion: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  aboutDesc: {
    fontSize: 12,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 20,
    lineHeight: 16,
  },
  updateCheckBtn: {
    marginTop: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: '#EEF2FF',
  },
  updateCheckText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#4F46E5',
  },
});
