import { Image } from 'expo-image';
import * as LocalAuthentication from 'expo-local-authentication';
import { StatusBar } from 'expo-status-bar';
import { KeyRound, ShieldCheck } from '@/components/ui/icons';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const SRC_CRESTS = require('@/assets/images/kstu-src-crests.png');

type Props = {
  onUnlocked: () => void;
};

export function BiometricLockOverlay({ onUnlocked }: Props) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const signOut = useAuthStore((s) => s.signOut);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const attemptUnlock = useCallback(async () => {
    setBusy(true);
    setErrorMsg(null);
    try {
      const hasHardware = await LocalAuthentication.hasHardwareAsync();
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();

      if (!hasHardware || !isEnrolled) {
        setErrorMsg('Biometrics are not configured or enrolled on this device. Sign in again to continue.');
        return;
      }

      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Unlock KsTU SRC',
        cancelLabel: 'Cancel',
        fallbackLabel: 'Use Passcode',
      });

      if (result.success) {
        onUnlocked();
      } else {
        setErrorMsg('Verification cancelled. Tap below to unlock.');
      }
    } catch {
      setErrorMsg('Could not verify biometrics. Try again.');
    } finally {
      setBusy(false);
    }
  }, [onUnlocked]);

  useEffect(() => {
    const timer = setTimeout(() => void attemptUnlock(), 0);
    return () => clearTimeout(timer);
  }, [attemptUnlock]);

  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        styles.overlay,
        {
          backgroundColor: theme.background,
          paddingTop: insets.top,
          paddingBottom: insets.bottom,
        },
      ]}>
      <StatusBar style={theme.scheme === 'dark' ? 'light' : 'dark'} />
      <View style={styles.content}>
        <View style={styles.crestBadge}>
          <Image
            source={SRC_CRESTS}
            style={styles.crestImg}
            contentFit="contain"
          />
        </View>

        <View
          style={[
            styles.iconCircle,
            { backgroundColor: theme.personal.surface },
          ]}>
          <ShieldCheck size={28} color={theme.primary} strokeWidth={1.9} />
        </View>

        <Text
          style={[
            styles.title,
            {
              color: theme.foreground,
              fontFamily: roofiTypography.fontFamily.display,
            },
          ]}>
          Session Locked
        </Text>

        <Text
          style={[
            styles.subtitle,
            {
              color: theme.secondary,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          {errorMsg ?? 'Verify with Face ID, Touch ID, or passcode to continue.'}
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Unlock with biometrics"
          accessibilityState={{ disabled: busy, busy }}
          onPress={() => void attemptUnlock()}
          disabled={busy}
          style={({ pressed }) => [
            styles.unlockBtn,
            { backgroundColor: brandPalette.ultramarineBlue },
            (busy || pressed) && styles.pressed,
          ]}>
          <KeyRound size={18} color="#FFFFFF" strokeWidth={2} />
          <Text
            style={[
              styles.unlockText,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
          {busy ? 'Verifying…' : 'Unlock with biometrics'}
          </Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sign out instead"
          onPress={() => void signOut()}
          hitSlop={10}
          style={({ pressed }) => [styles.signOutBtn, pressed && styles.pressed]}>
          <Text
            style={[
              styles.signOutText,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            Sign out instead
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 900,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: roofiSpacing[6],
  },
  content: {
    width: '100%',
    maxWidth: 340,
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  crestBadge: {
    width: 140,
    height: 66,
    borderRadius: roofiRadii.xl,
    backgroundColor: 'rgba(255,255,255,0.95)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: roofiSpacing[3],
  },
  crestImg: {
    width: '100%',
    height: '100%',
  },
  iconCircle: {
    width: 58,
    height: 58,
    borderRadius: roofiRadii['2xl'],
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 26,
    lineHeight: 31,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: roofiSpacing[2],
  },
  unlockBtn: {
    width: '100%',
    height: 52,
    borderRadius: roofiRadii.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  unlockText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  signOutBtn: {
    paddingVertical: roofiSpacing[2],
  },
  signOutText: {
    fontSize: 13,
  },
  pressed: { opacity: 0.78 },
});
