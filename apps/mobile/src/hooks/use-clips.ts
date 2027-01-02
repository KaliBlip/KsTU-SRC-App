import { useQuery } from '@tanstack/react-query';

import {
  fetchCampusClips,
  type CampusClip,
  type ClipAccountKey,
} from '@/api/clips';
import { getJSON, setJSON } from '@/lib/storage';

const CACHE_KEY = 'cache_campus_clips_all_v2';
const LEGACY_CACHE_KEY = 'cache_campus_clips_all_v1';

type CachedClipsEnvelope = {
  items: CampusClip[];
  updatedAt: number;
};

export const clipKeys = {
  all: ['campus-clips'] as const,
  list: (account: ClipAccountKey | 'all') => ['campus-clips', account] as const,
};

function readCachedEnvelope(): CachedClipsEnvelope | null {
  const envelope = getJSON<CachedClipsEnvelope>(CACHE_KEY);
  if (
    envelope &&
    Array.isArray(envelope.items) &&
    typeof envelope.updatedAt === 'number'
  ) {
    return envelope;
  }
  const legacy = getJSON<CampusClip[]>(LEGACY_CACHE_KEY);
  if (Array.isArray(legacy) && legacy.length > 0) {
    return { items: legacy, updatedAt: 0 };
  }
  return null;
}

function readCachedClips(account: ClipAccountKey | 'all'): CampusClip[] | undefined {
  const envelope = readCachedEnvelope();
  if (!envelope) return undefined;
  return account === 'all'
    ? envelope.items
    : envelope.items.filter((item) => item.account_key === account);
}

export function useCampusClips(account: ClipAccountKey | 'all' = 'all') {
  return useQuery<CampusClip[]>({
    queryKey: clipKeys.list(account),
    queryFn: async () => {
      try {
        const items = await fetchCampusClips(account);
        if (account === 'all') {
          setJSON(CACHE_KEY, {
            items,
            updatedAt: Date.now(),
          });
        }
        return items;
      } catch (err) {
        const cached = readCachedClips(account);
        if (cached && cached.length > 0) return cached;
        throw err;
      }
    },
    initialData: () => readCachedClips(account),
    initialDataUpdatedAt: () => readCachedEnvelope()?.updatedAt ?? 0,
    staleTime: 1000 * 60 * 5,
  });
}
