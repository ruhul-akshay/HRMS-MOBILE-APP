import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import dayjs from 'dayjs';
import Badge from '../ui/Badge';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { Attendance } from '@/src/types';

interface AttendanceListItemProps {
  attendance: Attendance;
}

export default function AttendanceListItem({ attendance }: AttendanceListItemProps) {
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'present': return 'success';
      case 'wfh':
      case 'work_from_home': return 'primary';
      case 'absent': return 'error';
      case 'late': return 'warning';
      case 'half_day':
      case 'half-day': return 'info';
      default: return 'default';
    }
  };

  const formattedDate = dayjs(attendance.date).format('MMM DD, YYYY');
  const dayName = dayjs(attendance.date).format('dddd');

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.date}>{formattedDate}</Text>
          <Text style={styles.day}>{dayName}</Text>
        </View>
        <Badge text={attendance.status.toUpperCase()} variant={getStatusVariant(attendance.status)} size="sm" />
      </View>
      
      {attendance.status !== 'absent' && (
        <View style={styles.detailsContainer}>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>In</Text>
            <Text style={styles.timeValue}>
              {attendance.checkIn ? dayjs(attendance.checkIn).format('hh:mm A') : '--:--'}
            </Text>
          </View>
          <View style={styles.timeBlock}>
            <Text style={styles.timeLabel}>Out</Text>
            <Text style={styles.timeValue}>
              {attendance.checkOut ? dayjs(attendance.checkOut).format('hh:mm A') : '--:--'}
            </Text>
          </View>
          <View style={[styles.timeBlock, styles.hoursBlock]}>
            <Text style={styles.timeLabel}>Hours</Text>
            <Text style={styles.timeValue}>
              {attendance.workHours ? `${attendance.workHours.toFixed(1)}h` : '-'}
            </Text>
          </View>
          {attendance.selfieImage && (
            <View style={styles.selfieThumbContainer}>
              <Image source={{ uri: attendance.selfieImage }} style={styles.selfieThumb} />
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
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: SPACING.sm,
  },
  date: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  day: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  detailsContainer: {
    flexDirection: 'row',
    backgroundColor: COLORS.background,
    padding: SPACING.sm,
    borderRadius: BORDER_RADIUS.sm,
    marginTop: SPACING.xs,
  },
  timeBlock: {
    flex: 1,
  },
  hoursBlock: {
    alignItems: 'flex-end',
  },
  timeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textTertiary,
    marginBottom: 2,
  },
  timeValue: {
    ...TYPOGRAPHY.bodySmall,
    fontWeight: '500',
    color: COLORS.textPrimary,
  },
  selfieThumbContainer: {
    marginLeft: SPACING.sm,
    justifyContent: 'center',
    alignItems: 'center',
  },
  selfieThumb: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
});
