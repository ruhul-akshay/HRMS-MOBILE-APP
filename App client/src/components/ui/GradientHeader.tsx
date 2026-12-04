import React from 'react';
import { View, Text, StyleSheet, Pressable, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { useTheme } from '@/src/contexts/ThemeContext';

interface GradientHeaderProps {
  title: string;
  subtitle?: string;
  colors?: readonly [string, string, ...string[]];
  showBack?: boolean;
  rightAction?: React.ReactNode;
  onBack?: () => void;
}

export default function GradientHeader({
  title,
  subtitle,
  colors,
  showBack = false,
  rightAction,
  onBack,
}: GradientHeaderProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { palette } = useTheme();

  const headerColors = colors || palette.gradient;

  const handleBack = onBack ?? (() => router.back());

  return (
    <LinearGradient
      colors={headerColors}
      style={[styles.container, { paddingTop: insets.top + SPACING.sm }]}
    >
      <StatusBar barStyle="light-content" />
      <View style={styles.row}>
        {showBack && (
          <Pressable style={styles.backBtn} onPress={handleBack}>
            <Ionicons name="arrow-back" size={22} color={COLORS.textInverse} />
          </Pressable>
        )}
        <View style={styles.titleBlock}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        {rightAction ? <View style={styles.right}>{rightAction}</View> : <View style={styles.placeholder} />}
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingBottom: SPACING.lg,
    paddingHorizontal: SPACING.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.sm,
  },
  titleBlock: {
    flex: 1,
  },
  title: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textInverse,
  },
  subtitle: {
    ...TYPOGRAPHY.bodySmall,
    color: 'rgba(255,255,255,0.75)',
    marginTop: 2,
  },
  right: {
    marginLeft: SPACING.sm,
  },
  placeholder: {
    width: 36,
  },
});
