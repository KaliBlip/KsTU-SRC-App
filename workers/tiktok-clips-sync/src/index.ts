/**
 * Cloudflare Worker: `kstu-src-tiktok-clips-sync`
 *
 * Powers the KsTU SRC Connect "Clips" feed for official campus TikTok accounts:
 *   - KsTU SRC: `@src.kstu`
 *   - KsTU University: `@kstu_gh`
 *
 * Capabilities:
 * 1. `POST /resolve`: Resolves any TikTok video link (including `vm.tiktok.com`
 *    short links) via TikTok's official public oEmbed endpoint, mirrors the
 *    expiring cover thumbnail permanently to Cloudflare R2 (`clip_thumbs/`),
 *    and optionally upserts into `public.campus_clips`.
 * 2. `scheduled` Cron + `POST /sync`:
 *    - Syncs via TikTok's official Display API when OAuth tokens are configured.
 *    - Syncs via optional RSS/JSON feed bridge URLs (`FEED_URL_SRC` / `FEED_URL_KSTU`)
 *      enriched with official oEmbed metadata (no university OAuth needed).
 *    - Mirrors any un-mirrored remote TikTok thumbnails in `campus_clips` to R2.
 */

export interface Env {
  MEDIA_BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SYNC_SECRET?: string;
  MEDIA_BASE_URL?: string;
  ALLOWED_ORIGINS?: string;
  PUBLISH_STATUS?: string;
  MAX_ITEMS_PER_ACCOUNT?: string;
  FEED_URL_SRC?: string;
  FEED_URL_KSTU?: string;
  TIKTOK_SRC_ACCESS_TOKEN?: string;
  TIKTOK_KSTU_ACCESS_TOKEN?: string;
}

type AccountKey = 'src' | 'kstu';

interface AccountConfig {
  key: AccountKey;
  handle: string;
  defaultName: string;
  profileUrl: string;
}

const ACCOUNTS: Record<AccountKey, AccountConfig> = {
  src: {
    key: 'src',
    handle: '@src.kstu',
    defaultName: 'KsTU SRC',
    profileUrl: 'https://www.tiktok.com/@src.kstu',
  },
  kstu: {
    key: 'kstu',
    handle: '@kstu_gh',
    defaultName: 'Kumasi Technical University',
    profileUrl: 'https://www.tiktok.com/@kstu_gh',
  },
};

interface TikTokOEmbed {
  title?: string;
  author_name?: string;
  author_unique_id?: string;
  author_url?: string;
  thumbnail_url?: string;
  thumbnail_width?: number;
  thumbnail_height?: number;
  embed_product_id?: string;
  html?: string;
}

interface ResolvedClip {
  tiktok_video_id: string;
  account_key: AccountKey;
  author_handle: string;
  author_name: string;
  title: string;
  video_url: string;
  thumbnail_url: string | null;
  thumbnail_width: number | null;
  thumbnail_height: number | null;
  published_at?: string;
}

interface SyncItemOutcome {
  account: AccountKey;
  videoUrl: string;
  videoId?: string;
  outcome: 'upserted' | 'skipped' | 'error';
  reason?: string;
}

function timingSafeEquals(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBytes = enc.encode(a);
  const bBytes = enc.encode(b);
  if (aBytes.byteLength !== bBytes.byteLength) return false;
  return crypto.subtle.timingSafeEqual(aBytes, bBytes);
}

function buildCorsHeaders(request: Request, env: Env): HeadersInit {
  const origin = request.headers.get('Origin') || '';
  const allowed = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const allowOrigin =
    allowed.length === 0 || allowed.includes(origin) ? origin || '*' : allowed[0];

  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, x-sync-secret',
    Vary: 'Origin',
  };
}

function jsonResponse(
  body: unknown,
  status: number,
  corsHeaders: HeadersInit,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
    },
  });
}

function extractVideoIdFromUrl(rawUrl: string): string | null {
  const match = rawUrl.match(/\/(?:video|photo)\/(\d{8,24})/i);
  return match?.[1] ?? null;
}

function detectAccountKey(
  handleOrUrl: string,
  fallback?: AccountKey,
): AccountKey {
  const lower = handleOrUrl.toLowerCase();
  if (lower.includes('src.kstu') || lower.includes('kstusrc')) return 'src';
  if (lower.includes('kstu_gh') || lower.includes('kstu.gh')) return 'kstu';
  return fallback ?? 'src';
}

function normalizeHandle(raw: string | undefined, accountKey: AccountKey): string {
  const cleaned = (raw || '').trim().replace(/^@+/, '');
  if (!cleaned) return ACCOUNTS[accountKey].handle;
  return `@${cleaned}`;
}

function isAllowedTikTokUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    return (
      host === 'tiktok.com' ||
      host.endsWith('.tiktok.com')
    );
  } catch {
    return false;
  }
}

async function expandShortTikTokUrl(rawUrl: string): Promise<string> {
  const trimmed = rawUrl.trim();
  if (extractVideoIdFromUrl(trimmed)) {
    return trimmed.split('?')[0];
  }

  try {
    const res = await fetch(trimmed, {
      method: 'HEAD',
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (compatible; KsTU-SRC-ClipsSync/1.0; +https://src-kstu.com)',
      },
    });
    if (res.url && isAllowedTikTokUrl(res.url)) {
      return res.url.split('?')[0];
    }
  } catch {
    // Fall back to GET redirect if HEAD is rejected
    try {
      const res = await fetch(trimmed, {
        method: 'GET',
        redirect: 'follow',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (compatible; KsTU-SRC-ClipsSync/1.0; +https://src-kstu.com)',
        },
      });
      await res.body?.cancel();
      if (res.url && isAllowedTikTokUrl(res.url)) {
        return res.url.split('?')[0];
      }
    } catch {
      // Keep original URL
    }
  }
  return trimmed;
}

async function fetchTikTokOEmbed(videoUrl: string): Promise<TikTokOEmbed | null> {
  const endpoint = `https://www.tiktok.com/oembed?url=${encodeURIComponent(videoUrl)}`;
  const res = await fetch(endpoint, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'KsTU-SRC-ClipsSync/1.0 (+https://src-kstu.com)',
    },
  });
  if (!res.ok) return null;
  const data = (await res.json()) as TikTokOEmbed;
  return data;
}

function extFromContentType(contentType: string | null): { ext: string; mime: string } {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('avif')) return { ext: 'avif', mime: 'image/avif' };
  if (ct.includes('png')) return { ext: 'png', mime: 'image/png' };
  if (ct.includes('webp')) return { ext: 'webp', mime: 'image/webp' };
  return { ext: 'jpg', mime: 'image/jpeg' };
}

async function mirrorThumbnailToR2(
  env: Env,
  sourceUrl: string,
  videoId: string,
): Promise<string | null> {
  try {
    const res = await fetch(sourceUrl, {
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent': 'KsTU-SRC-ClipsSync/1.0 (+https://src-kstu.com)',
      },
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type');
    if (contentType && !contentType.toLowerCase().startsWith('image/')) {
      return null;
    }

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 256 || bytes.byteLength > 10 * 1024 * 1024) {
      return null;
    }

    const { ext, mime } = extFromContentType(contentType);
    const objectKey = `clip_thumbs/tt_${videoId}.${ext}`;
    await env.MEDIA_BUCKET.put(objectKey, bytes, {
      httpMetadata: {
        contentType: mime,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });

    const mediaBase = (env.MEDIA_BASE_URL || 'https://media.src-kstu.com').replace(
      /\/+$/,
      '',
    );
    return `${mediaBase}/${objectKey}`;
  } catch {
    return null;
  }
}

async function resolveTikTokClip(
  env: Env,
  rawUrl: string,
  explicitAccount?: AccountKey,
  publishedAt?: string,
  overrides?: { title?: string; thumbnailUrl?: string },
): Promise<{ ok: true; clip: ResolvedClip } | { ok: false; error: string }> {
  if (!isAllowedTikTokUrl(rawUrl)) {
    return { ok: false, error: 'Please provide a valid tiktok.com video URL.' };
  }

  const expandedUrl = await expandShortTikTokUrl(rawUrl);
  const oembed = await fetchTikTokOEmbed(expandedUrl);

  const videoId =
    oembed?.embed_product_id?.trim() || extractVideoIdFromUrl(expandedUrl);

  if (!videoId) {
    return {
      ok: false,
      error: 'Could not extract TikTok video ID from that link.',
    };
  }

  const accountKey = detectAccountKey(
    `${oembed?.author_unique_id || ''} ${oembed?.author_url || ''} ${expandedUrl}`,
    explicitAccount,
  );
  const authorHandle = normalizeHandle(oembed?.author_unique_id, accountKey);
  const authorName =
    oembed?.author_name?.trim() || ACCOUNTS[accountKey].defaultName;
  const canonicalUrl = `https://www.tiktok.com/${authorHandle}/video/${videoId}`;
  const title =
    overrides?.title?.trim() ||
    oembed?.title?.trim() ||
    `${authorName} campus clip`;

  let thumbnailUrl: string | null =
    overrides?.thumbnailUrl?.trim() || oembed?.thumbnail_url || null;
  if (thumbnailUrl) {
    const mirrored = await mirrorThumbnailToR2(env, thumbnailUrl, videoId);
    if (mirrored) thumbnailUrl = mirrored;
  }

  return {
    ok: true,
    clip: {
      tiktok_video_id: videoId,
      account_key: accountKey,
      author_handle: authorHandle,
      author_name: authorName,
      title,
      video_url: canonicalUrl,
      thumbnail_url: thumbnailUrl,
      thumbnail_width: oembed?.thumbnail_width ?? null,
      thumbnail_height: oembed?.thumbnail_height ?? null,
      published_at: publishedAt,
    },
  };
}

async function supabaseRest<T>(
  env: Env,
  path: string,
  init: RequestInit = {},
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const res = await fetch(`${base}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    return {
      ok: false,
      status: res.status,
      data: null,
      error: text.slice(0, 300),
    };
  }
  return {
    ok: true,
    status: res.status,
    data: text ? (JSON.parse(text) as T) : null,
  };
}

async function verifyAdminJwt(env: Env, bearerToken: string): Promise<boolean> {
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  try {
    const userRes = await fetch(`${base}/auth/v1/user`, {
      headers: {
        apikey: env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: `Bearer ${bearerToken}`,
      },
    });
    if (!userRes.ok) return false;
    const user = (await userRes.json()) as { id?: string };
    if (!user.id) return false;

    const profileRes = await supabaseRest<Array<{ role?: string; is_admin?: boolean }>>(
      env,
      `profiles?select=role,is_admin&id=eq.${encodeURIComponent(user.id)}&limit=1`,
    );
    const profile = profileRes.data?.[0];
    if (!profile) return false;
    return (
      Boolean(profile.is_admin) ||
      (typeof profile.role === 'string' && profile.role !== 'student')
    );
  } catch {
    return false;
  }
}

async function upsertClip(
  env: Env,
  clip: ResolvedClip,
  statusOverride?: number,
): Promise<{ ok: boolean; id?: number; error?: string }> {
  const status = statusOverride ?? (env.PUBLISH_STATUS === '0' ? 0 : 1);
  const res = await supabaseRest<Array<{ id: number }>>(
    env,
    'campus_clips?on_conflict=tiktok_video_id',
    {
      method: 'POST',
      headers: {
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({
        tiktok_video_id: clip.tiktok_video_id,
        account_key: clip.account_key,
        author_handle: clip.author_handle,
        author_name: clip.author_name,
        title: clip.title,
        video_url: clip.video_url,
        thumbnail_url: clip.thumbnail_url,
        thumbnail_width: clip.thumbnail_width,
        thumbnail_height: clip.thumbnail_height,
        status,
        published_at: clip.published_at || new Date().toISOString(),
      }),
    },
  );

  if (!res.ok) {
    return { ok: false, error: res.error || 'Upsert failed' };
  }
  return { ok: true, id: res.data?.[0]?.id };
}

interface TikTokDisplayApiVideo {
  id: string;
  title?: string;
  video_description?: string;
  cover_image_url?: string;
  share_url?: string;
  create_time?: number;
}

async function syncViaDisplayApi(
  env: Env,
  account: AccountConfig,
  accessToken: string,
  maxItems: number,
  outcomes: SyncItemOutcome[],
): Promise<void> {
  const fields = 'id,title,video_description,cover_image_url,share_url,create_time';
  const res = await fetch(
    `https://open.tiktokapis.com/v2/video/list/?fields=${encodeURIComponent(fields)}`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ max_count: Math.min(maxItems, 20) }),
    },
  );

  if (!res.ok) {
    outcomes.push({
      account: account.key,
      videoUrl: account.profileUrl,
      outcome: 'error',
      reason: `TikTok Display API HTTP ${res.status}`,
    });
    return;
  }

  const payload = (await res.json()) as {
    data?: { videos?: TikTokDisplayApiVideo[] };
  };
  const videos = payload.data?.videos ?? [];

  for (const v of videos) {
    const videoUrl =
      v.share_url || `https://www.tiktok.com/${account.handle}/video/${v.id}`;
    let thumbnailUrl = v.cover_image_url ?? null;
    if (thumbnailUrl) {
      const mirrored = await mirrorThumbnailToR2(env, thumbnailUrl, v.id);
      if (mirrored) thumbnailUrl = mirrored;
    }

    const saved = await upsertClip(env, {
      tiktok_video_id: v.id,
      account_key: account.key,
      author_handle: account.handle,
      author_name: account.defaultName,
      title: (v.title || v.video_description || `${account.defaultName} clip`).trim(),
      video_url: videoUrl,
      thumbnail_url: thumbnailUrl,
      thumbnail_width: 720,
      thumbnail_height: 1280,
      published_at: v.create_time
        ? new Date(v.create_time * 1000).toISOString()
        : new Date().toISOString(),
    });

    outcomes.push({
      account: account.key,
      videoUrl,
      videoId: v.id,
      outcome: saved.ok ? 'upserted' : 'error',
      reason: saved.error,
    });
  }
}

function extractTikTokUrlsFromFeed(rawBody: string, maxItems: number): string[] {
  const re =
    /https?:\/\/(?:www\.|vm\.|vt\.)?tiktok\.com\/(?:@[^"'<\s]+\/(?:video|photo)\/\d{8,24}|t\/[a-zA-Z0-9_-]+|[a-zA-Z0-9_-]{6,20})/gi;
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const match of rawBody.matchAll(re)) {
    const clean = match[0].replace(/[),.;]+$/, '');
    if (!seen.has(clean)) {
      seen.add(clean);
      urls.push(clean);
      if (urls.length >= maxItems) break;
    }
  }
  return urls;
}

async function syncViaFeedBridge(
  env: Env,
  account: AccountConfig,
  feedUrl: string,
  maxItems: number,
  outcomes: SyncItemOutcome[],
): Promise<void> {
  try {
    const res = await fetch(feedUrl, {
      headers: { 'User-Agent': 'KsTU-SRC-ClipsSync/1.0 (+https://src-kstu.com)' },
    });
    if (!res.ok) {
      outcomes.push({
        account: account.key,
        videoUrl: feedUrl,
        outcome: 'error',
        reason: `Feed HTTP ${res.status}`,
      });
      return;
    }
    const text = await res.text();
    const urls = extractTikTokUrlsFromFeed(text, maxItems);

    for (const url of urls) {
      const resolved = await resolveTikTokClip(env, url, account.key);
      if (!resolved.ok) {
        outcomes.push({
          account: account.key,
          videoUrl: url,
          outcome: 'error',
          reason: resolved.error,
        });
        continue;
      }
      const saved = await upsertClip(env, resolved.clip);
      outcomes.push({
        account: account.key,
        videoUrl: resolved.clip.video_url,
        videoId: resolved.clip.tiktok_video_id,
        outcome: saved.ok ? 'upserted' : 'error',
        reason: saved.error,
      });
    }
  } catch (err) {
    outcomes.push({
      account: account.key,
      videoUrl: feedUrl,
      outcome: 'error',
      reason: err instanceof Error ? err.message : 'Feed sync failed',
    });
  }
}

async function mirrorUnmirroredThumbnails(env: Env): Promise<number> {
  const mediaBase = (env.MEDIA_BASE_URL || 'https://media.src-kstu.com').replace(
    /\/+$/,
    '',
  );
  const rows = await supabaseRest<
    Array<{ id: number; tiktok_video_id: string; video_url: string; thumbnail_url: string | null }>
  >(
    env,
    'campus_clips?select=id,tiktok_video_id,video_url,thumbnail_url&order=published_at.desc&limit=30',
  );

  let mirroredCount = 0;
  for (const row of rows.data ?? []) {
    if (row.thumbnail_url && row.thumbnail_url.startsWith(mediaBase)) {
      continue;
    }
    const oembed = await fetchTikTokOEmbed(row.video_url);
    const sourceThumb = oembed?.thumbnail_url || row.thumbnail_url;
    if (!sourceThumb) continue;

    const r2Url = await mirrorThumbnailToR2(env, sourceThumb, row.tiktok_video_id);
    if (!r2Url) continue;

    const updated = await supabaseRest(env, `campus_clips?id=eq.${row.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ thumbnail_url: r2Url }),
    });
    if (updated.ok) mirroredCount += 1;
  }
  return mirroredCount;
}

async function runSync(env: Env, maxOverride?: number) {
  const maxPerAccount = Math.min(
    Math.max(maxOverride ?? Number(env.MAX_ITEMS_PER_ACCOUNT || '10'), 1),
    20,
  );
  const outcomes: SyncItemOutcome[] = [];

  if (env.TIKTOK_SRC_ACCESS_TOKEN) {
    await syncViaDisplayApi(
      env,
      ACCOUNTS.src,
      env.TIKTOK_SRC_ACCESS_TOKEN,
      maxPerAccount,
      outcomes,
    );
  } else if (env.FEED_URL_SRC) {
    await syncViaFeedBridge(
      env,
      ACCOUNTS.src,
      env.FEED_URL_SRC,
      maxPerAccount,
      outcomes,
    );
  }

  if (env.TIKTOK_KSTU_ACCESS_TOKEN) {
    await syncViaDisplayApi(
      env,
      ACCOUNTS.kstu,
      env.TIKTOK_KSTU_ACCESS_TOKEN,
      maxPerAccount,
      outcomes,
    );
  } else if (env.FEED_URL_KSTU) {
    await syncViaFeedBridge(
      env,
      ACCOUNTS.kstu,
      env.FEED_URL_KSTU,
      maxPerAccount,
      outcomes,
    );
  }

  const thumbnailsMirrored = await mirrorUnmirroredThumbnails(env);
  const upserted = outcomes.filter((o) => o.outcome === 'upserted').length;
  const errors = outcomes.filter((o) => o.outcome === 'error').length;

  return {
    ok: errors === 0,
    upserted,
    errors,
    thumbnailsMirrored,
    sourcesConfigured: {
      src: env.TIKTOK_SRC_ACCESS_TOKEN
        ? 'display_api'
        : env.FEED_URL_SRC
          ? 'feed_bridge'
          : 'manual_oembed',
      kstu: env.TIKTOK_KSTU_ACCESS_TOKEN
        ? 'display_api'
        : env.FEED_URL_KSTU
          ? 'feed_bridge'
          : 'manual_oembed',
    },
    items: outcomes,
  };
}

const worker: ExportedHandler<Env> = {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(
      runSync(env).then((summary) => {
        console.log(
          JSON.stringify({
            event: 'tiktok_clips_cron_complete',
            upserted: summary.upserted,
            errors: summary.errors,
            thumbnailsMirrored: summary.thumbnailsMirrored,
            sourcesConfigured: summary.sourcesConfigured,
          }),
        );
      }),
    );
  },

  async fetch(request, env) {
    const cors = buildCorsHeaders(request, env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname === '/health' && request.method === 'GET') {
      return jsonResponse(
        {
          ok: true,
          worker: 'kstu-src-tiktok-clips-sync',
          accounts: Object.values(ACCOUNTS),
          sourcesConfigured: {
            src: env.TIKTOK_SRC_ACCESS_TOKEN
              ? 'display_api'
              : env.FEED_URL_SRC
                ? 'feed_bridge'
                : 'manual_oembed',
            kstu: env.TIKTOK_KSTU_ACCESS_TOKEN
              ? 'display_api'
              : env.FEED_URL_KSTU
                ? 'feed_bridge'
                : 'manual_oembed',
          },
        },
        200,
        cors,
      );
    }

    if (url.pathname === '/resolve' && request.method === 'POST') {
      const secretHeader = request.headers.get('x-sync-secret') || '';
      const bearer =
        request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ||
        '';

      const authorizedBySecret =
        Boolean(env.SYNC_SECRET) &&
        Boolean(secretHeader) &&
        timingSafeEquals(secretHeader, env.SYNC_SECRET || '');
      const authorizedByJwt =
        !authorizedBySecret && Boolean(bearer)
          ? await verifyAdminJwt(env, bearer)
          : false;

      if (!authorizedBySecret && !authorizedByJwt) {
        return jsonResponse({ error: 'Unauthorized' }, 401, cors);
      }

      let payload: {
        url?: string;
        accountKey?: AccountKey;
        title?: string;
        thumbnailUrl?: string;
        save?: boolean;
        status?: number;
      };
      try {
        payload = (await request.json()) as typeof payload;
      } catch {
        return jsonResponse({ error: 'Invalid JSON body' }, 400, cors);
      }

      if (!payload.url || typeof payload.url !== 'string') {
        return jsonResponse({ error: 'Missing `url` field.' }, 400, cors);
      }

      const resolved = await resolveTikTokClip(
        env,
        payload.url,
        payload.accountKey,
        undefined,
        { title: payload.title, thumbnailUrl: payload.thumbnailUrl },
      );
      if (!resolved.ok) {
        return jsonResponse({ error: resolved.error }, 422, cors);
      }

      if (payload.save) {
        const saved = await upsertClip(env, resolved.clip, payload.status);
        if (!saved.ok) {
          return jsonResponse({ error: saved.error }, 500, cors);
        }
        return jsonResponse(
          { ok: true, id: saved.id, clip: resolved.clip },
          200,
          cors,
        );
      }

      return jsonResponse({ ok: true, clip: resolved.clip }, 200, cors);
    }

    if (url.pathname === '/sync' && request.method === 'POST') {
      const configuredSecret = env.SYNC_SECRET;
      const provided =
        request.headers.get('x-sync-secret') ||
        request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim() ||
        '';

      if (
        !configuredSecret ||
        !provided ||
        !timingSafeEquals(provided, configuredSecret)
      ) {
        return jsonResponse({ error: 'Unauthorized' }, 401, cors);
      }

      const limitParam = url.searchParams.get('limit');
      const maxOverride = limitParam ? Number(limitParam) : undefined;
      const summary = await runSync(
        env,
        Number.isFinite(maxOverride) ? maxOverride : undefined,
      );
      return jsonResponse(summary, summary.ok ? 200 : 207, cors);
    }

    return jsonResponse(
      {
        worker: 'kstu-src-tiktok-clips-sync',
        endpoints: [
          'GET /health',
          'POST /resolve (Admin JWT or x-sync-secret)',
          'POST /sync (requires x-sync-secret)',
        ],
      },
      404,
      cors,
    );
  },
};

export default worker;
