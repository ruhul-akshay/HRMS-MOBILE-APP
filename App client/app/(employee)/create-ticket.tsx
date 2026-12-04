import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  Pressable,
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  KeyboardAvoidingView,
  StatusBar,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { helpdeskService } from '@/src/services/helpdesk.service';
import { HELPDESK_CATEGORIES, TICKET_PRIORITIES } from '@/src/constants/helpdesk';
import { TicketPriority, TicketCategory } from '@/src/types';
import { compressImage, getAttachmentPickerOptions } from '@/src/utils/imageCompressor';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';

interface LocalAttachment {
  name: string;
  url: string;
  fileType: string;
  size?: number;
}

export default function CreateTicketScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isEnabled } = useFeatureContext();

  if (!isEnabled('helpdesk.tickets')) {
    return <FeatureDisabledNotice featureName="HR Helpdesk" title="Create Query" />;
  }

  const [category, setCategory] = useState<TicketCategory>('payroll');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [attachments, setAttachments] = useState<LocalAttachment[]>([]);
  const [compressingAttach, setCompressingAttach] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Pick image from library with compression
  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery access is needed to attach screenshots.');
        return;
      }

      const options = getAttachmentPickerOptions();
      const result = await ImagePicker.launchImageLibraryAsync(options);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setCompressingAttach(true);
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        const compressed = await compressImage(dataUri, 'attachment');
        const fileName = asset.fileName || `attachment_${Date.now()}.jpg`;
        const newAttachment: LocalAttachment = {
          name: fileName,
          url: compressed.uri,
          fileType: 'image/jpeg',
          size: compressed.sizeBytes,
        };

        setAttachments((prev) => [...prev, newAttachment]);
      }
    } catch (err) {
      console.warn('[CreateTicket] Gallery picker error:', err);
      Alert.alert('Error', 'Could not select photo from gallery.');
    } finally {
      setCompressingAttach(false);
    }
  };

  // Capture image via Camera with compression
  const handleCapturePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Camera access is needed to capture photos.');
        return;
      }

      const options = getAttachmentPickerOptions();
      const result = await ImagePicker.launchCameraAsync(options);

      if (!result.canceled && result.assets && result.assets.length > 0) {
        setCompressingAttach(true);
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        const compressed = await compressImage(dataUri, 'attachment');
        const fileName = `capture_${Date.now()}.jpg`;
        const newAttachment: LocalAttachment = {
          name: fileName,
          url: compressed.uri,
          fileType: 'image/jpeg',
          size: compressed.sizeBytes,
        };

        setAttachments((prev) => [...prev, newAttachment]);
      }
    } catch (err) {
      console.warn('[CreateTicket] Camera error:', err);
      Alert.alert('Error', 'Could not open camera.');
    } finally {
      setCompressingAttach(false);
    }
  };

  const handleRemoveAttachment = (index: number) => {
    setAttachments((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!subject.trim()) {
      Alert.alert('Validation Error', 'Please enter a query subject.');
      return;
    }
    if (subject.trim().length < 5) {
      Alert.alert('Validation Error', 'Subject must be at least 5 characters long.');
      return;
    }
    if (!description.trim()) {
      Alert.alert('Validation Error', 'Please enter a description for your query.');
      return;
    }
    if (description.trim().length < 10) {
      Alert.alert('Validation Error', 'Description must be at least 10 characters long.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await helpdeskService.createTicket({
        category,
        priority,
        subject: subject.trim(),
        description: description.trim(),
        attachments: attachments.length > 0 ? attachments : undefined,
      });

      const ticketNumber = res?.data?.ticketNumber || 'your ticket';
      Alert.alert(
        'Query Raised Successfully! 🎉',
        `Your request #${ticketNumber} has been submitted. The HR team has been notified and will respond soon.`,
        [
          {
            text: 'View Queries',
            onPress: () => {
              router.replace('/(employee)/helpdesk' as any);
            },
          },
        ]
      );
    } catch (err: any) {
      console.error('[CreateTicket] Submit error:', err);
      const errorMsg =
        err?.response?.data?.message || err?.message || 'Could not submit your query. Please try again.';
      Alert.alert('Submission Failed', errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ErrorBoundary>
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />

        {/* Top Header */}
        <View style={styles.topHeader}>
          <Pressable
            style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.6 }]}
            onPress={() => router.back()}
            hitSlop={12}
          >
            <Ionicons name="arrow-back" size={24} color={COLORS.textPrimary} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>Raise HR Query</Text>
            <Text style={styles.headerSubtitle}>Submit a ticket to your HR team</Text>
          </View>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 40 }]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* 1. Category Selection */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="apps-outline" size={18} color={COLORS.primary} />
                <Text style={styles.sectionTitle}>Select Query Category *</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Choose the department domain best matching your issue
              </Text>

              <View style={styles.categoryGrid}>
                {HELPDESK_CATEGORIES.map((cat) => {
                  const isSelected = category === cat.key;
                  return (
                    <Pressable
                      key={cat.key}
                      style={[
                        styles.categoryCard,
                        isSelected && [
                          styles.categoryCardSelected,
                          { borderColor: cat.color, backgroundColor: cat.bg + '40' },
                        ],
                      ]}
                      onPress={() => setCategory(cat.key)}
                    >
                      <View
                        style={[
                          styles.categoryIconWrap,
                          { backgroundColor: cat.bg },
                          isSelected && { backgroundColor: cat.color },
                        ]}
                      >
                        <Ionicons
                          name={cat.icon as any}
                          size={18}
                          color={isSelected ? '#FFFFFF' : cat.color}
                        />
                      </View>
                      <Text
                        style={[
                          styles.categoryLabel,
                          isSelected && { color: cat.color, fontWeight: '700' },
                        ]}
                        numberOfLines={1}
                      >
                        {cat.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 2. Priority Selection */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="flag-outline" size={18} color="#EA580C" />
                <Text style={styles.sectionTitle}>Query Priority</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                How urgently does this request need attention?
              </Text>

              <View style={styles.priorityRow}>
                {(['low', 'medium', 'high', 'urgent'] as TicketPriority[]).map((p) => {
                  const pConfig = TICKET_PRIORITIES[p];
                  const isSelected = priority === p;
                  return (
                    <Pressable
                      key={p}
                      style={[
                        styles.priorityPill,
                        { borderColor: pConfig.color + '50' },
                        isSelected && {
                          backgroundColor: pConfig.color,
                          borderColor: pConfig.color,
                        },
                      ]}
                      onPress={() => setPriority(p)}
                    >
                      <View
                        style={[
                          styles.priorityDot,
                          { backgroundColor: isSelected ? '#FFFFFF' : pConfig.color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.priorityText,
                          { color: pConfig.color },
                          isSelected && { color: '#FFFFFF', fontWeight: '700' },
                        ]}
                      >
                        {pConfig.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* 3. Subject Input */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="chatbox-ellipses-outline" size={18} color={COLORS.primary} />
                <Text style={styles.sectionTitle}>Subject *</Text>
              </View>

              <TextInput
                style={styles.subjectInput}
                placeholder="e.g. Salary discrepancy in September payslip"
                placeholderTextColor={COLORS.textTertiary}
                value={subject}
                onChangeText={setSubject}
                maxLength={120}
              />
              <Text style={styles.charCount}>{subject.length}/120 characters</Text>
            </View>

            {/* 4. Description Input */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="document-text-outline" size={18} color={COLORS.primary} />
                <Text style={styles.sectionTitle}>Description & Details *</Text>
              </View>

              <TextInput
                style={styles.descriptionInput}
                placeholder="Please describe your query with relevant details, dates, employee numbers, or expected resolution..."
                placeholderTextColor={COLORS.textTertiary}
                value={description}
                onChangeText={setDescription}
                multiline
                numberOfLines={6}
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>{description.length} characters (min. 10)</Text>
            </View>

            {/* 5. Attachments */}
            <View style={styles.sectionCard}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="attach-outline" size={18} color="#6366F1" />
                <Text style={styles.sectionTitle}>Attachments (Optional)</Text>
              </View>
              <Text style={styles.sectionSubtitle}>
                Attach salary slips, screenshots, medical bills, or receipts
              </Text>

              {/* Upload Action Buttons */}
              <View style={styles.attachBtnRow}>
                <Pressable
                  style={styles.attachActionBtn}
                  onPress={handlePickFromGallery}
                >
                  <Ionicons name="images-outline" size={18} color={COLORS.primary} />
                  <Text style={styles.attachActionText}>Gallery / Photo</Text>
                </Pressable>

                <Pressable
                  style={styles.attachActionBtn}
                  onPress={handleCapturePhoto}
                >
                  <Ionicons name="camera-outline" size={18} color={COLORS.primary} />
                  <Text style={styles.attachActionText}>Camera</Text>
                </Pressable>
              </View>

              {/* Compressing Indicator */}
              {compressingAttach && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 8, paddingHorizontal: 4 }}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={{ ...TYPOGRAPHY.caption, color: COLORS.primary, fontWeight: '600' }}>
                    Compressing image to save storage space...
                  </Text>
                </View>
              )}

              {/* Attached Items Previews */}
              {attachments.length > 0 && (
                <View style={styles.attachedList}>
                  {attachments.map((item, idx) => (
                    <View key={idx} style={styles.attachmentChip}>
                      <Image source={{ uri: item.url }} style={styles.attachmentThumb} />
                      <View style={{ flex: 1, marginLeft: 8 }}>
                        <Text style={styles.attachmentName} numberOfLines={1}>
                          {item.name}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                          <Text style={styles.attachmentSize}>
                            {item.size ? `${(item.size / 1024).toFixed(0)} KB` : 'Photo'}
                          </Text>
                          <View style={{ backgroundColor: '#DCFCE7', paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
                            <Text style={{ fontSize: 9.5, fontWeight: '700', color: '#15803D' }}>
                              ⚡ Compressed
                            </Text>
                          </View>
                        </View>
                      </View>
                      <Pressable
                        style={styles.removeAttachBtn}
                        onPress={() => handleRemoveAttachment(idx)}
                        hitSlop={8}
                      >
                        <Ionicons name="close-circle" size={20} color={COLORS.error} />
                      </Pressable>
                    </View>
                  ))}
                </View>
              )}
            </View>

            {/* Submit Button */}
            <Pressable
              style={({ pressed }) => [
                styles.submitBtn,
                submitting && styles.submitBtnDisabled,
                pressed && { opacity: 0.85 },
              ]}
              onPress={handleSubmit}
              disabled={submitting}
            >
              {submitting ? (
                <View style={styles.submitBtnInner}>
                  <ActivityIndicator size="small" color="#FFFFFF" />
                  <Text style={[styles.submitBtnText, { marginLeft: 8 }]}>
                    Submitting Query...
                  </Text>
                </View>
              ) : (
                <View style={styles.submitBtnInner}>
                  <Ionicons name="paper-plane" size={18} color="#FFFFFF" />
                  <Text style={[styles.submitBtnText, { marginLeft: 8 }]}>
                    Submit HR Query
                  </Text>
                </View>
              )}
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    fontSize: 18,
  },
  headerSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  sectionTitle: {
    ...TYPOGRAPHY.label,
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '700',
  },
  sectionSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    marginBottom: SPACING.md,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryCard: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    padding: 10,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.surface,
  },
  categoryCardSelected: {
    borderWidth: 1.5,
  },
  categoryIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  categoryLabel: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    fontSize: 12,
    fontWeight: '500',
    flex: 1,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    backgroundColor: COLORS.surface,
  },
  priorityDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    marginRight: 6,
  },
  priorityText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '600',
    fontSize: 12,
  },
  subjectInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  descriptionInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 14,
    color: COLORS.textPrimary,
    minHeight: 120,
  },
  charCount: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
    textAlign: 'right',
    marginTop: 6,
  },
  attachBtnRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: SPACING.sm,
  },
  attachActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    backgroundColor: COLORS.primaryLight,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
  },
  attachActionText: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.primary,
    fontWeight: '600',
  },
  attachedList: {
    marginTop: 8,
    gap: 8,
  },
  attachmentChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 8,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  attachmentThumb: {
    width: 36,
    height: 36,
    borderRadius: 6,
    backgroundColor: COLORS.border,
  },
  attachmentName: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '600',
    color: COLORS.textPrimary,
    fontSize: 12,
  },
  attachmentSize: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
  },
  removeAttachBtn: {
    padding: 4,
  },
  submitBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 14,
    borderRadius: BORDER_RADIUS.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.sm,
    ...SHADOWS.md,
  },
  submitBtnDisabled: {
    opacity: 0.6,
  },
  submitBtnInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
