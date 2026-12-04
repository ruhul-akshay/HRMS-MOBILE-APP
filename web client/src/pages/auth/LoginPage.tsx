import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  Lock,
  Mail,
  ArrowRight,
  Eye,
  EyeOff,
  Sun,
  Moon,
  ShieldCheck,
  CheckCircle2,
  Clock,
  Users,
  AlertCircle,
  WifiOff,
  RefreshCw,
  X,
  BadgeCheck,
  KeyRound,
} from 'lucide-react';
import { useAuth, AuthError, type AuthErrorCode, getRedirectPathForUser } from '@/contexts/AuthContext';
import { useTheme } from '@/contexts/ThemeContext';
import { useToast } from '@/contexts/ToastContext';

const REMEMBERED_ID_KEY = 'hrms_remembered_identifier';

interface FieldErrors {
  identifier?: string;
  password?: string;
}

interface BannerError {
  message: string;
  code: AuthErrorCode;
  retryable: boolean;
}

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return { greeting: 'Good morning', tagline: 'Ready to kick off a productive day?' };
  if (hour < 17) return { greeting: 'Good afternoon', tagline: 'Pick up right where your team left off.' };
  return { greeting: 'Good evening', tagline: 'Wrapping up or checking in? Welcome back.' };
}

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, login } = useAuth();
  const { isDark, toggleMode } = useTheme();
  const { success, error: toastError } = useToast();

  const identifierInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);

  const [identifier, setIdentifier] = useState(() => localStorage.getItem(REMEMBERED_ID_KEY) || '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem(REMEMBERED_ID_KEY)));
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [bannerError, setBannerError] = useState<BannerError | null>(null);
  const [focusedField, setFocusedField] = useState<'identifier' | 'password' | null>(null);

  const { greeting, tagline } = useMemo(() => getTimeGreeting(), []);

  const identifierMode = useMemo(() => {
    const trimmed = identifier.trim();
    if (!trimmed) return 'default';
    return trimmed.includes('@') ? 'email' : 'empId';
  }, [identifier]);

  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getRedirectPathForUser(user), { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOffline(false);
      setBannerError((prev) => (prev?.code === 'offline' ? null : prev));
    };
    const handleOffline = () => setIsOffline(true);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handlePasswordKeyCheck = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  const validateFields = (): boolean => {
    const nextErrors: FieldErrors = {};
    const trimmed = identifier.trim();

    if (!trimmed) {
      nextErrors.identifier = 'Work email or employee ID is required.';
    } else if (trimmed.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      nextErrors.identifier = 'Please enter a valid email address (e.g. name@company.com).';
    }

    if (!password) {
      nextErrors.password = 'Password is required.';
    }

    setFieldErrors(nextErrors);

    if (nextErrors.identifier) {
      identifierInputRef.current?.focus();
      return false;
    }
    if (nextErrors.password) {
      passwordInputRef.current?.focus();
      return false;
    }
    return true;
  };

  const performLogin = async () => {
    if (isLoading) return;
    setBannerError(null);

    if (!validateFields()) {
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setBannerError({
        message: 'You are currently offline. Reconnect to the internet and try again.',
        code: 'offline',
        retryable: true,
      });
      return;
    }

    const trimmed = identifier.trim();
    setIsLoading(true);
    try {
      if (rememberMe) {
        localStorage.setItem(REMEMBERED_ID_KEY, trimmed);
      } else {
        localStorage.removeItem(REMEMBERED_ID_KEY);
      }

      const loggedUser = await login({ email: trimmed, password });
      success(`Welcome back, ${loggedUser.firstName || 'User'}!`);
      navigate(getRedirectPathForUser(loggedUser), { replace: true });
    } catch (err: any) {
      const authErr =
        err instanceof AuthError
          ? err
          : new AuthError(
              err?.message || 'Sign-in failed. Please verify your credentials and try again.',
              'unknown',
              false
            );

      setBannerError({
        message: authErr.message,
        code: authErr.code,
        retryable: authErr.retryable,
      });
      toastError(authErr.message);

      if (authErr.code === 'invalid_credentials') {
        passwordInputRef.current?.focus();
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void performLogin();
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 grid lg:grid-cols-12 transition-colors duration-300">
      {/* LEFT SHOWCASE PANEL (Desktop lg+) */}
      <div className="hidden lg:flex lg:col-span-6 xl:col-span-7 relative overflow-hidden bg-slate-950 text-white flex-col justify-between p-8 xl:p-14">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-indigo-600/30 blur-[110px]" />
          <div className="absolute bottom-[-120px] right-[-80px] w-[420px] h-[420px] rounded-full bg-violet-600/25 blur-[110px]" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] rounded-full bg-sky-500/10 blur-[90px]" />
          <div
            className="absolute inset-0 opacity-[0.07]"
            style={{
              backgroundImage:
                'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
              backgroundSize: '42px 42px',
            }}
          />
        </div>

        {/* Top Brand Bar */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-indigo-500 via-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-indigo-500/30 ring-1 ring-white/20 shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight block leading-tight">
                Akshay HRMS
              </span>
              <span className="text-[11px] uppercase tracking-[0.18em] text-indigo-300/80 font-medium">
                People & Operations Suite
              </span>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/5 border border-white/10 backdrop-blur-md text-xs text-slate-300 shrink-0">
            <span
              className={`w-2 h-2 rounded-full ${
                isOffline ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
              }`}
            />
            <span>{isOffline ? 'Offline' : 'Workspace Online'}</span>
          </div>
        </div>

        {/* Center Editorial Hero + Floating Bento Cards */}
        <div className="relative z-10 my-auto py-8 max-w-2xl mx-auto w-full">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/25 text-indigo-200 text-xs font-medium mb-5">
            <BadgeCheck className="w-3.5 h-3.5 text-indigo-300 shrink-0" />
            <span>Unified Attendance, Payroll & 2-Tier Approvals</span>
          </div>

          <h1 className="text-3xl xl:text-5xl font-extrabold tracking-tight leading-[1.12] text-white">
            Where modern teams stay{' '}
            <span className="bg-gradient-to-r from-indigo-300 via-violet-200 to-sky-300 bg-clip-text text-transparent">
              effortlessly in sync.
            </span>
          </h1>

          <p className="mt-4 text-sm xl:text-base text-slate-300/85 max-w-lg leading-relaxed">
            One calm, intelligent command center for daily check-ins, automated leave workflows,
            transparent payslips, and people analytics.
          </p>

          <div className="mt-8 xl:mt-10 grid grid-cols-12 gap-4 items-stretch">
            <div className="col-span-7 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-xl p-4 xl:p-5 shadow-2xl animate-float-slow">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-white truncate">Smart Attendance</p>
                    <p className="text-[11px] text-slate-400 truncate">Real-time shift sync</p>
                  </div>
                </div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/20 shrink-0">
                  98.4% On-Time
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-300">
                  <span>Daily Check-ins</span>
                  <span className="font-semibold text-white">Active</span>
                </div>
                <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full w-[86%] rounded-full bg-gradient-to-r from-indigo-400 via-violet-400 to-emerald-400" />
                </div>
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span>Geo & Web Punch</span>
                  <span>Auto Regularization</span>
                </div>
              </div>
            </div>

            <div className="col-span-5 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-xl p-4 xl:p-5 shadow-2xl animate-float-delayed flex flex-col justify-between">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-300 shrink-0">
                  <Users className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white truncate">2-Tier Flow</p>
                  <p className="text-[11px] text-slate-400 truncate">Instant routing</p>
                </div>
              </div>

              <div className="space-y-2 my-1">
                <div className="flex items-center gap-2 text-xs text-slate-200 bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">Step 1 · Manager</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-200 bg-white/5 px-2.5 py-1.5 rounded-lg border border-white/5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                  <span className="truncate">Step 2 · HR Final</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Trust Footer */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-white/10 text-xs text-slate-400">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-indigo-400" />
              Role-Based Access
            </span>
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-violet-400" />
              JWT Encrypted Sessions
            </span>
          </div>
          <span>© {new Date().getFullYear()} Akshay HRMS</span>
        </div>
      </div>

      {/* RIGHT LOGIN WORKSPACE (All devices) */}
      <div className="lg:col-span-6 xl:col-span-5 relative flex flex-col justify-between min-h-[100dvh] px-4 py-5 sm:px-8 sm:py-7 lg:px-10 xl:px-14 bg-slate-50 sm:bg-slate-100/70 lg:bg-white dark:bg-slate-950 lg:dark:bg-slate-900 lg:border-l border-slate-200/80 dark:border-slate-800">
        {/* Subtle ambient gradient on mobile/tablet */}
        <div className="lg:hidden pointer-events-none fixed inset-0 overflow-hidden">
          <div className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 w-72 h-72 rounded-full bg-violet-500/10 dark:bg-violet-500/15 blur-3xl" />
        </div>

        {/* Top Utility Row */}
        <div className="relative z-10 flex items-center justify-between gap-3 w-full max-w-md lg:max-w-none mx-auto">
          <div className="flex lg:hidden items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-600/25 shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <span className="font-bold text-base tracking-tight text-slate-900 dark:text-white block leading-none">
                Akshay HRMS
              </span>
              <span className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                Enterprise Suite
              </span>
            </div>
          </div>

          <div className="hidden lg:block text-xs font-medium text-slate-400 dark:text-slate-500">
            Enterprise Portal
          </div>

          <button
            type="button"
            onClick={toggleMode}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 shadow-xs transition-colors cursor-pointer"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-indigo-500" />
                <span>Dark</span>
              </>
            )}
          </button>
        </div>

        {/* Center Card / Form Container */}
        <div className="relative z-10 w-full max-w-md mx-auto my-auto py-5 sm:py-8 animate-fade-slide-up">
          <div className="sm:bg-white sm:dark:bg-slate-900 lg:bg-transparent lg:dark:bg-transparent sm:rounded-3xl sm:border sm:border-slate-200/80 sm:dark:border-slate-800 lg:border-0 sm:shadow-xl sm:shadow-slate-200/50 sm:dark:shadow-none lg:shadow-none sm:p-8 lg:p-0">
            {/* Offline Connectivity Notice */}
            {isOffline && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-800 dark:text-amber-200 text-xs font-medium"
              >
                <WifiOff className="w-4 h-4 shrink-0" />
                <span>You are offline. Reconnect to sign in.</span>
              </div>
            )}

            <div className="mb-6 sm:mb-7">
              <p className="text-xs font-semibold uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mb-1.5">
                {greeting}
              </p>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Sign in to your workspace
              </h2>
              <p className="mt-1.5 text-sm text-slate-500 dark:text-slate-400">{tagline}</p>

              {/* Compact Feature Pills on Mobile/Tablet (< lg) */}
              <div className="flex lg:hidden flex-wrap items-center gap-1.5 mt-3.5">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-medium">
                  <Clock className="w-3 h-3" /> Attendance
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 text-[11px] font-medium">
                  <Users className="w-3 h-3" /> 2-Tier Approvals
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-[11px] font-medium">
                  <ShieldCheck className="w-3 h-3" /> Payroll
                </span>
              </div>
            </div>

            {/* Inline Server/Network Error Banner */}
            {bannerError && (
              <div
                role="alert"
                aria-live="assertive"
                className="mb-5 flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 text-rose-700 dark:text-rose-200 text-xs sm:text-sm animate-shake"
              >
                {bannerError.code === 'offline' || bannerError.code === 'network' ? (
                  <WifiOff className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                )}
                <div className="flex-1 space-y-2">
                  <p className="leading-relaxed font-medium">{bannerError.message}</p>
                  {bannerError.retryable && (
                    <button
                      type="button"
                      onClick={() => void performLogin()}
                      disabled={isLoading}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Retry Sign In</span>
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setBannerError(null)}
                  aria-label="Dismiss error"
                  className="p-1 text-rose-400 hover:text-rose-600 dark:hover:text-rose-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5" noValidate>
              {/* Identifier Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-identifier"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Work Email or Employee ID
                  </label>
                  {identifierMode !== 'default' && (
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300">
                      {identifierMode === 'email' ? 'Email' : 'Employee ID'}
                    </span>
                  )}
                </div>

                <div
                  className={`relative flex items-center min-h-[48px] rounded-2xl border transition-all duration-200 ${
                    fieldErrors.identifier
                      ? 'border-rose-500 ring-4 ring-rose-500/10 bg-rose-50/30 dark:bg-rose-950/20'
                      : focusedField === 'identifier'
                        ? 'border-indigo-500 ring-4 ring-indigo-500/10 bg-white dark:bg-slate-800/90'
                        : 'border-slate-200 dark:border-slate-700/80 bg-white sm:bg-slate-50/80 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <Mail
                    className={`w-4 h-4 ml-3.5 shrink-0 transition-colors ${
                      fieldErrors.identifier
                        ? 'text-rose-500'
                        : focusedField === 'identifier'
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-400'
                    }`}
                  />
                  <input
                    ref={identifierInputRef}
                    id="login-identifier"
                    type="text"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    aria-invalid={Boolean(fieldErrors.identifier)}
                    aria-describedby={fieldErrors.identifier ? 'identifier-error' : undefined}
                    value={identifier}
                    onFocus={() => setFocusedField('identifier')}
                    onBlur={() => setFocusedField(null)}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (fieldErrors.identifier) {
                        setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                      }
                      if (bannerError) setBannerError(null);
                    }}
                    placeholder="name@company.com or EMP001"
                    className="w-full px-3 py-3 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-base sm:text-sm focus:outline-none"
                  />
                  {identifier && (
                    <button
                      type="button"
                      onClick={() => {
                        setIdentifier('');
                        identifierInputRef.current?.focus();
                      }}
                      aria-label="Clear email or employee ID"
                      className="mr-2.5 p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {fieldErrors.identifier && (
                  <p
                    id="identifier-error"
                    className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.identifier}</span>
                  </p>
                )}
              </div>

              {/* Password Input */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Password
                  </label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 hover:underline transition-colors py-0.5"
                  >
                    Forgot password?
                  </Link>
                </div>

                <div
                  className={`relative flex items-center min-h-[48px] rounded-2xl border transition-all duration-200 ${
                    fieldErrors.password
                      ? 'border-rose-500 ring-4 ring-rose-500/10 bg-rose-50/30 dark:bg-rose-950/20'
                      : focusedField === 'password'
                        ? 'border-indigo-500 ring-4 ring-indigo-500/10 bg-white dark:bg-slate-800/90'
                        : 'border-slate-200 dark:border-slate-700/80 bg-white sm:bg-slate-50/80 dark:bg-slate-800/50 hover:border-slate-300 dark:hover:border-slate-600'
                  }`}
                >
                  <Lock
                    className={`w-4 h-4 ml-3.5 shrink-0 transition-colors ${
                      fieldErrors.password
                        ? 'text-rose-500'
                        : focusedField === 'password'
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-slate-400'
                    }`}
                  />
                  <input
                    ref={passwordInputRef}
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={fieldErrors.password ? 'password-error' : undefined}
                    value={password}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => {
                      setFocusedField(null);
                      setCapsLockOn(false);
                    }}
                    onKeyUp={handlePasswordKeyCheck}
                    onKeyDown={handlePasswordKeyCheck}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (fieldErrors.password) {
                        setFieldErrors((prev) => ({ ...prev, password: undefined }));
                      }
                      if (bannerError) setBannerError(null);
                    }}
                    placeholder="Enter your password"
                    className="w-full px-3 py-3 bg-transparent text-slate-900 dark:text-slate-100 placeholder:text-slate-400 text-base sm:text-sm focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="mr-2.5 p-2 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                  >
                    {showPassword ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                  </button>
                </div>

                {fieldErrors.password && (
                  <p
                    id="password-error"
                    className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1"
                  >
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{fieldErrors.password}</span>
                  </p>
                )}

                {capsLockOn && (
                  <p className="mt-1.5 text-[11px] font-medium text-amber-600 dark:text-amber-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>Caps Lock is currently turned on</span>
                  </p>
                )}
              </div>

              {/* Remember Me */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2.5 min-h-[36px] cursor-pointer select-none group">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="sr-only peer"
                  />
                  <span className="w-4 h-4 rounded-md border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 peer-checked:bg-indigo-600 peer-checked:border-indigo-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500 flex items-center justify-center transition-colors">
                    {rememberMe && <CheckCircle2 className="w-3 h-3 text-white" />}
                  </span>
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-200 transition-colors">
                    Remember my email or ID
                  </span>
                </label>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="group relative w-full min-h-[48px] flex items-center justify-center gap-2.5 py-3.5 px-5 rounded-2xl font-semibold text-sm text-white bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-600 bg-[length:200%_auto] hover:bg-right shadow-lg shadow-indigo-600/25 hover:shadow-indigo-600/40 active:scale-[0.99] transition-all duration-300 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Signing you in...</span>
                  </>
                ) : (
                  <>
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Bottom Subtle Security Note */}
        <div className="relative z-10 w-full max-w-md lg:max-w-none mx-auto flex items-center justify-center gap-2 text-center text-[11px] text-slate-400 dark:text-slate-500 pt-4 border-t border-slate-200/70 dark:border-slate-800/70">
          <ShieldCheck className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
          <span>Protected by enterprise session security · Contact IT HR for account access</span>
        </div>
      </div>
    </div>
  );
};
