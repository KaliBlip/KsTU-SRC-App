import { apiRequest } from '@/api/client';
import type {
  Announcement,
  AnnouncementDetailEnvelope,
  AnnouncementsPageEnvelope,
  MessageResponse,
  Paginator,
} from '@/api/types';

export async function fetchNoticeBoard(page = 1): Promise<Paginator<Announcement>> {
  const res = await apiRequest<AnnouncementsPageEnvelope>(
    `/announcements/notice-board?page=${page}`,
  );
  return res.announcements;
}

export async function fetchTrendingNews(page = 1): Promise<Paginator<Announcement>> {
  const res = await apiRequest<AnnouncementsPageEnvelope>(
    `/announcements/trending-news?page=${page}`,
  );
  return res.announcements;
}

export async function fetchAnnouncementDetail(id: number): Promise<Announcement> {
  const res = await apiRequest<AnnouncementDetailEnvelope>(`/announcement/${id}`);
  return res.data;
}

export function toggleAnnouncementLike(id: number, like: boolean) {
  const status = like ? 1 : 0;
  return apiRequest<MessageResponse>(
    `/post-interact/announcements/${id}/${status}`,
    { method: 'POST' },
  );
}
