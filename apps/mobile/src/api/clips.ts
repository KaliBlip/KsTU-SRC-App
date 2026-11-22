import { supabase } from '@/lib/supabase';

export type ClipAccountKey = 'src' | 'kstu';

export interface CampusClip {
  id: number;
  tiktok_video_id: string;
  account_key: ClipAccountKey;
  author_handle: string;
  author_name: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  thumbnail_width: number | null;
  thumbnail_height: number | null;
  is_pinned: boolean;
  status: number;
  views: number;
  published_at: string;
  created_at: string;
}

export const OFFICIAL_TIKTOK_ACCOUNTS: Record<
  ClipAccountKey,
  { key: ClipAccountKey; label: string; handle: string; profileUrl: string }
> = {
  src: {
    key: 'src',
    label: 'KsTU SRC',
    handle: '@src.kstu',
    profileUrl: 'https://www.tiktok.com/@src.kstu',
  },
  kstu: {
    key: 'kstu',
    label: 'KsTU',
    handle: '@kstu_gh',
    profileUrl: 'https://www.tiktok.com/@kstu_gh',
  },
};

export async function fetchCampusClips(
  account: ClipAccountKey | 'all' = 'all',
): Promise<CampusClip[]> {
  let query = supabase
    .from('campus_clips')
    .select(
      'id, tiktok_video_id, account_key, author_handle, author_name, title, video_url, thumbnail_url, thumbnail_width, thumbnail_height, is_pinned, status, views, published_at, created_at',
    )
    .eq('status', 1)
    .order('is_pinned', { ascending: false })
    .order('published_at', { ascending: false })
    .limit(60);

  if (account !== 'all') {
    query = query.eq('account_key', account);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Could not load campus clips.');
  }
  return (data ?? []) as CampusClip[];
}

export function incrementClipViews(id: number): void {
  void supabase.rpc('increment_clip_views', { p_id: id });
}
