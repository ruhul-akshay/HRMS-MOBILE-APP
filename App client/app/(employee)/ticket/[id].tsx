import React, { useState, useEffect, useCallback, useRef } from 'react';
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
  RefreshControl,
  Modal,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import dayjs from 'dayjs';
import * as ImagePicker from 'expo-image-picker';
import { helpdeskService } from '@/src/services/helpdesk.service';
import { HelpdeskTicket, TicketResponse } from '@/src/types';
import { getCategoryMeta } from '@/src/constants/helpdesk';
import TicketStatusBadge from '@/src/features/helpdesk/TicketStatusBadge';
import TicketPriorityBadge from '@/src/features/helpdesk/TicketPriorityBadge';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';
import { useAuth } from '@/src/contexts/AuthContext';

export default function EmployeeTicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const scrollViewRef = useRef<any>(null);

  const [ticket, setTicket] = useState<HelpdeskTicket | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Reply state
  const [replyText, setReplyText] = useState('');
  const [replyAttachment, setReplyAttachment] = useState<{
    name: string;
    url: string;
    fileType: string;
  } | null>(null);
  const [sendingReply, setSendingReply] = useState(false);

  // Full-image preview modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const fetchTicketDetails = useCallback(async () => {
    if (!id) return;
    try {
      const res = await helpdeskService.getTicketById(id);
      if (res?.data) {
        setTicket(res.data);
      }
    } catch (err: any) {
      console.warn('[TicketDetail] Fetch error:', err);
      Alert.alert('Error', 'Could not load query details.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [id]);

  useEffect(() => {
    fetchTicketDetails();
  }, [fetchTicketDetails]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchTicketDetails();
  };

  const handlePickAttachment = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Denied', 'Gallery access is needed to attach an image.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        quality: 0.7,
        base64: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        const dataUri = asset.base64
          ? `data:image/jpeg;base64,${asset.base64}`
          : asset.uri;

        setReplyAttachment({
          name: asset.fileName || `reply_${Date.now()}.jpg`,
          url: dataUri,
          fileType: 'image/jpeg',
        });
      }
    } catch (err) {
      console.warn('[TicketDetail] Pick image error:', err);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() && !replyAttachment) {
      Alert.alert('Empty Message', 'Please enter a response message or attach an image.');
      return;
    }

    try {
      setSendingReply(true);
      const payload: any = {
        message: replyText.trim(),
      };
      if (replyAttachment) {
        payload.attachments = [replyAttachment];
      }

      const res = await helpdeskService.addResponse(id!, payload);
      if (res?.data) {
        setTicket(res.data);
      }
      setReplyText('');
      setReplyAttachment(null);

      // Scroll to bottom
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);
    } catch (err: any) {
      console.error('[TicketDetail] Send reply error:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to send response.';
      Alert.alert('Error', msg);
    } finally {
      setSendingReply(false);
    }
  };

  if (loading && !ticket) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.loadingText}>Loading query details...</Text>
      </View>
    );
  }

  if (!ticket) {
    return (
      <View style={[styles.loadingContainer, { paddingTop: insets.top }]}>
        <Ionicons name="alert-circle-outline" size={48} color={COLORS.error} />
        <Text style={styles.notFoundTitle}>Query Not Found</Text>
        <Text style={styles.notFoundSubtitle}>This ticket may have been removed or does not exist.</Text>
        <Pressable style={styles.backButtonLarge} onPress={() => router.back()}>
          <Text style={styles.backButtonLargeText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const categoryMeta = getCategoryMeta(ticket.category);
  const responses = Array.isArray(ticket.responses) ? ticket.responses : [];
  const assignedName =
    ticket.assignedTo && typeof ticket.assignedTo === 'object'
      ? `${ticket.assignedTo.firstName || ''} ${ticket.assignedTo.lastName || ''}`.trim()
      : null;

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
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={styles.headerTitle}>#{ticket.ticketNumber}</Text>
              <TicketStatusBadge status={ticket.status} />
            </View>
            <Text style={styles.headerSubtitle}>
              Raised on {dayjs(ticket.createdAt).format('MMM D, YYYY • h:mm A')}
            </Text>
          </View>
        </View>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView
            ref={scrollViewRef}
            style={styles.scroll}
            contentContainerStyle={[
              styles.scrollContent,
              { paddingBottom: insets.bottom + 90 },
            ]}
            showsVerticalScrollIndicator={false}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            {/* 1. Resolution Banner (if resolved or closed) */}
            {(ticket.status === 'resolved' || ticket.status === 'closed') && (
              <View style={styles.resolvedBanner}>
                <View style={styles.resolvedBannerHeader}>
                  <Ionicons name="checkmark-circle" size={22} color="#16A34A" />
                  <Text style={styles.resolvedBannerTitle}>
                    {ticket.status === 'resolved' ? 'Query Resolved' : 'Ticket Closed'}
                  </Text>
                </View>
                {ticket.resolvedAt && (
                  <Text style={styles.resolvedBannerDate}>
                    Resolved on {dayjs(ticket.resolvedAt).format('MMM D, YYYY [at] h:mm A')}
                  </Text>
                )}
                {ticket.resolutionNotes && (
                  <View style={styles.resolvedNotesCard}>
                    <Text style={styles.resolvedNotesLabel}>HR Resolution Note:</Text>
                    <Text style={styles.resolvedNotesText}>{ticket.resolutionNotes}</Text>
                  </View>
                )}
              </View>
            )}

            {/* 2. Original Ticket Summary Card */}
            <View style={styles.summaryCard}>
              <View style={styles.summaryTopRow}>
                <View style={[styles.categoryPill, { backgroundColor: categoryMeta.bg }]}>
                  <Ionicons
                    name={categoryMeta.icon as any}
                    size={14}
                    color={categoryMeta.color}
                  />
                  <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
                    {categoryMeta.label}
                  </Text>
                </View>
                <TicketPriorityBadge priority={ticket.priority} />
              </View>

              <Text style={styles.subjectText}>{ticket.subject}</Text>
              <Text style={styles.descriptionText}>{ticket.description}</Text>

              {/* Initial Attachments */}
              {Array.isArray(ticket.attachments) && ticket.attachments.length > 0 && (
                <View style={styles.attachmentsSection}>
                  <Text style={styles.attachmentsHeaderLabel}>
                    Attachments ({ticket.attachments.length}):
                  </Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 6 }}>
                    {ticket.attachments.map((att, idx) => (
                      <Pressable
                        key={idx}
                        style={styles.attachmentThumbCard}
                        onPress={() => setPreviewImage(att.url)}
                      >
                        <Image source={{ uri: att.url }} style={styles.attachmentThumbImg} />
                        <Text style={styles.attachmentThumbName} numberOfLines={1}>
                          {att.name}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}

              {/* Assigned Agent strip */}
              <View style={styles.assignedStrip}>
                <Ionicons
                  name={assignedName ? 'person-circle-outline' : 'hourglass-outline'}
                  size={16}
                  color={assignedName ? COLORS.primary : COLORS.textTertiary}
                />
                <Text style={styles.assignedStripText}>
                  {assignedName
                    ? `Assigned HR Agent: ${assignedName}`
                    : 'Awaiting HR representative assignment'}
                </Text>
              </View>
            </View>

            {/* 3. Conversation Thread Header */}
            <View style={styles.threadHeaderRow}>
              <Ionicons name="chatbubbles" size={18} color={COLORS.primary} />
              <Text style={styles.threadHeaderTitle}>
                Discussion & Updates ({responses.length})
              </Text>
            </View>

            {responses.length === 0 ? (
              <View style={styles.noResponsesBox}>
                <Ionicons name="time-outline" size={32} color={COLORS.textTertiary} />
                <Text style={styles.noResponsesTitle}>Awaiting Response</Text>
                <Text style={styles.noResponsesSubtitle}>
                  The HR team has received your request. Responses will appear here.
                </Text>
              </View>
            ) : (
              responses.map((resp, idx) => {
                const isEmployee = resp.senderRole === 'employee';
                const senderName =
                  resp.sender && typeof resp.sender === 'object'
                    ? `${resp.sender.firstName || ''} ${resp.sender.lastName || ''}`.trim()
                    : isEmployee
                    ? 'You'
                    : 'HR Support';

                return (
                  <View
                    key={resp._id || idx}
                    style={[
                      styles.messageBubbleWrap,
                      isEmployee ? styles.messageWrapRight : styles.messageWrapLeft,
                    ]}
                  >
                    <View
                      style={[
                        styles.messageCard,
                        isEmployee ? styles.messageCardUser : styles.messageCardHR,
                      ]}
                    >
                      {/* Sender Info Header */}
                      <View style={styles.messageSenderRow}>
                        <Text
                          style={[
                            styles.messageSenderName,
                            isEmployee && { color: COLORS.primaryDark },
                          ]}
                        >
                          {isEmployee ? 'You' : senderName}
                        </Text>
                        {!isEmployee && (
                          <View style={styles.hrBadgePill}>
                            <Text style={styles.hrBadgeText}>HR Support</Text>
                          </View>
                        )}
                        <Text style={styles.messageTimeText}>
                          {dayjs(resp.createdAt).format('h:mm A')}
                        </Text>
                      </View>

                      {/* Message Body */}
                      <Text
                        style={[
                          styles.messageBodyText,
                          isEmployee && { color: COLORS.textPrimary },
                        ]}
                      >
                        {resp.message}
                      </Text>

                      {/* Message Attachments */}
                      {Array.isArray(resp.attachments) && resp.attachments.length > 0 && (
                        <View style={styles.msgAttachmentsRow}>
                          {resp.attachments.map((att, aIdx) => (
                            <Pressable
                              key={aIdx}
                              onPress={() => setPreviewImage(att.url)}
                              style={styles.msgAttachThumbWrap}
                            >
                              <Image
                                source={{ uri: att.url }}
                                style={styles.msgAttachThumbImg}
                              />
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Bottom Fixed Reply Input Bar */}
          <View style={[styles.bottomReplyBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            {/* Attachment preview if staged */}
            {replyAttachment && (
              <View style={styles.stagedAttachStrip}>
                <Image source={{ uri: replyAttachment.url }} style={styles.stagedAttachImg} />
                <Text style={styles.stagedAttachName} numberOfLines={1}>
                  {replyAttachment.name}
                </Text>
                <Pressable onPress={() => setReplyAttachment(null)} hitSlop={6}>
                  <Ionicons name="close-circle" size={18} color={COLORS.error} />
                </Pressable>
              </View>
            )}

            <View style={styles.replyInputRow}>
              <Pressable
                style={styles.replyAttachBtn}
                onPress={handlePickAttachment}
                hitSlop={8}
              >
                <Ionicons name="attach" size={22} color={COLORS.primary} />
              </Pressable>

              <TextInput
                style={styles.replyTextInput}
                placeholder={
                  ticket.status === 'resolved'
                    ? 'Write a reply to clarify or follow up...'
                    : 'Type your message to HR...'
                }
                placeholderTextColor={COLORS.textTertiary}
                value={replyText}
                onChangeText={setReplyText}
                multiline
                maxLength={1000}
              />

              <Pressable
                style={({ pressed }) => [
                  styles.sendBtn,
                  (!replyText.trim() && !replyAttachment) && styles.sendBtnDisabled,
                  pressed && { opacity: 0.7 },
                ]}
                onPress={handleSendReply}
                disabled={sendingReply || (!replyText.trim() && !replyAttachment)}
              >
                {sendingReply ? (
                  <ActivityIndicator size="small" color="#FFFFFF" />
                ) : (
                  <Ionicons name="arrow-up" size={18} color="#FFFFFF" />
                )}
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>

        {/* Full Image Preview Modal */}
        <Modal
          visible={!!previewImage}
          transparent
          animationType="fade"
          onRequestClose={() => setPreviewImage(null)}
        >
          <View style={styles.modalBackdrop}>
            <Pressable
              style={styles.modalCloseBtn}
              onPress={() => setPreviewImage(null)}
              hitSlop={12}
            >
              <Ionicons name="close" size={28} color="#FFFFFF" />
            </Pressable>
            {previewImage && (
              <Image
                source={{ uri: previewImage }}
                style={styles.modalFullImage}
                resizeMode="contain"
              />
            )}
          </View>
        </Modal>
      </View>
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 12,
  },
  notFoundTitle: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
    marginTop: 12,
  },
  notFoundSubtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textTertiary,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  backButtonLarge: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: BORDER_RADIUS.md,
  },
  backButtonLargeText: {
    ...TYPOGRAPHY.label,
    color: '#FFFFFF',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  headerBtn: {
    padding: 4,
  },
  headerTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontSize: 17,
  },
  headerSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 11,
    marginTop: 2,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.md,
    gap: SPACING.md,
  },
  resolvedBanner: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    ...SHADOWS.sm,
  },
  resolvedBannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  resolvedBannerTitle: {
    ...TYPOGRAPHY.label,
    color: '#15803D',
    fontSize: 15,
    fontWeight: '700',
  },
  resolvedBannerDate: {
    ...TYPOGRAPHY.caption,
    color: '#166534',
    marginTop: 4,
  },
  resolvedNotesCard: {
    backgroundColor: '#DCFCE7',
    borderRadius: BORDER_RADIUS.md,
    padding: 10,
    marginTop: 10,
  },
  resolvedNotesLabel: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: '#14532D',
  },
  resolvedNotesText: {
    ...TYPOGRAPHY.bodySmall,
    color: '#166534',
    marginTop: 2,
    lineHeight: 18,
  },
  summaryCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  summaryTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
    gap: 4,
  },
  categoryText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  subjectText: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontSize: 16,
    lineHeight: 22,
    marginBottom: 6,
  },
  descriptionText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    lineHeight: 20,
  },
  attachmentsSection: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  attachmentsHeaderLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  attachmentThumbCard: {
    width: 80,
    marginRight: 10,
    alignItems: 'center',
  },
  attachmentThumbImg: {
    width: 72,
    height: 72,
    borderRadius: 8,
    backgroundColor: COLORS.border,
  },
  attachmentThumbName: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 10,
    marginTop: 4,
  },
  assignedStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  assignedStripText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontSize: 11,
    fontWeight: '500',
  },
  threadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  threadHeaderTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  noResponsesBox: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  noResponsesTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    marginTop: 10,
  },
  noResponsesSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    textAlign: 'center',
    marginTop: 4,
  },
  messageBubbleWrap: {
    marginBottom: 10,
    width: '100%',
  },
  messageWrapRight: {
    alignItems: 'flex-end',
  },
  messageWrapLeft: {
    alignItems: 'flex-start',
  },
  messageCard: {
    maxWidth: '85%',
    borderRadius: BORDER_RADIUS.lg,
    padding: 12,
    ...SHADOWS.sm,
  },
  messageCardUser: {
    backgroundColor: '#EEF2FF',
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  messageCardHR: {
    backgroundColor: COLORS.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  messageSenderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  messageSenderName: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    color: COLORS.textPrimary,
    fontSize: 11.5,
  },
  hrBadgePill: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BORDER_RADIUS.full,
  },
  hrBadgeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 9.5,
    fontWeight: '700',
    color: '#059669',
  },
  messageTimeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textTertiary,
    marginLeft: 'auto',
  },
  messageBodyText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    lineHeight: 19,
  },
  msgAttachmentsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 8,
  },
  msgAttachThumbWrap: {
    borderRadius: 6,
    overflow: 'hidden',
  },
  msgAttachThumbImg: {
    width: 60,
    height: 60,
    backgroundColor: COLORS.border,
  },
  bottomReplyBar: {
    backgroundColor: COLORS.surface,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingHorizontal: 12,
    paddingTop: 8,
  },
  stagedAttachStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    padding: 6,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: 8,
    gap: 8,
  },
  stagedAttachImg: {
    width: 28,
    height: 28,
    borderRadius: 4,
    backgroundColor: COLORS.border,
  },
  stagedAttachName: {
    ...TYPOGRAPHY.caption,
    flex: 1,
    color: COLORS.textPrimary,
  },
  replyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  replyAttachBtn: {
    padding: 6,
  },
  replyTextInput: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    paddingVertical: 8,
    maxHeight: 90,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  sendBtn: {
    backgroundColor: COLORS.primary,
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendBtnDisabled: {
    opacity: 0.4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCloseBtn: {
    position: 'absolute',
    top: 50,
    right: 20,
    zIndex: 10,
    padding: 8,
  },
  modalFullImage: {
    width: '90%',
    height: '75%',
  },
});
