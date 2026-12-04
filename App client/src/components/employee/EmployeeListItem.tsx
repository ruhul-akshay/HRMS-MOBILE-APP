import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import Avatar from '../ui/Avatar';
import { COLORS, SPACING, TYPOGRAPHY, BORDER_RADIUS } from '@/src/constants/theme';
import { User } from '@/src/types';

interface EmployeeListItemProps {
  employee: User;
  onPress?: (id: string) => void;
}

export default function EmployeeListItem({ employee, onPress }: EmployeeListItemProps) {
  const fullName = `${employee.firstName} ${employee.lastName}`;

  return (
    <Pressable 
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed
      ]}
      onPress={() => onPress && onPress(employee.id)}
    >
      <View style={styles.avatarContainer}>
        <Avatar uri={employee.avatarUrl} name={fullName} size="md" />
        <View style={[
          styles.statusDot, 
          { backgroundColor: employee.isActive ? COLORS.success : COLORS.error }
        ]} />
      </View>
      
      <View style={styles.infoContainer}>
        <Text style={styles.name} numberOfLines={1}>{fullName}</Text>
        <Text style={styles.designation} numberOfLines={1}>
          {employee.designation || 'Employee'}
        </Text>
      </View>
      
      {employee.departmentId && (
        <View style={styles.departmentBadge}>
          <Text style={styles.departmentText} numberOfLines={1}>
            Dep: {employee.departmentId}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    padding: SPACING.md,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  pressed: {
    opacity: 0.7,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: SPACING.md,
  },
  statusDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: COLORS.surface,
  },
  infoContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  name: {
    ...TYPOGRAPHY.label,
    color: COLORS.textPrimary,
  },
  designation: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  departmentBadge: {
    backgroundColor: COLORS.background,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 4,
    borderRadius: BORDER_RADIUS.sm,
    marginLeft: SPACING.sm,
    maxWidth: 80,
  },
  departmentText: {
    ...TYPOGRAPHY.caption,
    fontSize: 10,
    color: COLORS.textTertiary,
  },
});
