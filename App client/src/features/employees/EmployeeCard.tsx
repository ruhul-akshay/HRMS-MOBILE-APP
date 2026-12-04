import React from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';
import StatusBadge from '@/src/components/common/StatusBadge';

export interface EmployeeInfo {
  id: string;
  name: string;
  role: string;
  department: string;
  status: string;
  email: string;
  employeeId: string;
  avatar?: string;
  phone?: string;
}

export interface EmployeeCardProps {
  employee: EmployeeInfo;
  onPress?: () => void;
}

export default function EmployeeCard({ employee, onPress }: EmployeeCardProps) {
  if (!employee) return null;

  return (
    <Pressable
      style={({ pressed }) => [styles.card, pressed && { opacity: 0.9, transform: [{ scale: 0.99 }] }]}
      onPress={onPress}
      disabled={!onPress}
    >
      <Image 
        source={{ uri: employee.avatar || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150' }} 
        style={styles.avatar} 
      />

      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>{employee.name}</Text>
        <Text style={styles.role} numberOfLines={1}>{employee.role}</Text>
        <Text style={styles.dept} numberOfLines={1}>{employee.department}</Text>
      </View>

      <StatusBadge status={employee.status.toLowerCase() as any} customLabel={employee.status}
      />

      {onPress && (
        <Ionicons name="chevron-forward" size={18} color={COLORS.textSecondary} style={styles.arrow} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.03,
    shadowRadius: 6,
    elevation: 1.5,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  info: {
    flex: 1,
    marginLeft: SPACING.md,
    marginRight: SPACING.sm,
  },
  name: {
    ...TYPOGRAPHY.body,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  role: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    marginTop: 2,
    fontWeight: '500',
  },
  dept: {
    ...TYPOGRAPHY.caption,
    fontSize: 11,
    color: COLORS.textSecondary,
    marginTop: 1,
  },
  arrow: {
    marginLeft: SPACING.xs,
  },
});
