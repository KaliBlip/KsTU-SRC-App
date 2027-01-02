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

const keyQueues = new Map<string, Promise<unknown>>();

function withKeyLock<T>(key: string, fn: () => Promise<T>): Promise<T> {
  const prev = keyQueues.get(key) ?? Promise.resolve();
  const next = prev.then(fn, fn);
  const tail = next.then(
    () => undefined,
    () => undefined,
  );
  keyQueues.set(key, tail);
  void tail.finally(() => {
    if (keyQueues.get(key) === tail) {
      keyQueues.delete(key);
    }
  });
  return next;
}

/**
 * Chunk-safe SecureStore adapter for React Native (iOS Keychain / Android Keystore)
 * with web `localStorage` fallback.
 *
 * Operations for the same key are serialized via `withKeyLock` so reads and
 * replacements never interleave. Values exceeding 1800 chars are written to
 * generation-scoped keys and committed only after every write settles.
 */
const ExpoSecureStoreAdapter = {
  getItem: async (key: string): Promise<string | null> => {
    if (Platform.OS === 'web') {
      if (typeof window === 'undefined') return null;
      return window.localStorage.getItem(key);
    }
    return withKeyLock(key, async () => {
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
    });
  },
  setItem: async (key: string, value: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(key, value);
      }
      return;
    }
    return withKeyLock(key, async () => {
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
        // Wait for every native write to settle before deciding to commit or roll back
        const results = await Promise.allSettled(
          chunks.map((chunk, idx) =>
            SecureStore.setItemAsync(chunkItemKey(key, idx, nextGen), chunk),
          ),
        );
        const firstFailure = results.find(
          (r): r is PromiseRejectedResult => r.status === 'rejected',
        );
        if (firstFailure) {
          throw firstFailure.reason;
        }
        // Commit new generation only after every replacement chunk succeeds
        await SecureStore.setItemAsync(
          chunkCountKey(key),
          JSON.stringify(nextMeta),
        );
      } catch (err) {
        // Clean up uncommitted replacement chunks after all writes have settled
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
    });
  },
  removeItem: async (key: string): Promise<void> => {
    if (Platform.OS === 'web') {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem(key);
      }
      return;
    }
    return withKeyLock(key, async () => {
      let meta: ChunkMeta | null = null;
      try {
        meta = parseChunkMeta(
          await SecureStore.getItemAsync(chunkCountKey(key)),
        );
      } catch {
        // Proceed with deleting count and original keys even if metadata read fails
      }
      await SecureStore.deleteItemAsync(chunkCountKey(key)).catch(() => {});
      await SecureStore.deleteItemAsync(key).catch(() => {});
      if (meta) {
        await deleteGenerationChunks(key, meta);
      }
    });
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
