import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import dayjs from 'dayjs';
import Card from '../ui/Card';
import Button from '../ui/Button';
import Badge from '../ui/Badge';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';
import { Attendance } from '@/src/types';

interface AttendanceCardProps {
  attendance: Attendance | null;
  onCheckIn: () => void;
  onCheckOut: () => void;
  loading?: boolean;
}

export default function AttendanceCard({ attendance, onCheckIn, onCheckOut, loading }: AttendanceCardProps) {
  const today = dayjs().format('dddd, DD MMM YYYY');
  
  const renderStatus = () => {
    if (!attendance) {
      return (
        <View style={styles.actionContainer}>
          <Text style={styles.instruction}>You haven't checked in today</Text>
          <Button 
            title="Check In" 
            icon="time-outline" 
            onPress={onCheckIn} 
            loading={loading}
            fullWidth
            size="lg"
          />
        </View>
      );
    }

    if (attendance && !attendance.checkOut) {
      const checkInTime = dayjs(attendance.checkIn).format('hh:mm A');
      return (
        <View style={styles.actionContainer}>
          <View style={styles.timeRow}>
            <View>
              <Text style={styles.timeLabel}>Checked In At</Text>
              <Text style={styles.timeValue}>{checkInTime}</Text>
            </View>
            <Badge text="Working" variant="success" />
          </View>
          <Button 
            title="Check Out" 
            variant="outline"
            icon="log-out-outline" 
            onPress={onCheckOut} 
            loading={loading}
            fullWidth
            style={styles.checkoutBtn}
          />
        </View>
      );
    }

    if (attendance.checkOut) {
      const checkInTime = dayjs(attendance.checkIn).format('hh:mm A');
      const checkOutTime = dayjs(attendance.checkOut).format('hh:mm A');
      return (
        <View style={styles.completedContainer}>
          <Badge text="Completed" variant="info" style={styles.statusBadge} />
          <View style={styles.timeStats}>
            <View style={styles.statBox}>
              <Text style={styles.timeLabel}>Check In</Text>
              <Text style={styles.timeValue}>{checkInTime}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.timeLabel}>Check Out</Text>
              <Text style={styles.timeValue}>{checkOutTime}</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.timeLabel}>Total Hours</Text>
              <Text style={styles.timeValue}>{attendance.workHours?.toFixed(1) || '-'}h</Text>
            </View>
          </View>
        </View>
      );
    }
  };

  return (
    <Card shadow="md" style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.date}>{today}</Text>
        <Text style={styles.title}>Attendance</Text>
      </View>
      <View style={styles.divider} />
      {renderStatus()}
    </Card>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.lg,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  date: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.xs,
  },
  title: {
    ...TYPOGRAPHY.h3,
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginBottom: SPACING.lg,
  },
  actionContainer: {
    alignItems: 'center',
  },
  instruction: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    marginBottom: SPACING.md,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    width: '100%',
    marginBottom: SPACING.xl,
    paddingHorizontal: SPACING.sm,
  },
  timeLabel: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
  },
  timeValue: {
    ...TYPOGRAPHY.h4,
    color: COLORS.textPrimary,
  },
  checkoutBtn: {
    borderColor: COLORS.error,
  },
  completedContainer: {
    alignItems: 'center',
  },
  statusBadge: {
    marginBottom: SPACING.lg,
  },
  timeStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  statBox: {
    alignItems: 'center',
  },
});
