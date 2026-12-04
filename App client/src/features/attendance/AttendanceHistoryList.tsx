import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Attendance } from '@/src/types';
import AttendanceListItem from '@/src/components/attendance/AttendanceListItem';
import { COLORS, SPACING, TYPOGRAPHY } from '@/src/constants/theme';

export interface AttendanceHistoryListProps {
  records: Attendance[];
  onItemPress?: (record: Attendance) => void;
}

export default function AttendanceHistoryList({ records, onItemPress }: AttendanceHistoryListProps) {
  if (!Array.isArray(records) || records.length === 0) {
    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>No attendance records found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.listContainer}>
      {records.map((item, index) => (
        <Pressable
          key={item._id || item.id || index.toString()}
          onPress={() => onItemPress?.(item)}
          style={({ pressed }) => [
            styles.recordContainer,
            pressed && styles.pressed,
          ]}
        >
          <AttendanceListItem attendance={item} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  listContainer: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xl,
  },
  recordContainer: {
    marginBottom: SPACING.md,
  },
  pressed: {
    opacity: 0.7,
  },
  emptyContainer: {
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    ...TYPOGRAPHY.body,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
});
