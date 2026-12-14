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
                  Sign in with your KsTU Microsoft account.
                </Text>
              </View>

              {/* Microsoft SSO Button */}
              <View style={styles.form}>
                <Pressable
                  style={({ pressed }) => [
                    styles.microsoftButton,
                    { backgroundColor: primaryBtnBg },
                    (isBusy || pressed) && styles.pressed,
                  ]}
                  onPress={handleMicrosoftLogin}
                  disabled={isBusy}>
                  {microsoftLoginMutation.isPending ? (
                    <ActivityIndicator color={primaryBtnFg} />
                  ) : (
                    <>
                      <Text
                        style={[
                          styles.microsoftButtonText,
                          { color: primaryBtnFg },
                        ]}>
                        Sign in with Microsoft
                      </Text>
                      <ChevronRight
                        size={20}
                        color={primaryBtnFg}
                        strokeWidth={2.2}
                      />
                    </>
                  )}
                </Pressable>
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
  form: { gap: roofiSpacing[4] },
  microsoftButton: {
    height: 56,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  microsoftButtonText: {
    fontSize: 15,
    fontFamily: roofiTypography.fontFamily.bodyBold,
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
