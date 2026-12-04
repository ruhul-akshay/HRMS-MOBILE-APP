import React from 'react';
import { View, StyleSheet, Dimensions } from 'react-native';
import Svg, {
  Circle,
  Path,
  Rect,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

const { width } = Dimensions.get('window');

/**
 * Mountain Climber on peak with flag for the Motivational Banner
 */
export function ClimberIllustration({ size = 95 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        <Defs>
          <LinearGradient id="mountainGrad" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#818CF8" stopOpacity="0.7" />
            <Stop offset="100%" stopColor="#C7D2FE" stopOpacity="0.3" />
          </LinearGradient>
        </Defs>

        {/* Mountain Peak */}
        <Path d="M10 100 L55 35 L100 100 Z" fill="url(#mountainGrad)" />
        <Path d="M35 100 L55 35 L75 100 Z" fill="#6366F1" opacity="0.35" />

        {/* Flag Pole on Peak */}
        <Rect x="78" y="22" width="2" height="42" fill="#3B82F6" rx="1" />
        {/* Waving Flag */}
        <Path d="M80 22 L98 28 L80 36 Z" fill="#3B82F6" />

        {/* Climber Character celebrating on peak */}
        <G transform="translate(42, 14)">
          {/* Head */}
          <Circle cx="15" cy="8" r="4.5" fill="#FED7AA" />
          {/* Cap */}
          <Path d="M10 7 C10 3 19 3 19 7 Z" fill="#1E293B" />
          
          {/* Torso / Jacket */}
          <Path d="M10 14 L20 14 L18 28 L12 28 Z" fill="#4F46E5" />
          
          {/* Arms raised in victory */}
          <Path d="M10 16 L2 6 L6 4 L12 14 Z" fill="#4F46E5" />
          <Path d="M20 16 L28 6 L24 4 L18 14 Z" fill="#4F46E5" />
          {/* Hands */}
          <Circle cx="3" cy="5" r="2" fill="#FED7AA" />
          <Circle cx="27" cy="5" r="2" fill="#FED7AA" />

          {/* Legs */}
          <Path d="M12 28 L5 38 L8 40 L15 28 Z" fill="#0F172A" />
          <Path d="M18 28 L25 38 L22 40 L15 28 Z" fill="#0F172A" />
          {/* Hiking Boots */}
          <Rect x="3" y="38" width="6" height="3" rx="1" fill="#7C3AED" />
          <Rect x="23" y="38" width="6" height="3" rx="1" fill="#7C3AED" />
        </G>
      </Svg>
    </View>
  );
}

/**
 * Top Gradient Wave Background for Employee Dashboard Header
 */
export function DashboardHeaderWave({ height = 230 }: { height?: number }) {
  return (
    <View style={[StyleSheet.absoluteFill, { height, overflow: 'hidden' }]} pointerEvents="none">
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
        <Defs>
          <LinearGradient id="headerGrad" x1="0" y1="0" x2={width} y2={height} gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#4F46E5" />
            <Stop offset="45%" stopColor="#6366F1" />
            <Stop offset="100%" stopColor="#3B82F6" />
          </LinearGradient>
          <LinearGradient id="waveBlob" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.15" />
            <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </LinearGradient>
        </Defs>

        {/* Main Background Fill */}
        <Rect width={width} height={height} fill="url(#headerGrad)" />

        {/* Soft Decorative Ambient Light Circles */}
        <Circle cx="20" cy="40" r="100" fill="url(#waveBlob)" />
        <Circle cx={width - 30} cy="70" r="120" fill="url(#waveBlob)" />

        {/* Smooth Curved Bottom Edge */}
        <Path
          d={`M0 ${height - 28} Q${width / 2} ${height + 20} ${width} ${height - 28} L${width} ${height} L0 ${height} Z`}
          fill="#F8FAFC"
        />
      </Svg>
    </View>
  );
}
