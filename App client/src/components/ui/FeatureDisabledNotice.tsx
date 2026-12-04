import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS } from '@/src/constants/theme';
import ScreenWrapper from './ScreenWrapper';
import Header from './Header';

interface FeatureDisabledNoticeProps {
  title?: string;
  featureName: string;
  message?: string;
}

export default function FeatureDisabledNotice({
  title = 'Module Unavailable',
  featureName,
  message,
}: FeatureDisabledNoticeProps) {
  const router = useRouter();

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(employee)' as any);
    }
  };

  return (
    <ScreenWrapper padded={false} backgroundColor={COLORS.background}>
      <Header title={title} showBack onBack={handleBack} />
      <View style={styles.center}>
        <View style={styles.iconCircle}>
          <Ionicons name="lock-closed-outline" size={42} color={COLORS.textSecondary} />
        </View>
        <Text style={styles.title}>{featureName} Turned Off</Text>
        <Text style={styles.desc}>
          {message ||
            `${featureName} has been temporarily disabled by HR administration for your organization.`}
        </Text>
        <Pressable style={styles.btn} onPress={handleBack}>
          <Ionicons name="arrow-back" size={16} color="#FFFFFF" />
          <Text style={styles.btnText}>Return to Dashboard</Text>
        </Pressable>
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xl,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.xs,
    textAlign: 'center',
  },
  desc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: SPACING.lg,
  },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.primary,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.md,
  },
  btnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
});
