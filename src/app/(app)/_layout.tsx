import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { useMe } from '@/hooks/use-auth';
import { markNavigationNotReady, markNavigationReady } from '@/services/push';

export default function AppLayout() {
  // Refresh the profile in the background on every launch (token is never touched).
  useMe();

  useEffect(() => {
    markNavigationReady();
    return markNavigationNotReady;
  }, []);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="announcement/[id]" options={{ title: 'Announcement', headerBackTitle: 'Back' }} />
    </Stack>
  );
}
