import React, { createContext, useContext, useState, useEffect } from 'react';
import * as SecureStore from 'expo-secure-store';
import { User, AuthTokens, LoginCredentials } from '@/src/types';
import { authService } from '@/src/services/auth.service';

interface AuthContextType {
  user: User | null;
  tokens: AuthTokens | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isHR: boolean;
  isEmployee: boolean;
  isManager: boolean;
  hasPermission: (key: string) => boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  updateUser: (user: User) => void;
}

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'validation'
  | 'forbidden'
  | 'rate_limit'
  | 'timeout'
  | 'network'
  | 'server'
  | 'unknown';

export class AuthError extends Error {
  code: AuthErrorCode;
  retryable: boolean;

  constructor(message: string, code: AuthErrorCode = 'unknown', retryable = false) {
    super(message);
    this.name = 'AuthError';
    this.code = code;
    this.retryable = retryable;
  }
}

function classifyMobileLoginError(error: any): AuthError {
  const status = error?.response?.status as number | undefined;
  const serverMessage = error?.response?.data?.message as string | undefined;

  if (status === 400 || status === 422) {
    return new AuthError(
      serverMessage || 'Please enter a valid email/username and password.',
      'validation',
      false
    );
  }
  if (status === 401) {
    return new AuthError(
      serverMessage === 'Invalid credentials' || !serverMessage
        ? 'Incorrect email/username or password. Please check your credentials and try again.'
        : serverMessage,
      'invalid_credentials',
      false
    );
  }
  if (status === 403) {
    return new AuthError(
      serverMessage || 'Your account is inactive or restricted. Please contact HR.',
      'forbidden',
      false
    );
  }
  if (status === 429) {
    return new AuthError(
      serverMessage || 'Too many sign-in attempts. Please wait a moment before retrying.',
      'rate_limit',
      true
    );
  }
  if (status && status >= 500) {
    return new AuthError(
      'The server encountered an issue. Please try again in a moment.',
      'server',
      true
    );
  }

  const msg = String(error?.message || '');
  if (error?.code === 'ECONNABORTED' || msg.toLowerCase().includes('timeout')) {
    return new AuthError(
      'Connection timed out. Please check your internet and tap Retry.',
      'timeout',
      true
    );
  }

  if (
    !error?.response ||
    msg.includes('Network Error') ||
    error?.code === 'ERR_NETWORK' ||
    error?.code === 'ECONNREFUSED'
  ) {
    return new AuthError(
      'Unable to reach the server. Check your Wi-Fi or mobile data and tap Retry.',
      'network',
      true
    );
  }

  return new AuthError(serverMessage || msg || 'Sign-in failed. Please try again.', 'unknown', false);
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tokens, setTokens] = useState<AuthTokens | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const initAuth = async () => {
    try {
      // Clear persistent session on cold launch so app always starts on Login page
      await SecureStore.deleteItemAsync('accessToken').catch(() => {});
      await SecureStore.deleteItemAsync('refreshToken').catch(() => {});
      await SecureStore.deleteItemAsync('savedUser').catch(() => {});
    } catch (error) {
      console.error('Error initializing auth on app launch', error);
    } finally {
      setTokens(null);
      setUser(null);
      setIsLoading(false);
    }
  };

  useEffect(() => {
    initAuth();
  }, []);

  const fetchProfile = async () => {
    try {
      const response = await authService.getProfile();
      if (response?.data) {
        setUser(response.data);
        await SecureStore.setItemAsync('savedUser', JSON.stringify(response.data));
      }
    } catch (error) {
      throw error;
    }
  };

  const login = async (credentials: LoginCredentials) => {
    try {
      const response = await authService.login(credentials);
      const payload = response?.data;
      if (!payload?.user || !payload?.accessToken) {
        throw new AuthError('Unexpected server response. Please try again.', 'server', true);
      }

      const { user: userData, accessToken, refreshToken } = payload;
      const newTokens = { accessToken, refreshToken };

      await SecureStore.setItemAsync('accessToken', accessToken);
      if (refreshToken) {
        await SecureStore.setItemAsync('refreshToken', refreshToken);
      }
      await SecureStore.setItemAsync('savedUser', JSON.stringify(userData));

      setTokens(newTokens);
      setUser(userData);
    } catch (error: any) {
      if (error instanceof AuthError) {
        throw error;
      }
      throw classifyMobileLoginError(error);
    }
  };

  const logout = async () => {
    setIsLoading(true);
    try {
      await authService.logout().catch(() => {});
    } catch (_) {
    } finally {
      await SecureStore.deleteItemAsync('accessToken').catch(() => {});
      await SecureStore.deleteItemAsync('refreshToken').catch(() => {});
      await SecureStore.deleteItemAsync('savedUser').catch(() => {});
      setTokens(null);
      setUser(null);
      setIsLoading(false);
    }
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
    SecureStore.setItemAsync('savedUser', JSON.stringify(updatedUser)).catch(() => {});
  };

  const userRole = user?.role?.toLowerCase();
  const isSuperAdmin = userRole === 'super_admin';
  const isAdmin = userRole === 'admin';
  const isHR = userRole === 'hr';
  const isEmployee = userRole === 'employee';
  const isManager =
    isSuperAdmin ||
    isAdmin ||
    isHR ||
    userRole === 'manager' ||
    user?.email === 'user.manager@akshay.com' ||
    !!user?.designation?.toLowerCase().includes('manager');

  const hasPermission = (permissionKey: string): boolean => {
    if (isSuperAdmin) return true;
    if (isAdmin) return true;
    if (user?.permissions && user.permissions[permissionKey] !== undefined) {
      return !!user.permissions[permissionKey];
    }
    if (isHR) {
      const hrDefaults: Record<string, boolean> = {
        manageEmployees: true,
        viewEmployees: true,
        manageAttendance: true,
        approveLeaves: true,
        manageLeaves: true,
        manageLeaveTypes: true,
        manageLeaveBalances: true,
        managePayroll: true,
        manageAnnouncements: true,
        manageHolidays: true,
        viewPolicies: true,
      };
      return !!hrDefaults[permissionKey];
    }
    return false;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tokens,
        isLoading,
        isAuthenticated: !!user,
        isSuperAdmin,
        isAdmin,
        isHR,
        isEmployee,
        isManager,
        hasPermission,
        login,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
