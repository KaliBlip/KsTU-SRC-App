import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import * as announcementsApi from '@/api/announcements';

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
    queryFn: ({ pageParam }) => announcementsApi.fetchNoticeBoard(pageParam),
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
    queryFn: ({ pageParam }) => announcementsApi.fetchTrendingNews(pageParam),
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
    queryFn: () => announcementsApi.fetchAnnouncementDetail(id),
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
