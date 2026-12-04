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
import { HelpdeskTicket, TicketStatus } from '@/src/types';
import { getCategoryMeta } from '@/src/constants/helpdesk';
import TicketStatusBadge from '@/src/features/helpdesk/TicketStatusBadge';
import TicketPriorityBadge from '@/src/features/helpdesk/TicketPriorityBadge';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY, SHADOWS } from '@/src/constants/theme';
import { ErrorBoundary } from '@/src/components/ui/ErrorBoundary';

export default function AdminTicketDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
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

  // Resolution modal
  const [resolveModalVisible, setResolveModalVisible] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [resolving, setResolving] = useState(false);

  // Assign modal
  const [assignModalVisible, setAssignModalVisible] = useState(false);
  const [hrAgents, setHrAgents] = useState<any[]>([]);
  const [loadingAgents, setLoadingAgents] = useState(false);
  const [assigning, setAssigning] = useState(false);

  // Status update
  const [updatingStatus, setUpdatingStatus] = useState(false);

  // Image preview modal
  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const fetchTicketDetails = useCallback(async () => {
    if (!id) return;
    try {
      const res = await helpdeskService.getTicketById(id);
      if (res?.data) {
        setTicket(res.data);
      }
    } catch (err: any) {
      console.warn('[AdminTicketDetail] Fetch error:', err);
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
          name: asset.fileName || `hr_reply_${Date.now()}.jpg`,
          url: dataUri,
          fileType: 'image/jpeg',
        });
      }
    } catch (err) {
      console.warn('[AdminTicketDetail] Pick image error:', err);
    }
  };

  const handleSendReply = async () => {
    if (!replyText.trim() && !replyAttachment) {
      Alert.alert('Empty Message', 'Please enter a message or attach a file.');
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

      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 300);
    } catch (err: any) {
      console.error('[AdminTicketDetail] Send reply error:', err);
      const msg = err?.response?.data?.message || err?.message || 'Failed to send response.';
      Alert.alert('Error', msg);
    } finally {
      setSendingReply(false);
    }
  };

  const handleQuickStatusChange = async (newStatus: TicketStatus) => {
    if (newStatus === 'resolved') {
      setResolveModalVisible(true);
      return;
    }

    try {
      setUpdatingStatus(true);
      const res = await helpdeskService.updateStatus(id!, { status: newStatus });
      if (res?.data) {
        setTicket(res.data);
      }
      Alert.alert('Status Updated', `Ticket status set to ${newStatus.replace(/_/g, ' ')}`);
    } catch (err: any) {
      console.error('[AdminTicketDetail] Status update error:', err);
      Alert.alert('Error', err?.response?.data?.message || 'Could not update status');
    } finally {
      setUpdatingStatus(false);
    }
  };

  const handleConfirmResolution = async () => {
    if (!resolutionNotes.trim()) {
      Alert.alert('Resolution Notes Required', 'Please provide brief resolution details for the employee.');
      return;
    }

    try {
      setResolving(true);
      const res = await helpdeskService.updateStatus(id!, {
        status: 'resolved',
        resolutionNotes: resolutionNotes.trim(),
      });
      if (res?.data) {
        setTicket(res.data);
      }
      setResolveModalVisible(false);
      setResolutionNotes('');
      Alert.alert('Query Resolved ✅', 'The employee has been notified of the resolution.');
    } catch (err: any) {
      console.error('[AdminTicketDetail] Resolve error:', err);
      Alert.alert('Error', err?.response?.data?.message || 'Could not resolve ticket');
    } finally {
      setResolving(false);
    }
  };

  const handleOpenAssignModal = async () => {
    setAssignModalVisible(true);
    setLoadingAgents(true);
    try {
      const res = await helpdeskService.getHRAgents();
      if (res?.data) {
        setHrAgents(res.data);
      }
    } catch (err) {
      console.warn('[AdminTicketDetail] Load HR agents error:', err);
    } finally {
      setLoadingAgents(false);
    }
  };

  const handleSelectAssignee = async (agentId: string) => {
    try {
      setAssigning(true);
      const res = await helpdeskService.assignTicket(id!, agentId);
      if (res?.data) {
        setTicket(res.data);
      }
      setAssignModalVisible(false);
      Alert.alert('Assigned', 'Ticket assigned successfully.');
    } catch (err: any) {
      console.error('[AdminTicketDetail] Assign error:', err);
      Alert.alert('Error', err?.response?.data?.message || 'Could not assign ticket');
    } finally {
      setAssigning(false);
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
        <Text style={styles.notFoundSubtitle}>This ticket may have been deleted or archived.</Text>
        <Pressable style={styles.backButtonLarge} onPress={() => router.back()}>
          <Text style={styles.backButtonLargeText}>Go Back</Text>
        </Pressable>
      </View>
    );
  }

  const categoryMeta = getCategoryMeta(ticket.category);
  const responses = Array.isArray(ticket.responses) ? ticket.responses : [];
  const employeeName =
    ticket.employee && typeof ticket.employee === 'object'
      ? `${ticket.employee.firstName || ''} ${ticket.employee.lastName || ''}`.trim() || 'Employee'
      : 'Employee';
  const employeeDept =
    ticket.employee && typeof ticket.employee === 'object'
      ? ticket.employee.department?.name || ticket.employee.department || ticket.employee.designation
      : 'Workforce';
  const employeeId =
    ticket.employee && typeof ticket.employee === 'object' ? ticket.employee.employeeId : '';
  const employeeAvatar =
    ticket.employee && typeof ticket.employee === 'object' ? ticket.employee.avatar : null;
  const employeeEmail =
    ticket.employee && typeof ticket.employee === 'object' ? ticket.employee.email : '';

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
              Received on {dayjs(ticket.createdAt).format('MMM D, YYYY • h:mm A')}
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
            {/* 1. Employee Profile Card */}
            <View style={styles.employeeCard}>
              <View style={styles.employeeCardRow}>
                {employeeAvatar ? (
                  <Image source={{ uri: employeeAvatar }} style={styles.avatarImg} />
                ) : (
                  <View style={styles.avatarFallback}>
                    <Text style={styles.avatarInitial}>{employeeName.charAt(0)}</Text>
                  </View>
                )}
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.employeeCardName}>{employeeName}</Text>
                  <Text style={styles.employeeCardSub}>
                    {employeeId ? `${employeeId} • ` : ''}
                    {employeeDept}
                  </Text>
                  {employeeEmail ? (
                    <Text style={styles.employeeCardEmail}>{employeeEmail}</Text>
                  ) : null}
                </View>
              </View>
            </View>

            {/* 2. HR Management Controls (Status & Assignee) */}
            <View style={styles.controlsCard}>
              <Text style={styles.controlsSectionLabel}>HR Quick Actions & Status Workflow</Text>

              {/* Status Action Buttons */}
              <View style={styles.statusButtonsGrid}>
                <Pressable
                  style={[
                    styles.statusActionBtn,
                    ticket.status === 'in_progress' && styles.statusActionBtnActive,
                  ]}
                  onPress={() => handleQuickStatusChange('in_progress')}
                  disabled={updatingStatus}
                >
                  <Ionicons name="time-outline" size={15} color="#D97706" />
                  <Text style={[styles.statusActionBtnText, { color: '#D97706' }]}>
                    In Progress
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.statusActionBtn,
                    ticket.status === 'waiting_for_employee' && styles.statusActionBtnActive,
                  ]}
                  onPress={() => handleQuickStatusChange('waiting_for_employee')}
                  disabled={updatingStatus}
                >
                  <Ionicons name="chatbubble-ellipses-outline" size={15} color="#8B5CF6" />
                  <Text style={[styles.statusActionBtnText, { color: '#8B5CF6' }]}>
                    Wait for Staff
                  </Text>
                </Pressable>

                <Pressable
                  style={[
                    styles.statusActionBtn,
                    ticket.status === 'resolved' && styles.statusActionBtnActive,
                    { backgroundColor: '#DCFCE7', borderColor: '#86EFAC' },
                  ]}
                  onPress={() => handleQuickStatusChange('resolved')}
                  disabled={updatingStatus}
                >
                  <Ionicons name="checkmark-circle-outline" size={15} color="#16A34A" />
                  <Text style={[styles.statusActionBtnText, { color: '#16A34A' }]}>
                    Resolve Ticket
                  </Text>
                </Pressable>
              </View>

              {/* Assignee Row */}
              <View style={styles.assigneeControlRow}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.assigneeLabel}>Current Assignee:</Text>
                  <Text style={styles.assigneeValue}>
                    {assignedName || 'Unassigned (No agent allocated)'}
                  </Text>
                </View>
                <Pressable style={styles.assignBtn} onPress={handleOpenAssignModal}>
                  <Ionicons name="person-add-outline" size={14} color={COLORS.primary} />
                  <Text style={styles.assignBtnText}>
                    {assignedName ? 'Reassign' : 'Assign HR'}
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* 3. Resolution Details Banner (if resolved) */}
            {(ticket.status === 'resolved' || ticket.status === 'closed') && (
              <View style={styles.resolvedBanner}>
                <View style={styles.resolvedBannerHeader}>
                  <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
                  <Text style={styles.resolvedBannerTitle}>Ticket Resolved</Text>
                </View>
                {ticket.resolvedAt && (
                  <Text style={styles.resolvedBannerDate}>
                    Resolved on {dayjs(ticket.resolvedAt).format('MMM D, YYYY [at] h:mm A')}
                  </Text>
                )}
                {ticket.resolutionNotes && (
                  <View style={styles.resolvedNotesCard}>
                    <Text style={styles.resolvedNotesLabel}>Recorded Resolution Note:</Text>
                    <Text style={styles.resolvedNotesText}>{ticket.resolutionNotes}</Text>
                  </View>
                )}
              </View>
            )}

            {/* 4. Ticket Details Card */}
            <View style={styles.detailsCard}>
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
                    Attachments from Employee ({ticket.attachments.length}):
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
            </View>

            {/* 5. Conversation Thread */}
            <View style={styles.threadHeaderRow}>
              <Ionicons name="chatbubbles" size={18} color={COLORS.primary} />
              <Text style={styles.threadHeaderTitle}>
                Query Discussion ({responses.length} responses)
              </Text>
            </View>

            {responses.length === 0 ? (
              <View style={styles.noResponsesBox}>
                <Ionicons name="chatbox-ellipses-outline" size={32} color={COLORS.textTertiary} />
                <Text style={styles.noResponsesTitle}>No Replies Yet</Text>
                <Text style={styles.noResponsesSubtitle}>
                  Reply to the employee below to start assisting them.
                </Text>
              </View>
            ) : (
              responses.map((resp, idx) => {
                const isEmployee = resp.senderRole === 'employee';
                const senderName =
                  resp.sender && typeof resp.sender === 'object'
                    ? `${resp.sender.firstName || ''} ${resp.sender.lastName || ''}`.trim()
                    : isEmployee
                    ? employeeName
                    : 'HR Agent';

                return (
                  <View
                    key={resp._id || idx}
                    style={[
                      styles.messageBubbleWrap,
                      !isEmployee ? styles.messageWrapRight : styles.messageWrapLeft,
                    ]}
                  >
                    <View
                      style={[
                        styles.messageCard,
                        !isEmployee ? styles.messageCardHR : styles.messageCardUser,
                      ]}
                    >
                      <View style={styles.messageSenderRow}>
                        <Text style={styles.messageSenderName}>
                          {!isEmployee ? 'You (HR)' : senderName}
                        </Text>
                        {isEmployee && (
                          <View style={styles.employeeBadgePill}>
                            <Text style={styles.employeeBadgeText}>Employee</Text>
                          </View>
                        )}
                        <Text style={styles.messageTimeText}>
                          {dayjs(resp.createdAt).format('h:mm A')}
                        </Text>
                      </View>

                      <Text style={styles.messageBodyText}>{resp.message}</Text>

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

          {/* Bottom HR Reply Bar */}
          <View style={[styles.bottomReplyBar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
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
                placeholder="Reply to employee query..."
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

        {/* Resolution Notes Modal */}
        <Modal
          visible={resolveModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setResolveModalVisible(false)}
        >
          <View style={styles.modalBackdropDark}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <Ionicons name="checkmark-circle" size={22} color="#16A34A" />
                  <Text style={styles.modalTitle}>Resolve Ticket #{ticket.ticketNumber}</Text>
                </View>
                <Pressable onPress={() => setResolveModalVisible(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={COLORS.textTertiary} />
                </Pressable>
              </View>

              <Text style={styles.modalSubtitle}>
                Add the resolution notes for the employee explaining the solution or action taken:
              </Text>

              <TextInput
                style={styles.modalTextArea}
                placeholder="e.g. Salary adjustment has been approved and will reflect in next month's payroll. Leave quota updated."
                placeholderTextColor={COLORS.textTertiary}
                value={resolutionNotes}
                onChangeText={setResolutionNotes}
                multiline
                numberOfLines={4}
                textAlignVertical="top"
              />

              <View style={styles.modalActionsRow}>
                <Pressable
                  style={styles.modalCancelBtn}
                  onPress={() => setResolveModalVisible(false)}
                >
                  <Text style={styles.modalCancelBtnText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.modalConfirmBtn, resolving && { opacity: 0.6 }]}
                  onPress={handleConfirmResolution}
                  disabled={resolving}
                >
                  {resolving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={styles.modalConfirmBtnText}>Mark Resolved</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>

        {/* HR Agent Assignment Modal */}
        <Modal
          visible={assignModalVisible}
          transparent
          animationType="slide"
          onRequestClose={() => setAssignModalVisible(false)}
        >
          <View style={styles.modalBackdropDark}>
            <View style={styles.modalCard}>
              <View style={styles.modalHeaderRow}>
                <Text style={styles.modalTitle}>Assign HR Specialist</Text>
                <Pressable onPress={() => setAssignModalVisible(false)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={COLORS.textTertiary} />
                </Pressable>
              </View>
              <Text style={styles.modalSubtitle}>
                Select an HR or Admin team member to handle this query:
              </Text>

              {loadingAgents ? (
                <View style={{ paddingVertical: 30, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={COLORS.primary} />
                  <Text style={styles.modalSubtitle}>Loading agents...</Text>
                </View>
              ) : hrAgents.length === 0 ? (
                <Text style={{ textAlign: 'center', paddingVertical: 20, color: COLORS.textTertiary }}>
                  No HR agents found in this organization.
                </Text>
              ) : (
                <ScrollView style={{ maxHeight: 260 }} showsVerticalScrollIndicator={false}>
                  {hrAgents.map((agent) => {
                    const aName = `${agent.firstName || ''} ${agent.lastName || ''}`.trim();
                    const isCurrent = ticket.assignedTo?._id === agent._id;
                    return (
                      <Pressable
                        key={agent._id}
                        style={[styles.agentRow, isCurrent && styles.agentRowCurrent]}
                        onPress={() => handleSelectAssignee(agent._id)}
                        disabled={assigning}
                      >
                        <View style={styles.agentAvatar}>
                          <Text style={styles.agentAvatarText}>{aName.charAt(0)}</Text>
                        </View>
                        <View style={{ flex: 1, marginLeft: 10 }}>
                          <Text style={styles.agentName}>{aName}</Text>
                          <Text style={styles.agentEmail}>{agent.email}</Text>
                        </View>
                        {isCurrent ? (
                          <Ionicons name="checkmark" size={18} color={COLORS.primary} />
                        ) : (
                          <Ionicons name="chevron-forward" size={18} color={COLORS.textTertiary} />
                        )}
                      </Pressable>
                    );
                  })}
                </ScrollView>
              )}
            </View>
          </View>
        </Modal>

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
  employeeCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  employeeCardRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarImg: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarFallback: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    ...TYPOGRAPHY.label,
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '700',
  },
  employeeCardName: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  employeeCardSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  employeeCardEmail: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
    marginTop: 1,
  },
  controlsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.sm,
  },
  controlsSectionLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  statusButtonsGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  statusActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  statusActionBtnActive: {
    borderWidth: 1.5,
    backgroundColor: COLORS.surface,
  },
  statusActionBtnText: {
    ...TYPOGRAPHY.caption,
    fontWeight: '700',
    fontSize: 11,
  },
  assigneeControlRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  assigneeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
  },
  assigneeValue: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    fontWeight: '600',
    marginTop: 1,
  },
  assignBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.md,
    backgroundColor: COLORS.primaryLight,
  },
  assignBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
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
  detailsCard: {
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
  messageCardHR: {
    backgroundColor: '#EEF2FF',
    borderBottomRightRadius: 4,
    borderWidth: 1,
    borderColor: '#C7D2FE',
  },
  messageCardUser: {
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
  employeeBadgePill: {
    backgroundColor: '#DBEAFE',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BORDER_RADIUS.full,
  },
  employeeBadgeText: {
    ...TYPOGRAPHY.caption,
    fontSize: 9.5,
    fontWeight: '700',
    color: '#1D4ED8',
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
  modalBackdropDark: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.xl,
    padding: SPACING.lg,
    ...SHADOWS.lg,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  modalTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    fontSize: 16,
  },
  modalSubtitle: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginBottom: 12,
    lineHeight: 16,
  },
  modalTextArea: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 10,
    fontSize: 13,
    color: COLORS.textPrimary,
    minHeight: 90,
    marginBottom: 16,
  },
  modalActionsRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  modalCancelBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  modalCancelBtnText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  modalConfirmBtn: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: BORDER_RADIUS.md,
  },
  modalConfirmBtnText: {
    ...TYPOGRAPHY.caption,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  agentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  agentRowCurrent: {
    backgroundColor: COLORS.primaryLight + '40',
  },
  agentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  agentAvatarText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    fontWeight: '700',
  },
  agentName: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textPrimary,
    fontWeight: '600',
  },
  agentEmail: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    fontSize: 11,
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
