import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, {
  Circle,
  Path,
  Rect,
  G,
  Defs,
  LinearGradient,
  Stop,
} from 'react-native-svg';

/**
 * Top Logo loaded from assets/images/logo.svg
 */
export function HRMSLogo({ size = 92 }: { size?: number }) {
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100" fill="none">
        {/* Main Logo Paths from assets/images/logo.svg */}
        <Path
          d="M0 0 C1.15 -0.01 2.3 -0.03 3.48 -0.04 C4.71 -0.04 5.95 -0.03 7.22 -0.03 C8.49 -0.03 9.77 -0.04 11.08 -0.05 C13.77 -0.05 16.46 -0.05 19.15 -0.04 C22.59 -0.03 26.03 -0.05 29.48 -0.08 C32.77 -0.1 36.06 -0.1 39.35 -0.09 C41.2 -0.11 41.2 -0.11 43.09 -0.13 C44.24 -0.12 45.39 -0.11 46.57 -0.1 C48.08 -0.1 48.08 -0.1 49.63 -0.1 C53.05 0.55 54.22 1.63 56.29 4.4 C56.79 6.57 56.79 6.57 56.8 8.94 C56.82 9.83 56.83 10.72 56.84 11.64 C56.83 12.6 56.82 13.55 56.82 14.53 C56.82 16.01 56.82 16.01 56.83 17.52 C56.83 19.6 56.82 21.69 56.81 23.77 C56.79 26.96 56.81 30.15 56.83 33.34 C56.83 35.36 56.82 37.39 56.82 39.41 C56.82 40.36 56.83 41.32 56.84 42.31 C56.83 43.19 56.82 44.08 56.8 45 C56.8 45.78 56.8 46.56 56.79 47.36 C56.29 49.4 56.29 49.4 54.44 51.12 C52.29 52.4 52.29 52.4 49.29 53.4 C49.95 54.06 50.61 54.72 51.29 55.4 C51.29 56.39 51.29 57.38 51.29 58.4 C32.48 58.4 13.67 58.4 -5.71 58.4 C-5.05 56.75 -4.39 55.1 -3.71 53.4 C-4.52 52.95 -5.32 52.5 -6.15 52.03 C-8.71 50.4 -8.71 50.4 -9.71 48.4 C-9.82 46.97 -9.87 45.53 -9.89 44.09 C-9.9 43.2 -9.92 42.31 -9.93 41.39 C-9.94 40.43 -9.95 39.46 -9.95 38.47 C-9.96 37.48 -9.97 36.49 -9.98 35.47 C-9.99 33.38 -10 31.29 -10.01 29.19 C-10.03 25.98 -10.07 22.77 -10.12 19.57 C-10.13 17.53 -10.13 15.5 -10.14 13.47 C-10.16 12.51 -10.18 11.55 -10.19 10.55 C-10.19 9.66 -10.19 8.77 -10.18 7.84 C-10.19 7.06 -10.2 6.27 -10.2 5.46 C-9.71 3.4 -9.71 3.4 -8.04 1.65 C-5.17 0.11 -3.25 0.02 0 0 Z M-3.71 6.4 C-4.04 19.93 -4.37 33.46 -4.71 47.4 C-2.73 47.4 -0.75 47.4 1.29 47.4 C3.37 45.37 3.37 45.37 4.91 42.51 C5.53 41.47 6.16 40.43 6.8 39.36 C7.44 38.26 8.07 37.16 8.72 36.03 C9.99 33.89 11.26 31.76 12.53 29.63 C13.15 28.59 13.76 27.55 14.4 26.48 C17.16 21.98 20.18 17.68 23.29 13.4 C25.64 17.01 27.99 20.61 30.35 24.22 C31 25.22 31.66 26.23 32.34 27.26 C32.99 28.26 33.65 29.27 34.32 30.3 C34.98 31.3 35.64 32.31 36.32 33.34 C37.65 35.41 38.93 37.5 40.17 39.62 C40.76 40.63 41.36 41.63 41.97 42.67 C42.75 44.03 42.75 44.03 43.54 45.43 C44.12 46.08 44.69 46.73 45.29 47.4 C46.94 47.4 48.59 47.4 50.29 47.4 C50.29 33.87 50.29 20.34 50.29 6.4 C32.47 6.4 14.65 6.4 -3.71 6.4 Z"
          fill="#1E293B"
          transform="translate(26.71, 10.6)"
        />
        <Path
          d="M0 0 C21.78 0 43.56 0 66 0 C65 5 65 5 63.44 8 C61.99 11.02 61.71 12.71 62 16 C60.35 16 58.7 16 57 16 C56.88 14.97 56.75 13.94 56.63 12.88 C56.06 9.38 55.21 6.32 54 3 C53.34 3.33 52.68 3.66 52 4 C52.43 5.05 52.43 5.05 52.88 6.12 C53.25 7.03 53.62 7.94 54 8.88 C54.37 9.78 54.74 10.68 55.13 11.62 C56 14 56 14 56 16 C53.53 15.51 53.53 15.51 51 15 C51 14.34 51 13.68 51 13 C49.68 13 48.36 13 47 13 C47 13.99 47 14.98 47 16 C44.69 16 42.38 16 40 16 C40 14.35 40 12.7 40 11 C38.68 11 37.36 11 36 11 C36 12.65 36 14.3 36 16 C35.2 15.81 34.39 15.63 33.56 15.44 C32.29 15.22 32.29 15.22 31 15 C30.67 15.33 30.34 15.66 30 16 C41.88 16.33 53.76 16.66 66 17 C66 17.99 66 18.98 66 20 C44.22 20 22.44 20 0 20 C0 19.01 0 18.02 0 17 C9.9 16.51 9.9 16.51 20 16 C19.34 16 18.68 16 18 16 C15.33 16 12.67 16 10 16 C9.67 15.01 9.34 14.02 9 13 C7.68 13 6.36 13 5 13 C5 13.99 5 14.98 5 16 C4.01 16 3.02 16 2 16 C2.48 14.37 2.96 12.75 3.44 11.13 C3.7 10.22 3.97 9.32 4.25 8.38 C5 6 5 6 6 4 C3.03 3.51 3.03 3.51 0 3 C0 2.01 0 1.02 0 0 Z M9 3 C10.32 6.63 11.64 10.26 13 14 C13.33 14 13.66 14 14 14 C14 10.37 14 6.74 14 3 C12.35 3 10.7 3 9 3 Z M18 3 C18.33 3.99 18.66 4.98 19 6 C19.66 5.01 20.32 4.02 21 3 C20.01 3 19.02 3 18 3 Z M36 3 C36 4.65 36 6.3 36 8 C37.32 8 38.64 8 40 8 C40 6.35 40 4.7 40 3 C38.68 3 37.36 3 36 3 Z M44 3 C44 6.63 44 10.26 44 14 C45.67 11.5 46.62 9.59 47.63 6.81 C47.89 6.1 48.15 5.38 48.41 4.64 C48.61 4.1 48.8 3.56 49 3 C47.35 3 45.7 3 44 3 Z M58 3 C58.66 4.32 59.32 5.64 60 7 C60.66 5.68 61.32 4.36 62 3 C60.68 3 59.36 3 58 3 Z M31 3 C31 3.99 31 4.98 31 6 C29.68 5.67 28.36 5.34 27 5 C27.67 8.11 27.67 8.11 30.06 9.19 C30.7 9.46 31.34 9.72 32 10 C32 7.69 32 5.38 32 3 C31.67 3 31.34 3 31 3 Z M22 6 C21.34 7.32 20.68 8.64 20 10 C20.99 11.49 20.99 11.49 22 13 C25.57 13.74 25.57 13.74 29 14 C28.22 13.24 27.43 12.47 26.63 11.69 C24 9 24 9 22 6 Z"
          fill="#1E293B"
          transform="translate(17, 70)"
        />
        <Path
          d="M0 0 C4.46 4.04 7.34 8.46 10.38 13.63 C11.34 15.23 12.3 16.84 13.26 18.44 C13.96 19.61 13.96 19.61 14.67 20.8 C16.98 24.63 19.42 28.38 21.86 32.13 C23 34 23 34 23 35 C8.48 35 -6.04 35 -21 35 C-19.47 31.19 -18.1 28.36 -15.92 24.98 C-15.32 24.04 -14.71 23.1 -14.09 22.13 C-13.46 21.16 -12.83 20.19 -12.19 19.19 C-10.95 17.26 -9.72 15.34 -8.48 13.42 C-7.6 12.04 -7.6 12.04 -6.69 10.64 C-4.43 7.11 -2.21 3.56 0 0 Z"
          fill="#ED1D30"
          transform="translate(49, 23)"
        />
        <Path
          d="M0 0 C0.99 -0.01 1.98 -0.03 3 -0.04 C4.61 -0.04 4.61 -0.04 6.26 -0.05 C7.91 -0.06 7.91 -0.06 9.59 -0.07 C11.92 -0.08 14.25 -0.08 16.58 -0.08 C20.15 -0.08 23.72 -0.12 27.29 -0.16 C29.55 -0.16 31.81 -0.17 34.07 -0.17 C35.68 -0.19 35.68 -0.19 37.32 -0.21 C38.81 -0.2 38.81 -0.2 40.33 -0.2 C41.21 -0.2 42.08 -0.2 42.99 -0.2 C45.23 0.29 45.23 0.29 47.04 2.13 C48.23 4.29 48.23 4.29 48.23 7.29 C29.42 7.29 10.61 7.29 -8.77 7.29 C-5.87 0.05 -5.87 0.05 0 0 Z"
          fill="#E41C2E"
          transform="translate(29.77, 61.71)"
        />
      </Svg>
    </View>
  );
}

/**
 * Top Background Decorative Blobs + Dotted Pattern
 */
export function BackgroundDecorations() {
  const { width } = useWindowDimensions();
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height="360" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="blobGrad1" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#C7D2FE" stopOpacity="0.45" />
            <Stop offset="100%" stopColor="#E0E7FF" stopOpacity="0.1" />
          </LinearGradient>
          <LinearGradient id="blobGrad2" x1="0" y1="0" x2="160" y2="160" gradientUnits="userSpaceOnUse">
            <Stop offset="0%" stopColor="#DDD6FE" stopOpacity="0.45" />
            <Stop offset="100%" stopColor="#F5F3FF" stopOpacity="0.08" />
          </LinearGradient>
        </Defs>

        {/* Top-Left Big Circular Blur/Blob */}
        <Circle cx="30" cy="30" r="140" fill="url(#blobGrad1)" />

        {/* Top-Left Dotted Grid */}
        {[...Array(6)].map((_, row) =>
          [...Array(6)].map((_, col) => (
            <Circle
              key={`dot-${row}-${col}`}
              cx={14 + col * 13}
              cy={38 + row * 13}
              r="2.2"
              fill="#FFFFFF"
              opacity="0.85"
            />
          ))
        )}

        {/* Top-Right Soft Circular Blob */}
        <Circle cx={width + 10} cy="70" r="85" fill="url(#blobGrad2)" />
      </Svg>
    </View>
  );
}

/**
 * Bottom HR & Office Team Illustration matching the screenshot
 */
export function BottomHRIllustration() {
  const { width } = useWindowDimensions();
  const illWidth = Math.min(width - 24, 380);
  const illHeight = 150;

  return (
    <View style={{ width: '100%', height: illHeight, alignItems: 'center', justifyContent: 'flex-end', marginTop: 12 }}>
      <Svg width={illWidth} height={illHeight} viewBox="0 0 380 150" fill="none">
        {/* Background Skyline Silhouettes */}
        <Rect x="40" y="65" width="22" height="60" fill="#E2E8F0" rx="3" opacity="0.6" />
        <Rect x="45" y="50" width="16" height="75" fill="#CBD5E1" rx="2" opacity="0.5" />
        <Rect x="65" y="70" width="20" height="55" fill="#E2E8F0" rx="3" opacity="0.6" />
        <Rect x="300" y="60" width="24" height="65" fill="#E2E8F0" rx="3" opacity="0.6" />
        <Rect x="320" y="45" width="18" height="80" fill="#CBD5E1" rx="2" opacity="0.5" />

        {/* Soft Background Hill / Landscape Waves */}
        <Path
          d="M0 125 Q100 108 190 122 T380 112 L380 150 L0 150 Z"
          fill="#EEF2FF"
          opacity="0.8"
        />
        <Path
          d="M0 132 Q120 118 240 132 T380 124 L380 150 L0 150 Z"
          fill="#E0E7FF"
          opacity="0.6"
        />

        {/* Left Potted Plant */}
        <Rect x="52" y="122" width="18" height="15" fill="#2563EB" rx="2" />
        <Path d="M61 122 Q50 107 48 97 Q58 104 61 122 Z" fill="#60A5FA" />
        <Path d="M61 122 Q72 107 74 97 Q64 104 61 122 Z" fill="#93C5FD" />
        <Path d="M61 122 Q61 102 61 90 Q66 104 61 122 Z" fill="#3B82F6" />

        {/* Right Potted Plant */}
        <Rect x="295" y="120" width="18" height="15" fill="#1D4ED8" rx="2" />
        <Path d="M304 120 Q293 105 291 95 Q301 102 304 120 Z" fill="#60A5FA" />
        <Path d="M304 120 Q315 105 317 95 Q307 102 304 120 Z" fill="#93C5FD" />
        <Path d="M304 120 Q304 100 304 88 Q309 102 304 120 Z" fill="#3B82F6" />

        {/* Central Clipboard - Main Feature */}
        <Rect x="135" y="20" width="110" height="125" rx="14" fill="#6366F1" opacity="0.1" />
        <Rect x="133" y="18" width="114" height="126" rx="14" fill="#FFFFFF" stroke="#818CF8" strokeWidth="2.5" />
        {/* Top Clip */}
        <Rect x="167" y="12" width="46" height="14" rx="4" fill="#1E293B" />
        <Circle cx="190" cy="16" r="3" fill="#FFFFFF" />

        {/* Avatar inside Clipboard */}
        <Circle cx="190" cy="46" r="15" fill="#EEF2FF" />
        <Circle cx="190" cy="42" r="5.5" fill="#2563EB" />
        <Path d="M180 55 C180 50 184 49 190 49 C196 49 200 50 200 55 Z" fill="#2563EB" />

        {/* Lines next to Avatar */}
        <Rect x="208" y="38" width="22" height="3" rx="1.5" fill="#CBD5E1" />
        <Rect x="208" y="45" width="14" height="3" rx="1.5" fill="#CBD5E1" />

        {/* Document Content Text Lines */}
        <Rect x="149" y="66" width="82" height="3.5" rx="1.75" fill="#E2E8F0" />
        <Rect x="149" y="74" width="70" height="3.5" rx="1.75" fill="#E2E8F0" />

        {/* Star Rating */}
        {[...Array(5)].map((_, i) => (
          <G key={`star-${i}`} transform={`translate(${152 + i * 16}, 86)`}>
            <Path
              d="M6 0 L7.8 3.8 L12 4.4 L9 7.3 L9.7 11.5 L6 9.5 L2.3 11.5 L3 7.3 L0 4.4 L4.2 3.8 Z"
              fill="#3B82F6"
              scale={0.75}
            />
          </G>
        ))}

        {/* Verified Badge on Clipboard (Top-Right) */}
        <Circle cx="232" cy="26" r="9" fill="#818CF8" />
        <Path d="M228 26 L231 29 L236 23" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

        {/* Mini Calendar Icon (Top-Right Floating) */}
        <G transform="translate(268, 24)">
          <Rect x="0" y="0" width="28" height="24" rx="4" fill="#FFFFFF" stroke="#818CF8" strokeWidth="1.5" />
          <Rect x="0" y="0" width="28" height="6.5" rx="2" fill="#818CF8" />
          <Circle cx="7" cy="11" r="1.3" fill="#93C5FD" />
          <Circle cx="14" cy="11" r="1.3" fill="#93C5FD" />
          <Circle cx="21" cy="11" r="1.3" fill="#93C5FD" />
          <Circle cx="7" cy="17" r="1.3" fill="#93C5FD" />
          <Circle cx="14" cy="17" r="1.3" fill="#93C5FD" />
          <Circle cx="21" cy="17" r="1.3" fill="#93C5FD" />
        </G>

        {/* Left Character (Male professional holding tablet) */}
        <G transform="translate(88, 52)">
          <Circle cx="18" cy="10" r="6" fill="#FED7AA" />
          <Path d="M12 8 C12 3 24 3 24 8 C22 8 21 5 18 5 C15 5 13 7 12 8 Z" fill="#1E293B" />
          <Path d="M11 18 L25 18 L23 46 L13 46 Z" fill="#2563EB" />
          <Path d="M13 46 L12 82 L16 82 L17 46 Z" fill="#0F172A" />
          <Path d="M19 46 L20 82 L24 82 L23 46 Z" fill="#0F172A" />
          <Rect x="10" y="80" width="8" height="3.5" rx="1.5" fill="#0F172A" />
          <Rect x="21" y="80" width="8" height="3.5" rx="1.5" fill="#0F172A" />
          <Path d="M11 20 L4 31 L16 33 Z" fill="#2563EB" />
          <Path d="M25 20 L31 31 L23 33 Z" fill="#2563EB" />
          <Rect x="25" y="25" width="13" height="10" rx="2" fill="#0F172A" />
          <Rect x="27" y="27" width="9" height="6" rx="1" fill="#60A5FA" />
        </G>

        {/* Right Character (Female professional holding phone) */}
        <G transform="translate(245, 56)">
          <Circle cx="16" cy="10" r="5.5" fill="#FED7AA" />
          <Path d="M10 10 C10 3 22 3 22 10 C22 19 20 23 18 25 L14 25 C12 23 10 19 10 10 Z" fill="#1E293B" />
          <Circle cx="16" cy="11" r="4.5" fill="#FED7AA" />
          <Path d="M10 19 L22 19 L21 41 L11 41 Z" fill="#1E293B" />
          <Path d="M14 19 L16 24 L18 19 Z" fill="#FFFFFF" />
          <Path d="M11 41 L9 76 L13 76 L15 41 Z" fill="#0F172A" />
          <Path d="M17 41 L19 76 L23 76 L21 41 Z" fill="#0F172A" />
          <Path d="M8 74 L14 76 L12 78 Z" fill="#0F172A" />
          <Path d="M19 74 L25 76 L23 78 Z" fill="#0F172A" />
          <Path d="M10 21 L1 31 L10 33 Z" fill="#1E293B" />
          <Rect x="1" y="28" width="5" height="9" rx="1" fill="#0F172A" />
          <Rect x="2" y="29" width="3" height="7" rx="0.5" fill="#93C5FD" />
        </G>
      </Svg>
    </View>
  );
}
