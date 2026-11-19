import { router } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  Mail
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
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useForgotPassword } from '@/hooks/use-auth';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const [identifier, setIdentifier] = useState('');
  const [focused, setFocused] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const forgotMutation = useForgotPassword();

  const handleSubmit = () => {
    setSuccessMessage(null);
    if (!identifier.trim()) {
      toast.warning('Missing ID', 'Enter your student email or index number.');
      return;
    }

    forgotMutation.mutate(identifier, {
      onSuccess: (res) => {
        const msg = res.message || 'Password reset instructions sent.';
        setSuccessMessage(msg);
        toast.success('Reset Sent', msg);
      },
      onError: (err) => {
        const msg =
          err instanceof ApiError ? err.message : err?.message ?? 'Request failed';
        toast.error('Reset Failed', msg);
      },
    });
  };

  return (
    <View style={styles.root}>
      <AuthBackdrop />
      <SafeAreaView style={styles.safeArea} edges={['top', 'bottom']}>
        <View style={styles.headerBar}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            style={({ pressed }) => [
              styles.backIconBtn,
              pressed && styles.buttonPressed,
            ]}>
            <ChevronLeft size={22} color="#FFFFFF" strokeWidth={2} />
          </Pressable>
          <View>
            <Text
              style={[
                styles.headerSub,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              ACCOUNT RECOVERY
            </Text>
            <Text
              style={[
                styles.headerTitle,
                { fontFamily: roofiTypography.fontFamily.display },
              ]}>
              Reset Password
            </Text>
          </View>
        </View>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <View style={styles.heroBlock}>
              {/* <View
                style={[
                  styles.heroIconWrap,
                  { backgroundColor: theme.gold.surface },
                ]}>
                <KeyRound size={24} color={theme.gold.ink} strokeWidth={1.9} />
              </View> */}
              <Text
                style={[
                  styles.heroTitle,
                  {
                    color: '#FFFFFF',
                    fontFamily: roofiTypography.fontFamily.displayMedium,
                  },
                ]}>
                Recover Your Access
              </Text>
              <Text
                style={[
                  styles.description,
                  {
                    color: 'rgba(255,255,255,0.84)',
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Enter your KsTU student email or index number and we will send a
                new password to your registered phone number.
              </Text>
            </View>

            <SurfaceCard style={styles.card}>
              {successMessage ? (
                <View
                  style={[
                    styles.successBox,
                    {
                      backgroundColor: theme.successSurface,
                      borderColor: theme.success,
                    },
                  ]}>
                  <View style={styles.successHeader}>
                    <CheckCircle2
                      size={18}
                      color={theme.success}
                      strokeWidth={2}
                    />
                    <Text
                      style={[
                        styles.successText,
                        {
                          color: theme.success,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {successMessage}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => router.back()}
                    style={({ pressed }) => [
                      styles.backBtn,
                      { backgroundColor: theme.surface },
                      pressed && styles.buttonPressed,
                    ]}>
                    <Text
                      style={[
                        styles.backBtnText,
                        {
                          color: theme.primary,
                          fontFamily: roofiTypography.fontFamily.bodyBold,
                        },
                      ]}>
                      Return to Sign In
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <View style={styles.fieldGroup}>
                <Text
                  style={[
                    styles.label,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  Student Email or Index Number
                </Text>
                <View
                  style={[
                    styles.inputWrap,
                    {
                      backgroundColor: theme.surfaceSubtle,
                      borderColor: focused ? theme.primary : theme.border,
                    },
                  ]}>
                  <Mail
                    size={18}
                    color={focused ? theme.primary : theme.mutedText}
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
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    placeholder="052242620003 or email@kstu.edu.gh"
                    placeholderTextColor={theme.mutedText}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="email-address"
                    returnKeyType="done"
                    onSubmitEditing={handleSubmit}
                  />
                </View>
              </View>

              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  { backgroundColor: brandPalette.ultramarineBlue },
                  (forgotMutation.isPending || pressed) && styles.buttonPressed,
                ]}
                onPress={handleSubmit}
                disabled={forgotMutation.isPending}>
                {forgotMutation.isPending ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Text
                      style={[
                        styles.buttonText,
                        { fontFamily: roofiTypography.fontFamily.bodyBold },
                      ]}>
                      Send Reset Password
                    </Text>
                    <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.2} />
                  </>
                )}
              </Pressable>
            </SurfaceCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safeArea: { flex: 1 },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[2],
    paddingBottom: roofiSpacing[3],
  },
  backIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSub: {
    color: 'rgba(255,255,255,0.75)',
    fontSize: 10,
    letterSpacing: 1.2,
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 22,
    lineHeight: 26,
  },
  flex: { flex: 1 },
  content: {
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[4],
    paddingBottom: roofiSpacing[8],
    gap: roofiSpacing[5],
  },
  heroBlock: {
    gap: roofiSpacing[2],
  },
  heroIconWrap: {
    width: 48,
    height: 48,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroTitle: {
    fontSize: 24,
    lineHeight: 29,
  },
  description: {
    fontSize: 14,
    lineHeight: 20,
  },
  card: {
    padding: roofiSpacing[5],
    gap: roofiSpacing[4],
  },
  successBox: {
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    padding: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  successHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: roofiSpacing[2],
  },
  successText: {
    flex: 1,
    fontSize: 14,
    lineHeight: 20,
  },
  backBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
  },
  backBtnText: {
    fontSize: 13,
  },
  fieldGroup: {
    gap: 8,
  },
  label: {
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
  button: {
    marginTop: roofiSpacing[2],
    height: 54,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonPressed: { opacity: 0.85 },
  buttonText: { color: '#FFFFFF', fontSize: 15 },
});
