/**
 * App-wide configuration. Production values mirror the Flutter app
 * (lib/models/constant.dart) so both clients hit the same backend.
 */
export const ASSET_BASE_URL = 'https://app.src-kstu.com';
export const API_BASE_URL = `${ASSET_BASE_URL}/api/v1`;

/** OneSignal app — already verified with production APNs + FCM credentials. */
export const ONESIGNAL_APP_ID = 'a8a3a92a-86cd-41b5-8efe-2e5badaf01d0';

/** Public storage folders on the Laravel backend. */
export const StoragePaths = {
  announcementImages: `${ASSET_BASE_URL}/storage/announcement_imgs/`,
  momentImages: `${ASSET_BASE_URL}/storage/moment_imgs/`,
  userImages: `${ASSET_BASE_URL}/storage/user_imgs/`,
  landmarkImages: `${ASSET_BASE_URL}/storage/landmark_imgs/`,
} as const;

/** Network timeout for JSON requests (ms). */
export const REQUEST_TIMEOUT_MS = 20_000;
