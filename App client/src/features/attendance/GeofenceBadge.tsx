import React from 'react';
import { View, Text, StyleSheet, Pressable, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import { formatDistance } from '@/src/utils/location';

interface GeofenceBadgeProps {
  locationEnabled: boolean;
  matchingEnabled: boolean;
  isWithinRadius: boolean;
  distanceMeters: number | null;
  radiusMeters: number;
  officeAddress?: string;
  isWFH?: boolean;
  userCoords?: { latitude: number; longitude: number } | null;
  loadingLocation?: boolean;
  onRefreshLocation?: () => void;
}

export default function GeofenceBadge({
  locationEnabled,
  matchingEnabled,
  isWithinRadius,
  distanceMeters,
  radiusMeters,
  officeAddress = 'Headquarters Office',
  isWFH = false,
  userCoords,
  loadingLocation = false,
  onRefreshLocation,
}: GeofenceBadgeProps) {
  if (!locationEnabled && !matchingEnabled) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.cardHeader}>
        <View style={styles.headerLeft}>
          <Ionicons
            name={matchingEnabled ? 'locate' : 'navigate'}
            size={18}
            color={COLORS.primary}
          />
          <Text style={styles.headerTitle}>
            {matchingEnabled ? 'Office Geofence & Proximity' : 'GPS Location Tracking'}
          </Text>
        </View>

        {onRefreshLocation && (
          <Pressable
            style={styles.refreshBtn}
            onPress={onRefreshLocation}
            disabled={loadingLocation}
          >
            {loadingLocation ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <>
                <Ionicons name="refresh" size={13} color={COLORS.primary} />
                <Text style={styles.refreshBtnText}>Update GPS</Text>
              </>
            )}
          </Pressable>
        )}
      </View>

      {/* GPS Coordinates Bar */}
      {locationEnabled && (
        <View style={styles.coordsRow}>
          <Ionicons name="location-outline" size={14} color={COLORS.textSecondary} />
          <Text style={styles.coordsText}>
            {userCoords
              ? `GPS: ${userCoords.latitude.toFixed(4)}°, ${userCoords.longitude.toFixed(4)}°`
              : 'Detecting device GPS coordinates...'}
          </Text>
        </View>
      )}

      {/* Geofence Matching Status */}
      {matchingEnabled && (
        <View style={styles.geofenceBox}>
          {isWFH ? (
            <View style={[styles.statusBox, styles.wfhBox]}>
              <Ionicons name="home" size={18} color="#8B5CF6" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.wfhTitle}>Work From Home (WFH) Mode</Text>
                <Text style={styles.wfhDesc}>
                  Office geofence matching is automatically bypassed for remote work.
                </Text>
              </View>
            </View>
          ) : isWithinRadius ? (
            <View style={[styles.statusBox, styles.successBox]}>
              <Ionicons name="checkmark-circle" size={20} color="#16A34A" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.successTitle}>Within Office Geofence</Text>
                <Text style={styles.successDesc}>
                  {distanceMeters !== null
                    ? `You are ${formatDistance(distanceMeters)} from ${officeAddress} (Limit: ${radiusMeters}m). Attendance allowed.`
                    : `Verified within ${radiusMeters}m office radius.`}
                </Text>
              </View>
            </View>
          ) : (
            <View style={[styles.statusBox, styles.dangerBox]}>
              <Ionicons name="alert-circle" size={20} color="#DC2626" />
              <View style={{ flex: 1, marginLeft: 8 }}>
                <Text style={styles.dangerTitle}>Outside Office Geofence</Text>
                <Text style={styles.dangerDesc}>
                  {distanceMeters !== null
                    ? `You are ${formatDistance(distanceMeters)} away from office (Permitted: ${radiusMeters}m). Office check-in restricted.`
                    : 'Coordinates are outside predefined office radius.'}
                </Text>
              </View>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  headerTitle: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  refreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: '#F0F9FF',
    borderRadius: BORDER_RADIUS.full,
  },
  refreshBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
  },
  coordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  coordsText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  geofenceBox: {
    marginTop: 6,
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.sm + 2,
    borderRadius: BORDER_RADIUS.md,
  },
  successBox: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  successTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#15803D',
  },
  successDesc: {
    fontSize: 11,
    color: '#166534',
    marginTop: 1,
    lineHeight: 14,
  },
  dangerBox: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  dangerTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B91C1C',
  },
  dangerDesc: {
    fontSize: 11,
    color: '#991B1B',
    marginTop: 1,
    lineHeight: 14,
  },
  wfhBox: {
    backgroundColor: '#F5F3FF',
    borderWidth: 1,
    borderColor: '#DDD6FE',
  },
  wfhTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#6D28D9',
  },
  wfhDesc: {
    fontSize: 11,
    color: '#5B21B6',
    marginTop: 1,
    lineHeight: 14,
  },
});
