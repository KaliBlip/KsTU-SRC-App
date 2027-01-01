import { Image } from 'expo-image';
import { type Href, Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import {
  ChevronDown,
  ChevronUp,
  LockKeyhole,
  Mail,
} from '@/components/ui/icons';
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

import { WEB_BASE_URL } from '@/config/env';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useReviewerSignInEnabled } from '@/hooks/use-app-config';
import { useMicrosoftLogin, useReviewerLogin } from '@/hooks/use-auth';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_LOGO = require('@/assets/images/src.jpeg');
const REVIEWER_EMAIL = 'appreview@src-kstu.com';

export default function LoginScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const status = useAuthStore((s) => s.status);

  const canvasBg = theme.background;
  const fieldBg = theme.surface;
  const fieldFocusBg = theme.surface;
  const fieldBorder = theme.border;

  const reviewerLoginMutation = useReviewerLogin();
  const microsoftLoginMutation = useMicrosoftLogin();
  const reviewerSignInEnabled = useReviewerSignInEnabled();

  if (status === 'needsProfile') {
    return <Redirect href={'/(auth)/complete-profile' as Href} />;
  }

  const isBusy = reviewerLoginMutation.isPending || microsoftLoginMutation.isPending;

  const handleMicrosoftLogin = () => {
    microsoftLoginMutation.mutate(undefined, {
      onSuccess: ({ user }) => {
        toast.success(
          'Welcome',
          user.name?.trim() || 'Complete your profile to get started.',
        );
      },
      onError: (err) => {
        toast.error(
          'Sign-In Failed',
          err.message || 'Could not complete Microsoft sign-in.',
        );
      },
    });
  };

  const handleReviewerLogin = (password: string) => {
    if (!password) {
      toast.warning('Password Required', 'Enter the reviewer account password.');
      return Promise.resolve();
    }
    return new Promise<void>((resolve) => {
      reviewerLoginMutation.mutate(password, {
        onSuccess: ({ user }) => {
          toast.success('Welcome', user.name?.trim() || 'Reviewer account signed in.');
        },
        onError: (err) => {
          toast.error('Test Sign-In Failed', err.message || 'Check the reviewer password.');
        },
        onSettled: () => resolve(),
      });
    });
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
              {/* Logo */}
              <View style={styles.logoContainer}>
                <Image
                  source={SRC_LOGO}
                  style={styles.logoSquare}
                  contentFit="cover"
                />
              </View>

              {/* Welcome Header */}
              <View style={styles.header}>
                <Text style={[styles.welcomeTitle, { color: theme.foreground }]}>
                  Welcome!
                </Text>
                <Text style={[styles.welcomeSubtitle, { color: theme.foreground }]}>
                  to KsTU SRC Connect
                </Text>
              </View>

              {/* Institutional Microsoft Entra ID single sign-on */}
              <View style={styles.form}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Sign in with KsTU Student Account"
                  accessibilityState={{ disabled: isBusy, busy: microsoftLoginMutation.isPending }}
                  style={({ pressed }) => [
                    styles.microsoftButton,
                    (isBusy || pressed) && styles.pressed,
                  ]}
                  onPress={handleMicrosoftLogin}
                  disabled={isBusy}>
                  {microsoftLoginMutation.isPending ? (
                    <ActivityIndicator color="#111111" />
                  ) : (
                    <>
                      <View style={styles.microsoftLogo}>
                        <View style={[styles.msTile, { backgroundColor: '#F25022' }]} />
                        <View style={[styles.msTile, { backgroundColor: '#7FBA00' }]} />
                        <View style={[styles.msTile, { backgroundColor: '#00A4EF' }]} />
                        <View style={[styles.msTile, { backgroundColor: '#FFB900' }]} />
                      </View>
                      <Text style={styles.microsoftButtonText}>
                        Sign in with KsTU Student Account
                      </Text>
                    </>
                  )}
                </Pressable>

                {/* Institutional & Legal Notice */}
                <Text style={[styles.privacyText, { color: theme.mutedText }]}>
                  Use your official @kstu.edu.gh Microsoft student email. By continuing, you agree to our{' '}
                  <Text
                    accessibilityRole="link"
                    onPress={() =>
                      void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/terms`)
                    }
                    style={{ color: theme.primary, textDecorationLine: 'underline' }}>
                    Terms of Use
                  </Text>{' '}
                  and{' '}
                  <Text
                    accessibilityRole="link"
                    onPress={() =>
                      void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/privacy`)
                    }
                    style={{ color: theme.primary, textDecorationLine: 'underline' }}>
                    Privacy Policy
                  </Text>
                  .
                </Text>
              </View>
            </View>

            {/* Bottom Footer */}
            <View
              style={[
                styles.footerBlock,
                { borderTopColor: theme.divider },
              ]}>
              {reviewerSignInEnabled.data !== false ? (
                <ReviewerTestLogin
                  canvasBg={canvasBg}
                  fieldBg={fieldBg}
                  fieldFocusBg={fieldFocusBg}
                  fieldBorder={fieldBorder}
                  isBusy={isBusy}
                  isPending={reviewerLoginMutation.isPending}
                  onSubmit={handleReviewerLogin}
                />
              ) : null}

              <View style={styles.linksRow}>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Open Helpdesk"
                  onPress={() =>
                    void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/support`)
                  }
                  hitSlop={10}>
                  <Text style={[styles.footerLink, { color: theme.secondary }]}>
                    Helpdesk
                  </Text>
                </Pressable>
                <Text style={[styles.dotSep, { color: theme.mutedText }]}>·</Text>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Open Terms of Use"
                  onPress={() =>
                    void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/terms`)
                  }
                  hitSlop={10}>
                  <Text style={[styles.footerLink, { color: theme.secondary }]}>
                    Terms
                  </Text>
                </Pressable>
                <Text style={[styles.dotSep, { color: theme.mutedText }]}>·</Text>
                <Pressable
                  accessibilityRole="link"
                  accessibilityLabel="Open Privacy Policy"
                  onPress={() =>
                    void WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/privacy`)
                  }
                  hitSlop={10}>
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

type ReviewerTestLoginProps = {
  canvasBg: string;
  fieldBg: string;
  fieldFocusBg: string;
  fieldBorder: string;
  isBusy: boolean;
  isPending: boolean;
  onSubmit: (password: string) => Promise<void>;
};

function ReviewerTestLogin({
  canvasBg,
  fieldBg,
  fieldFocusBg,
  fieldBorder,
  isBusy,
  isPending,
  onSubmit,
}: ReviewerTestLoginProps) {
  const theme = useTheme();
  const [showTestLogin, setShowTestLogin] = useState(false);
  const [testPassword, setTestPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);

  const handleSubmit = async () => {
    await onSubmit(testPassword);
    setTestPassword('');
  };

  return (
    <View style={styles.testLoginWrap}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Toggle reviewer test login"
        accessibilityState={{ expanded: showTestLogin }}
        hitSlop={8}
        onPress={() => setShowTestLogin((prev) => !prev)}
        style={styles.testLoginToggle}>
        <Text style={[styles.testLoginToggleText, { color: theme.mutedText }]}>
          Test login
        </Text>
        {showTestLogin ? (
          <ChevronUp size={15} color={theme.mutedText} />
        ) : (
          <ChevronDown size={15} color={theme.mutedText} />
        )}
      </Pressable>

      {showTestLogin ? (
        <View style={[styles.testLoginForm, { backgroundColor: fieldBg }]}>
          <View
            style={[
              styles.inputWrap,
              { backgroundColor: canvasBg, borderColor: fieldBorder },
            ]}>
            <Mail size={17} color={theme.mutedText} strokeWidth={1.8} />
            <Text
              style={[styles.input, { color: theme.foreground }]}
              accessibilityLabel="Reviewer email">
              {REVIEWER_EMAIL}
            </Text>
          </View>

          <View
            style={[
              styles.inputWrap,
              {
                backgroundColor: passwordFocused ? fieldFocusBg : canvasBg,
                borderColor: passwordFocused ? theme.primary : fieldBorder,
              },
            ]}>
            <LockKeyhole
              size={17}
              color={passwordFocused ? theme.primary : theme.mutedText}
              strokeWidth={1.8}
            />
            <TextInput
              style={[styles.input, { color: theme.foreground }]}
              value={testPassword}
              onChangeText={setTestPassword}
              onFocus={() => setPasswordFocused(true)}
              onBlur={() => setPasswordFocused(false)}
              placeholder="Reviewer password"
              placeholderTextColor={theme.mutedText}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Sign in as reviewer"
            accessibilityState={{ disabled: isBusy, busy: isPending }}
            style={({ pressed }) => [
              styles.testLoginSubmitBtn,
              (isBusy || pressed) && styles.pressed,
            ]}
            onPress={handleSubmit}
            disabled={isBusy}>
            {isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.testLoginSubmitText}>Sign in as reviewer</Text>
            )}
          </Pressable>
        </View>
      ) : null}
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
    justifyContent: 'center',
    gap: roofiSpacing[6],
  },
  mainBlock: { 
    gap: roofiSpacing[6],
    flexGrow: 1,
    justifyContent: 'center',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: roofiSpacing[4],
  },
  logoSquare: {
    width: 128,
    height: 128,
    borderRadius: 12,
  },
  header: {
    alignItems: 'center',
    gap: 4,
    marginBottom: roofiSpacing[6],
  },
  welcomeTitle: {
    fontSize: 34,
    lineHeight: 41,
    letterSpacing: -0.4,
    fontFamily: roofiTypography.fontFamily.display,
  },
  welcomeSubtitle: {
    fontSize: 17,
    lineHeight: 23,
    fontFamily: roofiTypography.fontFamily.body,
  },
  form: { gap: roofiSpacing[4] },
  inputContainer: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 54,
    justifyContent: 'center',
  },
  emailInput: {
    fontSize: 16,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 0,
  },
  loginButton: {
    height: 54,
    borderRadius: 12,
    backgroundColor: '#1E45FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    fontSize: 16,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontSize: 14,
    fontFamily: roofiTypography.fontFamily.body,
  },
  microsoftButton: {
    minHeight: 54,
    borderRadius: 14,
    borderCurve: 'continuous',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  microsoftLogo: {
    width: 24,
    height: 24,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 1,
  },
  msTile: {
    width: 11,
    height: 11,
  },
  microsoftButtonText: {
    fontSize: 16,
    lineHeight: 21,
    color: '#000000',
    fontFamily: roofiTypography.fontFamily.display,
  },
  privacyText: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
    lineHeight: 18,
  },
  pressed: { opacity: 0.85 },
  footerBlock: {
    gap: 14,
    paddingTop: roofiSpacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  testLoginWrap: { gap: 12 },
  testLoginToggle: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  testLoginToggleText: {
    fontSize: 13,
    lineHeight: 18,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  testLoginForm: {
    gap: 10,
    padding: 14,
    borderRadius: 20,
    borderCurve: 'continuous',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    minHeight: 52,
  },
  input: {
    flex: 1,
    fontSize: 16,
    fontFamily: roofiTypography.fontFamily.body,
    paddingVertical: 12,
  },
  monoInput: {
    fontFamily: roofiTypography.fontFamily.mono,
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
  testLoginSubmitBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    backgroundColor: '#1E45FB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  testLoginSubmitText: {
    fontSize: 13,
    color: '#FFFFFF',
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  linksRow: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  footerLink: {
    fontSize: 13,
    lineHeight: 18,
    paddingVertical: 8,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  dotSep: { fontSize: 13 },
});
