import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { type Href, Redirect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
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

import { AuthBackdrop } from '@/components/auth/AuthBackdrop';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { SHARE_BASE_URL } from '@/config/env';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLogin, useMicrosoftLogin } from '@/hooks/use-auth';
import {
  getPasskeyCredentials,
  setPasskeyCredentials,
} from '@/lib/storage';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_CRESTS = require('@/assets/images/kstu-src-crests.png');

export default function LoginScreen() {
  const theme = useTheme();
  const status = useAuthStore((s) => s.status);
  const [showReviewerLogin, setShowReviewerLogin] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<'id' | 'pw' | null>(null);

  const microsoftMutation = useMicrosoftLogin();
  const reviewerLoginMutation = useLogin();

  if (status === 'needsProfile') {
    return <Redirect href={'/(auth)/complete-profile' as Href} />;
  }

  const isBusy = microsoftMutation.isPending || reviewerLoginMutation.isPending;

  const handleMicrosoftSignIn = () => {
    microsoftMutation.mutate(undefined, {
      onSuccess: ({ user }) => {
        toast.success('Welcome', user.name.trim());
      },
      onError: (err) => {
        if (err.message?.toLowerCase().includes('cancelled')) return;
        toast.error(
          'Microsoft Sign-In Failed',
          err.message || 'Please sign in with your @kstu.edu.gh account.',
        );
      },
    });
  };

  const handleReviewerLogin = () => {
    if (!identifier.trim()) {
      toast.warning('Missing Email', 'Enter your reviewer or test email.');
      return;
    }
    if (!password) {
      toast.warning('Missing Password', 'Please enter your password.');
      return;
    }

    reviewerLoginMutation.mutate(
      { identifier, password },
      {
        onSuccess: ({ user }) => {
          void setPasskeyCredentials(identifier.trim(), password);
          toast.success('Welcome back', user.name.trim());
        },
        onError: (err) => {
          toast.error('Sign In Failed', err?.message ?? 'Login failed');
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
          'Biometric Unlock',
          'Sign in once with your KsTU Microsoft account to enable biometric session lock.',
        );
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Sign in to KsTU SRC with Biometrics',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Passcode',
      });

      if (!result.success) return;

      reviewerLoginMutation.mutate(creds, {
        onSuccess: ({ user }) => {
          toast.success('Welcome back', user.name.trim());
        },
        onError: (err) => {
          toast.error('Biometric Sign In Failed', err?.message ?? 'Login failed');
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
                KsTU Student Hub
              </Text>
              <Text
                style={[
                  styles.subtitle,
                  {
                    color: 'rgba(255,255,255,0.86)',
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Sign in with your institutional{' '}
                <Text style={{ fontFamily: roofiTypography.fontFamily.bodyBold }}>
                  @kstu.edu.gh
                </Text>{' '}
                Microsoft account to access verified SRC broadcasts, campus map,
                scholarships, and welfare claims.
              </Text>
            </View>

            {/* Primary Microsoft Entra SSO Card */}
            <SurfaceCard style={styles.card}>
              <View style={styles.ssoBadgeRow}>
                <View
                  style={[
                    styles.ssoBadge,
                    { backgroundColor: theme.personal.surface },
                  ]}>
                  <Text
                    style={[
                      styles.ssoBadgeText,
                      {
                        color: theme.primary,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    INSTITUTIONAL SINGLE SIGN-ON
                  </Text>
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: brandPalette.ultramarineBlue },
                  (isBusy || pressed) && styles.buttonPressed,
                ]}
                onPress={handleMicrosoftSignIn}
                disabled={isBusy}>
                {microsoftMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.primaryButtonText,
                        { fontFamily: roofiTypography.fontFamily.bodyBold },
                      ]}>
                      Continue with KsTU Microsoft
                    </Text>
                    <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </Pressable>

              <Text
                style={[
                  styles.helperNote,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Uses OAuth 2.0 PKCE against the Kumasi Technical University
                Microsoft Entra directory. Your Microsoft password is never
                stored by the app.
              </Text>

              <Pressable
                style={({ pressed }) => [
                  styles.passkeyButton,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                  },
                  (isBusy || pressed) && styles.buttonPressed,
                ]}
                onPress={() => void handlePasskeyLogin()}
                disabled={isBusy}>
                <KeyRound size={17} color={theme.foreground} strokeWidth={1.9} />
                <Text
                  style={[
                    styles.passkeyButtonText,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Unlock with Biometrics / Passkey
                </Text>
              </Pressable>

              {/* Subtle Reviewer / Test Account Sign-In Disclosure */}
              <View
                style={[
                  styles.reviewerWrap,
                  { borderTopColor: theme.divider },
                ]}>
                <Pressable
                  onPress={() => setShowReviewerLogin((prev) => !prev)}
                  style={styles.reviewerToggle}>
                  <Text
                    style={[
                      styles.reviewerToggleText,
                      {
                        color: theme.mutedText,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    App Review / Test Account Sign-In
                  </Text>
                  {showReviewerLogin ? (
                    <ChevronUp size={15} color={theme.mutedText} />
                  ) : (
                    <ChevronDown size={15} color={theme.mutedText} />
                  )}
                </Pressable>

                {showReviewerLogin ? (
                  <View style={styles.reviewerForm}>
                    <View
                      style={[
                        styles.inputWrap,
                        {
                          backgroundColor: theme.surfaceSubtle,
                          borderColor:
                            focusedField === 'id' ? theme.primary : theme.border,
                        },
                      ]}>
                      <Mail
                        size={17}
                        color={
                          focusedField === 'id' ? theme.primary : theme.mutedText
                        }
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
                        placeholder="appreview@src-kstu.com"
                        placeholderTextColor={theme.mutedText}
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        returnKeyType="next"
                      />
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
                        size={17}
                        color={
                          focusedField === 'pw' ? theme.primary : theme.mutedText
                        }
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
                        placeholder="Reviewer password"
                        placeholderTextColor={theme.mutedText}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        returnKeyType="done"
                        onSubmitEditing={handleReviewerLogin}
                      />
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        hitSlop={10}>
                        {showPassword ? (
                          <EyeOff
                            size={17}
                            color={theme.mutedText}
                            strokeWidth={1.8}
                          />
                        ) : (
                          <Eye
                            size={17}
                            color={theme.mutedText}
                            strokeWidth={1.8}
                          />
                        )}
                      </Pressable>
                    </View>

                    <Pressable
                      style={({ pressed }) => [
                        styles.reviewerSubmitBtn,
                        { backgroundColor: theme.foreground },
                        (isBusy || pressed) && styles.buttonPressed,
                      ]}
                      onPress={handleReviewerLogin}
                      disabled={isBusy}>
                      {reviewerLoginMutation.isPending ? (
                        <ActivityIndicator color={theme.background} />
                      ) : (
                        <Text
                          style={[
                            styles.reviewerSubmitText,
                            {
                              color: theme.background,
                              fontFamily: roofiTypography.fontFamily.bodyBold,
                            },
                          ]}>
                          Sign In with Reviewer Credentials
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </View>
            </SurfaceCard>

            {/* Support & Privacy Links */}
            <View style={styles.linksRow}>
              <Pressable
                onPress={() =>
                  void WebBrowser.openBrowserAsync(`${SHARE_BASE_URL}/support`)
                }
                hitSlop={8}>
                <Text
                  style={[
                    styles.footerLink,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Helpdesk (support@src-kstu.com)
                </Text>
              </Pressable>
              <Text style={styles.dotSep}>·</Text>
              <Pressable
                onPress={() =>
                  void WebBrowser.openBrowserAsync(`${SHARE_BASE_URL}/privacy`)
                }
                hitSlop={8}>
                <Text
                  style={[
                    styles.footerLink,
                    { fontFamily: roofiTypography.fontFamily.body },
                  ]}>
                  Privacy Policy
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
  heroTitle: {
    fontSize: 34,
    lineHeight: 39,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
  },
  card: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  ssoBadgeRow: {
    flexDirection: 'row',
  },
  ssoBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  ssoBadgeText: {
    fontSize: 10,
    letterSpacing: 0.8,
  },
  primaryButton: {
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
  helperNote: {
    fontSize: 12,
    lineHeight: 18,
  },
  passkeyButton: {
    height: 48,
    borderRadius: roofiRadii.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  passkeyButtonText: {
    fontSize: 14,
  },
  reviewerWrap: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: roofiSpacing[3],
    gap: roofiSpacing[3],
  },
  reviewerToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  reviewerToggleText: {
    fontSize: 12,
  },
  reviewerForm: {
    gap: roofiSpacing[3],
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    paddingHorizontal: roofiSpacing[4],
    height: 48,
  },
  input: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 0,
  },
  reviewerSubmitBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewerSubmitText: {
    fontSize: 13,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  footerLink: {
    color: brandPalette.golden,
    fontSize: 13,
  },
  dotSep: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 13,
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
