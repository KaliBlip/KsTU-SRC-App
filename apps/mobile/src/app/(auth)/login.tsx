import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { type Href, Redirect } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react-native';
import { useMemo, useState } from 'react';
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
import { useLogin, useStudentDirectLogin } from '@/hooks/use-auth';
import {
  getPasskeyCredentials,
  setPasskeyCredentials,
} from '@/lib/storage';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_CRESTS = require('@/assets/images/kstu-src-crests.png');
const KSTU_DOMAIN = '@kstu.edu.gh';

export default function LoginScreen() {
  const theme = useTheme();
  const status = useAuthStore((s) => s.status);

  // Student Direct Login state
  const [emailPrefix, setEmailPrefix] = useState('');
  const [indexNo, setIndexNo] = useState('');

  // Reviewer / Test Account Login state
  const [showReviewerLogin, setShowReviewerLogin] = useState(false);
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState<
    'email' | 'index' | 'id' | 'pw' | null
  >(null);

  const studentLoginMutation = useStudentDirectLogin();
  const reviewerLoginMutation = useLogin();

  const handleEmailChange = (raw: string) => {
    // Strip @kstu.edu.gh (or anything after @) if the student pastes their full email
    const cleaned = raw
      .replace(/\s+/g, '')
      .replace(/@kstu\.edu\.gh$/i, '')
      .split('@')[0];
    setEmailPrefix(cleaned);
  };

  const matchCheck = useMemo(() => {
    const prefix = emailPrefix.trim().toLowerCase();
    const digits = indexNo.replace(/\D/g, '');
    if (!prefix || !digits) return { state: 'idle' as const };
    const emailLast6 = prefix.match(/(\d{6})$/)?.[1] || '';
    if (digits.length < 8) {
      return { state: 'typing' as const };
    }
    const indexLast6 = digits.slice(-6);
    if (emailLast6 && emailLast6 === indexLast6) {
      return { state: 'match' as const };
    }
    return { state: 'mismatch' as const };
  }, [emailPrefix, indexNo]);

  if (status === 'needsProfile') {
    return <Redirect href={'/(auth)/complete-profile' as Href} />;
  }

  const isBusy =
    studentLoginMutation.isPending || reviewerLoginMutation.isPending;

  const handleStudentLogin = () => {
    const prefix = emailPrefix.trim().toLowerCase();
    const digits = indexNo.replace(/\D/g, '');

    if (!prefix) {
      toast.warning(
        'Missing Student Email',
        'Enter your KsTU student email prefix (e.g. sd.dotitiku620003).',
      );
      return;
    }
    if (digits.length < 8) {
      toast.warning(
        'Invalid Index Number',
        'Enter your complete KsTU student index number.',
      );
      return;
    }
    if (matchCheck.state !== 'match') {
      toast.warning(
        'Email & Index Mismatch',
        'The last 6 digits before @kstu.edu.gh must match the last 6 digits of your index number.',
      );
      return;
    }

    studentLoginMutation.mutate(
      { email: `${prefix}${KSTU_DOMAIN}`, indexNo: digits },
      {
        onSuccess: ({ user }) => {
          toast.success(
            'Welcome',
            user.name?.trim() || 'Complete your profile to get started.',
          );
        },
        onError: (err) => {
          toast.error(
            'Sign-In Failed',
            err.message || 'Please check your KsTU student email and index number.',
          );
        },
      },
    );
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
          'Sign in once to enable biometric session lock.',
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
                Sign in with your{' '}
                <Text style={{ fontFamily: roofiTypography.fontFamily.bodyBold }}>
                  @kstu.edu.gh
                </Text>{' '}
                student email and index number to access SRC broadcasts, campus
                resources, scholarships, and welfare claims.
              </Text>
            </View>

            {/* Primary Student Sign-In Card */}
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
                    KSTU STUDENT SIGN-IN
                  </Text>
                </View>
              </View>

              {/* Student Email with Inline @kstu.edu.gh Suffix */}
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Student Email
                </Text>
                <View
                  style={[
                    styles.emailCompositeWrap,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor:
                        focusedField === 'email' ? theme.primary : theme.border,
                    },
                  ]}>
                  <Mail
                    size={17}
                    color={
                      focusedField === 'email' ? theme.primary : theme.mutedText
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
                    value={emailPrefix}
                    onChangeText={handleEmailChange}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="sd.dotitiku620003"
                    placeholderTextColor={theme.mutedText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="next"
                  />
                  <View
                    style={[
                      styles.domainSuffixBox,
                      {
                        backgroundColor: theme.personal.surface,
                        borderLeftColor: theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.domainSuffixText,
                        {
                          color: theme.primaryText,
                          fontFamily: roofiTypography.fontFamily.mono,
                        },
                      ]}>
                      {KSTU_DOMAIN}
                    </Text>
                  </View>
                </View>
              </View>

              {/* Index Number */}
              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.fieldLabel,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  Index Number
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor:
                        focusedField === 'index'
                          ? theme.primary
                          : matchCheck.state === 'mismatch'
                            ? theme.error
                            : matchCheck.state === 'match'
                              ? theme.success
                              : theme.border,
                    },
                  ]}>
                  <Hash
                    size={17}
                    color={
                      focusedField === 'index' ? theme.primary : theme.mutedText
                    }
                    strokeWidth={1.8}
                  />
                  <TextInput
                    style={[
                      styles.input,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.mono,
                      },
                    ]}
                    value={indexNo}
                    onChangeText={(t) => setIndexNo(t.replace(/\s+/g, ''))}
                    onFocus={() => setFocusedField('index')}
                    onBlur={() => setFocusedField(null)}
                    placeholder="052242620003"
                    placeholderTextColor={theme.mutedText}
                    keyboardType="number-pad"
                    returnKeyType="done"
                    onSubmitEditing={handleStudentLogin}
                  />
                </View>

                {matchCheck.state === 'match' ? (
                  <View style={styles.matchRow}>
                    <CheckCircle2 size={14} color={theme.success} strokeWidth={2.2} />
                    <Text
                      style={[
                        styles.matchText,
                        {
                          color: theme.success,
                          fontFamily: roofiTypography.fontFamily.bodyBold,
                        },
                      ]}>
                      Index number matches {emailPrefix.trim().toLowerCase()}
                      {KSTU_DOMAIN}
                    </Text>
                  </View>
                ) : matchCheck.state === 'mismatch' ? (
                  <View style={styles.matchRow}>
                    <AlertCircle size={14} color={theme.error} strokeWidth={2.2} />
                    <Text
                      style={[
                        styles.matchText,
                        {
                          color: theme.error,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      Last 6 digits before @kstu.edu.gh must match the last 6 digits of your index
                      number.
                    </Text>
                  </View>
                ) : null}
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.primaryButton,
                  { backgroundColor: brandPalette.ultramarineBlue },
                  (isBusy || pressed) && styles.buttonPressed,
                ]}
                onPress={handleStudentLogin}
                disabled={isBusy}>
                {studentLoginMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.primaryButtonText,
                        { fontFamily: roofiTypography.fontFamily.bodyBold },
                      ]}>
                      Continue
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
    paddingTop: roofiSpacing[6],
    paddingBottom: roofiSpacing[8],
    justifyContent: 'center',
    gap: roofiSpacing[5],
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
    fontSize: 32,
    lineHeight: 37,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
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
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontSize: 13,
  },
  emailCompositeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    paddingLeft: roofiSpacing[3],
    height: 50,
    overflow: 'hidden',
    gap: roofiSpacing[2],
  },
  domainSuffixBox: {
    height: '100%',
    paddingHorizontal: 11,
    borderLeftWidth: 1,
    justifyContent: 'center',
  },
  domainSuffixText: {
    fontSize: 12,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  matchText: {
    fontSize: 12,
    flex: 1,
  },
  primaryButton: {
    height: 52,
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
    height: 46,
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
    paddingHorizontal: roofiSpacing[3],
    height: 50,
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
