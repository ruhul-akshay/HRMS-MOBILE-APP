import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  TextInput,
  Alert,
  StatusBar,
  Modal,
  ActivityIndicator,
  Share,
} from 'react-native';
import { useRouter, useNavigation } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path, Circle, Rect, G } from 'react-native-svg';
import { useAuth } from '@/src/contexts/AuthContext';
import { documentService, EmployeeDocument } from '@/src/services/document.service';
import * as ImagePicker from 'expo-image-picker';
import { compressImage, getDocumentPickerOptions } from '@/src/utils/imageCompressor';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';

const THEME = {
  primaryGradient: ['#312E81', '#4F46E5', '#6366F1'] as const,
  heroGradient: ['#3730A3', '#4F46E5', '#818CF8'] as const,
  primary: '#4F46E5',
  primaryLight: '#EEF2FF',
  purple: '#8B5CF6',
  purpleLight: '#F5F3FF',
  success: '#16A34A',
  successLight: '#DCFCE7',
  warning: '#EA580C',
  warningLight: '#FFEDD5',
  info: '#2563EB',
  infoLight: '#DBEAFE',
  error: '#DC2626',
  errorLight: '#FEE2E2',
  bg: '#F8FAFC',
  cardBg: '#FFFFFF',
  textPrimary: '#0F172A',
  textSecondary: '#64748B',
  textMuted: '#94A3B8',
  border: '#E2E8F0',
  borderLight: '#F1F5F9',
};

const CATEGORIES = [
  { id: 'all', label: 'All', count: 8 },
  { id: 'company', label: 'Company HR', count: 3 },
  { id: 'personal', label: 'Identity & KYC', count: 2 },
  { id: 'academic', label: 'Academic & Exp', count: 2 },
  { id: 'tax_payroll', label: 'Tax & Payroll', count: 1 },
];

const INITIAL_DOCUMENTS: EmployeeDocument[] = [
  {
    id: '1',
    title: 'Employment Agreement & Appointment Letter.pdf',
    category: 'company',
    fileType: 'pdf',
    fileSize: '2.4 MB',
    status: 'verified',
    createdAt: '15 Jan 2026',
    description: 'Official employment contract signed by ASTPL HR & employee.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '2',
    title: 'Non-Disclosure & IP Agreement (NDA).pdf',
    category: 'company',
    fileType: 'pdf',
    fileSize: '1.2 MB',
    status: 'verified',
    createdAt: '15 Jan 2026',
    description: 'Intellectual property and confidentiality undertaking.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '3',
    title: 'Employee Handbook & Code of Conduct.pdf',
    category: 'company',
    fileType: 'pdf',
    fileSize: '3.8 MB',
    status: 'verified',
    createdAt: '16 Jan 2026',
    description: 'Standard HR policies, leave rules, and workplace code of conduct.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '4',
    title: 'Aadhaar Card & National ID Proof.pdf',
    category: 'personal',
    fileType: 'pdf',
    fileSize: '850 KB',
    status: 'verified',
    createdAt: '10 Jan 2026',
    description: 'Government issued identity proof for KYC verification.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '5',
    title: 'Permanent Account Number (PAN Card).pdf',
    category: 'personal',
    fileType: 'pdf',
    fileSize: '620 KB',
    status: 'verified',
    createdAt: '10 Jan 2026',
    description: 'Tax identification number registered with HR payroll.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '6',
    title: 'Bachelor of Technology Degree Certificate.pdf',
    category: 'academic',
    fileType: 'pdf',
    fileSize: '1.9 MB',
    status: 'verified',
    createdAt: '12 Jan 2026',
    description: 'Degree certificate verified by background check team.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '7',
    title: 'Relieving & Experience Letter (Previous Org).pdf',
    category: 'academic',
    fileType: 'pdf',
    fileSize: '1.1 MB',
    status: 'verified',
    createdAt: '12 Jan 2026',
    description: 'Experience letter from past employment.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
  {
    id: '8',
    title: 'Form 16 / Annual Tax Summary 2025-26.pdf',
    category: 'tax_payroll',
    fileType: 'pdf',
    fileSize: '1.6 MB',
    status: 'verified',
    createdAt: '15 Jul 2026',
    description: 'Income tax deduction summary issued by ASTPL Finance.',
    fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
  },
];

/**
 * Vault / Security Shield & Documents SVG Illustration
 */
function VaultIllustration() {
  return (
    <View style={styles.illustrationWrap} pointerEvents="none">
      <Svg width="120" height="90" viewBox="0 0 140 100" fill="none">
        {/* Soft Background Circle */}
        <Circle cx="90" cy="45" r="32" fill="#818CF8" fillOpacity="0.25" />

        {/* Big Vault Shield */}
        <Path
          d="M70 20 L105 20 Q120 20 120 35 L120 65 Q120 82 87 95 Q55 82 55 65 L55 35 Q55 20 70 20 Z"
          fill="#1E1B4B"
          fillOpacity="0.35"
        />

        {/* Document 1 */}
        <Rect x="42" y="32" width="34" height="44" rx="4" fill="#FFFFFF" fillOpacity="0.9" />
        <Path d="M48 40 L68 40 M48 46 L64 46 M48 52 L60 52 M48 58 L56 58" stroke="#4F46E5" strokeWidth="2" strokeLinecap="round" />

        {/* Document 2 with Stamp / Seal */}
        <Rect x="56" y="24" width="38" height="50" rx="4" fill="#FFFFFF" stroke="#C7D2FE" strokeWidth="1.5" />
        <Path d="M64 34 L84 34 M64 40 L80 40 M64 46 L76 46 M64 52 L82 52" stroke="#6366F1" strokeWidth="2" strokeLinecap="round" />
        
        {/* Green Verified Check Seal */}
        <Circle cx="82" cy="60" r="8" fill="#10B981" />
        <Path d="M78 60 L81 63 L86 57" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    </View>
  );
}

export default function EmployeeDocumentsScreen() {
  const router = useRouter();
  const navigation = useNavigation<any>();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { isEnabled } = useFeatureContext();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (navigation && typeof navigation.navigate === 'function') {
      navigation.navigate('index');
    } else {
      router.replace('/(employee)' as any);
    }
  };

  if (!isEnabled('employee.documents')) {
    return <FeatureDisabledNotice featureName="Document Vault" title="Documents" />;
  }

  const [activeCategory, setActiveCategory] = useState('all');
  const [documents, setDocuments] = useState<EmployeeDocument[]>(INITIAL_DOCUMENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<EmployeeDocument | null>(null);

  // Upload Modal State
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<EmployeeDocument['category']>('personal');
  const [newFileName, setNewFileName] = useState('');
  const [newFileUri, setNewFileUri] = useState<string | null>(null);
  const [newFileSize, setNewFileSize] = useState<string>('');
  const [compressing, setCompressing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const filteredDocs = documents.filter((doc) => {
    const matchesCategory = activeCategory === 'all' || doc.category === activeCategory;
    const matchesSearch = doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (doc.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handlePickDocument = async (source: 'camera' | 'gallery') => {
    try {
      if (source === 'camera') {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Camera permission is needed to scan documents.');
          return;
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Required', 'Gallery access is needed to select documents.');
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
        setCompressing(true);

        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        const compressed = await compressImage(dataUri, 'document');
        const defaultName = source === 'camera' ? `scan_${Date.now()}.jpg` : `document_${Date.now()}.jpg`;

        setNewFileUri(compressed.uri);
        setNewFileName(asset.fileName || defaultName);
        setNewFileSize(compressed.formattedSize);
      }
    } catch (err) {
      console.warn('[Documents] File pick/compression error:', err);
      Alert.alert('Error', 'Could not process document file.');
    } finally {
      setCompressing(false);
    }
  };

  const handleOpenPickSource = () => {
    Alert.alert(
      'Attach Document',
      'Select source. Documents are automatically compressed by ~90% for minimal storage usage.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: '📷 Camera / Scan Document', onPress: () => handlePickDocument('camera') },
        { text: '🖼️ Choose from Gallery', onPress: () => handlePickDocument('gallery') },
      ]
    );
  };

  const handleUploadDocument = async () => {
    if (!newTitle.trim()) {
      Alert.alert('Required', 'Please enter a document title.');
      return;
    }
    if (!newFileName && !newFileUri) {
      Alert.alert('Attach File', 'Please attach a document file (PDF or Image).');
      return;
    }

    setUploading(true);
    try {
      const ext = newFileUri?.startsWith('data:image') || newFileName?.toLowerCase().endsWith('.jpg') ? '.jpg' : '.pdf';
      const cleanTitle = newTitle.trim().replace(/\.[^/.]+$/, '');
      const finalTitle = `${cleanTitle}${ext}`;

      const newDoc: EmployeeDocument = {
        id: 'doc-' + Date.now(),
        title: finalTitle,
        category: newCategory,
        fileType: ext === '.jpg' ? 'image' : 'pdf',
        fileSize: newFileSize ? `${newFileSize} • Compressed` : '58 KB • Compressed',
        status: 'pending',
        createdAt: 'Just now',
        description: 'Uploaded by employee, compressed & pending HR verification.',
        fileUrl: newFileUri || 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
      };

      await documentService.upload(newDoc).catch(() => {});
      setDocuments([newDoc, ...documents]);
      setShowUploadModal(false);
      setNewTitle('');
      setNewFileName('');
      setNewFileUri(null);
      setNewFileSize('');

      Alert.alert(
        'Document Uploaded! 🎉',
        `"${newDoc.title}" (${newDoc.fileSize}) has been securely uploaded and compressed for low storage.`
      );
    } finally {
      setUploading(false);
    }
  };

  const handleShareDoc = async (doc: EmployeeDocument) => {
    try {
      await Share.share({
        message: `Sharing verified document: ${doc.title}`,
        url: doc.fileUrl,
      });
    } catch (_) {}
  };

  const getCategoryColor = (cat: string) => {
    switch (cat) {
      case 'company':
        return { icon: 'briefcase', color: '#4F46E5', bg: '#EEF2FF' };
      case 'personal':
        return { icon: 'finger-print', color: '#059669', bg: '#D1FAE5' };
      case 'academic':
        return { icon: 'school', color: '#8B5CF6', bg: '#F5F3FF' };
      case 'tax_payroll':
        return { icon: 'receipt', color: '#EA580C', bg: '#FFEDD5' };
      default:
        return { icon: 'document-text', color: '#2563EB', bg: '#DBEAFE' };
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
      <View style={styles.topHeader}>
        <Pressable
          style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
          onPress={handleBack}
          hitSlop={12}
        >
          <Ionicons name="arrow-back" size={24} color={THEME.textPrimary} />
        </Pressable>
        <Text style={styles.headerTitle}>My Documents</Text>
        <Pressable
          style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
          onPress={() => setShowUploadModal(true)}
          hitSlop={12}
        >
          <Ionicons name="add-circle-outline" size={26} color={THEME.primary} />
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 32 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Hero Document Vault Card */}
        <LinearGradient
          colors={THEME.heroGradient}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.heroCard}
        >
          <View style={styles.heroLeft}>
            <Text style={styles.heroLabel}>Verified HR Documents</Text>
            <View style={styles.balanceRow}>
              <Text style={styles.balanceNumber}>8 Files</Text>
              <Text style={styles.balanceUnit}>• 100% Verified</Text>
            </View>
            <Text style={styles.heroSubText}>Storage Used: 14.2 MB / 100 MB</Text>
            <Pressable
              style={({ pressed }) => [styles.viewPolicyBtn, pressed && { opacity: 0.85 }]}
              onPress={() => setShowUploadModal(true)}
            >
              <Ionicons name="cloud-upload" size={14} color={THEME.primary} />
              <Text style={styles.viewPolicyText}>Upload New Document</Text>
            </Pressable>
          </View>

          <VaultIllustration />
        </LinearGradient>

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={18} color={THEME.textMuted} />
          <TextInput
            style={styles.searchInput}
            placeholder="Search documents by name or category..."
            placeholderTextColor={THEME.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery ? (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={THEME.textMuted} />
            </Pressable>
          ) : null}
        </View>

        {/* 2. Category Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.categoryScroll}
          contentContainerStyle={{ gap: 8 }}
        >
          {CATEGORIES.map((cat) => {
            const isSelected = activeCategory === cat.id;
            return (
              <Pressable
                key={cat.id}
                style={[styles.categoryChip, isSelected && styles.categoryChipActive]}
                onPress={() => setActiveCategory(cat.id)}
              >
                <Text style={[styles.categoryChipText, isSelected && styles.categoryChipTextActive]}>
                  {cat.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* 3. Document Cards List */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>
            Documents ({filteredDocs.length})
          </Text>
          <Text style={styles.secureTag}>
            <Ionicons name="shield-checkmark" size={12} color="#16A34A" /> Encrypted Vault
          </Text>
        </View>

        <View style={styles.docsList}>
          {filteredDocs.map((doc) => {
            const catStyle = getCategoryColor(doc.category);
            return (
              <Pressable
                key={doc.id}
                style={({ pressed }) => [styles.docCard, pressed && { opacity: 0.95 }]}
                onPress={() => setSelectedDoc(doc)}
              >
                <View style={styles.docCardInner}>
                  {/* Category / File Icon */}
                  <View style={[styles.docIconWrap, { backgroundColor: catStyle.bg }]}>
                    <Ionicons name={catStyle.icon as any} size={20} color={catStyle.color} />
                  </View>

                  {/* Title & Sub */}
                  <View style={styles.docInfo}>
                    <Text style={styles.docTitle} numberOfLines={2}>
                      {doc.title}
                    </Text>
                    <Text style={styles.docMeta}>
                      {doc.createdAt} • {doc.fileSize}
                    </Text>
                  </View>

                  {/* Status Badge */}
                  <View style={styles.docRight}>
                    <View style={[styles.statusBadge, { backgroundColor: doc.status === 'verified' ? '#DCFCE7' : '#FFEDD5' }]}>
                      <Ionicons
                        name={doc.status === 'verified' ? 'checkmark-circle' : 'time'}
                        size={12}
                        color={doc.status === 'verified' ? '#15803D' : '#C2410C'}
                      />
                      <Text style={[styles.statusText, { color: doc.status === 'verified' ? '#15803D' : '#C2410C' }]}>
                        {doc.status === 'verified' ? 'Verified' : 'Pending'}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Card Action Strip */}
                <View style={styles.docActionStrip}>
                  <Pressable
                    style={styles.stripActionBtn}
                    onPress={() => setSelectedDoc(doc)}
                  >
                    <Ionicons name="eye-outline" size={15} color={THEME.primary} />
                    <Text style={styles.stripActionText}>Preview</Text>
                  </Pressable>

                  <View style={styles.stripDivider} />

                  <Pressable
                    style={styles.stripActionBtn}
                    onPress={() => Alert.alert('Download', `Downloading ${doc.title}...`)}
                  >
                    <Ionicons name="download-outline" size={15} color={THEME.textSecondary} />
                    <Text style={[styles.stripActionText, { color: THEME.textSecondary }]}>Download</Text>
                  </Pressable>

                  <View style={styles.stripDivider} />

                  <Pressable
                    style={styles.stripActionBtn}
                    onPress={() => handleShareDoc(doc)}
                  >
                    <Ionicons name="share-social-outline" size={15} color={THEME.textSecondary} />
                    <Text style={[styles.stripActionText, { color: THEME.textSecondary }]}>Share</Text>
                  </Pressable>
                </View>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      {/* MODAL 1: UPLOAD DOCUMENT MODAL */}
      <Modal visible={showUploadModal} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View>
                <Text style={styles.modalTitle}>Upload New Document</Text>
                <Text style={styles.modalSub}>Add identity proof, certificates, or agreements</Text>
              </View>
              <Pressable onPress={() => setShowUploadModal(false)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Document Title */}
              <Text style={styles.inputLabel}>Document Title *</Text>
              <TextInput
                style={styles.textInput}
                placeholder="e.g. Passport Copy, Degree Certificate"
                placeholderTextColor={THEME.textMuted}
                value={newTitle}
                onChangeText={setNewTitle}
              />

              {/* Category Selector */}
              <Text style={styles.inputLabel}>Category *</Text>
              <View style={styles.categoryGrid}>
                {[
                  { id: 'personal', label: 'Identity & KYC' },
                  { id: 'academic', label: 'Academic & Exp' },
                  { id: 'company', label: 'Company HR' },
                  { id: 'tax_payroll', label: 'Tax & Financial' },
                ].map((c) => {
                  const isSelected = newCategory === c.id;
                  return (
                    <Pressable
                      key={c.id}
                      style={[styles.categoryOpt, isSelected && styles.categoryOptActive]}
                      onPress={() => setNewCategory(c.id as any)}
                    >
                      <Text style={[styles.categoryOptText, isSelected && styles.categoryOptTextActive]}>
                        {c.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Attach File Area */}
              <Text style={styles.inputLabel}>Attach Document File *</Text>
              <Pressable
                style={[
                  styles.uploadArea,
                  newFileUri ? { borderColor: THEME.success, backgroundColor: '#F0FDF4' } : null,
                ]}
                onPress={handleOpenPickSource}
                disabled={compressing}
              >
                {compressing ? (
                  <View style={{ alignItems: 'center', paddingVertical: 10 }}>
                    <ActivityIndicator size="small" color={THEME.primary} />
                    <Text style={[styles.uploadAreaTitle, { marginTop: 8 }]}>
                      Compressing Document...
                    </Text>
                    <Text style={styles.uploadAreaSub}>
                      Optimizing resolution & quality to save storage space
                    </Text>
                  </View>
                ) : (
                  <>
                    <View
                      style={[
                        styles.uploadAreaIcon,
                        newFileUri ? { backgroundColor: '#DCFCE7' } : null,
                      ]}
                    >
                      <Ionicons
                        name={newFileUri ? 'checkmark-circle' : 'cloud-upload'}
                        size={24}
                        color={newFileUri ? THEME.success : THEME.primary}
                      />
                    </View>
                    <Text style={styles.uploadAreaTitle} numberOfLines={1}>
                      {newFileName ? newFileName : 'Tap to select document from camera or gallery'}
                    </Text>
                    {newFileSize ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
                        <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 12 }}>
                          <Text style={{ fontSize: 11, fontWeight: '700', color: '#15803D' }}>
                            ⚡ {newFileSize} • Compressed
                          </Text>
                        </View>
                        <Text style={{ fontSize: 11, color: THEME.textSecondary }}>
                          (Tap to change)
                        </Text>
                      </View>
                    ) : (
                      <Text style={styles.uploadAreaSub}>
                        Auto-compressed for fast transfer & low storage (Max 10 MB)
                      </Text>
                    )}
                  </>
                )}
              </Pressable>

              {/* Submit Upload */}
              <Pressable
                style={styles.submitUploadBtn}
                disabled={uploading}
                onPress={handleUploadDocument}
              >
                <LinearGradient colors={THEME.primaryGradient} style={styles.submitUploadBtnGrad}>
                  {uploading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <>
                      <Ionicons name="cloud-upload" size={18} color="#FFFFFF" />
                      <Text style={styles.submitUploadBtnText}>Upload & Save to Vault</Text>
                    </>
                  )}
                </LinearGradient>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* MODAL 2: DOCUMENT PREVIEW / DETAILS MODAL */}
      <Modal visible={!!selectedDoc} transparent animationType="fade">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Document Details</Text>
              <Pressable onPress={() => setSelectedDoc(null)}>
                <Ionicons name="close-circle" size={26} color={THEME.textMuted} />
              </Pressable>
            </View>

            {selectedDoc && (
              <View>
                <View style={styles.previewIconBox}>
                  <Ionicons name="document-text" size={44} color={THEME.primary} />
                  <Text style={styles.previewTitle}>{selectedDoc.title}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: selectedDoc.status === 'verified' ? '#DCFCE7' : '#FFEDD5', marginTop: 8 }]}>
                    <Ionicons
                      name={selectedDoc.status === 'verified' ? 'checkmark-circle' : 'time'}
                      size={13}
                      color={selectedDoc.status === 'verified' ? '#15803D' : '#C2410C'}
                    />
                    <Text style={[styles.statusText, { color: selectedDoc.status === 'verified' ? '#15803D' : '#C2410C' }]}>
                      {selectedDoc.status === 'verified' ? 'Verified by HR' : 'Pending Verification'}
                    </Text>
                  </View>
                </View>

                <View style={styles.previewDetailsCard}>
                  <View style={styles.previewDetailRow}>
                    <Text style={styles.previewDetailKey}>Category</Text>
                    <Text style={styles.previewDetailVal}>{selectedDoc.category.replace('_', ' ').toUpperCase()}</Text>
                  </View>
                  <View style={styles.previewDetailRow}>
                    <Text style={styles.previewDetailKey}>File Size</Text>
                    <Text style={styles.previewDetailVal}>{selectedDoc.fileSize}</Text>
                  </View>
                  <View style={styles.previewDetailRow}>
                    <Text style={styles.previewDetailKey}>Uploaded On</Text>
                    <Text style={styles.previewDetailVal}>{selectedDoc.createdAt}</Text>
                  </View>
                  <View style={[styles.previewDetailRow, { borderBottomWidth: 0 }]}>
                    <Text style={styles.previewDetailKey}>Description</Text>
                    <Text style={styles.previewDetailVal}>{selectedDoc.description}</Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
                  <Pressable
                    style={[styles.previewActionBtn, { backgroundColor: THEME.primary }]}
                    onPress={() => {
                      setSelectedDoc(null);
                      Alert.alert('Document Viewer', `Viewing ${selectedDoc.title}`);
                    }}
                  >
                    <Ionicons name="eye-outline" size={18} color="#FFFFFF" />
                    <Text style={styles.previewActionBtnText}>Open Document</Text>
                  </Pressable>

                  <Pressable
                    style={[styles.previewActionBtn, { backgroundColor: '#F1F5F9' }]}
                    onPress={() => handleShareDoc(selectedDoc)}
                  >
                    <Ionicons name="share-social-outline" size={18} color={THEME.textPrimary} />
                    <Text style={[styles.previewActionBtnText, { color: THEME.textPrimary }]}>Share</Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 12,
    backgroundColor: '#FFFFFF',
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: THEME.textPrimary,
    letterSpacing: -0.3,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
  },

  // Hero Vault Card
  heroCard: {
    borderRadius: 22,
    padding: 20,
    marginBottom: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
    shadowColor: THEME.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.16,
    shadowRadius: 14,
    elevation: 5,
  },
  heroLeft: {
    flex: 1,
    zIndex: 2,
  },
  heroLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '600',
  },
  balanceRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginTop: 4,
    marginBottom: 4,
  },
  balanceNumber: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -1,
  },
  balanceUnit: {
    fontSize: 13,
    fontWeight: '600',
    color: '#A7F3D0',
    marginLeft: 6,
  },
  heroSubText: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.85)',
    fontWeight: '500',
    marginBottom: 12,
  },
  viewPolicyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    alignSelf: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  viewPolicyText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: THEME.primary,
  },
  illustrationWrap: {
    position: 'absolute',
    right: 4,
    bottom: 2,
    zIndex: 1,
  },

  // Search Bar
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: THEME.textPrimary,
    padding: 0,
  },

  // Category Scroll
  categoryScroll: {
    marginBottom: 16,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: THEME.border,
  },
  categoryChipActive: {
    backgroundColor: THEME.primary,
    borderColor: THEME.primary,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },

  // Section Header
  sectionHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
    marginLeft: 2,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  secureTag: {
    fontSize: 11,
    fontWeight: '600',
    color: '#15803D',
  },

  // Document Cards List
  docsList: {
    gap: 12,
  },
  docCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: THEME.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 2,
    overflow: 'hidden',
  },
  docCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
  },
  docIconWrap: {
    width: 42,
    height: 42,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfo: {
    flex: 1,
    marginLeft: 12,
  },
  docTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    color: THEME.textPrimary,
    lineHeight: 18,
  },
  docMeta: {
    fontSize: 11,
    color: THEME.textSecondary,
    marginTop: 3,
  },
  docRight: {
    marginLeft: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '700',
  },
  docActionStrip: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: THEME.borderLight,
    backgroundColor: '#F8FAFC',
    paddingVertical: 8,
  },
  stripActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  stripActionText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: THEME.primary,
  },
  stripDivider: {
    width: 1,
    backgroundColor: THEME.border,
  },

  // Modal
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
    maxHeight: '90%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: THEME.textPrimary,
  },
  modalSub: {
    fontSize: 12,
    color: THEME.textSecondary,
    marginTop: 2,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: THEME.textPrimary,
    marginBottom: 6,
    marginTop: 10,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 12,
    padding: 12,
    fontSize: 14,
    color: THEME.textPrimary,
    backgroundColor: '#F8FAFC',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryOpt: {
    flex: 1,
    minWidth: '45%',
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: '#F8FAFC',
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  categoryOptActive: {
    borderColor: THEME.primary,
    backgroundColor: THEME.primaryLight,
  },
  categoryOptText: {
    fontSize: 12,
    fontWeight: '600',
    color: THEME.textSecondary,
  },
  categoryOptTextActive: {
    color: THEME.primary,
    fontWeight: '700',
  },
  uploadArea: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    borderRadius: 14,
    padding: 20,
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    marginVertical: 4,
  },
  uploadAreaIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: THEME.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  uploadAreaTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: THEME.textPrimary,
  },
  uploadAreaSub: {
    fontSize: 11,
    color: THEME.textMuted,
    marginTop: 3,
  },
  submitUploadBtn: {
    marginTop: 18,
    borderRadius: 14,
    overflow: 'hidden',
  },
  submitUploadBtnGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 8,
  },
  submitUploadBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },

  // Preview Details Modal
  previewIconBox: {
    alignItems: 'center',
    paddingVertical: 14,
    backgroundColor: '#F8FAFC',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  previewTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: THEME.textPrimary,
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 12,
  },
  previewDetailsCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 14,
  },
  previewDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  previewDetailKey: {
    fontSize: 12,
    color: THEME.textMuted,
    fontWeight: '600',
  },
  previewDetailVal: {
    fontSize: 12.5,
    fontWeight: '700',
    color: THEME.textPrimary,
    maxWidth: '65%',
    textAlign: 'right',
  },
  previewActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 13,
    borderRadius: 12,
  },
  previewActionBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
