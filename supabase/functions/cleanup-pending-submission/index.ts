import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { deleteR2Prefix } from '../_shared/aws-r2-delete.ts';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: getCorsHeaders(req) });
  if (req.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405, {}, req);

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const accountId = Deno.env.get('R2_ACCOUNT_ID');
  const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  if (!supabaseUrl || !anonKey || !serviceRoleKey || !accountId || !accessKeyId || !secretAccessKey) {
    return jsonResponse({ error: 'Submission cleanup is not configured.' }, 503, {}, req);
  }

  const authorization = req.headers.get('Authorization');
  if (!authorization) return jsonResponse({ error: 'Sign in again to continue.' }, 401, {}, req);
  const caller = createClient(supabaseUrl, anonKey, { global: { headers: { Authorization: authorization } } });
  const { data: { user }, error: authError } = await caller.auth.getUser();
  if (authError || !user) return jsonResponse({ error: 'Your session has expired.' }, 401, {}, req);

  let body: { kind?: string; applicationId?: number };
  try { body = await req.json(); } catch { return jsonResponse({ error: 'Invalid request.' }, 400, {}, req); }
  const kind = body.kind;
  const applicationId = Number(body.applicationId);
  if ((kind !== 'scholarship' && kind !== 'claim') || !Number.isSafeInteger(applicationId) || applicationId <= 0) {
    return jsonResponse({ error: 'Invalid submission reference.' }, 400, {}, req);
  }

  const table = kind === 'scholarship' ? 'scholarship_applications' : 'claims';
  const bucket = kind === 'scholarship'
    ? Deno.env.get('R2_SCHOLARSHIPS_BUCKET') || 'kstu-src-scholarships'
    : Deno.env.get('R2_CLAIMS_BUCKET') || 'kstu-src-claims';
  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: submission, error: readError } = await admin
    .from(table)
    .select('id, student_id, application_status')
    .eq('id', applicationId)
    .maybeSingle();
  if (readError) return jsonResponse({ error: 'Could not verify the failed submission.' }, 500, {}, req);
  if (!submission || submission.student_id !== user.id) return jsonResponse({ error: 'Submission not found.' }, 404, {}, req);
  if (submission.application_status !== 'pending') return jsonResponse({ error: 'Only a pending submission can be cleaned up.' }, 409, {}, req);

  try {
    await deleteR2Prefix({ accountId, accessKeyId, secretAccessKey }, bucket, `${user.id}/${applicationId}/`);
  } catch {
    return jsonResponse({ error: 'Uploaded files could not all be removed. Your submission record was retained; contact support before retrying.' }, 502, {}, req);
  }

  const { error: deleteError } = await admin.from(table).delete().eq('id', applicationId).eq('student_id', user.id).eq('application_status', 'pending');
  if (deleteError) return jsonResponse({ error: 'Files were removed, but the pending record could not be deleted. Contact support before retrying.' }, 500, {}, req);
  return jsonResponse({ success: true }, 200, {}, req);
});
