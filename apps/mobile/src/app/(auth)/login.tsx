import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { Link } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowRight,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react-native';
import { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ApiError } from '@/api/client';
import { AuthBackdrop } from '@/components/auth/AuthBackdrop';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ASSET_BASE_URL } from '@/config/env';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLogin } from '@/hooks/use-auth';
import {
  getPasskeyCredentials,
  setPasskeyCredentials,
} from '@/lib/storage';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

const SRC_CRESTS = require('@/assets/images/kstu-src-crests.png');

export default function LoginScreen() {
  const theme = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'id' | 'pw' | null>(null);

  const loginMutation = useLogin();

  const handleLogin = () => {
    if (!identifier.trim()) {
      toast.warning('Missing ID', 'Enter your index number or student email.');
      return;
    }
    if (!password) {
      toast.warning('Missing Password', 'Please enter your password.');
      return;
    }

    loginMutation.mutate(
      { identifier, password },
      {
        onSuccess: ({ user }) => {
          void setPasskeyCredentials(identifier.trim(), password);
          toast.success('Welcome back', user.name.trim());
        },
        onError: (err) => {
          const msg =
            err instanceof ApiError ? err.message : err?.message ?? 'Login failed';
          toast.error('Sign In Failed', msg);
        },
      },
    );
  };

  const handlePasskeyLogin = async () => {
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        toast.warning(
          'Biometrics Unavailable',
          'Set up Face ID, Touch ID, or a device passcode in system settings first.',
        );
        return;
      }

      const creds = await getPasskeyCredentials();
      if (!creds) {
        toast.info(
          'Passkey Not Set Up',
          'Sign in once with your password on this device to enable Passkey sign-in.',
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Sign in to KsTU SRC with Passkey',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Passcode',
      });

      if (!result.success) return;

      loginMutation.mutate(creds, {
        onSuccess: ({ user }) => {
          toast.success('Welcome back', user.name.trim());
        },
        onError: (err) => {
          const msg =
            err instanceof ApiError ? err.message : err?.message ?? 'Login failed';
          toast.error('Passkey Sign In Failed', msg);
        },
      });
    } catch {
      toast.error('Passkey Error', 'Could not verify device biometrics.');
    }
  };

  return (
    <View style={styles.root}>
      <AuthBackdrop />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Editorial Hero Header */}
            <View style={styles.hero}>
              <View style={styles.brandRow}>
                <View style={styles.crestBadge}>
                  <Image
                    source={SRC_CRESTS}
                    style={styles.crestImg}
                    contentFit="contain"
                  />
                </View>
              </View>

              <Text
                style={[
                  styles.heroTitle,
                  {
                    color: '#FFFFFF',
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                Welcome Back
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  {
                    color: 'rgba(255,255,255,0.84)',
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Sign in with your KsTU index number or student email to access
                notices, campus map, scholarships, and claims.
              </Text>
            </View>

            {/* Sign In Card */}
            <SurfaceCard style={styles.card}>
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.label,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Index Number or Email
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor:
                        focusedField === 'id' ? theme.primary : theme.border,
                    },
                  ]}>
                  <UserIcon
                    size={18}
                    color={focusedField === 'id' ? theme.primary : theme.mutedText}
                    strokeWidth={1.8}
                  />
                  <TextInput
                    style={[
                      styles.input,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}
                    value={identifier}
                    onChangeText={setIdentifier}
                    onFocus={() => setFocusedField('id')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="052242620003 or email@kstu.edu.gh"
                    placeholderTextColor={theme.mutedText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                  />
                </View>
              </View>

              <View style={styles.fieldGroup}>
                <View style={styles.labelRow}>
                  <Text
                    style={[
                      styles.label,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    Password
                  </Text>
                  <Link href="/forgot-password" asChild>
                    <Pressable hitSlop={8}>
                      <Text
                        style={[
                          styles.forgotInline,
                          {
                            color: theme.primary,
                            fontFamily: roofiTypography.fontFamily.body,
                          },
                        ]}>
                        Forgot password?
                      </Text>
                    </Pressable>
                  </Link>
                </View>

                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor:
                        focusedField === 'pw' ? theme.primary : theme.border,
                    },
                  ]}>
                  <Lock
                    size={18}
                    color={focusedField === 'pw' ? theme.primary : theme.mutedText}
                    strokeWidth={1.8}
                  />
                  <TextInput
                    style={[
                      styles.input,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setFocusedField('pw')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="Enter your password"
                    placeholderTextColor={theme.mutedText}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={handleLogin}
                  />
                  <Pressable
                    onPress={() => setShowPassword((v) => !v)}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel={
                      showPassword ? 'Hide password' : 'Show password'
                    }>
                    {showPassword ? (
                      <EyeOff
                        size={18}
                        color={theme.mutedText}
                        strokeWidth={1.8}
                      />
                    ) : (
                      <Eye
                        size={18}
                        color={theme.mutedText}
                        strokeWidth={1.8}
                      />
                    )}
                  </Pressable>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: brandPalette.ultramarineBlue },
                  (loginMutation.isPending || pressed) && styles.buttonPressed,
                ]}
                onPress={handleLogin}
                disabled={loginMutation.isPending}>
                {loginMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.primaryButtonText,
                        { fontFamily: roofiTypography.fontFamily.bodyBold },
                      ]}>
                      Sign In
                    </Text>
                    <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </Pressable>

              <Pressable
                style={({ pressed }) => [
                  styles.passkeyButton,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                  },
                  (loginMutation.isPending || pressed) && styles.buttonPressed,
                ]}
                onPress={() => void handlePasskeyLogin()}
                disabled={loginMutation.isPending}>
                <KeyRound size={17} color={theme.foreground} strokeWidth={1.9} />
                <Text
                  style={[
                    styles.passkeyButtonText,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Sign in with Passkey
                </Text>
              </Pressable>
            </SurfaceCard>

            {/* Register Prompt */}
            <View style={styles.registerRow}>
              <Text
                style={[
                  styles.registerPrompt,
                  { fontFamily: roofiTypography.fontFamily.body },
                ]}>
                Don&apos;t have an account?{' '}
              </Text>
              <Pressable
                onPress={() =>
                  void WebBrowser.openBrowserAsync(`${ASSET_BASE_URL}/user/register`)
                }
                hitSlop={8}
                style={({ pressed }) => [pressed && styles.buttonPressed]}>
                <Text
                  style={[
                    styles.registerLink,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Register here
                </Text>
              </Pressable>
            </View>

            {/* Trust / Portal Note */}
            <View style={styles.footerNote}>
              <ShieldCheck
                size={15}
                color="rgba(255,255,255,0.78)"
                strokeWidth={1.8}
              />
              <Text
                style={[
                  styles.footerText,
                  {
                    color: 'rgba(255,255,255,0.78)',
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Kumasi Technical University · Official SRC Portal
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[8],
    paddingBottom: roofiSpacing[8],
    justifyContent: 'center',
    gap: roofiSpacing[6],
  },
  hero: {
    gap: roofiSpacing[3],
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    marginBottom: roofiSpacing[1],
  },
  crestBadge: {
    height: 54,
    width: 112,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: roofiRadii.xl,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestImg: {
    width: '100%',
    height: '100%',
  },
  brandPill: {
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 5,
    borderRadius: roofiRadii.pill,
  },
  brandPillText: {
    fontSize: 11,
    letterSpacing: 1.1,
  },
  heroTitle: {
    fontSize: 34,
    lineHeight: 39,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  fieldGroup: {
    gap: 8,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  label: {
    fontSize: 13,
  },
  forgotInline: {
    fontSize: 13,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    paddingHorizontal: roofiSpacing[4],
    height: 52,
  },
  input: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  primaryButton: {
    marginTop: roofiSpacing[2],
    height: 54,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonPressed: {
    opacity: 0.85,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  passkeyButton: {
    height: 50,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  passkeyButtonText: {
    fontSize: 15,
  },
  registerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  registerPrompt: {
    color: 'rgba(255,255,255,0.86)',
    fontSize: 14,
  },
  registerLink: {
    color: brandPalette.golden,
    fontSize: 14,
  },
  footerNote: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  footerText: {
    fontSize: 12,
  },
});
