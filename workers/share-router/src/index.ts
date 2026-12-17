/**
 * Cloudflare Worker #2: `src-kstu.com/a/:id` & `/.well-known/*`
 *
 * 1. Serves Apple Universal Links (`/.well-known/apple-app-site-association`)
 *    for Team `T6277BM4RJ` and bundle `com.kstu.src`.
 * 2. Serves Android App Links (`/.well-known/assetlinks.json`) for `com.kstu_src2.app`.
 * 3. Renders edge-cached WhatsApp / Telegram OpenGraph HTML preview cards at
 *    `/a/:id` using the public `get_announcement_share_preview` RPC and the
 *    `<300 KB` `featured_image_min` thumbnail from Cloudflare R2.
 */

export interface Env {
  SUPABASE_URL: string;
  SUPABASE_ANON_KEY: string;
  MEDIA_BASE_URL: string;
  IOS_STORE_URL: string;
  ANDROID_STORE_URL: string;
  ANDROID_SHA256_CERT_FINGERPRINT?: string;
}

interface SharePreviewRow {
  id: number;
  title: string;
  featured_image_min: string;
  created_at?: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function resolveMediaThumbUrl(baseUrl: string, rawKey: string): string {
  if (/^https?:\/\//i.test(rawKey)) return rawKey;
  const base = baseUrl.replace(/\/+$/, '');
  const cleanKey = rawKey.replace(/^\/+/, '');
  return cleanKey.startsWith('announcement_imgs/')
    ? `${base}/${cleanKey}`
    : `${base}/announcement_imgs/${cleanKey}`;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 1. iOS Universal Links manifest (Team: T6277BM4RJ, Bundle: com.kstu.src)
    if (
      url.pathname === '/.well-known/apple-app-site-association' ||
      url.pathname === '/apple-app-site-association'
    ) {
      return Response.json(
        {
          applinks: {
            apps: [],
            details: [
              {
                appID: 'T6277BM4RJ.com.kstu.src',
                paths: ['/a/*'],
              },
            ],
          },
        },
        {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        },
      );
    }

    // 2. Android App Links manifest
    if (url.pathname === '/.well-known/assetlinks.json') {
      const fingerprint =
        env.ANDROID_SHA256_CERT_FINGERPRINT ||
        '43:CF:49:16:32:98:A9:7D:23:03:6B:0A:D3:3E:2F:1C:2E:2E:A5:72:AC:A9:A0:5E:25:A3:91:19:A1:E9:99:01';
      return Response.json(
        [
          {
            relation: ['delegate_permission/common.handle_all_urls'],
            target: {
              namespace: 'android_app',
              package_name: 'com.kstu_src2.app',
              sha256_cert_fingerprints: [fingerprint],
            },
          },
        ],
        {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'public, max-age=3600',
          },
        },
      );
    }

    // 3. Share Route: /a/:id
    const match = url.pathname.match(/^\/a\/(\d+)\/?$/);
    if (!match) {
      return fetch(request);
    }

    const id = Number(match[1]);
    if (!Number.isFinite(id) || id <= 0) {
      return new Response('Invalid announcement identifier', { status: 400 });
    }

    const rpcEndpoint = `${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/get_announcement_share_preview?p_id=${id}`;
    const rpcFetchInit: RequestInit & { cf?: Record<string, unknown> } = {
      method: 'GET',
      headers: {
        apikey: env.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${env.SUPABASE_ANON_KEY}`,
        Accept: 'application/json',
      },
      cf: { cacheTtl: 3600, cacheEverything: true },
    };

    const rpcRes = await fetch(rpcEndpoint, rpcFetchInit);
    if (!rpcRes.ok) {
      return new Response('Announcement unavailable', { status: 502 });
    }

    const rows = (await rpcRes.json()) as SharePreviewRow[];
    const item = Array.isArray(rows) ? rows[0] : undefined;

    if (!item) {
      return new Response('Announcement not found', { status: 404 });
    }

    const title = escapeHtml(item.title);
    const imgUrl = resolveMediaThumbUrl(
      env.MEDIA_BASE_URL || 'https://media.src-kstu.com',
      item.featured_image_min,
    );
    const deepLink = `kstusrc://announcement/${item.id}`;
    const androidStoreUrl =
      env.ANDROID_STORE_URL ||
      'https://play.google.com/store/apps/details?id=com.kstu_src2.app';
    const iosStoreUrl =
      env.IOS_STORE_URL ||
      'https://apps.apple.com/app/kstu-src-connect/id6738000000';

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title} — KsTU SRC Connect</title>
  <meta property="og:type" content="article" />
  <meta property="og:site_name" content="KsTU SRC Connect" />
  <meta property="og:title" content="${title}" />
  <meta property="og:description" content="Tap to read the full verified notice on the KsTU SRC Mobile App." />
  <meta property="og:image" content="${escapeHtml(imgUrl)}" />
  <meta property="og:url" content="${escapeHtml(url.toString())}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${title}" />
  <meta name="twitter:image" content="${escapeHtml(imgUrl)}" />
  <style>
    :root { color-scheme: dark; }
    * { box-sizing: border-box; }
    body {
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      margin: 0;
      background: radial-gradient(circle at 20% 20%, #1538D4 0%, #020617 70%);
      color: #f8fafc;
      display: grid;
      place-items: center;
      min-height: 100vh;
      padding: 20px;
    }
    .card {
      max-width: 440px;
      width: 100%;
      background: #ffffff;
      color: #0f172a;
      border-radius: 20px;
      overflow: hidden;
      box-shadow: 0 24px 60px rgba(2, 6, 23, 0.55);
      border: 1px solid rgba(30, 69, 251, 0.25);
    }
    .badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: #1E45FB;
      background: #EEF2FF;
      padding: 4px 10px;
      border-radius: 999px;
      margin-bottom: 10px;
    }
    img {
      width: 100%;
      height: 228px;
      object-fit: cover;
      display: block;
      background: #0f172a;
    }
    .body { padding: 22px; }
    h1 {
      font-size: 19px;
      line-height: 1.35;
      margin: 0 0 10px;
      color: #0f172a;
    }
    p {
      color: #475569;
      font-size: 13px;
      line-height: 1.5;
      margin: 0 0 16px;
    }
    .btn {
      display: block;
      text-align: center;
      padding: 12px 16px;
      border-radius: 12px;
      text-decoration: none;
      font-weight: 700;
      font-size: 13px;
      margin-top: 10px;
      transition: opacity 0.15s ease;
    }
    .btn:hover { opacity: 0.92; }
    .primary { background: #1E45FB; color: #ffffff; }
    .secondary { background: #f1f5f9; color: #0f172a; }
    .footer-link {
      display: block;
      text-align: center;
      font-size: 12px;
      color: #64748b;
      text-decoration: none;
      margin-top: 14px;
    }
  </style>
</head>
<body>
  <article class="card">
    <img src="${escapeHtml(imgUrl)}" alt="${title}" />
    <div class="body">
      <span class="badge">Verified KsTU SRC Broadcast</span>
      <h1>${title}</h1>
      <p>Shared from the official Kumasi Technical University SRC Mobile App.</p>
      <a class="btn primary" href="${deepLink}">Open in KsTU SRC App</a>
      <a class="btn secondary" href="${escapeHtml(androidStoreUrl)}">Get on Google Play</a>
      <a class="btn secondary" href="${escapeHtml(iosStoreUrl)}">Download on Apple App Store</a>
      <a class="footer-link" href="https://src-kstu.com">src-kstu.com · Official Student Digital Hub</a>
    </div>
  </article>
</body>
</html>`;

    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  },
};
