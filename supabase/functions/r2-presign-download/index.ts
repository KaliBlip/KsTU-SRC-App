/**
 * Supabase Edge Function: `r2-presign-download`
 *
 * Generates short-lived (120-second) AWS Signature V4 presigned HTTP GET URLs
 * for private Cloudflare R2 buckets (`kstu-src-scholarships`, `kstu-src-claims`).
 *
 * Access control (mirrors Supabase Storage RLS):
 * - A student may only download objects inside their own `<user_id>/...` prefix.
 * - Verified SRC Executives (`role = 'exec'`) and System Admins (`role = 'admin'`)
 *   may download any document in `scholarship_documents` or `claim_documents`.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { getCorsHeaders, jsonResponse as baseJsonResponse } from '../_shared/cors.ts';
import { createR2PresignedGetUrl } from '../_shared/aws-sigv4.ts';

interface PresignDownloadBody {
  bucket?: string;
  storagePath?: string;
  expiresIn?: number;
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
  const r2AccountId = Deno.env.get('R2_ACCOUNT_ID');
  const r2AccessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const r2SecretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  const r2ScholarshipsBucket =
    Deno.env.get('R2_SCHOLARSHIPS_BUCKET') || 'kstu-src-scholarships';
  const r2ClaimsBucket =
    Deno.env.get('R2_CLAIMS_BUCKET') || 'kstu-src-claims';

  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
  }

  if (!r2AccountId || !r2AccessKeyId || !r2SecretAccessKey) {
    return jsonResponse(
      {
        error:
          'Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) are not configured',
      },
      503,
    );
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return jsonResponse({ error: 'Invalid or expired session token' }, 401);
  }

  const { data: callerProfile, error: profileError } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .single();
  if (profileError || !callerProfile || callerProfile.status !== 1) {
    return jsonResponse({ error: 'An active account is required to access files.' }, 403);
  }

  let body: PresignDownloadBody;
  try {
    body = (await req.json()) as PresignDownloadBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const logicalBucket = (body.bucket || '').trim();
  const storagePath = (body.storagePath || '').trim().replace(/^\/+/, '');

  if (
    logicalBucket !== 'scholarship_documents' &&
    logicalBucket !== 'claim_documents'
  ) {
    return jsonResponse(
      { error: `Unsupported private document bucket: ${logicalBucket}` },
      400,
    );
  }

  if (!storagePath || storagePath.includes('..') || storagePath.includes('\\')) {
    return jsonResponse({ error: 'Invalid storagePath' }, 400);
  }

  // Enforce ownership or staff role
  const pathOwnerId = storagePath.split('/')[0];
  const isOwner = pathOwnerId === user.id;
  const isActiveStaff =
    callerProfile.role === 'exec' || callerProfile.role === 'admin';
  const authorized = isOwner || isActiveStaff;

  if (!authorized) {
    return jsonResponse(
      { error: 'Forbidden: you do not have permission to access this document' },
      403,
    );
  }

  const targetBucket =
    logicalBucket === 'scholarship_documents'
      ? r2ScholarshipsBucket
      : r2ClaimsBucket;

  const expiresIn = Math.min(Math.max(Number(body.expiresIn) || 120, 30), 300);

  const signedUrl = await createR2PresignedGetUrl({
    accountId: r2AccountId,
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    bucketName: targetBucket,
    objectKey: storagePath,
    expiresInSeconds: expiresIn,
  });

  return jsonResponse({
    signedUrl,
    bucket: targetBucket,
    storagePath,
    expiresIn,
  });
});
