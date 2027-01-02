import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { AppState, Platform } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toaster } from 'sileo-native';

import { AnimatedSplashOverlay } from '@/components/auth/AnimatedSplashOverlay';
import { BiometricLockOverlay } from '@/components/auth/BiometricLockOverlay';
import { OfflineBanner } from '@/components/ui/OfflineBanner';
import { queryClient, wireQueryClientToApp } from '@/lib/query-client';
import { initPush } from '@/services/push';
import { useAuthStore } from '@/stores/auth-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useTheme } from '@/theme/useTheme';

void SplashScreen.preventAutoHideAsync().catch(() => {});
wireQueryClientToApp();
initPush();

export default function RootLayout() {
  const { scheme } = useTheme();
  const status = useAuthStore((s) => s.status);
  const hydrate = useAuthStore((s) => s.hydrate);
  const passkeyEnabled = useSettingsStore((s) => s.passkeyEnabled);
  const [splashDone, setSplashDone] = useState(false);
  const [unlocked, setUnlocked] = useState(false);
  const [lockedAfterBackground, setLockedAfterBackground] = useState(false);
  const [lockOnLaunch, setLockOnLaunch] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    'Oceanwide-Semibold': require('../../assets/fonts/Oceanwide-Semibold.otf'),
    'Oceanwide-SemiboldOblique': require('../../assets/fonts/Oceanwide-SemiboldOblique.otf'),
    'SplineSansMono-Regular': require('../../assets/fonts/SplineSansMono-Regular.ttf'),
    'SplineSansMono-Medium': require('../../assets/fonts/SplineSansMono-Medium.ttf'),
    'SplineSansMono-SemiBold': require('../../assets/fonts/SplineSansMono-SemiBold.ttf'),
    'SplineSansMono-Bold': require('../../assets/fonts/SplineSansMono-Bold.ttf'),
    'SplineSansMono-Italic': require('../../assets/fonts/SplineSansMono-Italic.ttf'),
  });

  useEffect(() => {
    void hydrate().then(() => {
      const authStatus = useAuthStore.getState().status;
      const biometricLockEnabled = useSettingsStore.getState().passkeyEnabled;
      setLockOnLaunch(authStatus === 'signedIn' && biometricLockEnabled);
    });
  }, [hydrate]);

  const [prevStatus, setPrevStatus] = useState(status);
  if (prevStatus !== status) {
    setPrevStatus(status);
    if (status !== 'signedIn') {
      setLockOnLaunch(false);
      setLockedAfterBackground(false);
      setUnlocked(false);
    }
  }

  useEffect(() => {
    if (Platform.OS === 'web') return;
    const subscription = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'background' && status === 'signedIn' && passkeyEnabled) {
        setUnlocked(false);
        setLockedAfterBackground(true);
      }
    });
    return () => subscription.remove();
  }, [passkeyEnabled, status]);

  const handleUnlock = useCallback(() => {
    setUnlocked(true);
    setLockedAfterBackground(false);
  }, []);

  const ready = status !== 'hydrating' && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) return null;

  const signedIn = status === 'signedIn';

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
          <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={signedIn}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
          </Stack>
          <OfflineBanner />
          <Toaster
            position="top-center"
            theme="system"
            options={{ duration: 6000 }}
          />
          {splashDone &&
          signedIn &&
          passkeyEnabled &&
          (lockOnLaunch || lockedAfterBackground) &&
          !unlocked ? (
            <BiometricLockOverlay onUnlocked={handleUnlock} />
          ) : null}
          {!splashDone ? (
            <AnimatedSplashOverlay
              ready={ready}
              onFinish={() => setSplashDone(true)}
            />
          ) : null}
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}
