import { Image } from 'expo-image';
import { type Href, Redirect } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import * as WebBrowser from 'expo-web-browser';
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Hash,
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
import { useMicrosoftLogin, useStudentDirectLogin } from '@/hooks/use-auth';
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

  // Student Direct Login state (TEMPORARY for testing)
  const [emailPrefix, setEmailPrefix] = useState('');
  const [indexNo, setIndexNo] = useState('');
  const [showTestLogin, setShowTestLogin] = useState(false);
  const [focusedField, setFocusedField] = useState<'email' | 'index' | null>(null);
  
  // Main email input for Microsoft SSO
  const [mainEmail, setMainEmail] = useState('');
  const [isMainEmailFocused, setIsMainEmailFocused] = useState(false);

  const studentLoginMutation = useStudentDirectLogin();
  const microsoftLoginMutation = useMicrosoftLogin();

  const handleEmailChange = (raw: string) => {
    const cleaned = raw
      .replace(/\s+/g, '')
      .replace(/@kstu\.edu\.gh$/i, '')
      .split('@')[0];
    setEmailPrefix(cleaned);
  };

  if (status === 'needsProfile') {
    return <Redirect href={'/(auth)/complete-profile' as Href} />;
  }

  const isBusy =
    studentLoginMutation.isPending || microsoftLoginMutation.isPending;

  const handleStudentLogin = () => {
    const prefix = emailPrefix.trim().toLowerCase();
    const digits = indexNo.replace(/\D/g, '');

    if (!prefix) {
      toast.warning(
        'Missing Student Email',
        'Enter your KsTU student email.',
      );
      return;
    }
    if (digits.length < 8) {
      toast.warning(
        'Sign-In Error',
        'Invalid student email or index number.',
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
            err.message || 'Invalid student email or index number.',
          );
        },
      },
    );
  };

  const handleMainLogin = () => {
    // Both buttons launch Microsoft SSO
    handleMicrosoftLogin();
  };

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

              {/* Email Input */}
              <View style={styles.form}>
                <View
                  style={[
                    styles.inputContainer,
                    {
                      backgroundColor: isMainEmailFocused ? fieldFocusBg : fieldBg,
                      borderColor: isMainEmailFocused ? theme.primary : fieldBorder,
                    },
                  ]}>
                  <TextInput
                    style={[styles.emailInput, { color: theme.foreground }]}
                    value={mainEmail}
                    onChangeText={setMainEmail}
                    onFocus={() => setIsMainEmailFocused(true)}
                    onBlur={() => setIsMainEmailFocused(false)}
                    placeholder="Add your student email"
                    placeholderTextColor={theme.mutedText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="done"
                    onSubmitEditing={handleMainLogin}
                  />
                </View>

                {/* Login Button */}
                <Pressable
                  style={({ pressed }) => [
                    styles.loginButton,
                    (isBusy || pressed) && styles.pressed,
                  ]}
                  onPress={handleMainLogin}
                  disabled={isBusy}>
                  {microsoftLoginMutation.isPending ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.loginButtonText}>Login</Text>
                  )}
                </Pressable>

                {/* Divider */}
                <View style={styles.dividerContainer}>
                  <View style={[styles.dividerLine, { backgroundColor: theme.divider }]} />
                  <Text style={[styles.dividerText, { color: theme.mutedText }]}>or</Text>
                  <View style={[styles.dividerLine, { backgroundColor: theme.divider }]} />
                </View>

                {/* Microsoft SSO Button */}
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
                        <View style={[styles.msRow]}>
                          <View style={[styles.msTile, { backgroundColor: '#F25022' }]} />
                          <View style={[styles.msTile, { backgroundColor: '#7FBA00' }]} />
                        </View>
                        <View style={[styles.msRow]}>
                          <View style={[styles.msTile, { backgroundColor: '#00A4EF' }]} />
                          <View style={[styles.msTile, { backgroundColor: '#FFB900' }]} />
                        </View>
                      </View>
                      <Text style={styles.microsoftButtonText}>Sign in with Microsoft</Text>
                    </>
                  )}
                </Pressable>

                {/* Privacy Text */}
                <Text style={[styles.privacyText, { color: theme.mutedText }]}>
                  By clicking 'Sign in with' you agree to our Privacy Policy.
                </Text>
              </View>
            </View>

            {/* Bottom Footer */}
            <View
              style={[
                styles.footerBlock,
                { borderTopColor: theme.divider },
              ]}>
              {/* Test Login Toggle (TEMPORARY) */}
              <View style={styles.testLoginWrap}>
                <Pressable
                  onPress={() => setShowTestLogin((prev) => !prev)}
                  style={styles.testLoginToggle}>
                  <Text
                    style={[
                      styles.testLoginToggleText,
                      { color: theme.mutedText },
                    ]}>
                    Test Login (Email + Index)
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
                          backgroundColor:
                            focusedField === 'email' ? fieldFocusBg : canvasBg,
                          borderColor:
                            focusedField === 'email' ? theme.primary : fieldBorder,
                        },
                      ]}>
                      <Mail
                        size={17}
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
                        placeholder="sd.name0123"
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

                    <View
                      style={[
                        styles.inputWrap,
                        {
                          backgroundColor:
                            focusedField === 'index' ? fieldFocusBg : canvasBg,
                          borderColor:
                            focusedField === 'index' ? theme.primary : fieldBorder,
                        },
                      ]}>
                      <Hash
                        size={17}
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

                    <Pressable
                      style={({ pressed }) => [
                        styles.testLoginSubmitBtn,
                        (isBusy || pressed) && styles.pressed,
                      ]}
                      onPress={handleStudentLogin}
                      disabled={isBusy}>
                      {studentLoginMutation.isPending ? (
                        <ActivityIndicator color="#FFFFFF" />
                      ) : (
                        <Text style={styles.testLoginSubmitText}>
                          Sign In with Email + Index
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
  logoContainer: {
    alignItems: 'center',
    marginBottom: roofiSpacing[4],
  },
  logoSquare: {
    width: 64,
    height: 64,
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
  },
  msRow: {
    flexDirection: 'row',
    height: 12,
  },
  msTile: {
    width: 12,
    height: 12,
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
