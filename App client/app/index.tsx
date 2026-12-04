import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '@/src/contexts/AuthContext';
import LoadingScreen from '@/src/components/ui/LoadingScreen';

export default function Index() {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return <LoadingScreen message="Loading app..." />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  const role = user?.role?.toLowerCase();
  if (role === 'super_admin') {
    return <Redirect href="/(super-admin)" />;
  } else if (role === 'admin') {
    return <Redirect href="/(admin)" />;
  } else if (role === 'hr') {
    return <Redirect href="/(hr)" />;
  } else {
    return <Redirect href="/(employee)" />;
  }
}
