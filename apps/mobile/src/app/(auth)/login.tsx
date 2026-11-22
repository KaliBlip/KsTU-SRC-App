import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { type Href, Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ChevronsRight,
  Eye,
  EyeOff,
  Hash,
  KeyRound,
  Lock,
  Mail,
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

import { SHARE_BASE_URL } from '@/config/env';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useLogin, useStudentDirectLogin } from '@/hooks/use-auth';
import {
  getPasskeyCredentials,
  setPasskeyCredentials,
} from '@/lib/storage';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_LOGO = require('@/assets/images/src.jpeg');
const KSTU_DOMAIN = '@kstu.edu.gh';

export default function LoginScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const status = useAuthStore((s) => s.status);

  const canvasBg = isDark ? '#111214' : '#FFFFFF';
  const fieldBg = isDark ? '#1C1D21' : '#F8F9FA';
  const fieldFocusBg = isDark ? '#22242A' : '#FFFFFF';
  const fieldBorder = isDark ? '#2A2C33' : '#E2E8F0';
  const primaryBtnBg = isDark ? '#FFFFFF' : '#111111';
  const primaryBtnFg = isDark ? '#111111' : '#FFFFFF';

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
      toast.warning('Sign-In Error', 'Invalid student email or index number.');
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
            err.message || 'Invalid student email or index number.',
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
    <View style={[styles.root, { backgroundColor: canvasBg }]}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {/* Top Brand & Form Section */}
            <View style={styles.mainBlock}>
              {/* Brand Row */}
              <View style={styles.brandRow}>
                <Image
                  source={SRC_LOGO}
                  style={[styles.logoImg, { borderColor: fieldBorder }]}
                  contentFit="cover"
                />
                <View style={styles.brandTextWrap}>
                  <Text style={[styles.brandPrimary, { color: theme.foreground }]}>
                    KsTU SRC
                  </Text>
                  <Text style={[styles.brandAccent, { color: theme.primaryText }]}>
                    Connect
                  </Text>
                </View>
              </View>

              {/* Editorial Header */}
              <View style={styles.header}>
                <Text style={[styles.title, { color: theme.foreground }]}>
                  Sign in to{'\n'}Student Hub
                </Text>
                <Text style={[styles.subtitle, { color: theme.secondary }]}>
                  Enter your{' '}
                  <Text
                    style={[styles.subtitleStrong, { color: theme.foreground }]}>
                    @kstu.edu.gh
                  </Text>{' '}
                  email and index number.
                </Text>
              </View>

              {/* Form Fields */}
              <View style={styles.form}>
                {/* Student Email with Inline @kstu.edu.gh Suffix */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                    Student Email
                  </Text>
                  <View
                    style={[
                      styles.emailCompositeWrap,
                      {
                        backgroundColor:
                          focusedField === 'email' ? fieldFocusBg : fieldBg,
                        borderColor:
                          focusedField === 'email' ? theme.primary : fieldBorder,
                      },
                    ]}>
                    <Mail
                      size={18}
                      color={
                        focusedField === 'email'
                          ? theme.primary
                          : theme.mutedText
                      }
                      strokeWidth={1.8}
                    />
                    <TextInput
                      style={[styles.input, { color: theme.foreground }]}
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
                        { backgroundColor: theme.personal.surface },
                      ]}>
                      <Text
                        style={[
                          styles.domainSuffixText,
                          { color: theme.personal.ink },
                        ]}>
                        {KSTU_DOMAIN}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* Index Number */}
                <View style={styles.fieldGroup}>
                  <Text style={[styles.fieldLabel, { color: theme.secondary }]}>
                    Index Number
                  </Text>
                  <View
                    style={[
                      styles.inputWrap,
                      {
                        backgroundColor:
                          matchCheck.state === 'mismatch'
                            ? theme.errorSurface
                            : focusedField === 'index' ||
                                matchCheck.state === 'match'
                              ? fieldFocusBg
                              : fieldBg,
                        borderColor:
                          matchCheck.state === 'mismatch'
                            ? theme.error
                            : matchCheck.state === 'match'
                              ? theme.success
                              : focusedField === 'index'
                                ? theme.primary
                                : fieldBorder,
                      },
                    ]}>
                    <Hash
                      size={18}
                      color={
                        focusedField === 'index'
                          ? theme.primary
                          : theme.mutedText
                      }
                      strokeWidth={1.8}
                    />
                    <TextInput
                      style={[
                        styles.input,
                        styles.monoInput,
                        { color: theme.foreground },
                      ]}
                      value={indexNo}
                      onChangeText={(t) => setIndexNo(t.replace(/\s+/g, ''))}
                      onFocus={() => setFocusedField('index')}
                      onBlur={() => setFocusedField(null)}
                      placeholder="051234567890"
                      placeholderTextColor={theme.mutedText}
                      keyboardType="number-pad"
                      returnKeyType="done"
                      onSubmitEditing={handleStudentLogin}
                    />
                  </View>

                  {matchCheck.state === 'match' ? (
                    <View style={styles.matchRow}>
                      <CheckCircle2
                        size={14}
                        color={theme.success}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[
                          styles.matchSuccessText,
                          { color: theme.success },
                        ]}>
                        Verified for {emailPrefix.trim().toLowerCase()}
                        {KSTU_DOMAIN}
                      </Text>
                    </View>
                  ) : matchCheck.state === 'mismatch' ? (
                    <View style={styles.matchRow}>
                      <AlertCircle
                        size={14}
                        color={theme.error}
                        strokeWidth={2.2}
                      />
                      <Text
                        style={[styles.matchErrorText, { color: theme.error }]}>
                        Invalid student email or index number.
                      </Text>
                    </View>
                  ) : null}
                </View>

                {/* Primary CTA */}
                <View style={styles.actionsBlock}>
                  <Pressable
                    style={({ pressed }) => [
                      styles.primaryButton,
                      { backgroundColor: primaryBtnBg },
                      (isBusy || pressed) && styles.pressed,
                    ]}
                    onPress={handleStudentLogin}
                    disabled={isBusy}>
                    {studentLoginMutation.isPending ? (
                      <ActivityIndicator color={primaryBtnFg} />
                    ) : (
                      <>
                        <Text
                          style={[
                            styles.primaryButtonText,
                            { color: primaryBtnFg },
                          ]}>
                          Continue
                        </Text>
                        <ChevronsRight
                          size={20}
                          color={primaryBtnFg}
                          strokeWidth={2.2}
                        />
                      </>
                    )}
                  </Pressable>

                  <Pressable
                    style={({ pressed }) => [
                      styles.passkeyButton,
                      {
                        backgroundColor: isDark ? '#1C1D21' : '#FFFFFF',
                        borderColor: fieldBorder,
                      },
                      (isBusy || pressed) && styles.pressed,
                    ]}
                    onPress={() => void handlePasskeyLogin()}
                    disabled={isBusy}>
                    <KeyRound
                      size={16}
                      color={theme.foreground}
                      strokeWidth={1.9}
                    />
                    <Text
                      style={[
                        styles.passkeyButtonText,
                        { color: theme.foreground },
                      ]}>
                      Unlock with Biometrics
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>

            {/* Bottom Footer & Subtle Reviewer Disclosure */}
            <View
              style={[
                styles.footerBlock,
                { borderTopColor: theme.divider },
              ]}>
              <View style={styles.reviewerWrap}>
                <Pressable
                  onPress={() => setShowReviewerLogin((prev) => !prev)}
                  style={styles.reviewerToggle}>
                  <Text
                    style={[
                      styles.reviewerToggleText,
                      { color: theme.mutedText },
                    ]}>
                    App Review / Test Account
                  </Text>
                  {showReviewerLogin ? (
                    <ChevronUp size={15} color={theme.mutedText} />
                  ) : (
                    <ChevronDown size={15} color={theme.mutedText} />
                  )}
                </Pressable>

                {showReviewerLogin ? (
                  <View
                    style={[
                      styles.reviewerForm,
                      { backgroundColor: fieldBg },
                    ]}>
                    <View
                      style={[
                        styles.inputWrap,
                        {
                          backgroundColor:
                            focusedField === 'id' ? fieldFocusBg : canvasBg,
                          borderColor:
                            focusedField === 'id' ? theme.primary : fieldBorder,
                        },
                      ]}>
                      <Mail
                        size={17}
                        color={
                          focusedField === 'id'
                            ? theme.primary
                            : theme.mutedText
                        }
                        strokeWidth={1.8}
                      />
                      <TextInput
                        style={[styles.input, { color: theme.foreground }]}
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
                          backgroundColor:
                            focusedField === 'pw' ? fieldFocusBg : canvasBg,
                          borderColor:
                            focusedField === 'pw' ? theme.primary : fieldBorder,
                        },
                      ]}>
                      <Lock
                        size={17}
                        color={
                          focusedField === 'pw'
                            ? theme.primary
                            : theme.mutedText
                        }
                        strokeWidth={1.8}
                      />
                      <TextInput
                        style={[styles.input, { color: theme.foreground }]}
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
                        (isBusy || pressed) && styles.pressed,
                      ]}
                      onPress={handleReviewerLogin}
                      disabled={isBusy}>
                      {reviewerLoginMutation.isPending ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.reviewerSubmitText}>
                          Sign In with Reviewer Credentials
                        </Text>
                      )}
                    </Pressable>
                  </View>
                ) : null}
              </View>

              <View style={styles.linksRow}>
                <Pressable
                  onPress={() =>
                    void WebBrowser.openBrowserAsync(`${SHARE_BASE_URL}/support`)
                  }
                  hitSlop={8}>
                  <Text style={[styles.footerLink, { color: theme.secondary }]}>
                    Helpdesk
                  </Text>
                </Pressable>
                <Text style={[styles.dotSep, { color: theme.mutedText }]}>·</Text>
                <Pressable
                  onPress={() =>
                    void WebBrowser.openBrowserAsync(`${SHARE_BASE_URL}/privacy`)
                  }
                  hitSlop={8}>
                  <Text style={[styles.footerLink, { color: theme.secondary }]}>
                    Privacy Policy
                  </Text>
                </Pressable>
              </View>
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
    paddingHorizontal: roofiSpacing[6],
    paddingTop: roofiSpacing[5],
    paddingBottom: roofiSpacing[5],
    justifyContent: 'space-between',
    gap: roofiSpacing[6],
  },
  mainBlock: { gap: roofiSpacing[6] },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoImg: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
  },
  brandTextWrap: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 5,
  },
  brandPrimary: {
    fontSize: 18,
    fontFamily: roofiTypography.fontFamily.display,
  },
  brandAccent: {
    fontSize: 18,
    fontFamily: roofiTypography.fontFamily.display,
  },
  header: { gap: 8 },
  title: {
    fontSize: 36,
    lineHeight: 42,
    letterSpacing: -0.8,
    fontFamily: roofiTypography.fontFamily.display,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    fontFamily: roofiTypography.fontFamily.body,
  },
  subtitleStrong: {
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  form: { gap: roofiSpacing[4] },
  fieldGroup: { gap: 7 },
  fieldLabel: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  emailCompositeWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 16,
    paddingLeft: 14,
    paddingRight: 6,
    height: 54,
    gap: 10,
  },
  domainSuffixBox: {
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 11,
    justifyContent: 'center',
  },
  domainSuffixText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.mono,
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingHorizontal: 14,
    height: 54,
  },
  input: {
    flex: 1,
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  monoInput: {
    fontFamily: roofiTypography.fontFamily.mono,
  },
  matchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 2,
  },
  matchSuccessText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.bodyBold,
    flex: 1,
  },
  matchErrorText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
    flex: 1,
  },
  actionsBlock: { gap: 12, paddingTop: 6 },
  primaryButton: {
    height: 56,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  primaryButtonText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.bodyBold,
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
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  pressed: { opacity: 0.85 },
  footerBlock: {
    gap: 14,
    paddingTop: roofiSpacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  reviewerWrap: { gap: 12 },
  reviewerToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  reviewerToggleText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
  },
  reviewerForm: {
    gap: 10,
    padding: 14,
    borderRadius: 18,
  },
  reviewerSubmitBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#1E45FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewerSubmitText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  linksRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  footerLink: {
    fontSize: 13,
    fontFamily: roofiTypography.fontFamily.body,
  },
  dotSep: { fontSize: 13 },
});
