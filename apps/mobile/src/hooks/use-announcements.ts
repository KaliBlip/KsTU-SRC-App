import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import * as announcementsApi from '@/api/announcements';
import {
  getCachedDetail,
  getCachedFeed,
  isDeviceOffline,
  saveCachedDetail,
  syncFeedCache,
  toOfflinePaginator,
} from '@/lib/announcement-cache';

export const announcementKeys = {
  all: ['announcements'] as const,
  notices: ['announcements', 'notices'] as const,
  trending: ['announcements', 'trending'] as const,
  detail: (id: number) => ['announcements', 'detail', id] as const,
};

export function useNoticeBoard() {
  return useInfiniteQuery({
    queryKey: announcementKeys.notices,
    initialPageParam: 1,
    networkMode: 'always',
    queryFn: async ({ pageParam }) => {
      const offline = await isDeviceOffline();
      if (offline) {
        if (pageParam === 1) {
          return toOfflinePaginator(getCachedFeed('notices'));
        }
        return toOfflinePaginator([]);
      }

      try {
        const res = await announcementsApi.fetchNoticeBoard(pageParam);
        if (pageParam === 1 && res.data) {
          syncFeedCache('notices', res.data);
        }
        return res;
      } catch (error) {
        if (pageParam === 1) {
          const cached = getCachedFeed('notices');
          if (cached.length > 0) {
            return toOfflinePaginator(cached);
          }
        }
        throw error;
      }
    },
    getNextPageParam: (lastPage) =>
      lastPage.current_page < lastPage.last_page
        ? lastPage.current_page + 1
        : undefined,
  });
}

export function useTrendingNews() {
  return useInfiniteQuery({
    queryKey: announcementKeys.trending,
    initialPageParam: 1,
    networkMode: 'always',
    queryFn: async ({ pageParam }) => {
      const offline = await isDeviceOffline();
      if (offline) {
        if (pageParam === 1) {
          return toOfflinePaginator(getCachedFeed('trending'));
        }
        return toOfflinePaginator([]);
      }

      try {
        const res = await announcementsApi.fetchTrendingNews(pageParam);
        if (pageParam === 1 && res.data) {
          syncFeedCache('trending', res.data);
        }
        return res;
      } catch (error) {
        if (pageParam === 1) {
          const cached = getCachedFeed('trending');
          if (cached.length > 0) {
            return toOfflinePaginator(cached);
          }
        }
        throw error;
      }
    },
    getNextPageParam: (lastPage) =>
      lastPage.current_page < lastPage.last_page
        ? lastPage.current_page + 1
        : undefined,
  });
}

export function useAnnouncementDetail(id: number) {
  return useQuery({
    queryKey: announcementKeys.detail(id),
    enabled: Number.isFinite(id) && id > 0,
    networkMode: 'always',
    queryFn: async () => {
      const offline = await isDeviceOffline();
      if (offline) {
        const cached = getCachedDetail(id);
        if (cached) return cached;
        throw new Error('Offline: announcement not cached locally.');
      }

      try {
        const data = await announcementsApi.fetchAnnouncementDetail(id);
        saveCachedDetail(data);
        return data;
      } catch (error) {
        const cached = getCachedDetail(id);
        if (cached) return cached;
        throw error;
      }
    },
  });
}

export function useToggleLike(id: number) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (like: boolean) =>
      announcementsApi.toggleAnnouncementLike(id, like),
    onSuccess: async () => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: announcementKeys.detail(id) }),
        qc.invalidateQueries({ queryKey: announcementKeys.notices }),
        qc.invalidateQueries({ queryKey: announcementKeys.trending }),
      ]);
    },
  });
}
