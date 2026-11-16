import { router } from 'expo-router';
import { Platform } from 'react-native';
import { LogLevel, OneSignal, type NotificationClickEvent } from 'react-native-onesignal';

import { ONESIGNAL_APP_ID } from '@/config/env';

/**
 * OneSignal is a native module: unavailable on web and in Expo Go.
 * Every call is guarded so the JS app still runs there (just without push).
 */
const pushSupported = Platform.OS === 'ios' || Platform.OS === 'android';
let initialized = false;
let pendingAnnouncementId: number | null = null;
let navigationReady = false;

function safe(fn: () => void) {
  if (!pushSupported) return;
  try {
    fn();
  } catch (err) {
    if (__DEV__) console.warn('[push] OneSignal unavailable (Expo Go?):', err);
  }
}

function parseAnnouncementId(data: unknown): number | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
  // Backend historically sends the typo `announcemet_id`; accept both (Flutter B-11).
  const raw = record.announcement_id ?? record.announcemet_id;
  if (raw === undefined || raw === null) return null;
  const id = typeof raw === 'number' ? raw : parseInt(String(raw), 10);
  return Number.isFinite(id) ? id : null;
}

function openAnnouncement(id: number) {
  router.push({ pathname: '/announcement/[id]', params: { id: String(id) } });
}

export function initPush() {
  if (initialized) return;
  initialized = true;

  safe(() => {
    OneSignal.Debug.setLogLevel(__DEV__ ? LogLevel.Warn : LogLevel.None);
    OneSignal.initialize(ONESIGNAL_APP_ID);

    OneSignal.Notifications.addEventListener('click', (event: NotificationClickEvent) => {
      const id = parseAnnouncementId(event.notification.additionalData);
      if (id === null) return;
      // Cold start: the tap can arrive before the signed-in navigator is mounted.
      if (navigationReady) openAnnouncement(id);
      else pendingAnnouncementId = id;
    });
  });
}

/** Call once the authenticated stack is mounted; flushes a tap from cold start. */
export function markNavigationReady() {
  navigationReady = true;
  if (pendingAnnouncementId !== null) {
    const id = pendingAnnouncementId;
    pendingAnnouncementId = null;
    openAnnouncement(id);
  }
}

export function markNavigationNotReady() {
  navigationReady = false;
}

export function requestPushPermission() {
  safe(() => {
    void OneSignal.Notifications.requestPermission(true);
  });
}

/** Link this device to the student's id — matches Flutter's OneSignal.login(userId) so Admin targeting by External ID keeps working. */
export function identifyPushUser(userId: number) {
  safe(() => OneSignal.login(String(userId)));
}

export function resetPushUser() {
  safe(() => OneSignal.logout());
}
