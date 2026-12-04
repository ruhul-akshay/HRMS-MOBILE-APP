import React from 'react';
import { View, StyleSheet, Pressable, ViewStyle, StyleProp } from 'react-native';
import { COLORS, BORDER_RADIUS, SHADOWS, SPACING } from '@/src/constants/theme';
import { useTheme } from '@/src/contexts/ThemeContext';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  shadow?: 'sm' | 'md' | 'lg' | 'none';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  onPress?: () => void;
}

export default function Card({
  children,
  style,
  shadow = 'sm',
  padding = 'md',
  onPress,
}: CardProps) {
  const { colors } = useTheme();

  const getPadding = () => {
    switch (padding) {
      case 'none': return 0;
      case 'sm': return SPACING.sm;
      case 'md': return SPACING.md;
      case 'lg': return SPACING.lg;
      default: return SPACING.md;
    }
  };

  const getShadow = () => {
    if (shadow === 'none') return {};
    return SHADOWS[shadow];
  };

  const baseStyle: ViewStyle = {
    backgroundColor: colors.surface,
    borderRadius: BORDER_RADIUS.md,
    padding: getPadding(),
    ...getShadow(),
  };

  if (onPress) {
    return (
      <Pressable 
        onPress={onPress}
        style={({ pressed }) => [
          baseStyle,
          style,
          pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }
        ]}
      >
        {children}
      </Pressable>
    );
  }

  return <View style={[baseStyle, style]}>{children}</View>;
}
