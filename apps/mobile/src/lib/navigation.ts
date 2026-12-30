import { router, type Href } from 'expo-router';

/**
 * Safely navigates back when there is stack/drawer history, or falls back to a
 * canonical destination (preventing dead Back buttons on cold-start deep links).
 */
export function safeBack(fallback: Href = '/') {
  if (router.canGoBack()) {
    router.back();
  } else {
    router.replace(fallback);
  }
}
