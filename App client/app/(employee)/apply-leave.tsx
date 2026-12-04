import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, ScrollView, Text, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import ScreenWrapper from '@/src/components/ui/ScreenWrapper';
import Header from '@/src/components/ui/Header';
import FeatureDisabledNotice from '@/src/components/ui/FeatureDisabledNotice';
import LeaveApplyForm, { LeaveTypeOption } from '@/src/features/leave/LeaveApplyForm';
import { useFeatureContext } from '@/src/contexts/FeatureContext';
import { leaveService } from '@/src/services/leave.service';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { Ionicons } from '@expo/vector-icons';

export default function ApplyLeaveScreen() {
  const router = useRouter();
  const { category } = useLocalSearchParams<{ category?: string }>();
  const { isEnabled } = useFeatureContext();

  const [availableTypes, setAvailableTypes] = useState<LeaveTypeOption[]>([]);
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Fetch dynamic leave types and live user balance from backend
  const fetchDynamicData = useCallback(async () => {
    try {
      setLoadingConfig(true);
      const [typesRes, balanceRes] = await Promise.allSettled([
        leaveService.getLeaveTypes(),
        leaveService.getMyBalance(),
      ]);

      const backendTypes = typesRes.status === 'fulfilled' && typesRes.value?.data ? typesRes.value.data : [];
      const balanceData = balanceRes.status === 'fulfilled' && balanceRes.value?.data ? balanceRes.value.data : null;

      // Map balances directly from backend dynamic balances array if present
      if (balanceData?.balances && Array.isArray(balanceData.balances) && balanceData.balances.length > 0) {
        const mapped: LeaveTypeOption[] = balanceData.balances.map((b: any) => {
          const code = (b.key || b.code || b.name || '').toLowerCase();
          const isSick = code.includes('sick') || code.includes('medical');
          const isEarned = code.includes('earned') || code.includes('annual');
          const isWfh = code.includes('wfh') || code.includes('home');
          const isUnpaid = code.includes('unpaid') || code.includes('lop') || b.isPaid === false;

          let icon = 'calendar-outline';
          let bgColor = '#EEF2FF';
          if (isSick) {
            icon = 'medkit-outline';
            bgColor = '#ECFDF5';
          } else if (isEarned) {
            icon = 'airplane-outline';
            bgColor = '#FEF3C7';
          } else if (isWfh) {
            icon = 'home-outline';
            bgColor = '#F5F3FF';
          } else if (isUnpaid) {
            icon = 'alert-circle-outline';
            bgColor = '#F1F5F9';
          }

          return {
            key: code,
            label: b.name || b.type || 'Leave',
            remaining: Number(b.remaining) ?? 0,
            icon,
            color: b.color || '#4F46E5',
            bgColor,
            description: b.description || `${b.isPaid ? 'Paid' : 'Unpaid'} leave quota`,
            isPaid: b.isPaid !== false,
          };
        });
        setAvailableTypes(mapped);
      } else if (Array.isArray(backendTypes) && backendTypes.length > 0) {
        const mapped: LeaveTypeOption[] = backendTypes.map((t: any) => {
          const code = (t.code || t.name).toLowerCase();
          const isSick = code.includes('sick') || code.includes('medical');
          const isEarned = code.includes('earned') || code.includes('annual');
          const isWfh = code.includes('wfh') || code.includes('home');
          const isUnpaid = code.includes('unpaid') || code.includes('lop') || t.isPaid === false;

          let icon = 'calendar-outline';
          let bgColor = '#EEF2FF';
          if (isSick) {
            icon = 'medkit-outline';
            bgColor = '#ECFDF5';
          } else if (isEarned) {
            icon = 'airplane-outline';
            bgColor = '#FEF3C7';
          } else if (isWfh) {
            icon = 'home-outline';
            bgColor = '#F5F3FF';
          } else if (isUnpaid) {
            icon = 'alert-circle-outline';
            bgColor = '#F1F5F9';
          }

          return {
            key: code,
            label: t.name,
            remaining: Number(t.annualQuota) || 0,
            icon: t.icon || icon,
            color: t.color || '#4F46E5',
            bgColor,
            description: t.description || `${t.isPaid ? 'Paid' : 'Unpaid'} leave category`,
            isPaid: t.isPaid !== false,
          };
        });
        setAvailableTypes(mapped);
      } else {
        setAvailableTypes([]);
      }
    } catch (err) {
      console.warn('Could not fetch dynamic leave types:', err);
    } finally {
      setLoadingConfig(false);
    }
  }, []);

  useEffect(() => {
    fetchDynamicData();
  }, [fetchDynamicData]);

  if (!isEnabled('leave.apply')) {
    return <FeatureDisabledNotice title="Apply Leave" featureName="Leave Application" />;
  }

  const handleSubmit = async (data: any) => {
    try {
      setSubmitting(true);
      await leaveService.apply(data);

      Alert.alert(
        'Leave Application Submitted 🎉',
        'Your request has entered the 2-tier approval workflow (Step 1: Reporting Manager review).',
        [
          {
            text: 'View Leave Status',
            onPress: () => router.replace('/(employee)/leaves' as any),
          },
        ]
      );
    } catch (err: any) {
      const msg = err?.response?.data?.message || err?.message || 'Could not submit leave request.';
      Alert.alert('Application Failed', msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenWrapper withKeyboard padded={false} backgroundColor="#F8FAFC">
      <Header title="Apply Leave" showBack />

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Dynamic Quota Badges Strip */}
        <View style={styles.heroStrip}>
          <View style={styles.heroHeader}>
            <View style={styles.heroHeaderLeft}>
              <Ionicons name="sparkles" size={15} color="#4338CA" />
              <Text style={styles.heroTitle}>Your Current Available Quotas</Text>
            </View>
            <Text style={styles.heroSub}>{new Date().getFullYear()} Annual Cycle</Text>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quotaChipsRow}>
            {availableTypes.map((t) => (
              <View key={t.key} style={[styles.quotaChip, { borderColor: t.color || '#C7D2FE' }]}>
                <View style={[styles.quotaDot, { backgroundColor: t.color || '#4338CA' }]} />
                <Text style={styles.quotaChipName} numberOfLines={1}>
                  {t.label.split('(')[0].trim()}
                </Text>
                <View style={[styles.quotaBadge, { backgroundColor: t.bgColor || '#EEF2FF' }]}>
                  <Text style={[styles.quotaBadgeText, { color: t.color || '#4338CA' }]}>
                    {t.remaining}d
                  </Text>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>

        {loadingConfig ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading leave categories & live quotas...</Text>
          </View>
        ) : (
          <View style={styles.formCard}>
            <LeaveApplyForm
              availableTypes={availableTypes}
              onSubmit={handleSubmit}
              loading={submitting}
              initialType={category}
            />
          </View>
        )}
      </ScrollView>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  scroll: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  heroStrip: {
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  heroHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  heroHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroTitle: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#1E1B4B',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroSub: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '500',
  },
  quotaChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 16,
  },
  quotaChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderRadius: BORDER_RADIUS.full,
    paddingVertical: 5,
    paddingHorizontal: 10,
    gap: 6,
  },
  quotaDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  quotaChipName: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#0F172A',
  },
  quotaBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: BORDER_RADIUS.full,
  },
  quotaBadgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  formCard: {
    margin: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
});
