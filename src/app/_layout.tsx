import { QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Toaster } from 'sileo-native';

import { AnimatedSplashOverlay } from '@/components/auth/AnimatedSplashOverlay';
import { queryClient, wireQueryClientToApp } from '@/lib/query-client';
import { initPush } from '@/services/push';
import { useAuthStore } from '@/stores/auth-store';

void SplashScreen.preventAutoHideAsync().catch(() => {});
wireQueryClientToApp();
initPush();

export default function RootLayout() {
  const colorScheme = useColorScheme();
  const status = useAuthStore((s) => s.status);
  const hydrate = useAuthStore((s) => s.hydrate);
  const [splashDone, setSplashDone] = useState(false);

  const [fontsLoaded, fontError] = useFonts({
    'OliveDisplay-Bold': require('../../assets/fonts/OliveDisplay-Bold.ttf'),
    'OliveDisplay-Medium': require('../../assets/fonts/OliveDisplay-Medium.ttf'),
    'SuncoastGrot-Medium': require('../../assets/fonts/SuncoastGrot-Medium.ttf'),
    'SuncoastGrot-Bold': require('../../assets/fonts/SuncoastGrot-Bold.ttf'),
    'SuncoastGrot-Black': require('../../assets/fonts/SuncoastGrot-Black.ttf'),
  });

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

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
        <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
          <Stack screenOptions={{ headerShown: false }}>
            <Stack.Protected guard={signedIn}>
              <Stack.Screen name="(app)" />
            </Stack.Protected>
            <Stack.Protected guard={!signedIn}>
              <Stack.Screen name="(auth)" />
            </Stack.Protected>
          </Stack>
          <Toaster
            position="top-center"
            theme="system"
            options={{ duration: 6000 }}
          />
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
