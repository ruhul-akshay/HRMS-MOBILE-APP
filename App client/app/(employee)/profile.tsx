import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/src/contexts/AuthContext';
import { userService } from '@/src/services/user.service';
import UserAvatar from '@/src/components/ui/UserAvatar';

export default function ProfileScreen() {
  const { user, logout, updateUser } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [updatingAvatar, setUpdatingAvatar] = useState(false);

  const pickAvatarImage = async (source: 'camera' | 'gallery') => {
    try {
      const permission =
        source === 'camera'
          ? await ImagePicker.requestCameraPermissionsAsync()
          : await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (permission.status !== 'granted') {
        Alert.alert('Permission Required', 'Please grant permission to update your profile photo.');
        return;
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
          updateUser({ ...user, avatar: dataUri });
        }

        try {
          const res = await userService.updateMyProfile({ avatar: dataUri });
          if (res?.data) {
            updateUser(res.data);
          }
        } catch (serverErr) {
          console.warn('[EmployeeProfile] Failed to persist avatar to server:', serverErr);
        }

        Alert.alert('Photo Updated', 'Profile photo updated successfully!');
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Could not update profile photo.');
    } finally {
      setUpdatingAvatar(false);
    }
  };

  const handleEditAvatar = () => {
    Alert.alert('Upload Photo', 'Choose from gallery or take photo.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Take Photo', onPress: () => pickAvatarImage('camera') },
      { text: 'Choose from Gallery', onPress: () => pickAvatarImage('gallery') },
    ]);
  };

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to log out from HRMS?', [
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

  const employeeName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'Ruhul Amin';
  const employeeId = user?.employeeId || 'ASTPL1024';
  const designation = user?.designation || 'Software Engineer';
  const department = typeof user?.department === 'string' ? user.department : 'Development';
  const email = user?.email || 'ruhul.amin@astpl.com';
  const phone = user?.phone || '+91 98765 43210';

  const menuOptions = [
    {
      id: 'docs',
      title: 'Documents',
      icon: 'folder-outline' as const,
      color: '#EF4444',
      action: () => Alert.alert('Documents', 'View verified HR documents & agreements.'),
    },
    {
      id: 'bank',
      title: 'Bank Details',
      icon: 'business-outline' as const,
      color: '#F97316',
      action: () => Alert.alert('Bank Details', 'Bank Account: **** 4892 (HDFC Bank)'),
    },
    {
      id: 'emergency',
      title: 'Emergency Contacts',
      icon: 'call-outline' as const,
      color: '#EF4444',
      action: () => Alert.alert('Emergency Contacts', 'Primary Contact: +91 98765 00000 (Spouse)'),
    },
    {
      id: 'address',
      title: 'Address Details',
      icon: 'location-outline' as const,
      color: '#EA580C',
      action: () => Alert.alert('Address', 'Current Address: Bangalore, Karnataka, India'),
    },
    {
      id: 'password',
      title: 'Change Password',
      icon: 'lock-closed-outline' as const,
      color: '#EF4444',
      action: () => Alert.alert('Change Password', 'Password change modal.'),
    },
  ];

  return (
    <View style={styles.screenWrapper}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Purple-to-Blue Gradient Profile Header */}
        <LinearGradient
          colors={['#4F46E5', '#6366F1', '#3B82F6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={[styles.profileHeaderBanner, { paddingTop: Math.max(insets.top + 8, 20) }]}
        >
          {/* Top Bar: Back & Settings */}
          <View style={styles.topBar}>
            <Pressable
              onPress={() => router.back()}
              style={({ pressed }) => [styles.topIconBtn, pressed && { opacity: 0.8 }]}
              hitSlop={8}
            >
              <Ionicons name="arrow-back" size={22} color="#FFFFFF" />
            </Pressable>

            <Pressable
              onPress={() => router.push('/(employee)/settings')}
              style={({ pressed }) => [styles.topIconBtn, pressed && { opacity: 0.8 }]}
              hitSlop={8}
            >
              <Ionicons name="settings-outline" size={22} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Profile Avatar with Camera Button */}
          <View style={styles.avatarSection}>
            <Pressable
              style={styles.avatarContainer}
              onPress={handleEditAvatar}
              disabled={updatingAvatar}
            >
              <UserAvatar uri={user?.avatar} size={78} />
              <View style={styles.cameraBadge}>
                {updatingAvatar ? (
                  <ActivityIndicator size="small" color="#4F46E5" />
                ) : (
                  <Ionicons name="camera" size={14} color="#4F46E5" />
                )}
              </View>
            </Pressable>

            <Text style={styles.profileName}>{employeeName}</Text>
            <Text style={styles.profileDesignation}>{designation}</Text>

            <View style={styles.employeeIdPill}>
              <Text style={styles.employeeIdPillText}>{employeeId}</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Profile Details Body */}
        <View style={styles.bodyContent}>
          {/* Card 1: Contact Information */}
          <View style={styles.detailsCard}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Contact Information</Text>
              <Pressable onPress={() => router.push('/(employee)/edit-profile')}>
                <Text style={styles.cardActionText}>Edit</Text>
              </Pressable>
            </View>

            {/* Email Row */}
            <View style={styles.contactRow}>
              <Ionicons name="mail-outline" size={18} color="#6366F1" style={styles.contactIcon} />
              <Text style={styles.contactText}>{email}</Text>
            </View>

            {/* Phone Row */}
            <View style={styles.contactRow}>
              <Ionicons name="call-outline" size={18} color="#6366F1" style={styles.contactIcon} />
              <Text style={styles.contactText}>{phone}</Text>
            </View>

            {/* Location Row */}
            <View style={[styles.contactRow, { borderBottomWidth: 0 }]}>
              <Ionicons name="location-outline" size={18} color="#6366F1" style={styles.contactIcon} />
              <Text style={styles.contactText}>Bangalore, Karnataka, India</Text>
            </View>
          </View>

          {/* Card 2: Employment Details */}
          <View style={[styles.detailsCard, { marginTop: 14 }]}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitle}>Employment Details</Text>
              <Pressable onPress={() => Alert.alert('Employment', 'Viewing full employment history.')}>
                <Text style={styles.cardActionText}>View All</Text>
              </Pressable>
            </View>

            <View style={styles.infoKeyValueRow}>
              <Text style={styles.infoKey}>Department</Text>
              <Text style={styles.infoValue}>{department}</Text>
            </View>

            <View style={styles.infoKeyValueRow}>
              <Text style={styles.infoKey}>Designation</Text>
              <Text style={styles.infoValue}>{designation}</Text>
            </View>

            <View style={styles.infoKeyValueRow}>
              <Text style={styles.infoKey}>Date of Joining</Text>
              <Text style={styles.infoValue}>15 May 2024</Text>
            </View>

            <View style={[styles.infoKeyValueRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.infoKey}>Employee Type</Text>
              <Text style={styles.infoValue}>Full Time</Text>
            </View>
          </View>

          {/* Card 3: Menu List Options */}
          <View style={[styles.detailsCard, { marginTop: 14, paddingVertical: 4 }]}>
            {menuOptions.map((item, idx) => (
              <Pressable
                key={item.id}
                style={({ pressed }) => [
                  styles.menuOptionRow,
                  idx < menuOptions.length - 1 && styles.borderBottom,
                  pressed && { backgroundColor: '#F8FAFC' },
                ]}
                onPress={item.action}
              >
                <View style={styles.menuOptionLeft}>
                  <Ionicons name={item.icon} size={18} color={item.color} style={{ marginRight: 12 }} />
                  <Text style={styles.menuOptionText}>{item.title}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color="#94A3B8" />
              </Pressable>
            ))}
          </View>

          {/* Logout Action Button */}
          <Pressable
            onPress={handleLogout}
            style={({ pressed }) => [
              styles.logoutButton,
              pressed && { opacity: 0.9, backgroundColor: '#FEE2E2' },
            ]}
          >
            <Ionicons name="log-out-outline" size={20} color="#EF4444" style={{ marginRight: 8 }} />
            <Text style={styles.logoutButtonText}>Log Out</Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 36,
  },

  // Header
  profileHeaderBanner: {
    paddingHorizontal: 20,
    paddingBottom: 32,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    alignItems: 'center',
  },
  topBar: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  topIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSection: {
    alignItems: 'center',
    marginTop: 4,
  },
  avatarContainer: {
    position: 'relative',
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    borderColor: '#FFFFFF',
    backgroundColor: '#EEF2FF',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
    borderRadius: 42,
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  profileName: {
    fontSize: 20,
    fontWeight: '800',
    color: '#FFFFFF',
    marginTop: 10,
  },
  profileDesignation: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.85)',
    marginTop: 2,
    fontWeight: '500',
  },
  employeeIdPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 12,
    marginTop: 8,
  },
  employeeIdPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },

  // Body Details
  bodyContent: {
    paddingHorizontal: 18,
    marginTop: 16,
  },
  detailsCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    shadowColor: '#64748B',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  cardActionText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#6366F1',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  contactIcon: {
    marginRight: 12,
  },
  contactText: {
    fontSize: 13,
    color: '#334155',
    fontWeight: '500',
  },
  infoKeyValueRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  infoKey: {
    fontSize: 12.5,
    color: '#64748B',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 12.5,
    color: '#0F172A',
    fontWeight: '600',
  },

  // Menu Options
  menuOptionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 6,
  },
  borderBottom: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  menuOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuOptionText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#1E293B',
  },

  // Logout Button
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderRadius: 16,
    paddingVertical: 14,
    marginTop: 18,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  logoutButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#EF4444',
  },
});
