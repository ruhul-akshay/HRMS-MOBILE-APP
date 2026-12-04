import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

interface WorkingTimeCounterProps {
  enabled: boolean;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  status: 'checked_in' | 'checked_out' | 'not_checked_in';
}

function formatDuration(seconds: number): string {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

function formatTimeString(isoString?: string | null): string {
  if (!isoString) return '--:--';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return '--:--';
  }
}

export default function WorkingTimeCounter({
  enabled,
  checkInTime,
  checkOutTime,
  status,
}: WorkingTimeCounterProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  useEffect(() => {
    if (!enabled) return;

    if (status === 'checked_in' && checkInTime) {
      const checkInDate = new Date(checkInTime).getTime();

      const updateElapsed = () => {
        const now = Date.now();
        const diffSeconds = Math.max(0, Math.floor((now - checkInDate) / 1000));
        setElapsedSeconds(diffSeconds);
      };

      updateElapsed();
      const interval = setInterval(updateElapsed, 1000);
      return () => clearInterval(interval);
    } else if (status === 'checked_out' && checkInTime && checkOutTime) {
      const start = new Date(checkInTime).getTime();
      const end = new Date(checkOutTime).getTime();
      const diffSeconds = Math.max(0, Math.floor((end - start) / 1000));
      setElapsedSeconds(diffSeconds);
    } else {
      setElapsedSeconds(0);
    }
  }, [enabled, status, checkInTime, checkOutTime]);

  if (!enabled) {
    return null;
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons
            name="stopwatch"
            size={18}
            color={status === 'checked_in' ? '#16A34A' : COLORS.textSecondary}
          />
          <Text style={styles.headerTitle}>Live Working-Time Counter</Text>
        </View>

        {status === 'checked_in' ? (
          <View style={styles.liveIndicator}>
            <View style={styles.pulsingDot} />
            <Text style={styles.liveText}>Ticking</Text>
          </View>
        ) : status === 'checked_out' ? (
          <View style={styles.stoppedIndicator}>
            <Ionicons name="checkmark-done" size={13} color="#2563EB" />
            <Text style={styles.stoppedText}>Shift Stopped</Text>
          </View>
        ) : (
          <View style={styles.idleIndicator}>
            <Text style={styles.idleText}>Idle</Text>
          </View>
        )}
      </View>

      {/* Main Counter Digital Display */}
      <View style={styles.counterBox}>
        <Text
          style={[
            styles.counterDigits,
            status === 'checked_in' && styles.counterDigitsActive,
            status === 'checked_out' && styles.counterDigitsCompleted,
          ]}
        >
          {formatDuration(elapsedSeconds)}
        </Text>
        <Text style={styles.counterSub}>
          {status === 'checked_in'
            ? `Clock started at ${formatTimeString(checkInTime)}`
            : status === 'checked_out'
            ? `Total shift time (${formatTimeString(checkInTime)} – ${formatTimeString(checkOutTime)})`
            : 'Punch in to start working-time stopwatch'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: SPACING.md,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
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
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#16A34A',
  },
  liveText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#15803D',
    letterSpacing: 0.4,
  },
  stoppedIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  stoppedText: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#1D4ED8',
    letterSpacing: 0.3,
  },
  idleIndicator: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: BORDER_RADIUS.full,
  },
  idleText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#64748B',
  },
  counterBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
  },
  counterDigits: {
    fontSize: 26,
    fontWeight: '800',
    color: '#64748B',
    fontVariant: ['tabular-nums'],
    letterSpacing: 0.5,
  },
  counterDigitsActive: {
    color: '#15803D',
  },
  counterDigitsCompleted: {
    color: '#1D4ED8',
  },
  counterSub: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 4,
  },
});
