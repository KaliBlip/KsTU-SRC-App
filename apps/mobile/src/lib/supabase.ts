import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SUPABASE_ANON_KEY, SUPABASE_URL } from '@/config/env';

const SECURE_STORE_CHUNK_SIZE = 1800;

type ChunkMeta = {
  gen: number;
  count: number;
};

function chunkCountKey(key: string): string {
  return `${key}__chunks`;
}

function chunkItemKey(key: string, index: number, gen = 0): string {
  return gen === 0 ? `${key}__chunk_${index}` : `${key}__g${gen}_chunk_${index}`;
}

function parseChunkMeta(raw: string | null): ChunkMeta | null {
  if (!raw) return null;
  if (raw.startsWith('{')) {
    try {
      const parsed = JSON.parse(raw) as Partial<ChunkMeta>;
      if (
        typeof parsed.gen === 'number' &&
        Number.isFinite(parsed.gen) &&
        typeof parsed.count === 'number' &&
        Number.isFinite(parsed.count) &&
        parsed.count > 0
      ) {
        return { gen: parsed.gen, count: parsed.count };
      }
    } catch {
      return null;
    }
    return null;
  }
  const legacyCount = Number.parseInt(raw, 10);
  if (Number.isFinite(legacyCount) && legacyCount > 0) {
    return { gen: 0, count: legacyCount };
  }
  return null;
}

async function deleteGenerationChunks(
  key: string,
  meta: ChunkMeta,
): Promise<void> {
  await Promise.all(
    Array.from({ length: meta.count }, (_, idx) =>
      SecureStore.deleteItemAsync(chunkItemKey(key, idx, meta.gen)).catch(() => {}),
    ),
  );
}

/**
 * Chunk-safe SecureStore adapter for React Native (iOS Keychain / Android Keystore)
 * with web `localStorage` fallback.
 *
 * Splits values exceeding 1800 chars across generation-scoped indexed keys and
 * commits the metadata pointer only after every chunk write succeeds, so reads
 * always observe one complete committed value.
 */
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(key);
    }
    try {
      const meta = parseChunkMeta(
        await SecureStore.getItemAsync(chunkCountKey(key)),
      );
      if (meta) {
        const chunks = await Promise.all(
          Array.from({ length: meta.count }, (_, idx) =>
            SecureStore.getItemAsync(chunkItemKey(key, idx, meta.gen)),
          ),
        );
        if (chunks.some((c) => c === null)) return null;
        return chunks.join('');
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

    const prevMeta = parseChunkMeta(
      await SecureStore.getItemAsync(chunkCountKey(key)),
    );

    if (value.length <= SECURE_STORE_CHUNK_SIZE) {
      await SecureStore.setItemAsync(key, value);
      if (prevMeta) {
        // Require count-key removal to succeed before deleting old chunks
        await SecureStore.deleteItemAsync(chunkCountKey(key));
        await deleteGenerationChunks(key, prevMeta);
      }
      return;
    }

    const chunks: string[] = [];
    for (let i = 0; i < value.length; i += SECURE_STORE_CHUNK_SIZE) {
      chunks.push(value.slice(i, i + SECURE_STORE_CHUNK_SIZE));
    }

    const nextGen = (prevMeta?.gen ?? 0) + 1;
    const nextMeta: ChunkMeta = { gen: nextGen, count: chunks.length };

    try {
      await Promise.all(
        chunks.map((chunk, idx) =>
          SecureStore.setItemAsync(chunkItemKey(key, idx, nextGen), chunk),
        ),
      );
      // Commit new generation only after every replacement chunk succeeds
      await SecureStore.setItemAsync(
        chunkCountKey(key),
        JSON.stringify(nextMeta),
      );
    } catch (err) {
      // Clean up uncommitted replacement chunks while keeping prevMeta intact
      await deleteGenerationChunks(key, nextMeta);
      if (__DEV__) {
        console.warn('[supabase] SecureStore chunked write failed:', err);
      }
      throw err;
    }

    // Best-effort cleanup of superseded single key and previous generation chunks
    await SecureStore.deleteItemAsync(key).catch(() => {});
    if (prevMeta) {
      await deleteGenerationChunks(key, prevMeta);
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
      const meta = parseChunkMeta(
        await SecureStore.getItemAsync(chunkCountKey(key)),
      );
      await SecureStore.deleteItemAsync(chunkCountKey(key)).catch(() => {});
      await SecureStore.deleteItemAsync(key).catch(() => {});
      if (meta) {
        await deleteGenerationChunks(key, meta);
      }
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
