/**
 * Cloudflare Worker: `kstu-src-news-sync`
 *
 * Periodically scrapes official university notices and news from `kstu.edu.gh`:
 * - `https://kstu.edu.gh/media/announcements` -> Notice Board (`category_id = 1`)
 * - `https://kstu.edu.gh/media/articles`      -> Trending News (`category_id = 2`)
 *
 * Mirrors featured & inline images into Cloudflare R2 (`kstu-src-media`) via a
 * native Worker R2 binding, deduplicates against existing Supabase rows, and
 * inserts new articles into `public.announcements` + `public.announcement_key_moments`.
 */

export interface Env {
  MEDIA_BUCKET: R2Bucket;
  SUPABASE_URL: string;
  SUPABASE_SERVICE_ROLE_KEY: string;
  SYNC_SECRET?: string;
  PUBLISH_STATUS?: string;
  MAX_ITEMS_PER_FEED?: string;
}

interface FeedConfig {
  name: string;
  listUrl: string;
  pathPrefix: string;
  categoryId: 1 | 2;
}

interface SyncItemResult {
  url: string;
  title: string;
  categoryId: 1 | 2;
  outcome: 'imported' | 'skipped' | 'error';
  announcementId?: number;
  reason?: string;
}

interface SyncSummary {
  ok: boolean;
  publishStatus: number;
  imported: number;
  skipped: number;
  errors: number;
  items: SyncItemResult[];
}

const KSTU_ORIGIN = 'https://kstu.edu.gh';

const FEEDS: FeedConfig[] = [
  {
    name: 'announcements',
    listUrl: `${KSTU_ORIGIN}/media/announcements`,
    pathPrefix: '/media/announcements/',
    categoryId: 1,
  },
  {
    name: 'articles',
    listUrl: `${KSTU_ORIGIN}/media/articles`,
    pathPrefix: '/media/articles/',
    categoryId: 2,
  },
];

function decodeHtmlEntities(raw: string): string {
  return raw
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0?39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '–')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_m, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function slugFromUrl(url: string): string {
  const clean = url.replace(/\/+$/, '').split('/').pop() || 'item';
  return clean
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 64);
}

function extFromUrlAndType(url: string, contentType: string | null): { ext: string; mime: string } {
  const ct = (contentType || '').toLowerCase();
  if (ct.includes('png')) return { ext: 'png', mime: 'image/png' };
  if (ct.includes('webp')) return { ext: 'webp', mime: 'image/webp' };
  if (ct.includes('gif')) return { ext: 'gif', mime: 'image/gif' };
  const pathOnly = url.split('?')[0].toLowerCase();
  if (pathOnly.endsWith('.png')) return { ext: 'png', mime: 'image/png' };
  if (pathOnly.endsWith('.webp')) return { ext: 'webp', mime: 'image/webp' };
  return { ext: 'jpg', mime: 'image/jpeg' };
}

function extractArticleLinks(listHtml: string, pathPrefix: string, maxItems: number): string[] {
  const escaped = pathPrefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`href="(?:https://kstu\\.edu\\.gh)?(?:/index\\.php)?(${escaped}[^"#?]+)"`, 'gi');
  const seen = new Set<string>();
  const urls: string[] = [];

  for (const match of listHtml.matchAll(re)) {
    const normalizedPath = match[1].replace(/\/+$/, '');
    const fullUrl = `${KSTU_ORIGIN}${normalizedPath}`;
    if (!seen.has(fullUrl)) {
      seen.add(fullUrl);
      urls.push(fullUrl);
      if (urls.length >= maxItems) break;
    }
  }
  return urls;
}

function parseDetailPage(html: string): {
  title: string;
  paragraphs: string[];
  featuredImageUrl: string | null;
  inlineImageUrls: string[];
} {
  // 1. Title from <h1>
  const h1Match = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
  const title = h1Match ? stripTags(h1Match[1]) : '';

  // 2. Body paragraphs from Drupal `field--name-body` or `<article>`
  const bodyMatch =
    html.match(/field--name-body[^>]*>([\s\S]*?)<\/div>\s*<\/div>/i) ||
    html.match(/<article[^>]*>([\s\S]*?)<\/article>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : '';

  const paragraphs: string[] = [];
  for (const pMatch of bodyHtml.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)) {
    const text = stripTags(pMatch[1]);
    if (text.length >= 20 && !/^picture:/i.test(text)) {
      paragraphs.push(text);
    }
  }

  // Fallback to <li> items if an announcement uses bullet points
  if (paragraphs.length === 0) {
    for (const liMatch of bodyHtml.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
      const text = stripTags(liMatch[1]);
      if (text.length >= 15) paragraphs.push(text);
    }
  }

  // 3. Featured image & inline images (skip site logo `kstu-new_0.png` and icons)
  const imgRe =
    /<img[^>]+src="(\/sites\/default\/files\/(?:styles\/wide\/public\/|20\d\d-\d\d\/|inline-images\/)[^"]+)"/gi;
  const imgCandidates: string[] = [];
  const seenImgs = new Set<string>();
  for (const m of html.matchAll(imgRe)) {
    const rawPath = m[1];
    const lower = rawPath.toLowerCase();
    if (
      lower.includes('kstu-new') ||
      lower.includes('logo') ||
      lower.includes('whatsapp.png') ||
      lower.includes('ropays.png') ||
      lower.includes('/styles/thumbnail/')
    ) {
      continue;
    }
    const fullImg = `${KSTU_ORIGIN}${rawPath}`;
    if (!seenImgs.has(fullImg)) {
      seenImgs.add(fullImg);
      imgCandidates.push(fullImg);
    }
  }

  return {
    title,
    paragraphs,
    featuredImageUrl: imgCandidates[0] ?? null,
    inlineImageUrls: imgCandidates.slice(1, 4),
  };
}

async function mirrorImageToR2(
  bucket: R2Bucket,
  sourceUrl: string,
  folder: 'announcement_imgs' | 'moment_imgs',
  baseName: string,
): Promise<string | null> {
  try {
    const res = await fetch(sourceUrl, {
      headers: { 'User-Agent': 'KsTU-SRC-NewsSync/1.0' },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type');
    if (contentType && !contentType.toLowerCase().startsWith('image/')) return null;

    const bytes = await res.arrayBuffer();
    if (bytes.byteLength < 256) return null;

    const { ext, mime } = extFromUrlAndType(sourceUrl, contentType);
    const fileName = `${baseName}.${ext}`;
    const objectKey = `${folder}/${fileName}`;

    await bucket.put(objectKey, bytes, {
      httpMetadata: {
        contentType: mime,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });
    return fileName;
  } catch {
    return null;
  }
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
    return { ok: false, status: res.status, data: null, error: text.slice(0, 300) };
  }
  return {
    ok: true,
    status: res.status,
    data: text ? (JSON.parse(text) as T) : null,
  };
}

async function loadExistingFingerprints(env: Env): Promise<{
  titles: Set<string>;
  sourceUrls: Set<string>;
}> {
  const titles = new Set<string>();
  const sourceUrls = new Set<string>();

  const anns = await supabaseRest<Array<{ title: string }>>(
    env,
    'announcements?select=title&order=created_at.desc&limit=500',
  );
  for (const row of anns.data || []) {
    if (row.title) titles.add(row.title.trim().toLowerCase());
  }

  const moments = await supabaseRest<Array<{ image_description: string }>>(
    env,
    'announcement_key_moments?select=image_description&image_description=ilike.*kstu.edu.gh*&limit=500',
  );
  for (const row of moments.data || []) {
    const matches = (row.image_description || '').match(/https:\/\/kstu\.edu\.gh\/[^\s)]+/gi);
    for (const u of matches || []) {
      sourceUrls.add(u.replace(/\/+$/, '').toLowerCase());
    }
  }

  return { titles, sourceUrls };
}

function buildKeyMoments(
  paragraphs: string[],
  sourceUrl: string,
  inlineKeys: string[],
): Array<{ image_sub_title: string; image_description: string; image: string | null }> {
  const moments: Array<{ image_sub_title: string; image_description: string; image: string | null }> =
    [];

  // Group paragraphs into 2–3 readable sections
  const chunkSize = paragraphs.length > 6 ? 3 : 2;
  let sectionIdx = 0;
  for (let i = 0; i < paragraphs.length; i += chunkSize) {
    const body = paragraphs.slice(i, i + chunkSize).join('\n\n');
    moments.push({
      image_sub_title: sectionIdx === 0 ? 'Overview' : `Key Details (${sectionIdx + 1})`,
      image_description: body,
      image: inlineKeys[sectionIdx] ?? null,
    });
    sectionIdx += 1;
    if (moments.length >= 4) break;
  }

  if (moments.length === 0) {
    moments.push({
      image_sub_title: 'Official University Notice',
      image_description: `Read the full official publication on the Kumasi Technical University website: ${sourceUrl}`,
      image: null,
    });
  } else {
    const last = moments[moments.length - 1];
    last.image_description = `${last.image_description}\n\nSource: Kumasi Technical University (${sourceUrl})`;
  }

  return moments;
}

async function runSync(env: Env, maxOverride?: number): Promise<SyncSummary> {
  const publishStatus = env.PUBLISH_STATUS === '1' ? 1 : 0;
  const maxPerFeed = Math.min(
    Math.max(maxOverride ?? Number(env.MAX_ITEMS_PER_FEED || '6'), 1),
    12,
  );

  const existing = await loadExistingFingerprints(env);
  const results: SyncItemResult[] = [];
  let imported = 0;
  let skipped = 0;
  let errors = 0;

  for (const feed of FEEDS) {
    let listHtml: string;
    try {
      const listRes = await fetch(feed.listUrl, {
        headers: { 'User-Agent': 'KsTU-SRC-NewsSync/1.0' },
      });
      if (!listRes.ok) {
        errors += 1;
        results.push({
          url: feed.listUrl,
          title: `[Feed ${feed.name}]`,
          categoryId: feed.categoryId,
          outcome: 'error',
          reason: `HTTP ${listRes.status}`,
        });
        continue;
      }
      listHtml = await listRes.text();
    } catch (err) {
      errors += 1;
      results.push({
        url: feed.listUrl,
        title: `[Feed ${feed.name}]`,
        categoryId: feed.categoryId,
        outcome: 'error',
        reason: err instanceof Error ? err.message : 'Fetch failed',
      });
      continue;
    }

    const articleUrls = extractArticleLinks(listHtml, feed.pathPrefix, maxPerFeed);

    for (const articleUrl of articleUrls) {
      const normalizedUrl = articleUrl.replace(/\/+$/, '').toLowerCase();
      if (existing.sourceUrls.has(normalizedUrl)) {
        skipped += 1;
        results.push({
          url: articleUrl,
          title: slugFromUrl(articleUrl),
          categoryId: feed.categoryId,
          outcome: 'skipped',
          reason: 'Already imported (source URL match)',
        });
        continue;
      }

      try {
        const detailRes = await fetch(articleUrl, {
          headers: { 'User-Agent': 'KsTU-SRC-NewsSync/1.0' },
        });
        if (!detailRes.ok) {
          errors += 1;
          results.push({
            url: articleUrl,
            title: slugFromUrl(articleUrl),
            categoryId: feed.categoryId,
            outcome: 'error',
            reason: `Detail HTTP ${detailRes.status}`,
          });
          continue;
        }

        const detailHtml = await detailRes.text();
        const parsed = parseDetailPage(detailHtml);

        if (!parsed.title) {
          skipped += 1;
          results.push({
            url: articleUrl,
            title: slugFromUrl(articleUrl),
            categoryId: feed.categoryId,
            outcome: 'skipped',
            reason: 'Missing title',
          });
          continue;
        }

        if (existing.titles.has(parsed.title.trim().toLowerCase())) {
          skipped += 1;
          results.push({
            url: articleUrl,
            title: parsed.title,
            categoryId: feed.categoryId,
            outcome: 'skipped',
            reason: 'Already imported (title match)',
          });
          continue;
        }

        const slug = slugFromUrl(articleUrl);
        const ts = Date.now();

        let featuredKey = '';
        if (parsed.featuredImageUrl) {
          const uploaded = await mirrorImageToR2(
            env.MEDIA_BUCKET,
            parsed.featuredImageUrl,
            'announcement_imgs',
            `kstu_${slug}-${ts}`,
          );
          if (uploaded) featuredKey = uploaded;
        }

        const inlineKeys: string[] = [];
        for (let i = 0; i < parsed.inlineImageUrls.length; i++) {
          const uploaded = await mirrorImageToR2(
            env.MEDIA_BUCKET,
            parsed.inlineImageUrls[i],
            'moment_imgs',
            `kstu_${slug}_m${i + 1}-${ts}`,
          );
          if (uploaded) inlineKeys.push(uploaded);
        }

        const nowIso = new Date().toISOString();
        const insertAnn = await supabaseRest<Array<{ id: number }>>(env, 'announcements', {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            category_id: feed.categoryId,
            title: parsed.title,
            featured_image: featuredKey,
            featured_image_min: featuredKey,
            views: 0,
            status: publishStatus,
            // If auto-published, stamp push_sent_at so webhooks don't spam pushes;
            // if Draft (0), leave NULL so an executive can optionally push on publish.
            push_sent_at: publishStatus === 1 ? nowIso : null,
            created_at: nowIso,
            updated_at: nowIso,
          }),
        });

        if (!insertAnn.ok || !insertAnn.data?.[0]?.id) {
          errors += 1;
          results.push({
            url: articleUrl,
            title: parsed.title,
            categoryId: feed.categoryId,
            outcome: 'error',
            reason: insertAnn.error || 'Insert announcement failed',
          });
          continue;
        }

        const newId = Number(insertAnn.data[0].id);
        const moments = buildKeyMoments(parsed.paragraphs, articleUrl, inlineKeys);

        await supabaseRest(env, 'announcement_key_moments', {
          method: 'POST',
          body: JSON.stringify(
            moments.map((m, idx) => ({
              announcement_id: newId,
              sort_order: idx + 1,
              image_sub_title: m.image_sub_title,
              image_description: m.image_description,
              image: m.image,
              created_at: nowIso,
              updated_at: nowIso,
            })),
          ),
        });

        existing.titles.add(parsed.title.trim().toLowerCase());
        existing.sourceUrls.add(normalizedUrl);
        imported += 1;
        results.push({
          url: articleUrl,
          title: parsed.title,
          categoryId: feed.categoryId,
          outcome: 'imported',
          announcementId: newId,
        });
      } catch (err) {
        errors += 1;
        results.push({
          url: articleUrl,
          title: slugFromUrl(articleUrl),
          categoryId: feed.categoryId,
          outcome: 'error',
          reason: err instanceof Error ? err.message : 'Unexpected scrape error',
        });
      }
    }
  }

  return {
    ok: errors === 0,
    publishStatus,
    imported,
    skipped,
    errors,
    items: results,
  };
}

const worker = {
  async scheduled(_controller: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(
      runSync(env).then((summary) => {
        console.log(
          `[kstu-news-sync] cron complete: imported=${summary.imported} skipped=${summary.skipped} errors=${summary.errors}`,
        );
      }),
    );
  },

  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    if (url.pathname === '/health' && request.method === 'GET') {
      return Response.json({
        ok: true,
        worker: 'kstu-src-news-sync',
        publishStatus: env.PUBLISH_STATUS === '1' ? 'published' : 'draft',
        feeds: FEEDS.map((f) => ({ name: f.name, url: f.listUrl, categoryId: f.categoryId })),
      });
    }

    if (url.pathname === '/sync' && request.method === 'POST') {
      const configuredSecret = env.SYNC_SECRET;
      const provided =
        request.headers.get('x-sync-secret') ||
        request.headers.get('authorization')?.replace(/^Bearer\s+/i, '').trim();

      if (!configuredSecret || provided !== configuredSecret) {
        return Response.json({ error: 'Unauthorized' }, { status: 401 });
      }

      const limitParam = url.searchParams.get('limit');
      const maxOverride = limitParam ? Number(limitParam) : undefined;
      const summary = await runSync(env, Number.isFinite(maxOverride) ? maxOverride : undefined);
      return Response.json(summary, { status: summary.ok ? 200 : 207 });
    }

    return Response.json(
      {
        worker: 'kstu-src-news-sync',
        endpoints: ['GET /health', 'POST /sync (requires x-sync-secret)'],
      },
      { status: 404 },
    );
  },
};

export default worker;
