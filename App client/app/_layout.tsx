import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { ThemeProvider, useTheme } from '@/src/contexts/ThemeContext';
import { FeatureProvider } from '@/src/contexts/FeatureContext';
import { NotificationProvider } from '@/src/contexts/NotificationContext';
import LoadingScreen from '@/src/components/ui/LoadingScreen';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.preventAutoHideAsync().catch(() => {});

export const unstable_settings = {
  initialRouteName: '(auth)',
};

function RootNavigation() {
  const { isAuthenticated, isLoading, user } = useAuth();
  const { isDark, colors, themeKey } = useTheme();
  const segments = useSegments();
  const router = useRouter();

  useEffect(() => {
    if (isLoading) return;

    SplashScreen.hideAsync().catch(() => {});

    const inAuthGroup = segments[0] === '(auth)';
    const inSuperAdminGroup = segments[0] === '(super-admin)';
    const inAdminGroup = segments[0] === '(admin)';
    const inHrGroup = segments[0] === '(hr)';
    const inEmployeeGroup = segments[0] === '(employee)';

    const role = user?.role?.toLowerCase();
    const isSuperAdmin = role === 'super_admin';
    const isAdmin = role === 'admin';
    const isHR = role === 'hr';

    if (!isAuthenticated && !inAuthGroup) {
      router.replace('/(auth)/login');
      return;
    }

    if (isAuthenticated) {
      if (inAuthGroup) {
        // Redirect to correct portal after login
        if (isSuperAdmin) {
          router.replace('/(super-admin)');
        } else if (isAdmin) {
          router.replace('/(admin)');
        } else if (isHR) {
          router.replace('/(hr)');
        } else {
          router.replace('/(employee)');
        }
        return;
      }

      // Guard wrong-portal access
      if (inSuperAdminGroup && !isSuperAdmin) {
        router.replace(isAdmin ? '/(admin)' : isHR ? '/(hr)' : '/(employee)');
      } else if (inAdminGroup && !isAdmin && !isSuperAdmin) {
        router.replace(isHR ? '/(hr)' : '/(employee)');
      } else if (inHrGroup && !isHR && !isAdmin && !isSuperAdmin) {
        router.replace('/(employee)');
      } else if (inEmployeeGroup && (isSuperAdmin || isAdmin || isHR)) {
        router.replace(isSuperAdmin ? '/(super-admin)' : isAdmin ? '/(admin)' : '/(hr)');
      }
    }
  }, [isAuthenticated, isLoading, segments, user]);

  if (isLoading) {
    return <LoadingScreen message="Loading app..." />;
  }

  return (
    <>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
      />
      <Stack
        key={themeKey}
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(super-admin)" />
        <Stack.Screen name="(employee)" />
        <Stack.Screen name="(admin)" />
        <Stack.Screen name="(hr)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <NotificationProvider>
            <FeatureProvider>
              <RootNavigation />
            </FeatureProvider>
          </NotificationProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
