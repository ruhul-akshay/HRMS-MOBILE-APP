import React from 'react';
import { View, Text, StyleSheet, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

export interface QuickActionItem {
  id: string;
  title: string;
  icon: string;
  color: string;
  bg: string;
  onPress: () => void;
}

export interface QuickActionsGridProps {
  actions: QuickActionItem[];
}

export default function QuickActionsGrid({ actions }: QuickActionsGridProps) {
  if (!Array.isArray(actions) || actions.length === 0) return null;

  return (
    <View style={styles.grid}>
      {actions.map((action) => (
        <Pressable
          key={action.id}
          style={({ pressed }) => [
            styles.itemCard,
            pressed && styles.itemCardPressed,
          ]}
          onPress={action.onPress}
        >
          {/* Centered Squircle Icon */}
          <View style={[styles.iconBox, { backgroundColor: action.bg }]}>
            <Ionicons name={action.icon as any} size={22} color={action.color} />
          </View>

          {/* Title with subtle chevron */}
          <View style={styles.labelWrapper}>
            <Text style={styles.label} numberOfLines={2}>
              {action.title}
            </Text>
            <Ionicons name="chevron-forward" size={10} color="#94A3B8" style={{ marginTop: 2, marginLeft: 2 }} />
          </View>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'space-between',
    paddingHorizontal: 4,
    marginTop: 10,
  },
  itemCard: {
    width: '23%',
    minWidth: 74,
    backgroundColor: '#F8FAFC',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F1F5F9',
    paddingVertical: 14,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemCardPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.95 }],
    backgroundColor: '#F1F5F9',
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  labelWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
    lineHeight: 14,
  },
});
