import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { deleteR2Prefix } from '../_shared/aws-r2-delete.ts';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

type IdRow = { id: number };

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }
  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, {}, req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const accountId = Deno.env.get('R2_ACCOUNT_ID');
  const accessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const secretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return jsonResponse({ error: 'Account service is not configured.' }, 503, {}, req);
  }
  if (!accountId || !accessKeyId || !secretAccessKey) {
    return jsonResponse({ error: 'Private file deletion is not configured.' }, 503, {}, req);
  }

  const authorization = req.headers.get('Authorization');
  if (!authorization) {
    return jsonResponse({ error: 'Sign in again to delete your account.' }, 401, {}, req);
  }

  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authorization } },
  });
  const { data: authData, error: authError } = await callerClient.auth.getUser();
  const user = authData.user;
  if (authError || !user) {
    return jsonResponse({ error: 'Your session has expired. Sign in again.' }, 401, {}, req);
  }

  const admin = createClient(supabaseUrl, serviceRoleKey);
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id, status')
    .eq('id', user.id)
    .maybeSingle();
  if (profileError || !profile) {
    return jsonResponse({ error: 'Could not verify your account.' }, 403, {}, req);
  }

  const [scholarships, claims] = await Promise.all([
    admin.from('scholarship_applications').select('id').eq('student_id', user.id),
    admin.from('claims').select('id').eq('student_id', user.id),
  ]);
  if (scholarships.error || claims.error) {
    return jsonResponse({ error: 'Could not prepare your account data for deletion.' }, 500, {}, req);
  }

  const r2 = { accountId, accessKeyId, secretAccessKey };
  const mediaBucket = Deno.env.get('R2_BUCKET_NAME') || 'kstu-src-media';
  const scholarshipsBucket = Deno.env.get('R2_SCHOLARSHIPS_BUCKET') || 'kstu-src-scholarships';
  const claimsBucket = Deno.env.get('R2_CLAIMS_BUCKET') || 'kstu-src-claims';

  try {
    await deleteR2Prefix(r2, mediaBucket, `user_imgs/${user.id}_`);
    await deleteR2Prefix(r2, scholarshipsBucket, `${user.id}/`);
    await deleteR2Prefix(r2, claimsBucket, `${user.id}/`);
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not delete stored files.';
    return jsonResponse({ error: message }, 502, {}, req);
  }

  // Disable access first. If a later step fails, the signed-in user can retry
  // deletion, but their existing access token cannot be used for app data.
  const { error: disableError } = await admin
    .from('profiles')
    .update({ status: 0, updated_at: new Date().toISOString() })
    .eq('id', user.id);
  if (disableError) {
    return jsonResponse({ error: 'Could not disable the account before deletion.' }, 500, {}, req);
  }

  const applicationIds = (scholarships.data ?? []).map((row: IdRow) => String(row.id));
  const claimIds = (claims.data ?? []).map((row: IdRow) => String(row.id));
  const { error: applicationDeleteError } = await admin
    .from('scholarship_applications')
    .delete()
    .eq('student_id', user.id);
  const { error: claimDeleteError } = await admin.from('claims').delete().eq('student_id', user.id);
  if (applicationDeleteError || claimDeleteError) {
    return jsonResponse({ error: 'Your account is disabled. Please retry deletion.' }, 500, {}, req);
  }

  for (const [tableName, ids] of [
    ['scholarship_applications', applicationIds],
    ['claims', claimIds],
  ] as const) {
    for (let index = 0; index < ids.length; index += 100) {
      const { error } = await admin
        .from('audit_logs')
        .delete()
        .eq('table_name', tableName)
        .in('record_id', ids.slice(index, index + 100));
      if (error) {
        return jsonResponse({ error: 'Your account is disabled. Please retry deletion.' }, 500, {}, req);
      }
    }
  }

  const { error: deleteUserError } = await admin.auth.admin.deleteUser(user.id);
  if (deleteUserError) {
    return jsonResponse({ error: 'Your account is disabled. Please retry deletion.' }, 500, {}, req);
  }

  return jsonResponse({ success: true }, 200, {}, req);
});
