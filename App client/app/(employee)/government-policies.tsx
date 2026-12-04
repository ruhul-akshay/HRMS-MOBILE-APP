import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Alert,
  ActivityIndicator,
  RefreshControl,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import GradientHeader from '@/src/components/ui/GradientHeader';
import { governmentPolicyService } from '@/src/services/governmentPolicy.service';
import { GovernmentPolicy } from '@/src/types';

export default function EmployeeGovernmentPoliciesScreen() {
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [policies, setPolicies] = useState<GovernmentPolicy[]>([]);
  const [acknowledgingId, setAcknowledgingId] = useState<string | null>(null);

  const fetchPolicies = useCallback(async () => {
    try {
      setLoading(true);
      const res = await governmentPolicyService.getPolicies();
      if (res?.data) {
        setPolicies(res.data);
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to load government compliance policies');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPolicies();
  }, [fetchPolicies]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchPolicies();
    setRefreshing(false);
  };

  const handleAcknowledge = async (policy: GovernmentPolicy) => {
    try {
      setAcknowledgingId(policy._id);
      await governmentPolicyService.acknowledgePolicy(policy._id);
      setPolicies((prev) =>
        prev.map((p) =>
          p._id === policy._id
            ? { ...p, companyControl: { ...p.companyControl, hasAcknowledged: true } }
            : p
        )
      );
      Alert.alert(
        'Policy Acknowledged',
        `You have formally acknowledged compliance with ${policy.actName}. Record saved with timestamp.`
      );
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to acknowledge policy');
    } finally {
      setAcknowledgingId(null);
    }
  };

  return (
    <View style={styles.container}>
      <GradientHeader
        title="Government Policies & Rights"
        subtitle="Live Statutory Protections, Acts & Labour Standards"
        showBack
      />

      <ScrollView
        style={styles.content}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Government Statutory Protection Banner */}
        <View style={styles.bannerCard}>
          <View style={styles.bannerRow}>
            <View style={styles.govBadge}>
              <Ionicons name="shield-checkmark" size={24} color="#16A34A" />
            </View>
            <View style={{ flex: 1, marginLeft: SPACING.md }}>
              <Text style={styles.bannerTitle}>Your Statutory Labour Rights</Text>
              <Text style={styles.bannerSub}>
                All statutory policies below are live Government of India regulations actively enforced by company administration.
              </Text>
            </View>
          </View>
          <View style={styles.authorityPill}>
            <Text style={styles.authorityText}>
              🏛️ Central Labour Code & Ministry of Labour & Employment
            </Text>
          </View>
        </View>

        <Text style={styles.sectionHeader}>Enforced Government Acts ({policies.length})</Text>

        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Fetching Live Statutory Policies...</Text>
          </View>
        ) : (
          policies.map((policy) => {
            const hasAcked = policy.companyControl?.hasAcknowledged;
            const ackReq = policy.companyControl?.acknowledgementRequired;

            return (
              <View key={policy._id} style={styles.policyCard}>
                {/* Header */}
                <View style={styles.cardHeader}>
                  <View style={styles.codeTag}>
                    <Text style={styles.codeText}>{policy.policyCode}</Text>
                  </View>
                  <View style={styles.enforcedTag}>
                    <Ionicons name="checkmark-circle" size={12} color="#15803D" />
                    <Text style={styles.enforcedText}>Company Enforced</Text>
                  </View>
                </View>

                {/* Title */}
                <Text style={styles.policyTitle}>{policy.title}</Text>
                <Text style={styles.actName}>{policy.actName}</Text>

                {/* Summary */}
                <Text style={styles.summary}>{policy.summary}</Text>

                {/* Statutory Guidelines Points */}
                {policy.fullGuidelines && policy.fullGuidelines.length > 0 && (
                  <View style={styles.guidelinesBox}>
                    <Text style={styles.guidelinesHeader}>Key Statutory Entitlements:</Text>
                    {policy.fullGuidelines.map((item, idx) => (
                      <View key={idx} style={styles.guideItem}>
                        <Text style={styles.guideBullet}>•</Text>
                        <Text style={styles.guideText}>{item}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Actions: Acknowledge & Official Portal Link */}
                <View style={styles.cardFooter}>
                  {ackReq && (
                    <Pressable
                      style={[
                        styles.ackBtn,
                        hasAcked && styles.ackBtnDone,
                      ]}
                      onPress={() => !hasAcked && handleAcknowledge(policy)}
                      disabled={hasAcked || acknowledgingId === policy._id}
                    >
                      {acknowledgingId === policy._id ? (
                        <ActivityIndicator size="small" color="#FFFFFF" />
                      ) : (
                        <>
                          <Ionicons
                            name={hasAcked ? 'checkmark-circle' : 'create-outline'}
                            size={16}
                            color={hasAcked ? '#15803D' : '#FFFFFF'}
                          />
                          <Text style={[styles.ackBtnText, hasAcked && styles.ackBtnTextDone]}>
                            {hasAcked ? 'Acknowledged & Signed' : 'Acknowledge Statutory Policy'}
                          </Text>
                        </>
                      )}
                    </Pressable>
                  )}

                  {policy.sourceUrl && (
                    <Pressable
                      style={styles.verifyLink}
                      onPress={() => Linking.openURL(policy.sourceUrl)}
                    >
                      <Ionicons name="open-outline" size={14} color={COLORS.primary} />
                      <Text style={styles.verifyLinkText}>Verify on Ministry Portal</Text>
                    </Pressable>
                  )}
                </View>
              </View>
            );
          })
        )}

        <View style={{ height: 40 }} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    flex: 1,
    padding: SPACING.lg,
  },
  bannerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    marginBottom: SPACING.lg,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  bannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  govBadge: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  bannerSub: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 18,
  },
  authorityPill: {
    marginTop: SPACING.md,
    backgroundColor: '#F0FDF4',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.sm,
    borderWidth: 1,
    borderColor: '#DCFCE7',
  },
  authorityText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#15803D',
  },
  sectionHeader: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginBottom: SPACING.md,
  },
  loadingBox: {
    padding: SPACING.xxl,
    alignItems: 'center',
  },
  loadingText: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.textSecondary,
    marginTop: SPACING.sm,
  },
  policyCard: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    elevation: 1,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.xs,
  },
  codeTag: {
    backgroundColor: COLORS.background,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  codeText: {
    fontSize: 10,
    fontFamily: 'monospace',
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  enforcedTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
  },
  enforcedText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#15803D',
  },
  policyTitle: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
    marginTop: 4,
  },
  actName: {
    ...TYPOGRAPHY.bodySmall,
    color: COLORS.primary,
    fontWeight: '600',
    marginTop: 2,
  },
  summary: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginTop: 6,
    lineHeight: 20,
  },
  guidelinesBox: {
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary,
  },
  guidelinesHeader: {
    ...TYPOGRAPHY.labelSmall,
    color: COLORS.textPrimary,
    fontWeight: '700',
    marginBottom: 6,
  },
  guideItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  guideBullet: {
    fontSize: 14,
    color: COLORS.primary,
    marginRight: 6,
    lineHeight: 18,
  },
  guideText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    flex: 1,
    lineHeight: 16,
  },
  cardFooter: {
    marginTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  ackBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.xs + 2,
    borderRadius: BORDER_RADIUS.md,
  },
  ackBtnDone: {
    backgroundColor: '#DCFCE7',
  },
  ackBtnText: {
    ...TYPOGRAPHY.labelSmall,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  ackBtnTextDone: {
    color: '#15803D',
  },
  verifyLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  verifyLinkText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },
});
