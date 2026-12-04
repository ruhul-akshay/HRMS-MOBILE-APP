import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Path, Circle, Defs, LinearGradient as SvgGradient, Stop } from 'react-native-svg';
import { TYPOGRAPHY, COLORS, SPACING } from '@/src/constants/theme';

export interface TrendPoint {
  day: string;
  pct: number; // 0-100
}

interface TrendChartProps {
  data: TrendPoint[];
  color?: string;
  width?: number;
  height?: number;
}

function pointsToPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return '';
  return points
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
}

export default function TrendChart({
  data,
  color = COLORS.primary,
  width: chartWidth = 160,
  height: chartHeight = 80,
}: TrendChartProps) {
  if (!Array.isArray(data) || data.length < 2) {
    return <View style={[styles.wrapper, { width: chartWidth, height: chartHeight }]} />;
  }

  const pad = 10;
  const innerW = chartWidth - pad * 2;
  const innerH = chartHeight - pad * 2;

  const points = data.map((d, i) => ({
    x: pad + (i / (data.length - 1)) * innerW,
    y: pad + (1 - d.pct / 100) * innerH,
  }));

  const linePath = pointsToPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${pad + innerH} L ${pad} ${pad + innerH} Z`;

  return (
    <View style={[styles.wrapper, { width: chartWidth }]}>
      <Svg width={chartWidth} height={chartHeight}>
        <Defs>
          <SvgGradient id="grad" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color} stopOpacity="0.3" />
            <Stop offset="1" stopColor={color} stopOpacity="0.02" />
          </SvgGradient>
        </Defs>
        <Path d={areaPath} fill="url(#grad)" />
        <Path d={linePath} stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        {points.map((p, i) => (
          <Circle key={i} cx={p.x} cy={p.y} r={3.5} fill={color} stroke="#fff" strokeWidth={1.5} />
        ))}
      </Svg>
      <View style={styles.labelsRow}>
        {data.map((d) => (
          <Text key={d.day} style={styles.dayLabel}>{d.day}</Text>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center' },
  labelsRow: { flexDirection: 'row', justifyContent: 'space-between', width: '100%', paddingHorizontal: SPACING.xs },
  dayLabel: { ...TYPOGRAPHY.caption, color: COLORS.textTertiary },
});
