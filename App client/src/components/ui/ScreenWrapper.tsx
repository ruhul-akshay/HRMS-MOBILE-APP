import React, { useEffect, useRef } from 'react';
import { View, ScrollView, StyleSheet, KeyboardAvoidingView, Platform, Animated } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, SPACING } from '@/src/constants/theme';
import { useTheme } from '@/src/contexts/ThemeContext';

interface ScreenWrapperProps {
  children: React.ReactNode;
  scrollable?: boolean;
  padded?: boolean;
  backgroundColor?: string;
  withKeyboard?: boolean;
  animated?: boolean;
}

export default function ScreenWrapper({
  children,
  scrollable = false,
  padded = true,
  backgroundColor,
  withKeyboard = false,
  animated = true,
}: ScreenWrapperProps) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const activeBg = backgroundColor || colors.background;

  // Smooth entrance animation to prevent sharp screen pop
  const fadeAnim = useRef(new Animated.Value(animated ? 0 : 1)).current;
  const slideAnim = useRef(new Animated.Value(animated ? 12 : 0)).current;

  useEffect(() => {
    if (animated) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [animated]);
  
  const contentStyle = [
    styles.content,
    padded && styles.padded,
  ];

  const content = scrollable ? (
    <ScrollView 
      style={styles.container} 
      contentContainerStyle={contentStyle}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <Animated.View style={{ flex: 1, opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}>
        {children}
      </Animated.View>
    </ScrollView>
  ) : (
    <Animated.View style={[styles.container, contentStyle, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
      {children}
    </Animated.View>
  );

  const wrapperStyle = [styles.wrapper, { backgroundColor: activeBg, paddingBottom: insets.bottom }];

  if (withKeyboard) {
    return (
      <KeyboardAvoidingView 
        style={wrapperStyle}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {content}
      </KeyboardAvoidingView>
    );
  }

  return <View style={wrapperStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
  },
  padded: {
    padding: SPACING.md,
  },
});
