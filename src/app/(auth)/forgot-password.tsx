import { router } from 'expo-router';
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
import { TopHeader } from '@/components/ui/TopHeader';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useForgotPassword } from '@/hooks/use-auth';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

export default function ForgotPasswordScreen() {
  const theme = useTheme();
  const [identifier, setIdentifier] = useState('');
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
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}>
      <TopHeader
        title="Reset Password"
        subtitle="Account Recovery"
        leftMode="back"
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <SurfaceCard style={styles.card}>
            <Text
              style={[
                styles.description,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              Enter your KsTU student email or index number and we will send a
              new password to your registered phone number.
            </Text>

            {successMessage ? (
              <View
                style={[
                  styles.successBox,
                  {
                    backgroundColor: theme.successSurface,
                    borderColor: theme.success,
                  },
                ]}>
                <Text
                  style={[
                    styles.successText,
                    {
                      color: theme.success,
                      fontFamily: roofiTypography.fontFamily.bodyBold,
                    },
                  ]}>
                  {successMessage}
                </Text>
                <Pressable onPress={() => router.back()} style={styles.backBtn}>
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
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.bodyBold,
                  },
                ]}>
                Student Email or Index Number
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
                returnKeyType="done"
                onSubmitEditing={handleSubmit}
              />
            </View>

            <Pressable
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.primary },
                (forgotMutation.isPending || pressed) && styles.buttonPressed,
              ]}
              onPress={handleSubmit}
              disabled={forgotMutation.isPending}>
              {forgotMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.buttonText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Send Reset Request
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
  content: { padding: roofiSpacing[5] },
  card: { gap: roofiSpacing[4] },
  description: { fontSize: 14, lineHeight: 20 },
  successBox: {
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    padding: roofiSpacing[4],
    gap: roofiSpacing[2],
  },
  successText: { fontSize: 14 },
  backBtn: { alignSelf: 'flex-start' },
  backBtnText: { fontSize: 13, textDecorationLine: 'underline' },
  fieldGroup: { gap: 6 },
  label: { fontSize: 13 },
  input: {
    borderWidth: 1,
    borderRadius: roofiRadii.xl,
    paddingHorizontal: roofiSpacing[4],
    paddingVertical: 13,
    fontSize: 15,
  },
  button: {
    borderRadius: roofiRadii.pill,
    paddingVertical: 15,
    alignItems: 'center',
  },
  buttonPressed: { opacity: 0.8 },
  buttonText: { color: '#FFFFFF', fontSize: 15 },
});
