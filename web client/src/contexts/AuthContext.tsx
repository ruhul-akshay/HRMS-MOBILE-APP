import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User, LoginCredentials } from '@/types';
import api from '@/services/api';

export const DEMO_ACCOUNTS: Record<string, { email: string; password: string; role: 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee'; label: string }> = {
  super_admin: { email: 'superadmin@akshay.com', password: '123456', role: 'super_admin', label: 'Super Admin' },
  admin: { email: 'admin@akshay.com', password: '123456', role: 'admin', label: 'Admin' },
  hr: { email: 'hr@akshay.com', password: '123456', role: 'hr', label: 'HR (Step 2)' },
  manager: { email: 'user.manager@akshay.com', password: '123456', role: 'manager', label: 'Manager (Step 1)' },
  employee: { email: 'user@akshay.com', password: '123456', role: 'employee', label: 'User (Employee)' },
};

export const getRedirectPathForUser = (user: User | null): string => {
  if (!user) return '/login';
  const role = user.role?.toLowerCase();
  if (role === 'super_admin') return '/super-admin';
  if (role === 'admin') return '/admin';
  if (role === 'hr') return '/hr';

  const isManager =
    role === 'manager' ||
    user.email === 'user.manager@akshay.com' ||
    !!user.designation?.toLowerCase().includes('manager');

  if (isManager) return '/admin';
  return '/employee';
};

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isSuperAdmin: boolean;
  isAdmin: boolean;
  isHR: boolean;
  isEmployee: boolean;
  isManager: boolean;
  hasPermission: (key: string) => boolean;
  login: (credentials: LoginCredentials) => Promise<User>;
  switchRole: (role: 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee') => Promise<User>;
  logout: () => void;
  updateUser: (user: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export type AuthErrorCode =
  | 'invalid_credentials'
  | 'validation'
  | 'forbidden'
  | 'rate_limit'
  | 'offline'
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

function classifyLoginError(err: any): AuthError {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return new AuthError(
      'You appear to be offline. Please check your internet connection and try again.',
      'offline',
      true
    );
  }

  const status = err?.response?.status as number | undefined;
  const serverMessage = err?.response?.data?.message as string | undefined;

  if (status === 400 || status === 422) {
    return new AuthError(
      serverMessage || 'Please enter a valid email/employee ID and password.',
      'validation',
      false
    );
  }
  if (status === 401) {
    return new AuthError(
      serverMessage === 'Invalid credentials' || !serverMessage
        ? 'Incorrect email/employee ID or password. Please check your details and try again.'
        : serverMessage,
      'invalid_credentials',
      false
    );
  }
  if (status === 403) {
    return new AuthError(
      serverMessage || 'Your account is currently inactive or restricted. Please contact HR.',
      'forbidden',
      false
    );
  }
  if (status === 429) {
    return new AuthError(
      serverMessage || 'Too many sign-in attempts. Please wait a moment and try again.',
      'rate_limit',
      true
    );
  }
  if (status && status >= 500) {
    return new AuthError(
      'The server encountered an unexpected error. Please try again in a moment.',
      'server',
      true
    );
  }

  const msg = String(err?.message || '');
  if (err?.code === 'ECONNABORTED' || msg.toLowerCase().includes('timeout')) {
    return new AuthError(
      'The request timed out. Please check your connection and try again.',
      'timeout',
      true
    );
  }

  if (err?.code === 'ERR_NETWORK' || !err?.response) {
    return new AuthError(
      'Unable to reach the HRMS server. Please check your connection or try again shortly.',
      'network',
      true
    );
  }

  return new AuthError(serverMessage || msg || 'Sign-in failed. Please try again.', 'unknown', false);
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const sessionUserStr = sessionStorage.getItem('savedUser');
        const sessionToken = sessionStorage.getItem('accessToken');

        if (sessionUserStr && sessionToken) {
          const parsedUser = JSON.parse(sessionUserStr);
          setUser(parsedUser);
          api.defaults.headers.common['Authorization'] = `Bearer ${sessionToken}`;

          // Verify token and refresh user profile dynamically from backend
          try {
            const meRes = await api.get('/auth/me');
            if (meRes.data?.data) {
              const freshUser: User = {
                ...meRes.data.data,
                id: meRes.data.data.id || meRes.data.data._id,
              };
              setUser(freshUser);
              sessionStorage.setItem('savedUser', JSON.stringify(freshUser));
            }
          } catch (verifyErr: any) {
            if (verifyErr?.response?.status === 401) {
              console.warn('[AuthContext] Session invalid or expired. Logging out.');
              logout();
            }
          }
        } else {
          logout();
        }
      } catch (e) {
        console.error('Failed to load user session', e);
        logout();
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials: LoginCredentials): Promise<User> => {
    const id = (credentials.email || credentials.username || '').trim();
    const password = credentials.password || '';

    try {
      // Dynamic backend login API call
      const res = await api.post('/auth/login', {
        email: id,
        password,
      });

      const payload = res.data?.data;
      if (!payload?.user || !payload?.accessToken) {
        throw new AuthError('Unexpected server response during sign-in. Please try again.', 'server', true);
      }

      const { user: rawUser, accessToken, refreshToken } = payload;
      const userData: User = {
        ...rawUser,
        id: rawUser.id || rawUser._id,
      };

      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('savedUser');
      sessionStorage.setItem('accessToken', accessToken);
      if (refreshToken) {
        sessionStorage.setItem('refreshToken', refreshToken);
      }
      sessionStorage.setItem('savedUser', JSON.stringify(userData));
      api.defaults.headers.common['Authorization'] = `Bearer ${accessToken}`;

      setUser(userData);
      return userData;
    } catch (err: any) {
      if (err instanceof AuthError) {
        throw err;
      }
      console.error('[AuthContext] Login API call failed:', err);
      throw classifyLoginError(err);
    }
  };

  const switchRole = async (role: 'super_admin' | 'admin' | 'hr' | 'manager' | 'employee'): Promise<User> => {
    const creds = DEMO_ACCOUNTS[role];
    if (!creds) {
      throw new Error(`Invalid role: ${role}`);
    }
    return await login({ email: creds.email, password: creds.password });
  };

  const logout = () => {
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem('savedUser');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    localStorage.removeItem('savedUser');
    delete api.defaults.headers.common['Authorization'];
    setUser(null);
  };

  const updateUser = (updatedUser: User) => {
    const normalized: User = {
      ...updatedUser,
      id: updatedUser.id || updatedUser._id || '',
    };
    setUser(normalized);
    sessionStorage.setItem('savedUser', JSON.stringify(normalized));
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
        isLoading,
        isAuthenticated: !!user,
        isSuperAdmin,
        isAdmin,
        isHR,
        isEmployee,
        isManager,
        hasPermission,
        login,
        switchRole,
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
