import { Image } from 'expo-image';
import { type Href, Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import {
  ChevronDown,
  ChevronUp,
  LockKeyhole,
  Mail,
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

import { SHARE_BASE_URL } from '@/config/env';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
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

  const canvasBg = isDark ? '#111214' : '#FFFFFF';
  const fieldBg = isDark ? '#1C1D21' : '#F8F9FA';
  const fieldFocusBg = isDark ? '#22242A' : '#FFFFFF';
  const fieldBorder = isDark ? '#2A2C33' : '#E2E8F0';

  // The footer password form is restricted to the App Store reviewer account.
  const [showTestLogin, setShowTestLogin] = useState(false);
  const [testPassword, setTestPassword] = useState('');
  const [passwordFocused, setPasswordFocused] = useState(false);

  const reviewerLoginMutation = useReviewerLogin();
  const microsoftLoginMutation = useMicrosoftLogin();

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

  const handleReviewerLogin = () => {
    if (!testPassword) {
      toast.warning('Password Required', 'Enter the reviewer account password.');
      return;
    }
    reviewerLoginMutation.mutate(testPassword, {
      onSuccess: ({ user }) => {
        setTestPassword('');
        toast.success('Welcome', user.name?.trim() || 'Reviewer account signed in.');
      },
      onError: (err) => {
        toast.error('Test Sign-In Failed', err.message || 'Check the reviewer password.');
      },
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

              {/* Microsoft single sign-on */}
              <View style={styles.form}>
                <Pressable
                  style={({ pressed }) => [
                    styles.microsoftButton,
                    (isBusy || pressed) && styles.pressed,
                  ]}
                  onPress={handleMicrosoftLogin}
                  disabled={isBusy}>
                  {microsoftLoginMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <>
                      <View style={styles.microsoftLogo}>
                        <View style={[styles.msTile, { backgroundColor: '#F25022' }]} />
                        <View style={[styles.msTile, { backgroundColor: '#7FBA00' }]} />
                        <View style={[styles.msTile, { backgroundColor: '#00A4EF' }]} />
                        <View style={[styles.msTile, { backgroundColor: '#FFB900' }]} />
                      </View>
                      <Text style={styles.microsoftButtonText}>Continue with Microsoft</Text>
                    </>
                  )}
                </Pressable>

                {/* Privacy Text */}
                <Text style={[styles.privacyText, { color: theme.mutedText }]}>
                  By continuing, you agree to our Privacy Policy.
                </Text>
              </View>
            </View>

            {/* Bottom Footer */}
            <View
              style={[
                styles.footerBlock,
                { borderTopColor: theme.divider },
              ]}>
              {/* Reviewer test login */}
              <View style={styles.testLoginWrap}>
                <Pressable
                  onPress={() => setShowTestLogin((prev) => !prev)}
                  style={styles.testLoginToggle}>
                  <Text
                    style={[
                      styles.testLoginToggleText,
                      { color: theme.mutedText },
                    ]}>
                    Test login
                  </Text>
                  {showTestLogin ? (
                    <ChevronUp size={15} color={theme.mutedText} />
                  ) : (
                    <ChevronDown size={15} color={theme.mutedText} />
                  )}
                </Pressable>

                {showTestLogin ? (
                  <View
                    style={[
                      styles.testLoginForm,
                      { backgroundColor: fieldBg },
                    ]}>
                    <View
                      style={[
                        styles.inputWrap,
                        {
                            backgroundColor: canvasBg,
                            borderColor: fieldBorder,
                        },
                      ]}>
                      <Mail
                        size={17}
                        color={theme.mutedText}
                        strokeWidth={1.8}
                      />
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
                        onSubmitEditing={handleReviewerLogin}
                      />
                    </View>

                    <Pressable
                      style={({ pressed }) => [
                        styles.testLoginSubmitBtn,
                        (isBusy || pressed) && styles.pressed,
                      ]}
                      onPress={handleReviewerLogin}
                      disabled={isBusy}>
                      {reviewerLoginMutation.isPending ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.testLoginSubmitText}>
                          Sign in as reviewer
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
    fontSize: 32,
    fontFamily: roofiTypography.fontFamily.display,
    fontWeight: 'bold',
  },
  welcomeSubtitle: {
    fontSize: 18,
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
    height: 54,
    borderRadius: 12,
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
    color: '#000000',
    fontFamily: roofiTypography.fontFamily.body,
  },
  privacyText: {
    fontSize: 12,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
    lineHeight: 16,
  },
  pressed: { opacity: 0.85 },
  footerBlock: {
    gap: 14,
    paddingTop: roofiSpacing[3],
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  testLoginWrap: { gap: 12 },
  testLoginToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 4,
  },
  testLoginToggleText: {
    fontSize: 12,
    fontFamily: roofiTypography.fontFamily.body,
  },
  testLoginForm: {
    gap: 10,
    padding: 14,
    borderRadius: 18,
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
