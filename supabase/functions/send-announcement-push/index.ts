/**
 * Supabase Edge Function: `send-announcement-push`
 *
 * Dispatches verified announcement push notifications to 15,000+ KsTU students
 * via the OneSignal REST API (`https://api.onesignal.com/notifications`) and
 * stamps `announcements.push_sent_at = NOW()` so retries or edits never
 * double-notify the student body.
 *
 * Supports two invocation modes:
 * 1. Direct invocation from `apps/admin` by an authenticated executive/admin.
 * 2. Supabase Database Webhook (`INSERT` / `UPDATE` on `public.announcements`
 *    where `status = 1 AND push_sent_at IS NULL`) verified via `x-webhook-secret`.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { getCorsHeaders, jsonResponse as baseJsonResponse } from '../_shared/cors.ts';

const DEFAULT_ONESIGNAL_APP_ID = 'a8a3a92a-86cd-41b5-8efe-2e5badaf01d0';

interface DirectPushPayload {
  announcement_id?: number;
  title?: string;
  body?: string;
  category_id?: number;
  image_url?: string | null;
  target_audience?: 'all' | 'faculty' | 'department' | 'level';
  target_filter?: string | null;
  force_resend?: boolean;
  // Supabase Database Webhook fields
  type?: 'INSERT' | 'UPDATE';
  table?: string;
  record?: {
    id: number;
    title: string;
    category_id: number;
    featured_image_min: string | null;
    status: number;
    push_sent_at: string | null;
  };
}

function buildHeadingForCategory(categoryId?: number): string {
  switch (categoryId) {
    case 2:
      return 'KsTU SRC Trending News';
    case 3:
      return 'KsTU SRC Academic & Exams';
    case 4:
      return 'KsTU SRC Student Welfare';
    case 5:
      return 'KsTU SRC Events & Sports';
    case 1:
    default:
      return 'KsTU SRC Notice Board';
  }
}

function resolveMediaThumb(baseUrl: string, rawKey?: string | null): string | null {
  if (!rawKey) return null;
  if (/^https?:\/\//i.test(rawKey)) return rawKey;
  const base = baseUrl.replace(/\/+$/, '');
  const clean = rawKey.replace(/^\/+/, '');
  return clean.startsWith('announcement_imgs/')
    ? `${base}/${clean}`
    : `${base}/announcement_imgs/${clean}`;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const aBuf = enc.encode(a);
  const bBuf = enc.encode(b);
  if (aBuf.byteLength !== bBuf.byteLength) return false;
  return crypto.subtle.timingSafeEqual(aBuf, bBuf);
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  const jsonResponse = (
    body: unknown,
    status = 200,
    extraHeaders: Record<string, string> = {},
  ) => baseJsonResponse(body, status, extraHeaders, req);

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const oneSignalAppId =
    Deno.env.get('ONESIGNAL_APP_ID') || DEFAULT_ONESIGNAL_APP_ID;
  const oneSignalRestApiKey = Deno.env.get('ONESIGNAL_REST_API_KEY');
  const r2PublicUrl =
    Deno.env.get('R2_PUBLIC_URL') || 'https://media.src-kstu.com';
  const configuredWebhookSecret = Deno.env.get('WEBHOOK_SECRET');

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
  }

  const incomingWebhookSecret = req.headers.get('x-webhook-secret');
  const isWebhookAuthorized =
    Boolean(configuredWebhookSecret) &&
    Boolean(incomingWebhookSecret) &&
    timingSafeEqualStr(incomingWebhookSecret!, configuredWebhookSecret!);

  let callerProfile: { role: string; status: number; faculty_id: number | null; dept_id: number | null } | null = null;
  let callerRole: string | null = null;

  if (!isWebhookAuthorized) {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return jsonResponse({ error: 'Missing Authorization header' }, 401);
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const {
      data: { user },
      error: userError,
    } = await userClient.auth.getUser();

    if (userError || !user) {
      return jsonResponse({ error: 'Unauthorized session' }, 401);
    }

    const { data: profile, error: profileError } = await userClient
      .from('profiles')
      .select('role, status, faculty_id, dept_id')
      .eq('id', user.id)
      .single();

    if (profileError || !profile) {
      return jsonResponse({ error: 'Unable to verify account privileges' }, 403);
    }

    const effectiveRole = profile.role;
    const isActive = profile?.status === 1;
    const allowedRoles = new Set(['exec', 'admin', 'faculty_exec', 'dept_exec']);
    if (!isActive || !effectiveRole || !allowedRoles.has(effectiveRole)) {
      return jsonResponse(
        { error: 'Active Executive or Admin role required to broadcast push notifications' },
        403,
      );
    }

    callerProfile = profile;
    callerRole = effectiveRole;
  }

  let payload: DirectPushPayload;
  try {
    payload = (await req.json()) as DirectPushPayload;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  const announcementId = payload.announcement_id ?? payload.record?.id;
  if (!announcementId) {
    return jsonResponse({ error: 'Missing announcement_id' }, 400);
  }

  const { data: announcementRow, error: fetchError } = await adminClient
    .from('announcements')
    .select('id, title, category_id, featured_image_min, status, push_sent_at, target_audience, target_faculty_id, target_dept_id')
    .eq('id', announcementId)
    .single();

  if (fetchError || !announcementRow) {
    return jsonResponse({ error: 'Announcement not found' }, 404);
  }

  if (announcementRow.status !== 1) {
    return jsonResponse(
      {
        sent: false,
        skipped: true,
        message: 'Announcement is not published (status != 1); push skipped.',
      },
      200,
    );
  }

  // Validate audience scope for scoped executives
  if (!isWebhookAuthorized) {
    if (callerRole === 'faculty_exec') {
      if (
        announcementRow.target_audience !== 'faculty' ||
        announcementRow.target_faculty_id === null ||
        announcementRow.target_faculty_id !== callerProfile?.faculty_id
      ) {
        return jsonResponse(
          {
            error:
              'Forbidden: Faculty executives may only broadcast announcements targeted to their assigned faculty',
          },
          403,
        );
      }
    } else if (callerRole === 'dept_exec') {
      if (
        announcementRow.target_audience !== 'department' ||
        announcementRow.target_dept_id === null ||
        announcementRow.target_dept_id !== callerProfile?.dept_id
      ) {
        return jsonResponse(
          {
            error:
              'Forbidden: Department executives may only broadcast announcements targeted to their assigned department',
          },
          403,
        );
      }
    }
  }

  // Idempotency guard: prevent duplicate broadcast unless force_resend is explicitly requested
  if (announcementRow.push_sent_at && !payload.force_resend) {
    return jsonResponse(
      {
        sent: false,
        skipped: true,
        push_sent_at: announcementRow.push_sent_at,
        message: `Push already dispatched at ${announcementRow.push_sent_at}`,
      },
      200,
    );
  }

  if (!oneSignalRestApiKey) {
    return jsonResponse(
      { error: 'ONESIGNAL_REST_API_KEY is not configured in Edge Function secrets' },
      503,
    );
  }

  const heading = buildHeadingForCategory(
    payload.category_id ?? announcementRow.category_id,
  );
  const messageText = payload.body || payload.title || announcementRow.title;
  const thumbUrl =
    payload.image_url ||
    resolveMediaThumb(r2PublicUrl, announcementRow.featured_image_min);

  const oneSignalBody: Record<string, unknown> = {
    app_id: oneSignalAppId,
    target_channel: 'push',
    headings: { en: heading },
    contents: { en: messageText },
    data: {
      announcement_id: announcementRow.id,
      deep_link: `kstusrc://announcement/${announcementRow.id}`,
    },
  };

  if (thumbUrl) {
    oneSignalBody.big_picture = thumbUrl;
    oneSignalBody.ios_attachments = { thumbnail: thumbUrl };
  }

  // The persisted announcement is the sole source of truth for the recipient scope.
  // Never allow request fields to broaden a scoped announcement into a global push.
  const effectiveAudience = announcementRow.target_audience as
    | 'all'
    | 'faculty'
    | 'department';
  const effectiveFilter =
    effectiveAudience === 'faculty' && announcementRow.target_faculty_id !== null
      ? String(announcementRow.target_faculty_id)
      : effectiveAudience === 'department' && announcementRow.target_dept_id !== null
        ? String(announcementRow.target_dept_id)
        : null;

  if (effectiveAudience !== 'all' && !effectiveFilter) {
    return jsonResponse(
      { error: 'Announcement audience scope is missing its target identifier' },
      400,
    );
  }

  if (effectiveAudience !== 'all' && effectiveFilter) {
    oneSignalBody.filters = [
      {
        field: 'tag',
        key: effectiveAudience === 'faculty' ? 'faculty_id' : effectiveAudience === 'department' ? 'dept_id' : effectiveAudience,
        relation: '=',
        value: effectiveFilter,
      },
    ];
  } else {
    oneSignalBody.included_segments = ['All'];
  }

  const osRes = await fetch('https://api.onesignal.com/notifications', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      Authorization: `Key ${oneSignalRestApiKey}`,
    },
    body: JSON.stringify(oneSignalBody),
  });

  const osData = (await osRes.json()) as {
    id?: string;
    recipients?: number;
    errors?: unknown;
  };

  if (!osRes.ok) {
    return jsonResponse(
      {
        sent: false,
        error: 'OneSignal API rejected notification request',
        details: osData,
      },
      502,
    );
  }

  const sentAtIso = new Date().toISOString();
  await adminClient
    .from('announcements')
    .update({ push_sent_at: sentAtIso })
    .eq('id', announcementRow.id);

  return jsonResponse({
    sent: true,
    notificationId: osData.id || null,
    recipients: osData.recipients ?? 0,
    push_sent_at: sentAtIso,
    message: `Push broadcast dispatched via OneSignal (${osData.id || 'ok'})`,
  });
});
