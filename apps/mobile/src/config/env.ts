/**
 * App-wide configuration for the KsTU SRC Mobile Client (`com.kstu.src`).
 *
 * Uses `EXPO_PUBLIC_*` environment variables when present and defaults to
 * the live Supabase & Cloudflare R2 endpoints (`api.src-kstu.com` /
 * `yidgbcupynucwlgpgofg.supabase.co` and `media.src-kstu.com`).
 */

export const SUPABASE_URL =
  process.env.EXPO_PUBLIC_SUPABASE_URL ||
  'https://yidgbcupynucwlgpgofg.supabase.co';

export const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlpZGdiY3VweW51Y3dsZ3Bnb2ZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTUxNTg1MjcsImV4cCI6MjExMDczNDUyN30.placeholder';

export const MEDIA_BASE_URL = (
  process.env.EXPO_PUBLIC_MEDIA_BASE_URL || 'https://media.src-kstu.com'
).replace(/\/+$/, '');

export const RESOURCES_BASE_URL = (
  process.env.EXPO_PUBLIC_RESOURCES_BASE_URL ||
  'https://pub-beb19c364f1b40aa883a00bf36d5ccbc.r2.dev'
).replace(/\/+$/, '');

export const SHARE_BASE_URL = (
  process.env.EXPO_PUBLIC_SHARE_BASE_URL || 'https://src-kstu.com'
).replace(/\/+$/, '');

/** Official public web portal (Privacy Policy, Terms of Use, Helpdesk). */
export const WEB_BASE_URL = 'https://src-kstu.com';

/** Backwards-compatible aliases for legacy HTTP client fallback. */
export const ASSET_BASE_URL = MEDIA_BASE_URL;
export const API_BASE_URL = `${SUPABASE_URL}/rest/v1`;

/** OneSignal app — already verified with production APNs + FCM credentials. */
export const ONESIGNAL_APP_ID = 'a8a3a92a-86cd-41b5-8efe-2e5badaf01d0';

/** Public media folders on Cloudflare R2 (`media.src-kstu.com`). */
export const StoragePaths = {
  announcementImages: `${MEDIA_BASE_URL}/announcement_imgs/`,
  momentImages: `${MEDIA_BASE_URL}/moment_imgs/`,
  userImages: `${MEDIA_BASE_URL}/user_imgs/`,
  landmarkImages: `${MEDIA_BASE_URL}/landmark_imgs/`,
  chatMedia: `${MEDIA_BASE_URL}/chat_media/`,
  forms: `${MEDIA_BASE_URL}/forms/`,
} as const;

/** Network timeout for JSON requests (ms). */
export const REQUEST_TIMEOUT_MS = 20_000;
