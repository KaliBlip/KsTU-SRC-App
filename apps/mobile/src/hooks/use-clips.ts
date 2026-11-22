import { useQuery } from '@tanstack/react-query';

import {
  fetchCampusClips,
  type CampusClip,
  type ClipAccountKey,
} from '@/api/clips';
import { getJSON, setJSON } from '@/lib/storage';

const CACHE_KEY = 'cache_campus_clips_all_v1';

export const clipKeys = {
  all: ['campus-clips'] as const,
  list: (account: ClipAccountKey | 'all') => ['campus-clips', account] as const,
};

function readCachedClips(account: ClipAccountKey | 'all'): CampusClip[] | undefined {
  const cached = getJSON<CampusClip[]>(CACHE_KEY);
  if (!cached || cached.length === 0) return undefined;
  return account === 'all'
    ? cached
    : cached.filter((item) => item.account_key === account);
}

export function useCampusClips(account: ClipAccountKey | 'all' = 'all') {
  return useQuery<CampusClip[]>({
    queryKey: clipKeys.list(account),
    queryFn: async () => {
      try {
        const items = await fetchCampusClips(account);
        if (account === 'all') {
          setJSON(CACHE_KEY, items);
        }
        return items;
      } catch (err) {
        const cached = readCachedClips(account);
        if (cached && cached.length > 0) return cached;
        throw err;
      }
    },
    initialData: () => readCachedClips(account),
    staleTime: 1000 * 60 * 5,
  });
}
