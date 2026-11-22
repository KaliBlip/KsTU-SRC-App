import { supabase } from '@/lib/supabase';

export type ClipAccountKey = 'src' | 'kstu';

export interface CampusClipRow {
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

const CLIPS_WORKER_URL = (
  process.env.NEXT_PUBLIC_CLIPS_WORKER_URL ||
  'https://kstu-src-tiktok-clips-sync.kstu-src-worker-api-proxy.workers.dev'
).replace(/\/+$/, '');

export async function getCampusClips(): Promise<CampusClipRow[]> {
  const { data, error } = await supabase
    .from('campus_clips')
    .select('*')
    .order('is_pinned', { ascending: false })
    .order('published_at', { ascending: false })
    .limit(100);

  if (error) {
    throw new Error(error.message || 'Could not load clips.');
  }
  return (data ?? []) as CampusClipRow[];
}

function extractVideoId(url: string): string | null {
  const match = url.match(/\/(?:video|photo)\/(\d{8,24})/i);
  return match?.[1] ?? null;
}

function detectAccount(raw: string, fallback?: ClipAccountKey): ClipAccountKey {
  const lower = raw.toLowerCase();
  if (lower.includes('src.kstu') || lower.includes('kstusrc')) return 'src';
  if (lower.includes('kstu_gh') || lower.includes('kstu.gh')) return 'kstu';
  return fallback ?? 'src';
}

export async function addClipByUrl(params: {
  url: string;
  accountKey?: ClipAccountKey;
}): Promise<CampusClipRow> {
  const trimmedUrl = params.url.trim();
  if (!trimmedUrl) {
    throw new Error('Please paste a TikTok video link.');
  }

  // Prefer Cloudflare Worker /resolve (follows short links + mirrors cover to R2)
  if (CLIPS_WORKER_URL) {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) throw new Error('Your admin session expired. Please sign in again.');

    const res = await fetch(`${CLIPS_WORKER_URL}/resolve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        url: trimmedUrl,
        accountKey: params.accountKey,
        save: true,
        status: 1,
      }),
    });

    const json = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      id?: number;
      error?: string;
    };
    if (!res.ok || !json.ok) {
      throw new Error(json.error || `Worker resolve failed (HTTP ${res.status}).`);
    }

    const { data, error } = await supabase
      .from('campus_clips')
      .select('*')
      .eq('id', json.id)
      .single();
    if (error || !data) {
      throw new Error(error?.message || 'Clip saved but could not reload row.');
    }
    return data as CampusClipRow;
  }

  // Direct fallback using TikTok public oEmbed + Supabase upsert
  type TikTokOEmbedResponse = {
    title?: string;
    author_name?: string;
    author_unique_id?: string;
    thumbnail_url?: string;
    thumbnail_width?: number;
    thumbnail_height?: number;
    embed_product_id?: string;
  };
  let oembed: TikTokOEmbedResponse | null = null;

  try {
    const res = await fetch(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(trimmedUrl)}`,
    );
    if (res.ok) {
      oembed = (await res.json()) as TikTokOEmbedResponse;
    }
  } catch {
    // Allow fallback when URL already contains the video ID
  }

  const videoId = oembed?.embed_product_id?.trim() || extractVideoId(trimmedUrl);
  if (!videoId) {
    throw new Error(
      'Could not extract a TikTok video ID. Paste the full tiktok.com/@.../video/... link.',
    );
  }

  const accountKey = detectAccount(
    `${oembed?.author_unique_id || ''} ${trimmedUrl}`,
    params.accountKey,
  );
  const rawHandle = (oembed?.author_unique_id || '').replace(/^@+/, '');
  const authorHandle = rawHandle
    ? `@${rawHandle}`
    : accountKey === 'src'
      ? '@src.kstu'
      : '@kstu_gh';
  const authorName =
    oembed?.author_name?.trim() ||
    (accountKey === 'src' ? 'KsTU SRC' : 'Kumasi Technical University');

  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('campus_clips')
    .upsert(
      {
        tiktok_video_id: videoId,
        account_key: accountKey,
        author_handle: authorHandle,
        author_name: authorName,
        title: oembed?.title?.trim() || `${authorName} campus clip`,
        video_url: `https://www.tiktok.com/${authorHandle}/video/${videoId}`,
        thumbnail_url: oembed?.thumbnail_url ?? null,
        thumbnail_width: oembed?.thumbnail_width ?? null,
        thumbnail_height: oembed?.thumbnail_height ?? null,
        status: 1,
        created_by: userData.user?.id ?? null,
      },
      { onConflict: 'tiktok_video_id' },
    )
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Could not save clip.');
  }
  return data as CampusClipRow;
}

export async function toggleClipStatus(id: number, status: number): Promise<void> {
  const { error } = await supabase
    .from('campus_clips')
    .update({ status })
    .eq('id', id);
  if (error) throw new Error(error.message || 'Could not update clip status.');
}

export async function toggleClipPin(id: number, isPinned: boolean): Promise<void> {
  const { error } = await supabase
    .from('campus_clips')
    .update({ is_pinned: isPinned })
    .eq('id', id);
  if (error) throw new Error(error.message || 'Could not update pin state.');
}

export async function deleteCampusClip(id: number): Promise<void> {
  const { error } = await supabase.from('campus_clips').delete().eq('id', id);
  if (error) throw new Error(error.message || 'Could not delete clip.');
}
