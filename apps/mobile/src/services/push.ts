import { router } from 'expo-router';
import { Platform, TurboModuleRegistry } from 'react-native';
import type { NotificationClickEvent } from 'react-native-onesignal';

import { ONESIGNAL_APP_ID } from '@/config/env';

type OneSignalModule = typeof import('react-native-onesignal');

let initialized = false;
let pendingAnnouncementId: number | null = null;
let navigationReady = false;

/**
 * Lazy-load react-native-onesignal only when the native OneSignal TurboModule
 * is linked (i.e. dev/release builds, NOT Expo Go where getEnforcing throws).
 */
function getOneSignal(): OneSignalModule | null {
  if (Platform.OS !== 'ios' && Platform.OS !== 'android') return null;
  if (!TurboModuleRegistry.get('OneSignal')) return null;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-onesignal') as OneSignalModule;
  } catch {
    return null;
  }
}

function parseAnnouncementId(data: unknown): number | null {
  if (!data || typeof data !== 'object') return null;
  const record = data as Record<string, unknown>;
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

  const mod = getOneSignal();
  if (!mod) {
    if (__DEV__) {
      console.info('[push] OneSignal native module not linked (Expo Go); skipping init.');
    }
    return;
  }

  const { OneSignal, LogLevel } = mod;
  OneSignal.Debug.setLogLevel(__DEV__ ? LogLevel.Warn : LogLevel.None);
  OneSignal.initialize(ONESIGNAL_APP_ID);

  OneSignal.Notifications.addEventListener('click', (event: NotificationClickEvent) => {
    const id = parseAnnouncementId(event.notification.additionalData);
    if (id === null) return;
    if (navigationReady) openAnnouncement(id);
    else pendingAnnouncementId = id;
  });
}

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
  const mod = getOneSignal();
  if (!mod) return;
  void mod.OneSignal.Notifications.requestPermission(true);
}

export function identifyPushUser(userId: string | number) {
  const mod = getOneSignal();
  if (!mod) return;
  mod.OneSignal.login(String(userId));
}

export function resetPushUser() {
  const mod = getOneSignal();
  if (!mod) return;
  mod.OneSignal.logout();
}
