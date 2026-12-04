import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Circle, G } from 'react-native-svg';
import { TYPOGRAPHY, COLORS } from '@/src/constants/theme';

export interface DonutSegment {
  value: number;  // 0-1 fraction
  color: string;
}

interface DonutChartProps {
  segments: DonutSegment[];
  total: number;
  centerLabel?: string;
  size?: number;
  strokeWidth?: number;
}

export default function DonutChart({
  segments,
  total,
  centerLabel = 'Total',
  size = 120,
  strokeWidth = 16,
}: DonutChartProps) {
  const center = size / 2;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  let offset = 0;

  return (
    <View style={styles.wrapper}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <G rotation="-90" origin={`${center}, ${center}`}>
          {/* Background */}
          <Circle
            cx={center}
            cy={center}
            r={radius}
            stroke={COLORS.border}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {segments.map((seg, i) => {
            const dash = circumference * Math.min(seg.value, 1);
            const circle = (
              <Circle
                key={i}
                cx={center}
                cy={center}
                r={radius}
                stroke={seg.color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={-offset}
                fill="none"
                strokeLinecap="round"
              />
            );
            offset += dash;
            return circle;
          })}
        </G>
      </Svg>
      <View style={styles.center}>
        <Text style={styles.number}>{total}</Text>
        <Text style={styles.label}>{centerLabel}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  center: { position: 'absolute', alignItems: 'center' },
  number: { ...TYPOGRAPHY.h3, color: COLORS.textPrimary },
  label: { ...TYPOGRAPHY.caption, color: COLORS.textSecondary },
});
