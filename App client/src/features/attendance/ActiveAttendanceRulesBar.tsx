import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { AttendanceConfig } from '@/src/types';

interface ActiveAttendanceRulesBarProps {
  config: AttendanceConfig | null;
}

export default function ActiveAttendanceRulesBar({ config }: ActiveAttendanceRulesBarProps) {
  const activeConfig = config || {
    simpleCheckInOut: true,
    liveImage: true,
    location: false,
    locationMatching: false,
    officeLocation: { latitude: 12.9716, longitude: 77.5946, radiusMeters: 200, address: 'Headquarters Office' },
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="settings-outline" size={13} color={COLORS.textSecondary} />
          <Text style={styles.headerTitle}>ACTIVE COMPANY ATTENDANCE RULES</Text>
        </View>
        <Text style={styles.headerSub}>Admin/HR Configured</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
        {/* Rule 1: Simple Counter */}
        <View style={[styles.chip, activeConfig.simpleCheckInOut ? styles.chipActiveIndigo : styles.chipInactive]}>
          <Ionicons
            name="stopwatch-outline"
            size={13}
            color={activeConfig.simpleCheckInOut ? '#4F46E5' : '#94A3B8'}
          />
          <Text style={[styles.chipText, activeConfig.simpleCheckInOut ? styles.chipTextIndigo : styles.chipTextInactive]}>
            {activeConfig.simpleCheckInOut ? 'Live Counter: ON' : 'Live Counter: OFF'}
          </Text>
        </View>

        {/* Rule 2: Live Selfie */}
        <View style={[styles.chip, activeConfig.liveImage ? styles.chipActivePink : styles.chipInactive]}>
          <Ionicons
            name="camera-outline"
            size={13}
            color={activeConfig.liveImage ? '#DB2777' : '#94A3B8'}
          />
          <Text style={[styles.chipText, activeConfig.liveImage ? styles.chipTextPink : styles.chipTextInactive]}>
            {activeConfig.liveImage ? 'Live Selfie: Required' : 'Live Selfie: Optional'}
          </Text>
        </View>

        {/* Rule 3: GPS Capture */}
        <View style={[styles.chip, activeConfig.location ? styles.chipActiveSky : styles.chipInactive]}>
          <Ionicons
            name="navigate-outline"
            size={13}
            color={activeConfig.location ? '#0284C7' : '#94A3B8'}
          />
          <Text style={[styles.chipText, activeConfig.location ? styles.chipTextSky : styles.chipTextInactive]}>
            {activeConfig.location ? 'GPS Capture: Active' : 'GPS Capture: OFF'}
          </Text>
        </View>

        {/* Rule 4: Geofence Matching */}
        <View style={[styles.chip, activeConfig.locationMatching ? styles.chipActiveAmber : styles.chipInactive]}>
          <Ionicons
            name="locate-outline"
            size={13}
            color={activeConfig.locationMatching ? '#D97706' : '#94A3B8'}
          />
          <Text style={[styles.chipText, activeConfig.locationMatching ? styles.chipTextAmber : styles.chipTextInactive]}>
            {activeConfig.locationMatching
              ? `Geofence: ${activeConfig.officeLocation?.radiusMeters || 200}m Radius`
              : 'Geofence: OFF'}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.md,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.textSecondary,
    letterSpacing: 0.5,
  },
  headerSub: {
    fontSize: 9.5,
    color: COLORS.textTertiary,
    fontWeight: '600',
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 6,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.full,
    borderWidth: 1,
  },
  chipInactive: {
    backgroundColor: '#F8FAFC',
    borderColor: '#E2E8F0',
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
  },
  chipTextInactive: {
    color: '#94A3B8',
  },
  chipActiveIndigo: {
    backgroundColor: '#EEF2FF',
    borderColor: '#C7D2FE',
  },
  chipTextIndigo: {
    color: '#4F46E5',
  },
  chipActivePink: {
    backgroundColor: '#FDF2F8',
    borderColor: '#FBCFE8',
  },
  chipTextPink: {
    color: '#DB2777',
  },
  chipActiveSky: {
    backgroundColor: '#E0F2FE',
    borderColor: '#BAE6FD',
  },
  chipTextSky: {
    color: '#0284C7',
  },
  chipActiveAmber: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FDE68A',
  },
  chipTextAmber: {
    color: '#D97706',
  },
});
