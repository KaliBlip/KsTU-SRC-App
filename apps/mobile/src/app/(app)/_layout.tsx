import { Stack } from 'expo-router';
import { useEffect } from 'react';

import { useMe } from '@/hooks/use-auth';
import { useChatChannelsRealtime } from '@/hooks/use-chat';
import { markNavigationNotReady, markNavigationReady } from '@/services/push';

export const unstable_settings = {
  anchor: '(drawer)',
};

export default function AppStackLayout() {
  // Refresh profile in the background on every launch (token is never touched).
  useMe();
  // Single app-wide realtime subscription for chat channel updates & unread counts.
  useChatChannelsRealtime();

  useEffect(() => {
    markNavigationReady();
    return markNavigationNotReady;
  }, []);

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(drawer)" />
      <Stack.Screen name="announcement/[id]" />
      <Stack.Screen name="notices" />
      <Stack.Screen name="chat/[channelId]/index" />
      <Stack.Screen name="chat/[channelId]/settings" />
      <Stack.Screen name="edit-profile" />
    </Stack>
  );
}
