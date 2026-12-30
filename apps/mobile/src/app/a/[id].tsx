import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import { queueAnnouncementDeepLink } from '@/services/push';
import { useAuthStore } from '@/stores/auth-store';

/**
 * Universal Link / App Link handler for `https://src-kstu.com/a/:id`
 * and `kstusrc://a/:id` — validates the ID, preserves the destination across
 * sign-in when signed out, and forwards directly to `/announcement/[id]`.
 */
export default function SharedAnnouncementRedirect() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const status = useAuthStore((s) => s.status);
  const numericId = Number(String(id ?? '').trim());
  const validId = Number.isInteger(numericId) && numericId > 0;

  useEffect(() => {
    if (validId && status !== 'signedIn') {
      queueAnnouncementDeepLink(numericId);
    }
  }, [numericId, status, validId]);

  if (!validId) {
    return <Redirect href={status === 'signedIn' ? '/' : '/(auth)/login'} />;
  }

  if (status === 'needsProfile') {
    return <Redirect href="/(auth)/complete-profile" />;
  }

  if (status !== 'signedIn') {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Redirect
      href={{
        pathname: '/announcement/[id]',
        params: { id: String(numericId) },
      }}
    />
  );
}
