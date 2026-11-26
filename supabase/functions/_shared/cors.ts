const ALLOWED_ORIGINS = new Set([
  'https://admin.src-kstu.com',
  'https://src-kstu.com',
  'https://www.src-kstu.com',
  'https://kstu-src-admin.pages.dev',
  'https://kstu-src-web.pages.dev',
  'http://localhost:3000',
  'http://localhost:3001',
  'http://localhost:8081',
  'capacitor://localhost',
]);

const PAGES_PREVIEW_ORIGIN_RE =
  /^https:\/\/[a-z0-9-]+\.kstu-src-(admin|web)\.pages\.dev$/i;

function isAllowedOrigin(origin: string): boolean {
  return ALLOWED_ORIGINS.has(origin) || PAGES_PREVIEW_ORIGIN_RE.test(origin);
}

export function getCorsHeaders(req?: Request): Record<string, string> {
  const origin = req?.headers.get('Origin') ?? req?.headers.get('origin');
  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-webhook-secret',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Vary': 'Origin',
  };

  if (origin && isAllowedOrigin(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  } else if (!origin) {
    // Mobile apps and server-to-server calls carry no Origin header
    headers['Access-Control-Allow-Origin'] = '*';
  } else {
    // Fallback for explicit admin portal origin
    headers['Access-Control-Allow-Origin'] = 'https://admin.src-kstu.com';
  }

  return headers;
}

export const corsHeaders: Record<string, string> = {
  'Access-Control-Allow-Origin': 'https://admin.src-kstu.com',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-webhook-secret',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
};

export function jsonResponse(
  body: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
  req?: Request,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...getCorsHeaders(req),
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}
