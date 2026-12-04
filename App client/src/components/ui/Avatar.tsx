import React from 'react';
import { View, Text, Image, StyleSheet, ViewStyle } from 'react-native';
import { COLORS, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

interface AvatarProps {
  uri?: string;
  name?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  style?: ViewStyle;
}

const SIZES = {
  sm: 32,
  md: 40,
  lg: 56,
  xl: 80,
};

const BG_COLORS = [
  COLORS.primary,
  COLORS.success,
  COLORS.warning,
  COLORS.error,
  COLORS.info,
  '#8B5CF6',
  '#EC4899',
];

export default function Avatar({ uri, name, size = 'md', style }: AvatarProps) {
  const dimension = SIZES[size];
  
  const getInitials = (str: string) => {
    return str
      .split(' ')
      .map((n) => n[0])
      .join('')
      .substring(0, 2)
      .toUpperCase();
  };

  const getColorIndex = (str: string) => {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash) % BG_COLORS.length;
  };

  const containerStyle = {
    width: dimension,
    height: dimension,
    borderRadius: dimension / 2,
  };

  if (uri) {
    return (
      <Image 
        source={{ uri }} 
        style={[containerStyle, style as any]} 
        resizeMode="cover"
      />
    );
  }

  const initials = name ? getInitials(name) : '?';
  const bgColor = name ? BG_COLORS[getColorIndex(name)] : COLORS.border;

  return (
    <View style={[
      styles.container, 
      containerStyle, 
      { backgroundColor: bgColor },
      style
    ]}>
      <Text style={[
        styles.text, 
        size === 'sm' && TYPOGRAPHY.labelSmall,
        size === 'md' && TYPOGRAPHY.label,
        size === 'lg' && TYPOGRAPHY.h3,
        size === 'xl' && TYPOGRAPHY.h1,
      ]}>
        {initials}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  text: {
    color: COLORS.surface,
  },
});
