import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

type SimpleStorage = {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
  getAllKeys?: () => string[];
};

function createSafeStorage(): SimpleStorage {
  try {
    // Lazy-require inside try/catch because react-native-nitro-modules throws
    // at module evaluation time when running inside Expo Go.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { createMMKV } = require('react-native-mmkv') as typeof import('react-native-mmkv');
    return createMMKV({ id: 'kstu-src' });
  } catch (err) {
    if (__DEV__) {
      console.warn(
        '[storage] MMKV native module unavailable (Expo Go); using in-memory fallback.',
        err,
      );
    }
    const mem = new Map<string, string>();
    return {
      getString: (key) => mem.get(key),
      set: (key, value) => mem.set(key, value),
      remove: (key) => {
        mem.delete(key);
      },
      getAllKeys: () => Array.from(mem.keys()),
    };
  }
}

/**
 * Two storage tiers:
 * - SecureStore (Keychain / Keystore) for the bearer token — fixes Flutter B-33
 *   where the JWT sat in plain SharedPreferences.
 * - MMKV for fast, synchronous, non-sensitive data (cached profile, flags),
 *   with an in-memory fallback if opened in Expo Go without native modules.
 */
export const storage = createSafeStorage();

const TOKEN_KEY = 'auth_token';
const PASSKEY_CREDS_KEY = 'passkey_credentials';

export type PasskeyCredentials = {
  identifier: string;
  password: string;
};

export const StorageKeys = {
  user: 'auth_user',
  hasOnboarded: 'has_onboarded',
} as const;

// expo-secure-store has no web implementation; fall back to MMKV (localStorage) there.
const secureAvailable = Platform.OS !== 'web';

export async function getToken(): Promise<string | null> {
  if (!secureAvailable) return storage.getString(TOKEN_KEY) ?? null;
  return SecureStore.getItemAsync(TOKEN_KEY);
}

export async function setToken(token: string): Promise<void> {
  if (!secureAvailable) {
    storage.set(TOKEN_KEY, token);
    return;
  }
  await SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function clearToken(): Promise<void> {
  if (!secureAvailable) {
    storage.remove(TOKEN_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(TOKEN_KEY);
}

export async function getPasskeyCredentials(): Promise<PasskeyCredentials | null> {
  try {
    const raw = secureAvailable
      ? await SecureStore.getItemAsync(PASSKEY_CREDS_KEY)
      : storage.getString(PASSKEY_CREDS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PasskeyCredentials>;
    if (!parsed.identifier || !parsed.password) return null;
    return { identifier: parsed.identifier, password: parsed.password };
  } catch {
    return null;
  }
}

export async function setPasskeyCredentials(
  identifier: string,
  password: string,
): Promise<void> {
  if (!secureAvailable) {
    // Never persist credentials in unencrypted fallback storage
    return;
  }
  const payload = JSON.stringify({ identifier, password });
  await SecureStore.setItemAsync(PASSKEY_CREDS_KEY, payload, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearPasskeyCredentials(): Promise<void> {
  if (!secureAvailable) {
    storage.remove(PASSKEY_CREDS_KEY);
    return;
  }
  await SecureStore.deleteItemAsync(PASSKEY_CREDS_KEY);
}

export function getJSON<T>(key: string): T | null {
  try {
    const raw = storage.getString(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function setJSON(key: string, value: unknown): void {
  storage.set(key, JSON.stringify(value));
}

export function clearFormDrafts(): void {
  try {
    const keys = storage.getAllKeys?.() ?? [];
    for (const key of keys) {
      if (key.startsWith('draft_scholarship_') || key.startsWith('draft_claim_')) {
        storage.remove(key);
      }
    }
  } catch {
    // Ignore cleanup errors
  }
}
