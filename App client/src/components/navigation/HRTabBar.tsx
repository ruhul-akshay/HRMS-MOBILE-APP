import React from 'react';
import { View, Text, StyleSheet, Pressable, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '@/src/contexts/ThemeContext';

interface TabConfig {
  name: string;
  label: string;
  iconActive: keyof typeof Ionicons.glyphMap;
  iconInactive: keyof typeof Ionicons.glyphMap;
  isCenterFab?: boolean;
}

const HR_VISIBLE_TABS: TabConfig[] = [
  {
    name: 'index',
    label: 'Dashboard',
    iconActive: 'home',
    iconInactive: 'home-outline',
  },
  {
    name: 'employees',
    label: 'Employees',
    iconActive: 'people',
    iconInactive: 'people-outline',
  },
  {
    name: 'attendance',
    label: 'Attendance',
    iconActive: 'finger-print',
    iconInactive: 'finger-print-outline',
    isCenterFab: true,
  },
  {
    name: 'managers',
    label: 'Managers',
    iconActive: 'briefcase',
    iconInactive: 'briefcase-outline',
  },
  {
    name: 'more',
    label: 'More',
    iconActive: 'grid',
    iconInactive: 'grid-outline',
  },
];

export default function HRTabBar({ state, descriptors, insets, emitter, navigateToTab }: any) {
  const router = useRouter();
  const { colors, isDark } = useTheme();

  // Find the currently active route
  const currentRoute = state.routes[state.index];
  const currentRouteName = currentRoute?.name;

  // If currently on a sub-screen (like payroll, reports, features, add-employee, etc.),
  // do NOT show the bottom tab bar.
  const isMainTab = HR_VISIBLE_TABS.some((tab) => tab.name === currentRouteName);
  if (!isMainTab) {
    return null;
  }

  const bottomPadding = insets?.bottom > 0 ? insets.bottom : (Platform.OS === 'ios' ? 24 : 10);

  return (
    <View
      style={[
        styles.tabBarContainer,
        {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          paddingBottom: bottomPadding,
          shadowColor: isDark ? '#000000' : '#0F172A',
        },
      ]}
    >
      {HR_VISIBLE_TABS.map((tab) => {
        const isFocused = currentRouteName === tab.name;

        const handlePress = () => {
          const route = state.routes.find((r: any) => r.name === tab.name);
          if (!route) return;

          if (emitter?.emit) {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (event?.defaultPrevented) return;
          }

          if (!isFocused) {
            if (typeof navigateToTab === 'function') {
              navigateToTab(route.key);
            } else {
              router.navigate(`/(hr)/${tab.name === 'index' ? '' : tab.name}` as any);
            }
          }
        };

        if (tab.isCenterFab) {
          return (
            <View key={tab.name} style={styles.centerTabSlot}>
              <Pressable
                onPress={handlePress}
                style={({ pressed }) => [
                  styles.centerFabBtn,
                  {
                    borderColor: colors.surface,
                    shadowColor: colors.primary,
                    transform: [{ scale: pressed ? 0.93 : 1 }],
                  },
                ]}
                hitSlop={12}
              >
                <LinearGradient
                  colors={isFocused ? ['#1E1B4B', '#4F46E5'] : [colors.primary, '#6366F1']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.centerFabGradient}
                >
                  <Ionicons name="finger-print-outline" size={26} color="#FFFFFF" />
                </LinearGradient>
              </Pressable>
              <Text
                style={[
                  styles.centerTabLabel,
                  {
                    color: isFocused ? colors.primary : colors.textSecondary,
                    fontWeight: isFocused ? '800' : '600',
                  },
                ]}
              >
                {tab.label}
              </Text>
            </View>
          );
        }

        return (
          <Pressable
            key={tab.name}
            onPress={handlePress}
            style={styles.tabItem}
            hitSlop={8}
          >
            <View
              style={[
                styles.iconWrap,
                isFocused && [
                  styles.activePill,
                  { backgroundColor: colors.primaryLight },
                ],
              ]}
            >
              <Ionicons
                name={isFocused ? tab.iconActive : tab.iconInactive}
                size={22}
                color={isFocused ? colors.primary : colors.textTertiary}
              />
            </View>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: isFocused ? colors.primary : colors.textSecondary,
                  fontWeight: isFocused ? '700' : '500',
                },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-around',
    paddingTop: 8,
    borderTopWidth: 1,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 2,
  },
  iconWrap: {
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activePill: {
    borderRadius: 14,
  },
  tabLabel: {
    fontSize: 11,
    marginTop: 3,
    letterSpacing: -0.2,
  },
  centerTabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -22,
  },
  centerFabBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.38,
    shadowRadius: 8,
    elevation: 8,
  },
  centerFabGradient: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTabLabel: {
    fontSize: 10.5,
    marginTop: 4,
    letterSpacing: -0.2,
  },
});
