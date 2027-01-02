import type {
  Announcement,
  AnnouncementKeyMoment,
  MessageResponse,
  Paginator,
} from '@/api/types';
import { formatCompactCount, formatRelativeDate } from '@/lib/format';
import { supabase } from '@/lib/supabase';

const FEED_PAGE_SIZE = 10;

interface FeedRpcRow {
  id: number;
  category_id: number;
  title: string;
  featured_image: string | null;
  featured_image_min: string | null;
  views: number;
  likes_count: number;
  liked_by_auth_user: boolean;
  created_at: string;
  updated_at: string;
  total_count?: number;
}

function mapRowToAnnouncement(
  row: FeedRpcRow,
  moments?: AnnouncementKeyMoment[],
): Announcement {
  const likesCount = Number(row.likes_count ?? 0);
  const viewsCount = Number(row.views ?? 0);
  return {
    id: row.id,
    category_id: row.category_id,
    title: row.title,
    featured_image: row.featured_image,
    featured_image_min: row.featured_image_min,
    status: 1,
    views: viewsCount,
    likes_count: likesCount,
    likes_count_formatted: formatCompactCount(likesCount),
    views_count_formatted: formatCompactCount(viewsCount),
    liked_by_auth_user: Boolean(row.liked_by_auth_user),
    created_at: row.created_at,
    updated_at: row.updated_at,
    created_at_formatted: formatRelativeDate(row.created_at),
    get_announcement_key_moments: moments,
  };
}

async function fetchAnnouncementsFeedByCategory(
  categoryId: number,
  page = 1,
): Promise<Paginator<Announcement>> {
  const { data, error } = await supabase.rpc('get_announcements_feed', {
    p_category_id: categoryId,
    p_page: page,
    p_page_size: FEED_PAGE_SIZE,
  });

  if (error) {
    throw new Error(error.message || 'Could not load announcements feed.');
  }

  const rows = ((data ?? []) as FeedRpcRow[]);
  const total = rows.length > 0 ? Number(rows[0].total_count ?? rows.length) : 0;
  const lastPage = Math.max(1, Math.ceil(total / FEED_PAGE_SIZE));
  const announcementIds = rows.map((row) => row.id);
  const momentsByAnnouncement = new Map<number, AnnouncementKeyMoment[]>();
  if (announcementIds.length > 0) {
    const { data: moments } = await supabase
      .from('announcement_key_moments')
      .select('*')
      .in('announcement_id', announcementIds)
      .order('sort_order', { ascending: true });
    for (const moment of (moments ?? []) as AnnouncementKeyMoment[]) {
      const current = momentsByAnnouncement.get(moment.announcement_id) ?? [];
      current.push(moment);
      momentsByAnnouncement.set(moment.announcement_id, current);
    }
  }
  const items = rows.map((row) => mapRowToAnnouncement(row, momentsByAnnouncement.get(row.id)));
  const from = items.length > 0 ? (page - 1) * FEED_PAGE_SIZE + 1 : null;
  const to = items.length > 0 ? (page - 1) * FEED_PAGE_SIZE + items.length : null;

  return {
    current_page: page,
    data: items,
    first_page_url: '',
    from,
    last_page: lastPage,
    last_page_url: '',
    links: [],
    next_page_url: page < lastPage ? String(page + 1) : null,
    path: '',
    per_page: FEED_PAGE_SIZE,
    prev_page_url: page > 1 ? String(page - 1) : null,
    to,
    total,
  };
}

export async function fetchNoticeBoard(page = 1): Promise<Paginator<Announcement>> {
  return fetchAnnouncementsFeedByCategory(1, page);
}

export async function fetchTrendingNews(page = 1): Promise<Paginator<Announcement>> {
  return fetchAnnouncementsFeedByCategory(2, page);
}

export async function fetchAnnouncementDetail(id: number): Promise<Announcement> {
  const [detailRes, momentsRes] = await Promise.all([
    supabase.rpc('get_announcement_detail', { p_id: id }),
    supabase
      .from('announcement_key_moments')
      .select('*')
      .eq('announcement_id', id)
      .order('sort_order', { ascending: true }),
  ]);

  if (detailRes.error) {
    throw new Error(detailRes.error.message || 'Could not load announcement.');
  }
  if (momentsRes.error) {
    throw new Error(
      momentsRes.error.message || 'Could not load announcement details.',
    );
  }

  const detailRows = (detailRes.data ?? []) as FeedRpcRow[];
  const detailRow = detailRows[0];
  if (!detailRow) {
    throw new Error('Announcement not found.');
  }

  // Fire-and-forget view counter increment
  void supabase.rpc('increment_announcement_views', { p_id: id });

  const moments = (momentsRes.data ?? []) as AnnouncementKeyMoment[];
  return mapRowToAnnouncement(detailRow, moments);
}

export async function toggleAnnouncementLike(
  id: number,
  like: boolean,
): Promise<MessageResponse> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    throw new Error('Please sign in to like announcements.');
  }

  if (like) {
    const { error } = await supabase.from('announcement_likes').upsert(
      {
        announcement_id: id,
        user_id: user.id,
      },
      { onConflict: 'announcement_id,user_id' },
    );
    if (error) {
      throw new Error(error.message || 'Could not like announcement.');
    }
    return { message: 'Announcement liked.' };
  } else {
    const { error } = await supabase
      .from('announcement_likes')
      .delete()
      .eq('announcement_id', id)
      .eq('user_id', user.id);
    if (error) {
      throw new Error(error.message || 'Could not remove like.');
    }
    return { message: 'Like removed.' };
  }
}
