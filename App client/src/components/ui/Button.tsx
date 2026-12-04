import React from 'react';
import { Pressable, Text, StyleSheet, ActivityIndicator, ViewStyle, TextStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'left' | 'right';
  fullWidth?: boolean;
  style?: ViewStyle;
}

export default function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon,
  iconPosition = 'left',
  fullWidth = false,
  style,
}: ButtonProps) {
  const getContainerStyle = (pressed: boolean): ViewStyle => {
    const sizeStyle: ViewStyle =
      size === 'sm'
        ? { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.md, borderRadius: BORDER_RADIUS.sm }
        : size === 'lg'
        ? { paddingVertical: SPACING.lg, paddingHorizontal: SPACING.xl, borderRadius: BORDER_RADIUS.lg }
        : { paddingVertical: SPACING.md, paddingHorizontal: SPACING.lg, borderRadius: BORDER_RADIUS.md };

    let variantStyle: ViewStyle = {};
    if (variant === 'primary') {
      variantStyle = { backgroundColor: disabled ? COLORS.borderDark : COLORS.primary };
    } else if (variant === 'secondary') {
      variantStyle = { backgroundColor: disabled ? COLORS.borderDark : COLORS.secondary };
    } else if (variant === 'outline') {
      variantStyle = {
        backgroundColor: 'transparent',
        borderWidth: 1,
        borderColor: disabled ? COLORS.border : COLORS.primary,
      };
    } else if (variant === 'ghost') {
      variantStyle = { backgroundColor: pressed ? COLORS.primaryBg : 'transparent' };
    } else if (variant === 'danger') {
      variantStyle = { backgroundColor: disabled ? COLORS.borderDark : COLORS.error };
    }

    const pressedStyle: ViewStyle =
      pressed && variant !== 'ghost' && !disabled
        ? { opacity: 0.9, transform: [{ scale: 0.98 }] }
        : {};

    const widthStyle: ViewStyle = fullWidth ? { width: '100%' } : {};

    return (StyleSheet.flatten([styles.container, widthStyle, sizeStyle, variantStyle, pressedStyle, style]) || {}) as ViewStyle;
  };

  const getTextStyle = (): TextStyle => {
    const sizeTypography =
      size === 'sm' ? TYPOGRAPHY.labelSmall : size === 'lg' ? TYPOGRAPHY.h4 : TYPOGRAPHY.label;

    const textColor: TextStyle =
      variant === 'outline' || variant === 'ghost'
        ? { color: disabled ? COLORS.textTertiary : COLORS.primary }
        : { color: COLORS.textInverse };

    return (StyleSheet.flatten([styles.text, sizeTypography, textColor]) || {}) as TextStyle;
  };

  const getIconColor = () => {
    if (variant === 'outline' || variant === 'ghost') {
      return disabled ? COLORS.textTertiary : COLORS.primary;
    }
    return COLORS.textInverse;
  };

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => getContainerStyle(pressed)}
    >
      {loading ? (
        <ActivityIndicator color={getIconColor()} />
      ) : (
        <>
          {icon && iconPosition === 'left' && (
            <Ionicons name={icon} size={size === 'sm' ? 16 : 20} color={getIconColor()} style={styles.iconLeft} />
          )}
          <Text style={getTextStyle()}>{title}</Text>
          {icon && iconPosition === 'right' && (
            <Ionicons name={icon} size={size === 'sm' ? 16 : 20} color={getIconColor()} style={styles.iconRight} />
          )}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    textAlign: 'center',
  },
  iconLeft: {
    marginRight: SPACING.sm,
  },
  iconRight: {
    marginLeft: SPACING.sm,
  },
});
