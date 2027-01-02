import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/env';

const SECURE_STORE_CHUNK_SIZE = 1800;

function chunkCountKey(key: string): string {
  return `${key}__chunks`;
}

function chunkItemKey(key: string, index: number): string {
  return `${key}__chunk_${index}`;
}

/**
 * Chunk-safe SecureStore adapter for React Native (iOS Keychain / Android Keystore)
 * with web `localStorage` fallback.
 *
 * Splits values exceeding 1800 chars across indexed keys so Supabase Microsoft
 * Entra ID sessions (>2048 bytes) persist reliably without hitting SecureStore's
 * 2 KB per-key limit.
 */
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(key);
    }
    try {
      const countRaw = await SecureStore.getItemAsync(chunkCountKey(key));
      if (countRaw) {
        const count = Number.parseInt(countRaw, 10);
        if (Number.isFinite(count) && count > 0) {
          const chunks = await Promise.all(
            Array.from({ length: count }, (_, idx) =>
              SecureStore.getItemAsync(chunkItemKey(key, idx)),
            ),
          );
          if (chunks.some((c) => c === null)) return null;
          return chunks.join('');
        }
      }
      // Backward-compatible fallback for legacy unchunked keys
      return await SecureStore.getItemAsync(key);
    } catch {
      return null;
    }
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    try {
      const prevCountRaw = await SecureStore.getItemAsync(chunkCountKey(key));
      const prevCount = prevCountRaw ? Number.parseInt(prevCountRaw, 10) : 0;

      if (value.length <= SECURE_STORE_CHUNK_SIZE) {
        await SecureStore.setItemAsync(key, value);
        if (prevCount > 0) {
          await SecureStore.deleteItemAsync(chunkCountKey(key)).catch(() => {});
          await Promise.all(
            Array.from({ length: prevCount }, (_, idx) =>
              SecureStore.deleteItemAsync(chunkItemKey(key, idx)).catch(() => {}),
            ),
          );
        }
        return;
      }

      const chunks: string[] = [];
      for (let i = 0; i < value.length; i += SECURE_STORE_CHUNK_SIZE) {
        chunks.push(value.slice(i, i + SECURE_STORE_CHUNK_SIZE));
      }

      await Promise.all(
        chunks.map((chunk, idx) =>
          SecureStore.setItemAsync(chunkItemKey(key, idx), chunk),
        ),
      );
      await SecureStore.setItemAsync(chunkCountKey(key), String(chunks.length));
      // Remove any legacy single-key entry or stale trailing chunks
      await SecureStore.deleteItemAsync(key).catch(() => {});
      if (prevCount > chunks.length) {
        await Promise.all(
          Array.from({ length: prevCount - chunks.length }, (_, offset) =>
            SecureStore.deleteItemAsync(
              chunkItemKey(key, chunks.length + offset),
            ).catch(() => {}),
          ),
        );
      }
    } catch (err) {
      if (__DEV__) {
        console.warn('[supabase] SecureStore write failed:', err);
      }
    }
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
      return;
    }
    try {
      const countRaw = await SecureStore.getItemAsync(chunkCountKey(key));
      const count = countRaw ? Number.parseInt(countRaw, 10) : 0;
      await Promise.all([
        SecureStore.deleteItemAsync(key).catch(() => {}),
        SecureStore.deleteItemAsync(chunkCountKey(key)).catch(() => {}),
        ...Array.from({ length: Math.max(0, count) }, (_, idx) =>
          SecureStore.deleteItemAsync(chunkItemKey(key, idx)).catch(() => {}),
        ),
      ]);
    } catch {
      // Ignore
    }
  },
};

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
