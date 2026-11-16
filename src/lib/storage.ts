import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { createMMKV } from 'react-native-mmkv';

/**
 * Two storage tiers:
 * - SecureStore (Keychain / Keystore) for the bearer token — fixes Flutter B-33
 *   where the JWT sat in plain SharedPreferences.
 * - MMKV for fast, synchronous, non-sensitive data (cached profile, flags).
 */
export const storage = createMMKV({ id: 'kstu-src' });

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
