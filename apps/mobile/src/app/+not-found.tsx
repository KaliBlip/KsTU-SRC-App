import { Redirect } from 'expo-router';

import { useAuthStore } from '@/stores/auth-store';

/**
 * Catch-all fallback for malformed deep links or leaked OAuth callback URLs
 * so users never see Expo Router's raw "Unmatched Route" screen.
 */
export default function NotFoundRedirect() {
  const status = useAuthStore((s) => s.status);
  if (status === 'signedIn') {
    return <Redirect href="/" />;
  }
  if (status === 'needsProfile') {
    return <Redirect href="/(auth)/complete-profile" />;
  }
  return <Redirect href="/(auth)/login" />;
}
