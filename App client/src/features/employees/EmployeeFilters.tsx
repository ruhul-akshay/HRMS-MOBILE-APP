import React from 'react';
import { View, Text, StyleSheet, TextInput, Pressable, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, SPACING, BORDER_RADIUS, TYPOGRAPHY } from '@/src/constants/theme';

export interface EmployeeFiltersProps {
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  departments: string[];
  selectedDept: string;
  onDeptChange?: (dept: string) => void;
  onSelectDept?: (dept: string) => void;
  sortBy?: string;
  onSelectSort?: (sort: any) => void;
}

export default function EmployeeFilters({
  searchQuery,
  onSearchChange,
  departments,
  selectedDept,
  onDeptChange,
  onSelectDept,
  sortBy,
  onSelectSort,
}: EmployeeFiltersProps) {
  const handleDeptSelect = onSelectDept || onDeptChange || (() => {});
  return (
    <View style={styles.container}>
      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
        <TextInput
          style={styles.input}
          placeholder="Search employees..."
          placeholderTextColor={COLORS.textSecondary}
          value={searchQuery}
          onChangeText={onSearchChange}
        />
        {searchQuery ? (
          <Pressable onPress={() => onSearchChange?.('')}>
            <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
          </Pressable>
        ) : null}
      </View>
      
      {Array.isArray(departments) && departments.length > 0 && (
        <ScrollView 
          horizontal 
          showsHorizontalScrollIndicator={false}
          style={styles.deptScroll}
          contentContainerStyle={styles.deptContent}
        >
          {departments.map((dept) => {
            const isActive = selectedDept === dept;
            return (
              <Pressable
                key={dept}
                style={[styles.deptChip, isActive && styles.deptChipActive]}
                onPress={() => handleDeptSelect(dept)}
              >
                <Text style={[styles.deptText, isActive && styles.deptTextActive]}>
                  {dept}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: BORDER_RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 10,
    gap: SPACING.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  input: {
    flex: 1,
    ...TYPOGRAPHY.body,
    color: COLORS.textPrimary,
    padding: 0,
  },
  deptScroll: {
    flexGrow: 0,
  },
  deptContent: {
    gap: SPACING.sm,
    paddingHorizontal: 2,
  },
  deptChip: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  deptChipActive: {
    backgroundColor: COLORS.primaryLight,
    borderColor: COLORS.primary,
  },
  deptText: {
    ...TYPOGRAPHY.caption,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  deptTextActive: {
    color: COLORS.primary,
    fontWeight: '700',
  },
});
