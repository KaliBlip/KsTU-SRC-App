/**
 * Supabase Edge Function: `r2-presign-upload`
 *
 * Keeps Cloudflare R2 credentials strictly server-side and returns an
 * AWS Signature V4 presigned HTTP PUT URL:
 * - Any authenticated user may presign uploads to `user_imgs/`
 *   (object key forced to `user_imgs/${user.id}_${Date.now()}.${ext}`).
 * - Only `role IN ('exec', 'admin')` may presign uploads to
 *   `announcement_imgs`, `moment_imgs`, `landmark_imgs`, `forms`,
 *   `scholarship_pdfs`, or `claim_pdfs`.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';
import { createR2PresignedPutUrl } from '../_shared/aws-sigv4.ts';

const STUDENT_ALLOWED_FOLDERS = new Set(['user_imgs']);
const STAFF_ALLOWED_FOLDERS = new Set([
  'announcement_imgs',
  'moment_imgs',
  'landmark_imgs',
  'forms',
  'scholarship_pdfs',
  'claim_pdfs',
]);

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
};

const PDF_FOLDERS = new Set(['forms', 'scholarship_pdfs', 'claim_pdfs']);

interface PresignRequestBody {
  folder?: string;
  fileName?: string;
  contentType?: string;
  extension?: string;
}

function sanitizeFileName(raw: string, fallbackExt: string): string {
  const base = raw
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 96);
  if (!base) return `${Date.now()}.${fallbackExt}`;
  return base.includes('.') ? base : `${base}.${fallbackExt}`;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const r2AccountId = Deno.env.get('R2_ACCOUNT_ID');
  const r2AccessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const r2SecretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  const r2BucketName = Deno.env.get('R2_BUCKET_NAME') || 'kstu-src-media';
  const r2ScholarshipsBucket =
    Deno.env.get('R2_SCHOLARSHIPS_BUCKET') || 'kstu-src-scholarships';
  const r2ClaimsBucket =
    Deno.env.get('R2_CLAIMS_BUCKET') || 'kstu-src-claims';
  const r2PublicUrl = (
    Deno.env.get('R2_PUBLIC_URL') || 'https://media.src-kstu.com'
  ).replace(/\/+$/, '');

  if (!supabaseUrl || !supabaseAnonKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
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

  let body: PresignRequestBody;
  try {
    body = (await req.json()) as PresignRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const folder = (body.folder || '').trim();
  const contentType = (body.contentType || 'image/webp').trim().toLowerCase();

  if (
    !STUDENT_ALLOWED_FOLDERS.has(folder) &&
    !STAFF_ALLOWED_FOLDERS.has(folder)
  ) {
    return jsonResponse({ error: `Unsupported media folder: ${folder}` }, 400);
  }

  // Enforce role check for staff-only folders
  if (STAFF_ALLOWED_FOLDERS.has(folder)) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();

    const appMetaRole = user.app_metadata?.role;
    const effectiveRole = profile?.role || appMetaRole;

    if (
      profileError &&
      effectiveRole !== 'exec' &&
      effectiveRole !== 'admin'
    ) {
      return jsonResponse(
        { error: 'Unable to verify executive privileges' },
        403,
      );
    }

    if (effectiveRole !== 'exec' && effectiveRole !== 'admin') {
      return jsonResponse(
        { error: 'Executive or Admin role required for this media folder' },
        403,
      );
    }
  }

  // Validate contentType against folder rules
  let ext = (body.extension || '').replace(/^\./, '').toLowerCase();
  if (PDF_FOLDERS.has(folder)) {
    if (contentType !== 'application/pdf') {
      return jsonResponse(
        { error: 'Only application/pdf is permitted in form folders' },
        400,
      );
    }
    ext = 'pdf';
  } else {
    const mappedExt = IMAGE_MIME_TO_EXT[contentType];
    if (!mappedExt) {
      return jsonResponse(
        {
          error:
            'Only image/webp, image/jpeg, and image/png are permitted in image folders',
        },
        400,
      );
    }
    ext = ext || mappedExt;
  }

  // Build deterministic objectKey and bare filename key
  const bareFileName = STUDENT_ALLOWED_FOLDERS.has(folder)
    ? `${user.id}_${Date.now()}.${ext}`
    : sanitizeFileName(
        body.fileName || `${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`,
        ext,
      );

  const targetBucket =
    folder === 'scholarship_pdfs'
      ? r2ScholarshipsBucket
      : folder === 'claim_pdfs'
        ? r2ClaimsBucket
        : r2BucketName;
  const isPrivateBucket =
    folder === 'scholarship_pdfs' || folder === 'claim_pdfs';

  const objectKey = `${folder}/${bareFileName}`;
  const publicUrl = isPrivateBucket ? null : `${r2PublicUrl}/${objectKey}`;

  if (!r2AccountId || !r2AccessKeyId || !r2SecretAccessKey) {
    return jsonResponse(
      {
        error:
          'Cloudflare R2 credentials (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY) are not configured',
      },
      503,
    );
  }

  const uploadUrl = await createR2PresignedPutUrl({
    accountId: r2AccountId,
    accessKeyId: r2AccessKeyId,
    secretAccessKey: r2SecretAccessKey,
    bucketName: targetBucket,
    objectKey,
    contentType,
    expiresInSeconds: 600,
  });

  return jsonResponse({
    uploadUrl,
    bucket: targetBucket,
    isPrivate: isPrivateBucket,
    objectKey,
    key: bareFileName,
    publicUrl,
    url: publicUrl,
  });
});
