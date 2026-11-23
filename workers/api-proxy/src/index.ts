/**
 * Cloudflare Worker #1: `api.src-kstu.com` Reverse Proxy to Supabase
 *
 * Decouples the mobile app (`com.kstu.src`) and admin portal (`admin.src-kstu.com`)
 * from a hardcoded `<project-ref>.supabase.co` hostname so upgrading Supabase tiers
 * or migrating upstream origins never requires an App Store / Google Play rebuild
 * or Microsoft Entra OAuth callback change.
 */

export interface Env {
  /** Upstream Supabase project origin, e.g. "https://xyzcompany.supabase.co" */
  SUPABASE_ORIGIN: string;
}

const PUBLIC_CACHEABLE_TABLES = new Set([
  '/rest/v1/faculties',
  '/rest/v1/departments',
  '/rest/v1/programs',
  '/rest/v1/campuses',
  '/rest/v1/categories',
]);

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const incomingUrl = new URL(request.url);

    // Health check endpoint on proxy root
    if (incomingUrl.pathname === '/health' || incomingUrl.pathname === '/') {
      return new Response(
        JSON.stringify({
          service: 'kstu-src-api-proxy',
          status: 'ok',
          upstreamConfigured: Boolean(env.SUPABASE_ORIGIN),
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
          },
        },
      );
    }

    const targetOrigin = new URL(env.SUPABASE_ORIGIN);
    const targetUrl = new URL(
      incomingUrl.pathname + incomingUrl.search,
      targetOrigin,
    );

    const headers = new Headers(request.headers);
    headers.set('Host', targetOrigin.host);
    headers.set('X-Forwarded-Host', incomingUrl.host);
    headers.set('X-Forwarded-Proto', 'https');

    // Pass WebSocket upgrade requests directly to upstream Realtime if used
    const upgradeHeader = request.headers.get('Upgrade');
    if (upgradeHeader && upgradeHeader.toLowerCase() === 'websocket') {
      return fetch(targetUrl.toString(), request);
    }

    const isGetOrHead = request.method === 'GET' || request.method === 'HEAD';
    const isCacheableLookup =
      isGetOrHead && PUBLIC_CACHEABLE_TABLES.has(incomingUrl.pathname);

    if (isCacheableLookup) {
      // Strip user-specific credentials before evaluating or populating edge cache.
      // Normalize Authorization to the public anon apikey when present so PostgREST
      // treats all public lookup requests identically.
      headers.delete('Cookie');
      const apiKey = headers.get('apikey');
      if (apiKey) {
        headers.set('Authorization', `Bearer ${apiKey}`);
      } else {
        headers.delete('Authorization');
      }
    }

    const proxiedRequest = new Request(targetUrl.toString(), {
      method: request.method,
      headers,
      body: isGetOrHead ? undefined : request.body,
      redirect: 'manual',
    });

    const fetchOptions: RequestInit & { cf?: Record<string, unknown> } = isCacheableLookup
      ? { cf: { cacheTtl: 300, cacheEverything: false } }
      : {};

    const response = await fetch(proxiedRequest, fetchOptions);

    // Rewrite Location redirects ONLY when GoTrue returns the raw upstream origin,
    // leaving mobile deep links (`kstusrc://auth/callback`) untouched.
    const outHeaders = new Headers(response.headers);
    const location = outHeaders.get('Location');
    if (location && location.startsWith(targetOrigin.origin)) {
      outHeaders.set(
        'Location',
        location.replace(targetOrigin.origin, incomingUrl.origin),
      );
    }

    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers: outHeaders,
    });
  },
};
