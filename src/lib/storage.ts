import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

type SimpleStorage = {
  getString: (key: string) => string | undefined;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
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

export function getJSON<T>(key: string): T | null {
  const raw = storage.getString(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    storage.remove(key);
    return null;
  }
}

export function setJSON(key: string, value: unknown): void {
  storage.set(key, JSON.stringify(value));
}
