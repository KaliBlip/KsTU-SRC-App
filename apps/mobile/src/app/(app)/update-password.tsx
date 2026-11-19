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
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormField } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useUpdatePassword } from '@/hooks/use-auth';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

export default function UpdatePasswordScreen() {
  const theme = useTheme();
  const [oldPassword, setOldPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const updateMutation = useUpdatePassword();

  const handleSubmit = () => {
    if (!oldPassword || !password || !confirmation) {
      toast.warning('Missing Fields', 'Please fill in all password fields.');
      return;
    }
    if (password.length < 6) {
      toast.warning('Weak Password', 'New password must be at least 6 characters.');
      return;
    }
    if (password !== confirmation) {
      toast.warning('Mismatch', 'New password and confirmation do not match.');
      return;
    }

    updateMutation.mutate(
      { oldPassword, password, confirmation },
      {
        onSuccess: (res) => {
          toast.success('Updated', res.message || 'Password updated.');
          setOldPassword('');
          setPassword('');
          setConfirmation('');
          router.back();
        },
        onError: (err) => {
          toast.error('Update Failed', err.message);
        },
      },
    );
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: theme.background }]}
      edges={['top', 'bottom']}>
      <TopHeader
        title="Update Password"
        subtitle="Account · Security"
        leftMode="back"
      />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <SurfaceCard style={styles.card}>
            <FormField
              label="Current Password"
              required
              secureTextEntry
              autoCapitalize="none"
              value={oldPassword}
              onChangeText={setOldPassword}
            />
            <FormField
              label="New Password"
              required
              secureTextEntry
              autoCapitalize="none"
              value={password}
              onChangeText={setPassword}
            />
            <FormField
              label="Confirm New Password"
              required
              secureTextEntry
              autoCapitalize="none"
              value={confirmation}
              onChangeText={setConfirmation}
            />

            <Pressable
              disabled={updateMutation.isPending}
              onPress={handleSubmit}
              style={({ pressed }) => [
                styles.button,
                { backgroundColor: theme.primary },
                (updateMutation.isPending || pressed) && styles.pressed,
              ]}>
              {updateMutation.isPending ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Text
                  style={[
                    styles.buttonText,
                    { fontFamily: roofiTypography.fontFamily.bodyBold },
                  ]}>
                  Save New Password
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
  safe: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: roofiSpacing[5] },
  card: { gap: roofiSpacing[4] },
  button: {
    borderRadius: roofiRadii.pill,
    paddingVertical: 15,
    alignItems: 'center',
    marginTop: roofiSpacing[2],
  },
  buttonText: { color: '#FFFFFF', fontSize: 15 },
  pressed: { opacity: 0.8 },
});
