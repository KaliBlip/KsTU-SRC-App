import NetInfo from '@react-native-community/netinfo';
import { Image } from 'expo-image';

import type { Announcement, Paginator } from '@/api/types';
import { announcementImageUrl, momentImageUrl } from '@/lib/format';
import { getJSON, setJSON, storage } from '@/lib/storage';

/**
 * Offline cache for the announcement feeds.
 *
 * - Each feed keeps a sliding window of the latest CACHE_LIMIT items.
 * - While the window is not yet full, new items simply fill it up.
 * - Once full, it only rotates when at least ROTATE_BATCH new items are
 *   available: the new ones are prepended and the oldest ones drop off.
 * - The cache is only *read* when the device is offline (or the network
 *   request fails); online screens always show live API data.
 */

export type FeedType = 'notices' | 'trending';

const CACHE_LIMIT = 20;
const ROTATE_BATCH = 5;

const FEED_KEYS: Record<FeedType, string> = {
  notices: 'cache_feed_notices',
  trending: 'cache_feed_trending',
};
const DETAIL_KEY = 'cache_announcement_details';

type DetailCache = {
  /** Most recently cached first. */
  order: number[];
  items: Record<string, Announcement>;
};

// ---------------------------------------------------------------- network

export async function isDeviceOffline(): Promise<boolean> {
  try {
    const state = await NetInfo.fetch();
    return state.isConnected === false || state.isInternetReachable === false;
  } catch {
    return false;
  }
}

// ------------------------------------------------------------------ feeds

export function getCachedFeed(type: FeedType): Announcement[] {
  return getJSON<Announcement[]>(FEED_KEYS[type]) ?? [];
}

/**
 * Merge freshly fetched items (newest first) into the cached window.
 * Returns the resulting cached list.
 */
export function syncFeedCache(
  type: FeedType,
  freshItems: Announcement[],
): Announcement[] {
  if (freshItems.length === 0) return getCachedFeed(type);

  const cached = getCachedFeed(type);
  const cachedIds = new Set(cached.map((a) => a.id));
  const newItems = freshItems.filter((a) => !cachedIds.has(a.id));

  // Keep cached entries up to date (likes/views/titles) with the fresh copies.
  const freshById = new Map(freshItems.map((a) => [a.id, a]));
  const refreshed = cached.map((a) => freshById.get(a.id) ?? a);

  let next: Announcement[];

  if (cached.length < CACHE_LIMIT) {
    // Still seeding: fill the window, keeping newest items first.
    next = mergeByRecency([...newItems, ...refreshed]).slice(0, CACHE_LIMIT);
  } else if (newItems.length >= ROTATE_BATCH) {
    // Full window + a batch of new items: prepend them, drop the oldest.
    next = mergeByRecency([...newItems, ...refreshed]).slice(0, CACHE_LIMIT);
  } else {
    // Not enough new items yet; only refresh existing entries.
    next = refreshed;
  }

  setJSON(FEED_KEYS[type], next);
  prefetchImages(next.filter((a) => !cachedIds.has(a.id)));

  return next;
}

/** Build a single-page paginator from cached items for offline rendering. */
export function toOfflinePaginator(
  items: Announcement[],
): Paginator<Announcement> {
  return {
    current_page: 1,
    data: items,
    first_page_url: '',
    from: items.length > 0 ? 1 : null,
    last_page: 1,
    last_page_url: '',
    links: [],
    next_page_url: null,
    path: '',
    per_page: items.length,
    prev_page_url: null,
    to: items.length > 0 ? items.length : null,
    total: items.length,
  };
}

// ---------------------------------------------------------------- details

export function getCachedDetail(id: number): Announcement | null {
  const cache = getJSON<DetailCache>(DETAIL_KEY);
  const hit = cache?.items[String(id)];
  if (hit) return hit;

  // Fall back to the feed copy so cached posts still open offline.
  for (const type of Object.keys(FEED_KEYS) as FeedType[]) {
    const fromFeed = getCachedFeed(type).find((a) => a.id === id);
    if (fromFeed) return fromFeed;
  }
  return null;
}

export function saveCachedDetail(item: Announcement): void {
  const cache = getJSON<DetailCache>(DETAIL_KEY) ?? { order: [], items: {} };
  const order = [item.id, ...cache.order.filter((id) => id !== item.id)];
  const kept = order.slice(0, CACHE_LIMIT);

  const items: Record<string, Announcement> = {};
  for (const id of kept) {
    const existing = id === item.id ? item : cache.items[String(id)];
    if (existing) items[String(id)] = existing;
  }

  setJSON(DETAIL_KEY, { order: kept, items });

  const momentUrls = (item.get_announcement_key_moments ?? [])
    .map((m) => momentImageUrl(m.image))
    .filter((u): u is string => Boolean(u));
  if (momentUrls.length > 0) {
    void Image.prefetch(momentUrls, 'disk').catch(() => {});
  }
}

// ------------------------------------------------------------------ misc

export function clearAnnouncementCache(): void {
  for (const key of Object.values(FEED_KEYS)) storage.remove(key);
  storage.remove(DETAIL_KEY);
}

/** De-duplicate while preserving order (new API items first, then cached). */
function mergeByRecency(items: Announcement[]): Announcement[] {
  const seen = new Set<number>();
  return items.filter((a) => {
    if (seen.has(a.id)) return false;
    seen.add(a.id);
    return true;
  });
}

function prefetchImages(items: Announcement[]): void {
  const urls = items
    .map((a) => announcementImageUrl(a.featured_image ?? a.featured_image_min))
    .filter((u): u is string => Boolean(u));
  if (urls.length > 0) {
    void Image.prefetch(urls, 'disk').catch(() => {});
  }
}
