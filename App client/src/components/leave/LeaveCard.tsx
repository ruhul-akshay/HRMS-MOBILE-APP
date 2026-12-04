import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import dayjs from 'dayjs';
import relativeTime from 'dayjs/plugin/relativeTime';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { Leave } from '@/src/types';

dayjs.extend(relativeTime);

interface LeaveCardProps {
  leave: Leave;
  isAdmin?: boolean;
  isOwnLeave?: boolean;
  onApprove?: (id: string) => void;
  onReject?: (id: string) => void;
  onCancel?: (id: string) => void;
}

export default function LeaveCard({
  leave,
  isAdmin,
  isOwnLeave,
  onApprove,
  onReject,
  onCancel,
}: LeaveCardProps) {
  // Extract user info
  const user = leave.user || ({} as any);
  const firstName = user.firstName || (leave as any).userName?.split(' ')[0] || 'Employee';
  const lastName = user.lastName || (leave as any).userName?.split(' ').slice(1).join(' ') || '';
  const fullName = `${firstName} ${lastName}`.trim();
  const departmentName = typeof user.department === 'object' && user.department !== null
    ? user.department.name
    : user.department || (leave as any).department || 'Team Member';
  
  const timeAgo = leave.createdAt ? dayjs(leave.createdAt).fromNow() : (leave as any).timeAgo || 'Recently';

  // Format Dates
  const startDate = dayjs(leave.startDate).format('MMM DD');
  const endDate = dayjs(leave.endDate).format('MMM DD, YYYY');
  const startYear = dayjs(leave.startDate).format('YYYY');
  const endYear = dayjs(leave.endDate).format('YYYY');
  const dateString =
    leave.startDate === leave.endDate
      ? dayjs(leave.startDate).format('MMM DD, YYYY')
      : startYear === endYear
      ? `${startDate} – ${endDate}`
      : `${dayjs(leave.startDate).format('MMM DD, YYYY')} – ${endDate}`;

  // Leave Type & Days Title
  const rawType = leave.type || leave.leaveType || 'Casual Leave';
  const typeLabel =
    rawType.toLowerCase().includes('leave') || rawType.toLowerCase() === 'wfh'
      ? rawType === 'wfh'
        ? 'Work From Home'
        : rawType
      : `${rawType.charAt(0).toUpperCase() + rawType.slice(1)} Leave`;
  
  const daysText = `${leave.totalDays} ${leave.totalDays === 1 ? 'Day' : 'Days'}`;

  // Status mapping
  const isApproved = leave.status === 'approved';
  const isRejected = leave.status === 'rejected' || leave.status === 'declined';
  const isPending =
    leave.status === 'pending' ||
    leave.status === 'pending_manager' ||
    leave.status === 'pending_hr';

  // Overlap conflict / teammates off
  const teammatesOffCount = (leave as any).teammatesConflictCount ?? (leave as any).teammatesOff;

  // Leave balance remaining
  const balanceRemaining = (leave as any).leaveBalanceRemaining ?? (leave as any).balanceDays;

  // Attachment
  const attachment = leave.attachment || (leave as any).attachmentName;

  // Avatar resolution
  const avatarUrl = user.avatar || user.avatarUrl || (leave as any).avatar;

  return (
    <View style={styles.cardContainer}>
      {/* 1. Header: Avatar + Employee Name/Dept + Status Badge */}
      <View style={styles.userHeaderRow}>
        <View style={styles.userLeft}>
          {avatarUrl ? (
            <Image source={{ uri: avatarUrl }} style={styles.avatar} />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Text style={styles.avatarInitials}>
                {firstName.charAt(0)}
                {lastName ? lastName.charAt(0) : ''}
              </Text>
            </View>
          )}

          <View style={styles.userInfo}>
            <Text style={styles.userName} numberOfLines={1}>
              {fullName}
            </Text>
            <Text style={styles.userSubtitle} numberOfLines={1}>
              {departmentName} • {timeAgo}
            </Text>
          </View>
        </View>

        {/* Status Badge */}
        {isPending ? (
          <View style={styles.badgePending}>
            <Text style={styles.badgePendingText}>⏳ Pending</Text>
          </View>
        ) : isApproved ? (
          <View style={styles.badgeApproved}>
            <Text style={styles.badgeApprovedText}>✅ Approved</Text>
          </View>
        ) : isRejected ? (
          <View style={styles.badgeRejected}>
            <Text style={styles.badgeRejectedText}>✕ Declined</Text>
          </View>
        ) : (
          <View style={styles.badgePending}>
            <Text style={styles.badgePendingText}>{leave.status}</Text>
          </View>
        )}
      </View>

      {/* 2. Main Title: "Casual Leave • 2 Days" */}
      <Text style={styles.leaveHeading}>
        {typeLabel} • {daysText}
      </Text>

      {/* 3. Dates with Calendar Icon */}
      <View style={styles.dateRow}>
        <Ionicons name="calendar-outline" size={16} color="#334155" style={styles.dateIcon} />
        <Text style={styles.dateText}>{dateString}</Text>
      </View>

      {/* 4. Leave Balance Pill (if available) */}
      {balanceRemaining !== undefined && (
        <View style={styles.balancePill}>
          <Text style={styles.balancePillText}>
            Leave Balance: {balanceRemaining} days remaining
          </Text>
        </View>
      )}

      {/* 5. Teammates Conflict Alert Banner (if any) */}
      {teammatesOffCount !== undefined && teammatesOffCount > 0 && (
        <View style={styles.conflictBanner}>
          <Ionicons name="warning-outline" size={16} color="#92400E" style={{ marginRight: 6 }} />
          <Text style={styles.conflictBannerText}>
            {teammatesOffCount} {teammatesOffCount === 1 ? 'teammate' : 'teammates'} off on these dates
          </Text>
        </View>
      )}

      {/* 6. Attachment Badge & Previews */}
      {((Array.isArray((leave as any).attachments) && (leave as any).attachments.length > 0) || attachment) && (
        <View style={{ marginVertical: 4, gap: 6 }}>
          {Array.isArray((leave as any).attachments) && (leave as any).attachments.length > 0 ? (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(leave as any).attachments.map((att: any, idx: number) => {
                const isImg = att?.url && (att.url.startsWith('data:image') || att.url.startsWith('file:') || att.url.startsWith('http'));
                return (
                  <View key={idx} style={styles.attachmentPill}>
                    {isImg ? (
                      <Image source={{ uri: att.url }} style={{ width: 20, height: 20, borderRadius: 4, marginRight: 6 }} />
                    ) : (
                      <Ionicons name="document-text-outline" size={15} color="#4338CA" style={{ marginRight: 6 }} />
                    )}
                    <Text style={styles.attachmentText} numberOfLines={1}>
                      {att.name || `Attachment ${idx + 1}`}
                    </Text>
                  </View>
                );
              })}
            </View>
          ) : (
            <View style={styles.attachmentPill}>
              {typeof attachment === 'string' && (attachment.startsWith('data:image') || attachment.startsWith('http')) ? (
                <Image source={{ uri: attachment }} style={{ width: 20, height: 20, borderRadius: 4, marginRight: 6 }} />
              ) : (
                <Ionicons name="document-text-outline" size={15} color="#4338CA" style={{ marginRight: 6 }} />
              )}
              <Text style={styles.attachmentText} numberOfLines={1}>
                {typeof attachment === 'string' && attachment.startsWith('data:image') ? 'Attached Image Proof' : attachment}
              </Text>
            </View>
          )}
        </View>
      )}

      {/* 7. Reason Container */}
      <View style={styles.reasonContainer}>
        <Text style={styles.reasonLabel}>Reason</Text>
        <Text style={styles.reasonValue}>{leave.reason || 'No justification provided.'}</Text>
      </View>

      {/* 8. Manager / HR 2-Tier note if already approved by Manager */}
      {leave.managerApproval?.status === 'approved' && isPending && (
        <View style={styles.managerEndorsedPill}>
          <Ionicons name="checkmark-circle" size={14} color="#0D6548" style={{ marginRight: 4 }} />
          <Text style={styles.managerEndorsedText}>
            Step 1 Approved by Manager • Awaiting HR final authorization
          </Text>
        </View>
      )}

      {/* 9. Action Buttons Row: [✕ Decline] & [✓ Approve] */}
      {isPending && isAdmin && (
        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [styles.declineButton, pressed && styles.btnPressed]}
            onPress={() => onReject && onReject(leave.id || leave._id || '')}
          >
            <Text style={styles.declineButtonText}>✕ Decline</Text>
          </Pressable>

          <Pressable
            style={({ pressed }) => [styles.approveButton, pressed && styles.btnPressed]}
            onPress={() => onApprove && onApprove(leave.id || leave._id || '')}
          >
            <Text style={styles.approveButtonText}>✓ Approve</Text>
          </Pressable>
        </View>
      )}

      {/* Own Leave Cancellation */}
      {isPending && isOwnLeave && (
        <View style={styles.actionsRow}>
          <Pressable
            style={({ pressed }) => [styles.cancelButton, pressed && styles.btnPressed]}
            onPress={() => onCancel && onCancel(leave.id || leave._id || '')}
          >
            <Text style={styles.cancelButtonText}>Withdraw Request</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 18,
    marginBottom: 16,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },
  userHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  userLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 10,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#E2E8F0',
  },
  avatarPlaceholder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#0D6548',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 16,
  },
  userInfo: {
    marginLeft: 12,
    flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
  },
  userSubtitle: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
  },
  badgePending: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  badgePendingText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  badgeApproved: {
    backgroundColor: '#D1FAE5',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  badgeApprovedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  badgeRejected: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 14,
  },
  badgeRejectedText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#991B1B',
  },
  leaveHeading: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
    marginTop: 14,
    letterSpacing: -0.3,
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  dateIcon: {
    marginRight: 6,
  },
  dateText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#334155',
  },
  balancePill: {
    backgroundColor: '#F1F5F9',
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 10,
    marginTop: 8,
  },
  balancePillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#475569',
  },
  conflictBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 10,
  },
  conflictBannerText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#92400E',
    flex: 1,
  },
  attachmentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
    alignSelf: 'flex-start',
  },
  attachmentText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#334155',
  },
  reasonContainer: {
    backgroundColor: '#F1F5F9',
    borderRadius: 14,
    padding: 12,
    marginTop: 12,
  },
  reasonLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginBottom: 3,
  },
  reasonValue: {
    fontSize: 13,
    color: '#1E293B',
    lineHeight: 18,
  },
  managerEndorsedPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginTop: 10,
  },
  managerEndorsedText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#0D6548',
    flex: 1,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 16,
  },
  declineButton: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#0F172A',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0F172A',
  },
  approveButton: {
    flex: 1,
    backgroundColor: '#0D6548',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0D6548',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  approveButtonText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 14,
    paddingVertical: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#64748B',
  },
  btnPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.98 }],
  },
});
