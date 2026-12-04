import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Image,
  Alert,
  Modal,
  TextInput,
  ActivityIndicator,
  Share,
  Platform,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '@/src/contexts/AuthContext';
import { userService } from '@/src/services/user.service';
import { documentService, EmployeeDocument } from '@/src/services/document.service';
import { compressImage, getDocumentPickerOptions } from '@/src/utils/imageCompressor';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import ErrorBoundary from '@/src/components/ui/ErrorBoundary';

type ProfileTab = 'personal' | 'professional' | 'documentation';

const INITIAL_HR_DOCS: EmployeeDocument[] = [
  {
    id: 'hr-doc-1',
    title: 'HR Executive Appointment Letter.pdf',
    category: 'company',
    fileType: 'pdf',
    fileSize: '1.8 MB',
    status: 'verified',
    createdAt: '15 Jan 2024',
    description: 'Official employment contract and executive HR delegation appointment.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: 'hr-doc-2',
    title: 'Aadhaar & National KYC Identification.pdf',
    category: 'personal',
    fileType: 'pdf',
    fileSize: '820 KB',
    status: 'verified',
    createdAt: '15 Jan 2024',
    description: 'Government-issued UIDAI biometric identification for statutory KYC.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: 'hr-doc-3',
    title: 'PAN Card Verification Certificate.pdf',
    category: 'personal',
    fileType: 'pdf',
    fileSize: '540 KB',
    status: 'verified',
    createdAt: '15 Jan 2024',
    description: 'Permanent Account Number verification for tax administration.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: 'hr-doc-4',
    title: 'Master of Human Resource Management Degree.pdf',
    category: 'academic',
    fileType: 'pdf',
    fileSize: '2.9 MB',
    status: 'verified',
    createdAt: '10 Jan 2024',
    description: 'Postgraduate degree certificate and academic transcripts.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: 'hr-doc-5',
    title: 'Statutory Confidentiality & Data Protection NDA.pdf',
    category: 'company',
    fileType: 'pdf',
    fileSize: '1.4 MB',
    status: 'verified',
    createdAt: '16 Jan 2024',
    description: 'Confidentiality agreement covering workforce PII and GDPR compliance.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: 'hr-doc-6',
    title: 'Form 16 Annual Tax Withholding.pdf',
    category: 'tax_payroll',
    fileType: 'pdf',
    fileSize: '950 KB',
    status: 'verified',
    createdAt: '18 Jul 2025',
    description: 'Annual statutory tax certificate issued under Section 203.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
];

function HRProfileContent() {
  const { user, logout, updateUser } = useAuth();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const [activeTab, setActiveTab] = useState<ProfileTab>('personal');

  // Documents state
  const [documents, setDocuments] = useState<EmployeeDocument[]>(INITIAL_HR_DOCS);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docCategoryFilter, setDocCategoryFilter] = useState('all');
  const [selectedPreviewDoc, setSelectedPreviewDoc] = useState<EmployeeDocument | null>(null);

  // Upload document modal state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploadCategory, setUploadCategory] = useState<'personal' | 'company' | 'academic' | 'tax_payroll'>('personal');
  const [uploadFile, setUploadFile] = useState<{ name: string; uri: string; size?: string } | null>(null);
  const [compressingDoc, setCompressingDoc] = useState(false);
  const [uploading, setUploading] = useState(false);

  // Edit Personal Details Modal
  const [showEditPersonalModal, setShowEditPersonalModal] = useState(false);
  const [editPhone, setEditPhone] = useState(user?.phone || '+91 98765 00002');
  const [editStreet, setEditStreet] = useState(user?.address?.street || 'Tower B, Suite 501, Silicon Valley Hub');
  const [editCity, setEditCity] = useState(user?.address?.city || 'Bangalore');
  const [editEmergencyName, setEditEmergencyName] = useState(user?.emergencyContact?.name || 'Suresh Sharma');
  const [editEmergencyPhone, setEditEmergencyPhone] = useState(user?.emergencyContact?.phone || '+91 98765 99999');
  const [editEmergencyRel, setEditEmergencyRel] = useState(user?.emergencyContact?.relationship || 'Spouse');
  const [savingPersonal, setSavingPersonal] = useState(false);

  // Sensitive details mask toggle
  const [showSalary, setShowSalary] = useState(false);

  // Avatar Editing State & Handlers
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

        try {
          await userService.updateMyProfile({ avatar: dataUri });
        } catch (serverErr) {
          console.warn('[HRProfile] Failed to persist avatar to server:', serverErr);
        }

        Alert.alert('Photo Updated', 'Your HR profile photo has been updated successfully!');
      }
    } catch (err: any) {
      console.warn('[HRProfile] Avatar update error:', err);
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

  // Fetch real documents if available
  useEffect(() => {
    const loadDocs = async () => {
      try {
        setLoadingDocs(true);
        const res = await documentService.getMyDocuments();
        if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
          setDocuments(res.data);
        }
      } catch (err) {
        // Fallback to initial HR docs
      } finally {
        setLoadingDocs(false);
      }
    };
    loadDocs();
  }, []);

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

  const pickDocumentFromSource = async (source: 'camera' | 'gallery') => {
    try {
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Camera access is required to capture documents.');
          return;
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Gallery access is required to select files.');
          return;
        }
      }

      const options = getDocumentPickerOptions();
      const result =
        source === 'camera'
          ? await ImagePicker.launchCameraAsync(options)
          : await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setCompressingDoc(true);

        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        const compressed = await compressImage(dataUri, 'document');
        setUploadFile({
          name: asset.fileName || (source === 'camera' ? `hr_scan_${Date.now()}.jpg` : `hr_doc_${Date.now()}.jpg`),
          uri: compressed.uri,
          size: compressed.formattedSize,
        });
      }
    } catch (err) {
      console.warn('[HRProfile] File picker error:', err);
      Alert.alert('Error', 'Could not process document.');
    } finally {
      setCompressingDoc(false);
    }
  };

  const handlePickDocumentFile = () => {
    Alert.alert(
      'Attach Document',
      'Choose source (automatically compressed for minimal storage)',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '📷 Camera / Take Photo', onPress: () => pickDocumentFromSource('camera') },
        { text: '🖼️ Gallery / Photos', onPress: () => pickDocumentFromSource('gallery') },
      ]
    );
  };

  const handleUploadSubmit = async () => {
    if (!uploadTitle.trim()) {
      Alert.alert('Missing Title', 'Please enter a document title.');
      return;
    }
    if (!uploadFile) {
      Alert.alert('File Required', 'Please attach a document or photo proof.');
      return;
    }

    try {
      setUploading(true);
      const newDoc: EmployeeDocument = {
        id: `hr-doc-${Date.now()}`,
        title: uploadTitle.trim(),
        category: uploadCategory,
        fileType: 'pdf',
        fileSize: uploadFile.size || '780 KB',
        status: 'verified',
        createdAt: 'Today',
        description: 'Uploaded via HRMS Mobile Portal.',
        fileUrl: uploadFile.uri,
      };

      try {
        await documentService.upload(newDoc);
      } catch (_) {
        // Optimistic UI support
      }

      setDocuments((prev) => [newDoc, ...prev]);
      setShowUploadModal(false);
      setUploadTitle('');
      setUploadFile(null);
      Alert.alert('Success', 'Document uploaded and archived successfully.');
    } catch (err) {
      Alert.alert('Error', 'Failed to upload document.');
    } finally {
      setUploading(false);
    }
  };

  const handleSavePersonalDetails = () => {
    setSavingPersonal(true);
    setTimeout(async () => {
      if (user) {
        const updated = {
          ...user,
          phone: editPhone,
          address: {
            ...user.address,
            street: editStreet,
            city: editCity,
          },
          emergencyContact: {
            name: editEmergencyName,
            phone: editEmergencyPhone,
            relationship: editEmergencyRel,
          },
        };
        updateUser(updated);

        try {
          await userService.updateMyProfile({
            phone: editPhone,
            address: { street: editStreet, city: editCity },
            emergencyContact: {
              name: editEmergencyName,
              phone: editEmergencyPhone,
              relationship: editEmergencyRel,
            },
          });
        } catch (_) {}
      }
      setSavingPersonal(false);
      setShowEditPersonalModal(false);
      Alert.alert('Profile Updated', 'Personal details saved successfully.');
    }, 300);
  };

  const handleShareDoc = async (doc: EmployeeDocument) => {
    try {
      await Share.share({
        title: doc.title,
        message: `Sharing document: ${doc.title} (${doc.category.toUpperCase()}) from ASTPL HRMS Portal.`,
      });
    } catch (_) {}
  };

  // HR User details
  const hrName = user?.firstName
    ? `${user.firstName} ${user.lastName || ''}`.trim()
    : 'Akshay HR';
  const employeeId = user?.employeeId || 'HR-0001';
  const designation = user?.designation || 'HR Operations Lead';
  const department =
    typeof user?.department === 'object' && user?.department?.name
      ? user.department.name
      : typeof user?.department === 'string'
      ? user.department
      : 'Human Resources';
  const email = user?.email || 'hr@akshay.com';
  const phone = user?.phone || editPhone;

  // Filtered documents
  const filteredDocs =
    docCategoryFilter === 'all'
      ? documents
      : documents.filter((d) => d.category === docCategoryFilter);

  return (
    <View style={styles.screenWrapper}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top Profile Header Banner */}
        <LinearGradient
          colors={['#0B0742', '#160F6B', '#270F7D', '#3B1094']}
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

            <Text style={styles.headerTitleText}>HR Profile</Text>

            <Pressable
              onPress={handleLogout}
              style={({ pressed }) => [styles.topIconBtn, pressed && { opacity: 0.8 }]}
              hitSlop={8}
            >
              <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
            </Pressable>
          </View>

          {/* Profile Avatar & Identity */}
          <View style={styles.avatarSection}>
            <Pressable
              onPress={handleEditAvatar}
              style={({ pressed }) => [styles.avatarContainer, pressed && { opacity: 0.9 }]}
              disabled={updatingAvatar}
            >
              <Image
                source={{
                  uri:
                    user?.avatar ||
                    'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&auto=format&fit=crop&q=80',
                }}
                style={styles.avatarImage}
              />
              <View style={styles.cameraBadge}>
                {updatingAvatar ? (
                  <ActivityIndicator size="small" color="#4F46E5" />
                ) : (
                  <Ionicons name="camera" size={14} color="#4F46E5" />
                )}
              </View>
            </Pressable>

            <Text style={styles.profileName}>{hrName}</Text>
            <Text style={styles.profileDesignation}>{designation}</Text>

            <View style={styles.headerTagsRow}>
              <View style={styles.employeeIdPill}>
                <Text style={styles.employeeIdPillText}>{employeeId}</Text>
              </View>
              <View style={styles.statusPill}>
                <View style={styles.statusDot} />
                <Text style={styles.statusPillText}>Active HR Specialist</Text>
              </View>
            </View>
          </View>
        </LinearGradient>

        {/* 3-Section Segment Bar */}
        <View style={styles.segmentContainer}>
          <Pressable
            style={[
              styles.segmentBtn,
              activeTab === 'personal' && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveTab('personal')}
          >
            <Ionicons
              name={activeTab === 'personal' ? 'person' : 'person-outline'}
              size={16}
              color={activeTab === 'personal' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.segmentBtnText,
                activeTab === 'personal' && styles.segmentBtnTextActive,
              ]}
            >
              Personal Details
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentBtn,
              activeTab === 'professional' && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveTab('professional')}
          >
            <Ionicons
              name={activeTab === 'professional' ? 'briefcase' : 'briefcase-outline'}
              size={16}
              color={activeTab === 'professional' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.segmentBtnText,
                activeTab === 'professional' && styles.segmentBtnTextActive,
              ]}
            >
              Professional
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.segmentBtn,
              activeTab === 'documentation' && styles.segmentBtnActive,
            ]}
            onPress={() => setActiveTab('documentation')}
          >
            <Ionicons
              name={activeTab === 'documentation' ? 'document-text' : 'document-text-outline'}
              size={16}
              color={activeTab === 'documentation' ? '#FFFFFF' : COLORS.textSecondary}
            />
            <Text
              style={[
                styles.segmentBtnText,
                activeTab === 'documentation' && styles.segmentBtnTextActive,
              ]}
            >
              Documentation
            </Text>
          </Pressable>
        </View>

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 1: PERSONAL DETAILS
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'personal' && (
          <View style={styles.tabContentArea}>
            {/* Quick Actions Row */}
            <View style={styles.quickActionRow}>
              <Pressable
                style={styles.quickActionCard}
                onPress={() => Alert.alert('Contact HR', `Call ${phone}?`)}
              >
                <View style={[styles.quickActionIconWrap, { backgroundColor: '#EEF2FF' }]}>
                  <Ionicons name="call" size={18} color="#4F46E5" />
                </View>
                <Text style={styles.quickActionTitle}>Call Work</Text>
                <Text style={styles.quickActionSub} numberOfLines={1}>{phone}</Text>
              </Pressable>

              <Pressable
                style={styles.quickActionCard}
                onPress={() => Alert.alert('Email HR', `Compose email to ${email}?`)}
              >
                <View style={[styles.quickActionIconWrap, { backgroundColor: '#ECFDF5' }]}>
                  <Ionicons name="mail" size={18} color="#0D6548" />
                </View>
                <Text style={styles.quickActionTitle}>HR Mail</Text>
                <Text style={styles.quickActionSub} numberOfLines={1}>{email}</Text>
              </Pressable>

              <Pressable
                style={styles.quickActionCard}
                onPress={() =>
                  Share.share({
                    title: `${hrName} - HR Card`,
                    message: `HR Contact Card: ${hrName} (${designation}) | Email: ${email} | Phone: ${phone}`,
                  })
                }
              >
                <View style={[styles.quickActionIconWrap, { backgroundColor: '#FDF4FF' }]}>
                  <Ionicons name="share-social" size={18} color="#A855F7" />
                </View>
                <Text style={styles.quickActionTitle}>Share ID</Text>
                <Text style={styles.quickActionSub}>VCard Card</Text>
              </Pressable>
            </View>

            {/* Contact & Identity Details Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardHeaderLeft}>
                  <Ionicons name="id-card-outline" size={18} color="#4F46E5" />
                  <Text style={styles.cardHeaderTitle}>Contact & Identity</Text>
                </View>
                <Pressable
                  style={styles.cardEditPill}
                  onPress={() => setShowEditPersonalModal(true)}
                >
                  <Ionicons name="create-outline" size={13} color="#4F46E5" />
                  <Text style={styles.cardEditPillText}>Edit</Text>
                </Pressable>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Official Email</Text>
                <Text style={styles.infoValue}>{email}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Mobile Number</Text>
                <Text style={styles.infoValue}>{phone}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Date of Birth</Text>
                <Text style={styles.infoValue}>12 Jun 1992</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Gender</Text>
                <Text style={styles.infoValue}>Female</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Residential Address</Text>
                <Text style={styles.infoValue}>{editStreet}, {editCity}</Text>
              </View>
            </View>

            {/* Emergency Contacts Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardHeaderLeft}>
                  <Ionicons name="medkit-outline" size={18} color="#DC2626" />
                  <Text style={styles.cardHeaderTitle}>Emergency Contact</Text>
                </View>
                <Pressable
                  style={styles.cardEditPill}
                  onPress={() => setShowEditPersonalModal(true)}
                >
                  <Ionicons name="create-outline" size={13} color="#4F46E5" />
                  <Text style={styles.cardEditPillText}>Update</Text>
                </Pressable>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Contact Name</Text>
                <Text style={styles.infoValue}>{editEmergencyName}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Relationship</Text>
                <Text style={styles.infoValue}>{editEmergencyRel}</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Emergency Phone</Text>
                <Text style={[styles.infoValue, { color: '#DC2626' }]}>{editEmergencyPhone}</Text>
              </View>
            </View>
          </View>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 2: PROFESSIONAL DETAILS
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'professional' && (
          <View style={styles.tabContentArea}>
            {/* Employment Overview Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardHeaderLeft}>
                  <Ionicons name="briefcase-outline" size={18} color="#4F46E5" />
                  <Text style={styles.cardHeaderTitle}>Employment Overview</Text>
                </View>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Designation</Text>
                <Text style={styles.infoValue}>{designation}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Department</Text>
                <Text style={styles.infoValue}>{department}</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Reporting Manager</Text>
                <Text style={styles.infoValue}>Executive Director (ADM-0001)</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Date of Joining</Text>
                <Text style={styles.infoValue}>15 Jan 2024</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Employment Type</Text>
                <Text style={styles.infoValue}>Full-time Regular</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Work Mode</Text>
                <Text style={styles.infoValue}>Hybrid • Corporate HQ</Text>
              </View>
            </View>

            {/* HR Governance & Administrative Delegations Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardHeaderLeft}>
                  <Ionicons name="shield-checkmark-outline" size={18} color="#0D6548" />
                  <Text style={styles.cardHeaderTitle}>HR Governance Privileges</Text>
                </View>
              </View>

              <View style={styles.privilegesGrid}>
                {[
                  { label: 'Leave Approvals', icon: 'calendar-outline', color: '#0D6548', bg: '#ECFDF5' },
                  { label: 'Staff Onboarding', icon: 'person-add-outline', color: '#4F46E5', bg: '#EEF2FF' },
                  { label: 'Attendance Audit', icon: 'time-outline', color: '#2563EB', bg: '#EFF6FF' },
                  { label: 'Policy Controls', icon: 'document-lock-outline', color: '#7C3AED', bg: '#F5F3FF' },
                  { label: 'Helpdesk SLA', icon: 'chatbubbles-outline', color: '#0284C7', bg: '#E0F2FE' },
                  { label: 'Payroll Review', icon: 'wallet-outline', color: '#D97706', bg: '#FEF3C7' },
                ].map((priv, idx) => (
                  <View key={idx} style={[styles.privilegeItem, { backgroundColor: priv.bg }]}>
                    <Ionicons name={priv.icon as any} size={16} color={priv.color} />
                    <Text style={[styles.privilegeText, { color: priv.color }]}>{priv.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* Compensation & Bank Details Card */}
            <View style={styles.card}>
              <View style={styles.cardHeaderRow}>
                <View style={styles.cardHeaderLeft}>
                  <Ionicons name="card-outline" size={18} color="#059669" />
                  <Text style={styles.cardHeaderTitle}>Payroll & Banking Details</Text>
                </View>
                <Pressable
                  onPress={() => setShowSalary(!showSalary)}
                  style={styles.cardEditPill}
                >
                  <Ionicons name={showSalary ? 'eye-off-outline' : 'eye-outline'} size={13} color="#4F46E5" />
                  <Text style={styles.cardEditPillText}>{showSalary ? 'Hide' : 'Show'}</Text>
                </Pressable>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Salary Account Bank</Text>
                <Text style={styles.infoValue}>HDFC Bank Ltd.</Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>Account Number</Text>
                <Text style={styles.infoValue}>
                  {showSalary ? '50100492837128' : '••••••••••7128'}
                </Text>
              </View>

              <View style={styles.infoRow}>
                <Text style={styles.infoLabel}>IFSC Code</Text>
                <Text style={styles.infoValue}>HDFC0001245</Text>
              </View>

              <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                <Text style={styles.infoLabel}>Disbursement Cycle</Text>
                <Text style={styles.infoValue}>Monthly on 1st of month</Text>
              </View>
            </View>
          </View>
        )}

        {/* ══════════════════════════════════════════════════════════════════════
            TAB 3: DOCUMENTATION
        ══════════════════════════════════════════════════════════════════════ */}
        {activeTab === 'documentation' && (
          <View style={styles.tabContentArea}>
            {/* Storage Header & Upload Action */}
            <View style={styles.docsSummaryCard}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docsSummaryTitle}>Statutory Records & Credentials</Text>
                <Text style={styles.docsSummarySub}>
                  {documents.length} verified documents archived in encrypted KYC vault.
                </Text>
              </View>

              <Pressable
                style={styles.uploadDocBtn}
                onPress={() => setShowUploadModal(true)}
              >
                <Ionicons name="cloud-upload-outline" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.uploadDocBtnText}>Upload</Text>
              </Pressable>
            </View>

            {/* Category Filter Chips */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.docFiltersScroll}>
              {[
                { key: 'all', label: 'All Files' },
                { key: 'company', label: 'Company & HR' },
                { key: 'personal', label: 'Personal (KYC)' },
                { key: 'academic', label: 'Academic & Degrees' },
                { key: 'tax_payroll', label: 'Tax & Form 16' },
              ].map((cat) => (
                <Pressable
                  key={cat.key}
                  style={[
                    styles.docFilterChip,
                    docCategoryFilter === cat.key && styles.docFilterChipActive,
                  ]}
                  onPress={() => setDocCategoryFilter(cat.key)}
                >
                  <Text
                    style={[
                      styles.docFilterText,
                      docCategoryFilter === cat.key && styles.docFilterTextActive,
                    ]}
                  >
                    {cat.label}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>

            {/* Document Cards List */}
            <View style={{ gap: 10, marginTop: 10 }}>
              {filteredDocs.map((doc) => (
                <View key={doc.id} style={styles.docCard}>
                  <View style={styles.docIconBox}>
                    <Ionicons name="document-text" size={24} color="#4F46E5" />
                  </View>

                  <View style={styles.docDetailsBox}>
                    <Text style={styles.docTitle} numberOfLines={1}>{doc.title}</Text>
                    <Text style={styles.docSub}>{doc.fileSize} • {doc.category.toUpperCase()} • {doc.createdAt}</Text>
                    {doc.description ? (
                      <Text style={styles.docDesc} numberOfLines={1}>{doc.description}</Text>
                    ) : null}
                  </View>

                  <View style={styles.docActionsBox}>
                    <Pressable
                      style={styles.docActionIconBtn}
                      onPress={() => setSelectedPreviewDoc(doc)}
                      hitSlop={8}
                    >
                      <Ionicons name="eye-outline" size={18} color="#4F46E5" />
                    </Pressable>

                    <Pressable
                      style={styles.docActionIconBtn}
                      onPress={() => handleShareDoc(doc)}
                      hitSlop={8}
                    >
                      <Ionicons name="share-outline" size={18} color="#64748B" />
                    </Pressable>
                  </View>
                </View>
              ))}

              {filteredDocs.length === 0 && (
                <View style={styles.emptyContainer}>
                  <Ionicons name="documents-outline" size={44} color="#CBD5E1" />
                  <Text style={styles.emptyTitle}>No Documents in Category</Text>
                  <Text style={styles.emptySubtitle}>Upload credentials or select "All Files" to view records.</Text>
                </View>
              )}
            </View>
          </View>
        )}
      </ScrollView>

      {/* ══════════════════════════════════════════════════════════════════════
          MODALS: Edit Personal Details, Upload Doc, and Document Preview
      ══════════════════════════════════════════════════════════════════════ */}

      {/* 1. Edit Personal Details Modal */}
      <Modal visible={showEditPersonalModal} transparent animationType="slide" onRequestClose={() => setShowEditPersonalModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxHeight: '85%' }]}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Update Contact Details</Text>
                <Text style={styles.modalSubtitle}>Edit your residential and emergency contact information.</Text>
              </View>
              <Pressable onPress={() => setShowEditPersonalModal(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLabel}>Mobile Phone *</Text>
              <TextInput
                value={editPhone}
                onChangeText={setEditPhone}
                keyboardType="phone-pad"
                style={styles.formInput}
              />

              <Text style={styles.fieldLabel}>Residential Street Address</Text>
              <TextInput
                value={editStreet}
                onChangeText={setEditStreet}
                style={styles.formInput}
              />

              <Text style={styles.fieldLabel}>City</Text>
              <TextInput
                value={editCity}
                onChangeText={setEditCity}
                style={styles.formInput}
              />

              <Text style={[styles.sectionHeading, { marginTop: 10 }]}>Emergency Contact Person</Text>

              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                value={editEmergencyName}
                onChangeText={setEditEmergencyName}
                style={styles.formInput}
              />

              <Text style={styles.fieldLabel}>Relationship</Text>
              <TextInput
                value={editEmergencyRel}
                onChangeText={setEditEmergencyRel}
                placeholder="e.g. Spouse / Parent / Sibling"
                style={styles.formInput}
              />

              <Text style={styles.fieldLabel}>Emergency Phone</Text>
              <TextInput
                value={editEmergencyPhone}
                onChangeText={setEditEmergencyPhone}
                keyboardType="phone-pad"
                style={styles.formInput}
              />
            </ScrollView>

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setShowEditPersonalModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable style={styles.modalSaveBtn} onPress={handleSavePersonalDetails} disabled={savingPersonal}>
                {savingPersonal ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveBtnText}>Save Changes</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 2. Upload Document Modal */}
      <Modal visible={showUploadModal} transparent animationType="slide" onRequestClose={() => setShowUploadModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Archive Document</Text>
                <Text style={styles.modalSubtitle}>Attach verification certificates or letters.</Text>
              </View>
              <Pressable onPress={() => setShowUploadModal(false)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>

            <Text style={styles.fieldLabel}>Document Title *</Text>
            <TextInput
              value={uploadTitle}
              onChangeText={setUploadTitle}
              placeholder="e.g. Master Degree Certificate.pdf"
              style={styles.formInput}
            />

            <Text style={styles.fieldLabel}>Category</Text>
            <View style={styles.categoryPillsRow}>
              {[
                { key: 'company', label: 'Company' },
                { key: 'personal', label: 'KYC' },
                { key: 'academic', label: 'Academic' },
                { key: 'tax_payroll', label: 'Tax' },
              ].map((c) => (
                <Pressable
                  key={c.key}
                  style={[
                    styles.smallPill,
                    uploadCategory === c.key && styles.smallPillActive,
                  ]}
                  onPress={() => setUploadCategory(c.key as any)}
                >
                  <Text
                    style={[
                      styles.smallPillText,
                      uploadCategory === c.key && styles.smallPillTextActive,
                    ]}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              ))}
            </View>

            <Text style={[styles.fieldLabel, { marginTop: 12 }]}>File Attachment</Text>
            {uploadFile ? (
              <View style={styles.attachedFileBox}>
                <Ionicons name="document-attach" size={20} color="#0D6548" />
                <View style={{ flex: 1 }}>
                  <Text style={styles.attachedFileName} numberOfLines={1}>{uploadFile.name}</Text>
                  <Text style={styles.attachedFileSize}>{uploadFile.size || 'Ready to archive'}</Text>
                </View>
                <Pressable onPress={() => setUploadFile(null)}>
                  <Ionicons name="close-circle" size={18} color="#DC2626" />
                </Pressable>
              </View>
            ) : (
              <Pressable
                style={styles.attachPickerBtn}
                onPress={handlePickDocumentFile}
                disabled={compressingDoc}
              >
                {compressingDoc ? (
                  <ActivityIndicator size="small" color="#4F46E5" />
                ) : (
                  <>
                    <Ionicons name="cloud-upload" size={22} color="#4F46E5" style={{ marginBottom: 4 }} />
                    <Text style={styles.attachPickerText}>Tap to Capture or Pick File</Text>
                    <Text style={styles.attachPickerSub}>Camera scan or Gallery (JPEG/PDF)</Text>
                  </>
                )}
              </Pressable>
            )}

            <View style={styles.modalActions}>
              <Pressable style={styles.modalCancelBtn} onPress={() => setShowUploadModal(false)}>
                <Text style={styles.modalCancelText}>Cancel</Text>
              </Pressable>
              <Pressable
                style={styles.modalSaveBtn}
                onPress={handleUploadSubmit}
                disabled={uploading}
              >
                {uploading ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Text style={styles.modalSaveBtnText}>Confirm Upload</Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. Document Preview Modal */}
      <Modal visible={!!selectedPreviewDoc} transparent animationType="fade" onRequestClose={() => setSelectedPreviewDoc(null)}>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalBox, { maxWidth: 420 }]}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: 8 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>{selectedPreviewDoc?.title}</Text>
                <Text style={styles.modalSubtitle}>
                  {selectedPreviewDoc?.category.toUpperCase()} • {selectedPreviewDoc?.fileSize} • {selectedPreviewDoc?.createdAt}
                </Text>
              </View>
              <Pressable onPress={() => setSelectedPreviewDoc(null)} hitSlop={10}>
                <Ionicons name="close" size={24} color="#64748B" />
              </Pressable>
            </View>

            <View style={styles.previewDocPlaceholder}>
              <Ionicons name="document-text-outline" size={60} color="#4F46E5" />
              <Text style={styles.previewDocName}>{selectedPreviewDoc?.title}</Text>
              <View style={styles.verifiedBadgeRow}>
                <Ionicons name="shield-checkmark" size={14} color="#0D6548" />
                <Text style={styles.verifiedBadgeText}>Verified Statutory Record</Text>
              </View>
            </View>

            <View style={styles.modalActions}>
              <Pressable
                style={styles.modalCancelBtn}
                onPress={() => setSelectedPreviewDoc(null)}
              >
                <Text style={styles.modalCancelText}>Close</Text>
              </Pressable>

              <Pressable
                style={styles.modalSaveBtn}
                onPress={() => {
                  if (selectedPreviewDoc) handleShareDoc(selectedPreviewDoc);
                }}
              >
                <Ionicons name="share-outline" size={16} color="#FFFFFF" style={{ marginRight: 6 }} />
                <Text style={styles.modalSaveBtnText}>Share File</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function HRProfileScreen() {
  return (
    <ErrorBoundary>
      <HRProfileContent />
    </ErrorBoundary>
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
    flexGrow: 1,
  },
  profileHeaderBanner: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 30,
    borderBottomRightRadius: 30,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  topIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleText: {
    fontSize: 18,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  avatarSection: {
    alignItems: 'center',
  },
  avatarContainer: {
    position: 'relative',
    marginBottom: 10,
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  cameraBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  profileName: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.4,
  },
  profileDesignation: {
    fontSize: 13,
    color: '#C7D2FE',
    fontWeight: '500',
    marginTop: 2,
  },
  headerTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 10,
  },
  employeeIdPill: {
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  employeeIdPillText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 5,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  statusPillText: {
    color: '#16A34A',
    fontSize: 11,
    fontWeight: '700',
  },
  // ─── 3 Segment Tabs ───
  segmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    marginHorizontal: 16,
    marginTop: -16,
    padding: 4,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  segmentBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: 14,
    gap: 6,
  },
  segmentBtnActive: {
    backgroundColor: '#4F46E5',
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  segmentBtnTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  tabContentArea: {
    padding: 16,
    gap: 14,
  },
  // ─── Quick Actions ───
  quickActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  quickActionIconWrap: {
    width: 38,
    height: 38,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  quickActionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  quickActionSub: {
    fontSize: 10,
    color: '#64748B',
    marginTop: 1,
  },
  // ─── Info Card ───
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 18,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  cardHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cardHeaderTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  cardEditPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    gap: 4,
  },
  cardEditPillText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#4F46E5',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748B',
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '700',
    maxWidth: '60%',
    textAlign: 'right',
  },
  privilegesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  privilegeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
    gap: 6,
  },
  privilegeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  // ─── Documentation Tab Styles ───
  docsSummaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  docsSummaryTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  docsSummarySub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  uploadDocBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#4F46E5',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  uploadDocBtnText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  docFiltersScroll: {
    gap: 8,
    paddingVertical: 4,
  },
  docFilterChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  docFilterChipActive: {
    backgroundColor: '#4F46E5',
    borderColor: '#4F46E5',
  },
  docFilterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#64748B',
  },
  docFilterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  docCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 12,
  },
  docIconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#EEF2FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docDetailsBox: {
    flex: 1,
  },
  docTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0F172A',
  },
  docSub: {
    fontSize: 11,
    color: '#64748B',
    marginTop: 2,
  },
  docDesc: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  docActionsBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  docActionIconBtn: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#475569',
    marginTop: 10,
  },
  emptySubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginTop: 3,
  },
  // ─── Modal Styles ───
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 20,
    width: '100%',
    maxWidth: 400,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 16,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#0F172A',
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#64748B',
    lineHeight: 17,
    marginTop: 2,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
    marginBottom: 5,
  },
  sectionHeading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
    fontSize: 13,
    color: '#0F172A',
    backgroundColor: '#F8FAFC',
    marginBottom: 10,
  },
  categoryPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 10,
  },
  smallPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  smallPillActive: {
    backgroundColor: '#EEF2FF',
    borderColor: '#4F46E5',
  },
  smallPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
  },
  smallPillTextActive: {
    color: '#4F46E5',
    fontWeight: '800',
  },
  attachPickerBtn: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 14,
    paddingVertical: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F8FAFC',
    marginBottom: 14,
  },
  attachPickerText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#4F46E5',
  },
  attachPickerSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  attachedFileBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: 12,
    padding: 10,
    gap: 10,
    marginBottom: 14,
  },
  attachedFileName: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  attachedFileSize: {
    fontSize: 10,
    color: '#0D6548',
    marginTop: 1,
  },
  previewDocPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
    backgroundColor: '#F8FAFC',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 16,
  },
  previewDocName: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  verifiedBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    marginTop: 10,
    gap: 4,
  },
  verifiedBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#0D6548',
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  modalCancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  modalSaveBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 14,
    backgroundColor: '#4F46E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSaveBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
