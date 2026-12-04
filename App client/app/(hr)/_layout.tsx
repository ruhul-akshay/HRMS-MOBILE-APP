import React from 'react';
import { Tabs } from 'expo-router';
import HRTabBar from '@/src/components/navigation/HRTabBar';

export default function HRLayout() {
  return (
    <Tabs
      tabBar={(props) => <HRTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        animation: 'fade',
      }}
    >
      {/* 1. HR Operations Dashboard */}
      <Tabs.Screen name="index" options={{ title: 'Dashboard' }} />

      {/* 2. Employees Tab (HR controls Employees) */}
      <Tabs.Screen name="employees" options={{ title: 'Employees' }} />

      {/* 3. Center Floating Attendance Button */}
      <Tabs.Screen name="attendance" options={{ title: 'Attendance' }} />

      {/* 4. Managers Tab (HR controls Managers & their teams) */}
      <Tabs.Screen name="managers" options={{ title: 'Managers' }} />

      {/* 5. More / Operations Tab */}
      <Tabs.Screen name="more" options={{ title: 'More' }} />

      {/* Sub-screens pushed onto HR navigation stack: hidden from bottom tab bar */}
      <Tabs.Screen name="features" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="add-employee" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="admin-leaves" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="admin-attendance" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="attendance-rules" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="admin-helpdesk" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="reports" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="payroll" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="departments" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="holidays" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="announcements" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="government-policies" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="admin-profile" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="employee/[id]" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
      <Tabs.Screen name="ticket/[id]" options={{ tabBarItemStyle: { display: 'none' }, tabBarStyle: { display: 'none' } }} />
    </Tabs>
  );
}
