import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Tabs, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '@/src/contexts/ThemeContext';

export default function AdminLayout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        animation: 'fade',
        tabBarShowLabel: true,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textTertiary,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64 + (insets.bottom > 0 ? insets.bottom : 10),
          paddingBottom: insets.bottom > 0 ? insets.bottom : 10,
          paddingTop: 6,
          shadowColor: isDark ? '#000000' : '#0F172A',
          shadowOffset: { width: 0, height: -3 },
          shadowOpacity: isDark ? 0.35 : 0.05,
          shadowRadius: 8,
          elevation: 8,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
      }}
    >
      {/* 1. Dashboard Tab */}
      <Tabs.Screen
        name="index"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ color, focused }) => (
            <View style={[styles.tabIconWrap, focused && { backgroundColor: colors.primaryLight }]}>
              <Ionicons name={focused ? 'home' : 'home-outline'} size={20} color={focused ? colors.primary : (color ? String(color) : colors.textTertiary)} />
            </View>
          ),
        }}
      />

      {/* 2. HR Tab */}
      <Tabs.Screen
        name="hr"
        options={{
          title: 'HR',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'briefcase' : 'briefcase-outline'} size={22} color={color ? String(color) : colors.textTertiary} />
          ),
        }}
      />

      {/* 3. Center Floating Attendance Button */}
      <Tabs.Screen
        name="attendance"
        options={{
          title: 'Attendance',
          tabBarIcon: () => (
            <View style={[styles.floatingCenterBtn, { backgroundColor: colors.primary, shadowColor: colors.primary }]}>
              <Ionicons name="finger-print-outline" size={26} color="#FFFFFF" />
            </View>
          ),
        }}
        listeners={{
          tabPress: (e) => {
            e.preventDefault();
            router.push('/(admin)/attendance' as any);
          },
        }}
      />

      {/* 4. Managers Tab */}
      <Tabs.Screen
        name="managers"
        options={{
          title: 'Managers',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'people' : 'people-outline'} size={22} color={color ? String(color) : colors.textTertiary} />
          ),
        }}
      />

      {/* 5. More Tab */}
      <Tabs.Screen
        name="more"
        options={{
          title: 'More',
          tabBarIcon: ({ color, focused }) => (
            <Ionicons name={focused ? 'grid' : 'grid-outline'} size={22} color={color ? String(color) : colors.textTertiary} />
          ),
        }}
      />

      {/* Hidden sub-screens pushed onto stack */}
      <Tabs.Screen name="add-employee" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="employees" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="admin-leaves" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="admin-attendance" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="payroll" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="employee/[id]" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="departments" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="holidays" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="announcements" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="reports" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="admin-profile" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="subscription" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="roles-permissions" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="attendance-rules" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="government-policies" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="admin-helpdesk" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="ticket/[id]" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="features" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="audit-logs" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
      <Tabs.Screen name="designations" options={{ tabBarItemStyle: { display: 'none' }, tabBarButton: () => null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabIconWrap: {
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 14,
  },
  floatingCenterBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
  notifBadge: {
    position: 'absolute',
    top: -3,
    right: -6,
    backgroundColor: '#EF4444',
    borderRadius: 7,
    minWidth: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  notifBadgeText: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});
