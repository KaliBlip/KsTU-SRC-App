import { Link } from 'expo-router';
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
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useLogin } from '@/hooks/use-auth';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

export default function LoginScreen() {
  const theme = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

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

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <View
              style={[
                styles.brandPill,
                { backgroundColor: brandPalette.golden },
              ]}>
              <Text
                style={[
                  styles.brandPillText,
                  {
                    color: brandPalette.chineseBlack,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                KSTU SRC
              </Text>
            </View>
            <Text
              style={[
                styles.heroTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              Student Portal
            </Text>
            <Text
              style={[
                styles.subtitle,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              Sign in with your KsTU index number or student email.
            </Text>
          </View>

          <SurfaceCard style={styles.card}>
            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                Index Number or Email
              </Text>
              <TextInput
                style={[
                  styles.input,
                  {
                    backgroundColor: theme.surfaceSubtle,
                    borderColor: theme.border,
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}
                value={identifier}
                onChangeText={setIdentifier}
                placeholder="e.g. 052242620003 or email@kstu.edu.gh"
                placeholderTextColor={theme.mutedText}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                returnKeyType="next"
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text
                style={[
                  styles.label,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                Password
              </Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[
                    styles.input,
                    styles.passwordInput,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: theme.border,
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Enter your password"
                  placeholderTextColor={theme.mutedText}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                />
                <Pressable
                  style={styles.toggleBtn}
                  onPress={() => setShowPassword((prev) => !prev)}>
                  <Text
                    style={[
                      styles.toggleText,
                      {
                        color: theme.primary,
                        fontFamily: roofiTypography.fontFamily.bodyBold,
                      },
                    ]}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </Pressable>
              </View>
            </View>

            <Link
              href="/forgot-password"
              style={[
                styles.forgotLink,
                {
                  color: theme.primary,
                  fontFamily: roofiTypography.fontFamily.bodyBold,
                },
              ]}>
              Forgot Password?
            </Link>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.primary },
                (loginMutation.isPending || pressed) && styles.buttonPressed,
              ]}
              onPress={handleLogin}
              disabled={loginMutation.isPending}>
              {loginMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.buttonText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Sign In
                </Text>
              )}
            </Pressable>
          </SurfaceCard>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: roofiSpacing[6],
  },
  header: {
    marginBottom: roofiSpacing[6],
    gap: roofiSpacing[2],
  },
  brandPill: {
    alignSelf: 'flex-start',
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 5,
    borderRadius: roofiRadii.pill,
  },
  brandPillText: {
    fontSize: 11,
    letterSpacing: 1,
  },
  heroTitle: {
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    gap: roofiSpacing[4],
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 13,
  },
  input: {
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 13,
    fontSize: 15,
  },
  passwordRow: {
    position: 'relative',
    justifyContent: 'center',
  },
  passwordInput: {
    paddingRight: 64,
  },
  toggleBtn: {
    position: 'absolute',
    right: 14,
    paddingVertical: 6,
  },
  toggleText: {
    fontSize: 13,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    fontSize: 13,
  },
  button: {
    borderRadius: roofiRadii.pill,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: roofiSpacing[1],
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
});
