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
import { createR2PresignedPutUrl } from '../_shared/aws-sigv4.ts';
import { getCorsHeaders, jsonResponse as baseJsonResponse } from '../_shared/cors.ts';

const STUDENT_ALLOWED_FOLDERS = new Set([
  'user_imgs',
  'chat_media',
  'scholarship_documents',
  'claim_documents',
]);
const STUDENT_PRIVATE_DOC_FOLDERS = new Set([
  'scholarship_documents',
  'claim_documents',
]);
const STAFF_ALLOWED_FOLDERS = new Set([
  'announcement_imgs',
  'moment_imgs',
  'landmark_imgs',
  'forms',
  'resources',
  'scholarship_pdfs',
  'claim_pdfs',
]);

const IMAGE_MIME_TO_EXT: Record<string, string> = {
  'image/webp': 'webp',
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
};

const SUPPORT_DOC_MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  ...IMAGE_MIME_TO_EXT,
};

const RESOURCE_MIME_TO_EXT: Record<string, string> = {
  'application/pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  ...IMAGE_MIME_TO_EXT,
};

const CHAT_MEDIA_MIME_TO_EXT: Record<string, string> = {
  ...IMAGE_MIME_TO_EXT,
  'image/gif': 'gif',
  'image/heic': 'heic',
  'image/heif': 'heif',
  'image/avif': 'avif',
  'video/mp4': 'mp4',
  'video/quicktime': 'mov',
  'audio/m4a': 'm4a',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/mp4a-latm': 'm4a',
  'audio/aac': 'aac',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/webm': 'webm',
  'audio/3gpp': '3gp',
  'audio/amr': 'amr',
  'application/pdf': 'pdf',
  'application/x-pdf': 'pdf',
  'application/msword': 'doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
  'application/vnd.ms-excel': 'xls',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/vnd.ms-powerpoint': 'ppt',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'pptx',
  'text/plain': 'txt',
  'text/csv': 'csv',
  'application/rtf': 'rtf',
  'application/zip': 'zip',
  'application/x-zip-compressed': 'zip',
};

const CHAT_MEDIA_ALLOWED_EXTS = new Set(Object.values(CHAT_MEDIA_MIME_TO_EXT));

const PDF_FOLDERS = new Set(['forms', 'scholarship_pdfs', 'claim_pdfs']);

interface PresignRequestBody {
  folder?: string;
  fileName?: string;
  contentType?: string;
  extension?: string;
  applicationId?: number | string;
  channelId?: string;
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
  const r2BucketName = Deno.env.get('R2_BUCKET_NAME') || 'kstu-src-media';
  const r2ResourcesBucket =
    Deno.env.get('R2_RESOURCES_BUCKET') || 'kstu-src-resources';
  const r2ScholarshipsBucket =
    Deno.env.get('R2_SCHOLARSHIPS_BUCKET') || 'kstu-src-scholarships';
  const r2ClaimsBucket =
    Deno.env.get('R2_CLAIMS_BUCKET') || 'kstu-src-claims';
  const r2PublicUrl = (
    Deno.env.get('R2_PUBLIC_URL') || 'https://media.src-kstu.com'
  ).replace(/\/+$/, '');
  const r2ResourcesPublicUrl = (
    Deno.env.get('R2_RESOURCES_PUBLIC_URL') || r2PublicUrl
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

  const { data: callerProfile, error: callerProfileError } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', user.id)
    .single();
  if (callerProfileError || !callerProfile || callerProfile.status !== 1) {
    return jsonResponse({ error: 'An active account is required to upload files.' }, 403);
  }

  let body: PresignRequestBody;
  try {
    body = (await req.json()) as PresignRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const folder = (body.folder || '').trim();
  const contentType = (body.contentType || 'image/webp')
    .split(';')[0]
    .trim()
    .toLowerCase();

  if (
    !STUDENT_ALLOWED_FOLDERS.has(folder) &&
    !STAFF_ALLOWED_FOLDERS.has(folder)
  ) {
    return jsonResponse({ error: `Unsupported media folder: ${folder}` }, 400);
  }

  // Enforce role check for staff-only folders
  if (STAFF_ALLOWED_FOLDERS.has(folder)) {
    const effectiveRole = callerProfile.role;
    const isActive = callerProfile.status === 1;
    const isCentralStaff = isActive && (effectiveRole === 'exec' || effectiveRole === 'admin');
    const isScopedExec =
      isActive && (effectiveRole === 'faculty_exec' || effectiveRole === 'dept_exec');
    const scopedFolders = new Set(['announcement_imgs', 'moment_imgs', 'resources']);

    if (!isCentralStaff && !(isScopedExec && scopedFolders.has(folder))) {
      return jsonResponse(
        { error: 'Active Executive or Admin role required for this media folder' },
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
  } else if (STUDENT_PRIVATE_DOC_FOLDERS.has(folder)) {
    const mappedExt = SUPPORT_DOC_MIME_TO_EXT[contentType];
    if (!mappedExt) {
      return jsonResponse(
        {
          error:
            'Only PDF, JPEG, PNG, and WebP files are permitted for supporting documents',
        },
        400,
      );
    }
    ext = ext || mappedExt;
  } else if (folder === 'resources') {
    const mappedExt = RESOURCE_MIME_TO_EXT[contentType];
    if (!mappedExt) {
      return jsonResponse(
        {
          error:
            'Only PDF, Word (DOC/DOCX), and image files are permitted in Campus Resources',
        },
        400,
      );
    }
    ext = ext || mappedExt;
  } else if (folder === 'chat_media') {
    const mappedExt = CHAT_MEDIA_MIME_TO_EXT[contentType];
    const normalizedExt = ext === 'jpeg' ? 'jpg' : ext;
    if (mappedExt) {
      ext = mappedExt;
    } else if (normalizedExt && CHAT_MEDIA_ALLOWED_EXTS.has(normalizedExt)) {
      ext = normalizedExt;
    } else {
      return jsonResponse(
        {
          error: `Unsupported chat attachment file type (${contentType || 'unknown'})`,
        },
        400,
      );
    }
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
  // Blank downloadable form templates (`scholarship_pdfs`, `claim_pdfs`, `forms`)
  // stay in public `kstu-src-media`; Campus Resources go to public `kstu-src-resources`;
  // private student submissions stay in dedicated private buckets.
  const targetBucket =
    folder === 'resources'
      ? r2ResourcesBucket
      : folder === 'scholarship_documents'
        ? r2ScholarshipsBucket
        : folder === 'claim_documents'
          ? r2ClaimsBucket
          : r2BucketName;
  const isPrivateBucket = STUDENT_PRIVATE_DOC_FOLDERS.has(folder);

  let bareFileName: string;
  let objectKey: string;
  if (STUDENT_PRIVATE_DOC_FOLDERS.has(folder)) {
    const rawAppId = String(body.applicationId ?? '').replace(/[^0-9]/g, '');
    if (!rawAppId) {
      return jsonResponse(
        { error: 'applicationId is required for supporting document uploads' },
        400,
      );
    }
    const safeName = sanitizeFileName(
      body.fileName || `doc_${Date.now()}.${ext}`,
      ext,
    );
    bareFileName = `${Date.now()}_${safeName}`;
    // Enforces <student_uuid>/<application_id>/<filename> ownership prefix
    objectKey = `${user.id}/${rawAppId}/${bareFileName}`;
  } else if (folder === 'chat_media') {
    const channelId = (body.channelId || '').trim();
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(channelId)) {
      return jsonResponse(
        { error: 'Valid channelId is required for chat media uploads' },
        400,
      );
    }
    const { data: canPost, error: permErr } = await supabase.rpc('can_post_in_channel', {
      p_channel_id: channelId,
      p_user_id: user.id,
    });
    if (permErr || !canPost) {
      console.error('[r2-presign-upload] can_post_in_channel denied:', {
        channelId,
        userId: user.id,
        permErr: permErr?.message,
        canPost,
      });
      return jsonResponse(
        {
          error:
            permErr?.message ||
            'You do not have permission to post media in this channel',
        },
        403,
      );
    }
    const safeName = sanitizeFileName(
      body.fileName || `${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`,
      ext,
    );
    bareFileName = `${user.id}_${Date.now()}_${safeName}`;
    objectKey = `${folder}/${channelId}/${bareFileName}`;
  } else if (folder === 'user_imgs') {
    bareFileName = `${user.id}_${Date.now()}.${ext}`;
    objectKey = `${folder}/${bareFileName}`;
  } else {
    bareFileName = sanitizeFileName(
      body.fileName || `${Date.now()}_${crypto.randomUUID().slice(0, 8)}.${ext}`,
      ext,
    );
    objectKey = `${folder}/${bareFileName}`;
  }

  const publicBase = folder === 'resources' ? r2ResourcesPublicUrl : r2PublicUrl;
  const publicUrl = isPrivateBucket ? null : `${publicBase}/${objectKey}`;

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
