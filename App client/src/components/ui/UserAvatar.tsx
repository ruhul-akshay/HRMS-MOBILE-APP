import React, { useEffect, useState } from 'react';
import { View, Image, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface UserAvatarProps {
  uri?: string | null;
  size?: number;
  backgroundColor?: string;
  iconColor?: string;
  style?: StyleProp<ViewStyle>;
}

/**
 * Displays the user's uploaded profile photo when available,
 * or a clean blank placeholder icon when no photo has been uploaded.
 */
export default function UserAvatar({
  uri,
  size = 40,
  backgroundColor = 'rgba(255, 255, 255, 0.2)',
  iconColor = 'rgba(255, 255, 255, 0.85)',
  style,
}: UserAvatarProps) {
  const [imgError, setImgError] = useState(false);

  const cleanUri = typeof uri === 'string' ? uri.trim() : '';

  useEffect(() => {
    setImgError(false);
  }, [cleanUri]);

  const containerStyle: ViewStyle = {
    width: size,
    height: size,
    borderRadius: size / 2,
    backgroundColor,
  };

  return (
    <View style={[styles.container, containerStyle, style]}>
      {cleanUri && !imgError ? (
        <Image
          source={{ uri: cleanUri }}
          style={styles.image}
          resizeMode="cover"
          onError={() => setImgError(true)}
        />
      ) : (
        <Ionicons name="person-outline" size={Math.round(size * 0.5)} color={iconColor} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: '100%',
    height: '100%',
  },
});
