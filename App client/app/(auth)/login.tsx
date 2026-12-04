import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import * as SecureStore from 'expo-secure-store';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth, AuthError, type AuthErrorCode } from '@/src/contexts/AuthContext';
import { useTheme } from '@/src/contexts/ThemeContext';
import {
  HRMSLogo,
  BackgroundDecorations,
  BottomHRIllustration,
} from '@/src/components/auth/LoginIllustration';

interface FieldErrors {
  identifier?: string;
  password?: string;
}

interface BannerError {
  message: string;
  code: AuthErrorCode;
  retryable: boolean;
}

function getGreetingBadge() {
  const hour = new Date().getHours();
  if (hour < 12) return { icon: 'sunny-outline' as const, label: 'Good Morning' };
  if (hour < 17) return { icon: 'partly-sunny-outline' as const, label: 'Good Afternoon' };
  return { icon: 'moon-outline' as const, label: 'Good Evening' };
}

function getErrorIcon(code: AuthErrorCode): keyof typeof Ionicons.glyphMap {
  switch (code) {
    case 'network':
      return 'wifi-outline';
    case 'timeout':
      return 'time-outline';
    case 'forbidden':
      return 'shield-outline';
    case 'invalid_credentials':
      return 'lock-closed-outline';
    default:
      return 'alert-circle';
  }
}

export default function LoginScreen() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<'identifier' | 'password' | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [bannerError, setBannerError] = useState<BannerError | null>(null);

  const identifierInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const passwordInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const { login } = useAuth();
  const { colors, isDark, toggleMode, palette } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();

  const isLandscape = width > height;
  const isSmallPhone = width < 360 || height < 680;
  const isTablet = width >= 768;
  const isTabletLandscape = width >= 840 && isLandscape;

  const greeting = useMemo(() => getGreetingBadge(), []);

  useEffect(() => {
    SecureStore.getItemAsync('rememberedIdentifier')
      .then((savedId) => {
        if (savedId) {
          setIdentifier(savedId);
          setRememberMe(true);
        }
      })
      .catch(() => {});
  }, []);

  const validateInputs = (): boolean => {
    const nextErrors: FieldErrors = {};
    const trimmed = identifier.trim();

    if (!trimmed) {
      nextErrors.identifier = 'Please enter your work email or username.';
    } else if (trimmed.includes('@') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      nextErrors.identifier = 'That email address looks incomplete.';
    }

    if (!password) {
      nextErrors.password = 'Please enter your password.';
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

  const handleLogin = async () => {
    if (loading) return;
    setBannerError(null);

    if (!validateInputs()) {
      return;
    }

    const trimmedId = identifier.trim();
    setLoading(true);
    try {
      if (rememberMe) {
        await SecureStore.setItemAsync('rememberedIdentifier', trimmedId).catch(() => {});
      } else {
        await SecureStore.deleteItemAsync('rememberedIdentifier').catch(() => {});
      }

      await login({
        email: trimmedId,
        username: trimmedId,
        password,
      });
    } catch (error: any) {
      const authErr =
        error instanceof AuthError
          ? error
          : new AuthError(
              error?.message || 'Sign-in failed. Please verify your details and try again.',
              'unknown',
              false
            );

      setBannerError({
        message: authErr.message,
        code: authErr.code,
        retryable: authErr.retryable,
      });

      if (authErr.code === 'invalid_credentials') {
        passwordInputRef.current?.focus();
      }
    } finally {
      setLoading(false);
    }
  };

  const surfaceBg = isDark ? '#111827' : '#FFFFFF';
  const inputIdleBg = isDark ? '#1E293B' : '#F8FAFC';
  const inputFocusBg = isDark ? '#0F172A' : '#FFFFFF';
  const idleBorder = isDark ? '#334155' : '#E2E8F0';
  const errorBorder = '#EF4444';
  const pillBg = isDark ? 'rgba(99, 102, 241, 0.18)' : '#EEF2FF';

  const horizontalPadding = Math.max(insets.left, insets.right, isSmallPhone ? 16 : 20);
  const showIllustration = !isSmallPhone && (!isLandscape || isTabletLandscape);

  const brandBlock = (
    <View style={[styles.headerSection, isSmallPhone && { marginTop: 2, marginBottom: 10 }]}>
      <View
        style={[
          styles.logoBadge,
          {
            width: isSmallPhone ? 68 : 84,
            height: isSmallPhone ? 68 : 84,
            borderRadius: isSmallPhone ? 20 : 24,
            backgroundColor: surfaceBg,
            borderColor: isDark ? '#334155' : '#E0E7FF',
          },
        ]}
      >
        <HRMSLogo size={isSmallPhone ? 52 : 66} />
      </View>

      <View style={styles.brandRow}>
        <Text style={[styles.brandPrimary, { color: colors.primary }, isSmallPhone && { fontSize: 22 }]}>
          HRM
        </Text>
        <Text style={[styles.brandAccent, isSmallPhone && { fontSize: 22 }]}>S</Text>
      </View>
      <Text style={[styles.taglineText, { color: colors.textSecondary }]}>
        HUMAN RESOURCE MANAGEMENT
      </Text>
    </View>
  );

  const formCardBlock = (
    <View
      style={[
        styles.formCard,
        {
          backgroundColor: surfaceBg,
          borderColor: isDark ? '#1E293B' : '#E2E8F0',
          padding: isSmallPhone ? 14 : 18,
        },
      ]}
    >
      {/* Inline Server / Network Error Banner */}
      {bannerError && (
        <View
          accessibilityRole="alert"
          style={[
            styles.errorBanner,
            {
              backgroundColor: isDark ? 'rgba(220, 38, 38, 0.16)' : '#FEF2F2',
              borderColor: isDark ? 'rgba(248, 113, 113, 0.35)' : '#FECACA',
            },
          ]}
        >
          <Ionicons
            name={getErrorIcon(bannerError.code)}
            size={18}
            color="#EF4444"
            style={{ marginTop: 1 }}
          />
          <View style={styles.errorBannerBody}>
            <Text style={[styles.errorText, { color: isDark ? '#FCA5A5' : '#B91C1C' }]}>
              {bannerError.message}
            </Text>
            {bannerError.retryable && (
              <Pressable
                onPress={handleLogin}
                disabled={loading}
                style={({ pressed }) => [
                  styles.retryChip,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Ionicons name="refresh" size={12} color="#FFFFFF" />
                <Text style={styles.retryChipText}>Retry</Text>
              </Pressable>
            )}
          </View>
          <Pressable onPress={() => setBannerError(null)} hitSlop={8}>
            <Ionicons name="close" size={16} color="#EF4444" />
          </Pressable>
        </View>
      )}

      {/* Email / Username Input */}
      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: fieldErrors.identifier
              ? isDark
                ? 'rgba(239, 68, 68, 0.08)'
                : '#FEF2F2'
              : focusedField === 'identifier'
                ? inputFocusBg
                : inputIdleBg,
            borderColor: fieldErrors.identifier
              ? errorBorder
              : focusedField === 'identifier'
                ? colors.primary
                : idleBorder,
          },
        ]}
      >
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: fieldErrors.identifier
                ? '#EF4444'
                : focusedField === 'identifier'
                  ? colors.primary
                  : isDark
                    ? '#334155'
                    : '#EEF2FF',
            },
          ]}
        >
          <Ionicons
            name="person-outline"
            size={18}
            color={
              fieldErrors.identifier || focusedField === 'identifier' ? '#FFFFFF' : colors.primary
            }
          />
        </View>
        <View style={styles.inputContent}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
            Email or Username
          </Text>
          <TextInput
            ref={identifierInputRef}
            style={[styles.textInput, { color: colors.textPrimary }]}
            placeholder="name@company.com"
            placeholderTextColor={colors.textTertiary}
            value={identifier}
            onChangeText={(text) => {
              setIdentifier(text);
              if (fieldErrors.identifier) {
                setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
              }
              if (bannerError) setBannerError(null);
            }}
            onFocus={() => setFocusedField('identifier')}
            onBlur={() => setFocusedField(null)}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="next"
            onSubmitEditing={() => passwordInputRef.current?.focus()}
            accessibilityLabel="Email or Username"
          />
        </View>
        {identifier.length > 0 && (
          <Pressable
            onPress={() => {
              setIdentifier('');
              setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
              identifierInputRef.current?.focus();
            }}
            style={styles.trailingBtn}
            hitSlop={10}
            accessibilityLabel="Clear email or username"
          >
            <Ionicons name="close-circle" size={18} color={colors.textTertiary} />
          </Pressable>
        )}
      </View>

      {fieldErrors.identifier && (
        <View style={styles.fieldErrorRow}>
          <Ionicons name="alert-circle-outline" size={13} color="#EF4444" />
          <Text style={styles.fieldErrorText}>{fieldErrors.identifier}</Text>
        </View>
      )}

      {/* Password Input */}
      <View
        style={[
          styles.inputBox,
          {
            marginTop: 12,
            backgroundColor: fieldErrors.password
              ? isDark
                ? 'rgba(239, 68, 68, 0.08)'
                : '#FEF2F2'
              : focusedField === 'password'
                ? inputFocusBg
                : inputIdleBg,
            borderColor: fieldErrors.password
              ? errorBorder
              : focusedField === 'password'
                ? colors.primary
                : idleBorder,
          },
        ]}
      >
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: fieldErrors.password
                ? '#EF4444'
                : focusedField === 'password'
                  ? colors.primary
                  : isDark
                    ? '#334155'
                    : '#EEF2FF',
            },
          ]}
        >
          <Ionicons
            name="lock-closed-outline"
            size={18}
            color={
              fieldErrors.password || focusedField === 'password' ? '#FFFFFF' : colors.primary
            }
          />
        </View>
        <View style={styles.inputContent}>
          <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>Password</Text>
          <TextInput
            ref={passwordInputRef}
            style={[styles.textInput, { color: colors.textPrimary }]}
            placeholder="Enter your password"
            placeholderTextColor={colors.textTertiary}
            value={password}
            onChangeText={(text) => {
              setPassword(text);
              if (fieldErrors.password) {
                setFieldErrors((prev) => ({ ...prev, password: undefined }));
              }
              if (bannerError) setBannerError(null);
            }}
            onFocus={() => setFocusedField('password')}
            onBlur={() => setFocusedField(null)}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="go"
            onSubmitEditing={handleLogin}
            accessibilityLabel="Password"
          />
        </View>
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={styles.trailingBtn}
          hitSlop={12}
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
        >
          <Ionicons
            name={showPassword ? 'eye-outline' : 'eye-off-outline'}
            size={20}
            color={colors.textTertiary}
          />
        </Pressable>
      </View>

      {fieldErrors.password && (
        <View style={styles.fieldErrorRow}>
          <Ionicons name="alert-circle-outline" size={13} color="#EF4444" />
          <Text style={styles.fieldErrorText}>{fieldErrors.password}</Text>
        </View>
      )}

      {/* Remember Me & Forgot Password */}
      <View style={styles.optionsRow}>
        <Pressable
          style={styles.rememberMeContainer}
          onPress={() => setRememberMe(!rememberMe)}
          hitSlop={8}
        >
          <View
            style={[
              styles.checkbox,
              {
                borderColor: rememberMe ? colors.primary : idleBorder,
                backgroundColor: rememberMe ? colors.primary : 'transparent',
              },
            ]}
          >
            {rememberMe && <Ionicons name="checkmark" size={12} color="#FFFFFF" />}
          </View>
          <Text style={[styles.rememberMeText, { color: colors.textSecondary }]}>Remember me</Text>
        </Pressable>

        <Pressable onPress={() => router.push('/(auth)/forgot-password')} hitSlop={8}>
          <Text style={[styles.forgotPasswordText, { color: colors.primary }]}>
            Forgot Password?
          </Text>
        </Pressable>
      </View>

      {/* Gradient Sign In Button */}
      <Pressable
        onPress={handleLogin}
        disabled={loading}
        style={({ pressed }) => [
          styles.loginButtonWrapper,
          { shadowColor: colors.primary },
          pressed && !loading && { opacity: 0.92, transform: [{ scale: 0.985 }] },
          loading && { opacity: 0.8 },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Sign In"
      >
        <LinearGradient
          colors={[...palette.gradient]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.loginGradient}
        >
          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator color="#FFFFFF" size="small" />
              <Text style={styles.loginButtonText}>Signing in...</Text>
            </View>
          ) : (
            <View style={styles.loginButtonContent}>
              <Text style={styles.loginButtonText}>Sign In</Text>
              <View style={styles.arrowCircle}>
                <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
              </View>
            </View>
          )}
        </LinearGradient>
      </Pressable>
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.keyboardContainer, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View
        style={[
          styles.mainWrapper,
          { backgroundColor: colors.background, paddingTop: Math.max(insets.top, 12) },
        ]}
      >
        {!isDark && <BackgroundDecorations />}

        {/* Top Utility Bar */}
        <View style={[styles.topUtilityBar, { paddingHorizontal: horizontalPadding }]}>
          <View
            style={[
              styles.statusPill,
              {
                backgroundColor: isDark ? 'rgba(16, 185, 129, 0.14)' : '#ECFDF5',
                borderColor: isDark ? 'rgba(16, 185, 129, 0.3)' : '#A7F3D0',
              },
            ]}
          >
            <View style={styles.statusDot} />
            <Text style={[styles.statusText, { color: isDark ? '#6EE7B7' : '#047857' }]}>
              HRMS Workspace
            </Text>
          </View>

          <Pressable
            onPress={toggleMode}
            hitSlop={10}
            accessibilityLabel={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            style={({ pressed }) => [
              styles.themeToggle,
              {
                backgroundColor: surfaceBg,
                borderColor: idleBorder,
              },
              pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] },
            ]}
          >
            <Ionicons
              name={isDark ? 'sunny' : 'moon'}
              size={16}
              color={isDark ? '#FBBF24' : colors.primary}
            />
          </Pressable>
        </View>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingBottom: Math.max(insets.bottom + 18, 24),
              flexGrow: 1,
              justifyContent: isTabletLandscape ? 'center' : 'flex-start',
            },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentInsetAdjustmentBehavior="automatic"
        >
          {isTabletLandscape ? (
            /* Tablet Landscape Split Layout */
            <View style={styles.tabletSplitRow}>
              <View style={styles.tabletLeftCol}>
                {brandBlock}
                <BottomHRIllustration />
              </View>
              <View style={styles.tabletRightCol}>
                <View style={[styles.welcomeSection, { alignItems: 'flex-start', marginBottom: 14 }]}>
                  <View style={[styles.greetingPill, { backgroundColor: pillBg }]}>
                    <Ionicons name={greeting.icon} size={13} color={colors.primary} />
                    <Text style={[styles.greetingPillText, { color: colors.primary }]}>
                      {greeting.label}
                    </Text>
                  </View>
                  <Text style={[styles.welcomeTitle, { color: colors.textPrimary }]}>
                    Sign in to continue
                  </Text>
                  <Text style={[styles.welcomeSubtitle, { color: colors.textSecondary }]}>
                    Attendance, leaves & payslips in one place
                  </Text>
                </View>
                {formCardBlock}
              </View>
            </View>
          ) : (
            /* Phones & Portrait Tablets Centered Column */
            <View
              style={[
                styles.responsiveColumn,
                isTablet && { maxWidth: 460 },
              ]}
            >
              {brandBlock}

              <View style={[styles.welcomeSection, isSmallPhone && { marginBottom: 12 }]}>
                <View style={[styles.greetingPill, { backgroundColor: pillBg }]}>
                  <Ionicons name={greeting.icon} size={13} color={colors.primary} />
                  <Text style={[styles.greetingPillText, { color: colors.primary }]}>
                    {greeting.label}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.welcomeTitle,
                    { color: colors.textPrimary },
                    isSmallPhone && { fontSize: 20 },
                  ]}
                >
                  Sign in to continue
                </Text>
                <Text style={[styles.welcomeSubtitle, { color: colors.textSecondary }]}>
                  Attendance, leaves & payslips in one place
                </Text>
              </View>

              {formCardBlock}

              {showIllustration && <BottomHRIllustration />}

              <View
                style={[
                  styles.securityFooter,
                  {
                    backgroundColor: isDark
                      ? 'rgba(30, 41, 59, 0.7)'
                      : 'rgba(255, 255, 255, 0.85)',
                    borderColor: idleBorder,
                    marginTop: showIllustration ? 10 : 16,
                  },
                ]}
              >
                <View style={[styles.shieldIconContainer, { backgroundColor: pillBg }]}>
                  <Ionicons name="shield-checkmark" size={16} color={colors.primary} />
                </View>
                <View style={{ flexShrink: 1 }}>
                  <Text style={[styles.secureLoginTitle, { color: colors.textPrimary }]}>
                    Protected Enterprise Access
                  </Text>
                  <Text style={[styles.secureLoginSubtitle, { color: colors.textSecondary }]}>
                    Encrypted session · Role-based permissions
                  </Text>
                </View>
              </View>
            </View>
          )}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
  },
  mainWrapper: {
    flex: 1,
  },
  topUtilityBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    zIndex: 10,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#10B981',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
  themeToggle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    alignItems: 'center',
  },
  responsiveColumn: {
    width: '100%',
    alignItems: 'center',
    alignSelf: 'center',
  },
  tabletSplitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    maxWidth: 960,
    gap: 36,
    alignSelf: 'center',
  },
  tabletLeftCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabletRightCol: {
    flex: 1,
    maxWidth: 440,
  },

  // Header & Logo
  headerSection: {
    alignItems: 'center',
    marginTop: 4,
    marginBottom: 14,
  },
  logoBadge: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#4F46E5',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.1,
    shadowRadius: 14,
    elevation: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  brandPrimary: {
    fontSize: 24,
    fontWeight: '900',
    letterSpacing: 2,
  },
  brandAccent: {
    fontSize: 24,
    fontWeight: '900',
    color: '#8B5CF6',
    letterSpacing: 2,
  },
  taglineText: {
    fontSize: 10,
    fontWeight: '600',
    letterSpacing: 1.8,
    marginTop: 2,
  },

  // Welcome section
  welcomeSection: {
    alignItems: 'center',
    marginBottom: 16,
  },
  greetingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 4,
    borderRadius: 999,
    marginBottom: 8,
  },
  greetingPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  welcomeTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
    textAlign: 'center',
  },
  welcomeSubtitle: {
    fontSize: 13,
    marginTop: 4,
    textAlign: 'center',
  },

  // Elevated Form Card
  formCard: {
    width: '100%',
    borderRadius: 24,
    borderWidth: 1,
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 20,
    elevation: 3,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 9,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  errorBannerBody: {
    flex: 1,
    gap: 8,
  },
  errorText: {
    fontSize: 12.5,
    fontWeight: '500',
    lineHeight: 17,
  },
  retryChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  retryChipText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1.5,
    minHeight: 58,
  },
  iconBadge: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 11,
  },
  inputContent: {
    flex: 1,
    justifyContent: 'center',
  },
  inputLabel: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 1,
  },
  textInput: {
    fontSize: 14.5,
    fontWeight: '500',
    paddingVertical: 2,
    minHeight: 24,
  },
  trailingBtn: {
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fieldErrorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginTop: 5,
    paddingHorizontal: 4,
  },
  fieldErrorText: {
    fontSize: 11.5,
    fontWeight: '500',
    color: '#EF4444',
    flex: 1,
  },

  // Options row
  optionsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
    marginBottom: 18,
    paddingHorizontal: 2,
    gap: 8,
    flexWrap: 'wrap',
  },
  rememberMeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 32,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 5,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  rememberMeText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  forgotPasswordText: {
    fontSize: 12.5,
    fontWeight: '600',
  },

  // Gradient Login Button
  loginButtonWrapper: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 5,
  },
  loginGradient: {
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    paddingHorizontal: 18,
  },
  loadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  loginButtonContent: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
  arrowCircle: {
    position: 'absolute',
    right: 2,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Security Badge
  securityFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    maxWidth: '100%',
  },
  shieldIconContainer: {
    width: 30,
    height: 30,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  secureLoginTitle: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  secureLoginSubtitle: {
    fontSize: 10,
    marginTop: 1,
  },
});
