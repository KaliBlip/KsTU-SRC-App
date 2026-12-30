/**
 * Supabase Edge Function: `delete-chat-media`
 *
 * Purges orphaned Cloudflare R2 objects after a chat message has been soft-deleted
 * (either by its sender, a channel manager, or a Super Admin).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { deleteR2Keys } from '../_shared/aws-r2-delete.ts';
import { getCorsHeaders, jsonResponse as baseJsonResponse } from '../_shared/cors.ts';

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
  const r2AccountId = Deno.env.get('R2_ACCOUNT_ID');
  const r2AccessKeyId = Deno.env.get('R2_ACCESS_KEY_ID');
  const r2SecretAccessKey = Deno.env.get('R2_SECRET_ACCESS_KEY');
  const r2BucketName = Deno.env.get('R2_BUCKET_NAME') || 'kstu-src-media';

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const {
    data: { user },
    error: authError,
  } = await callerClient.auth.getUser();
  if (authError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  let body: { message_id?: number };
  try {
    body = (await req.json()) as { message_id?: number };
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const messageId = Number(body.message_id);
  if (!Number.isFinite(messageId) || messageId <= 0) {
    return jsonResponse({ error: 'Valid message_id is required' }, 400);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);
  const { data: msg } = await adminClient
    .from('chat_messages')
    .select('id, channel_id, sender_id, deleted_at, deleted_by')
    .eq('id', messageId)
    .single();

  if (!msg || !msg.deleted_at) {
    return jsonResponse({ error: 'Message is not deleted' }, 409);
  }

  const { data: isManager } = await callerClient.rpc('is_channel_manager', {
    p_channel_id: msg.channel_id,
  });
  const { data: isAdmin } = await callerClient.rpc('is_admin');

  if (msg.sender_id !== user.id && msg.deleted_by !== user.id && !isManager && !isAdmin) {
    return jsonResponse({ error: 'Forbidden' }, 403);
  }

  // Always derive R2 keys strictly from the database attachments for this message
  // (never trust client-supplied r2_keys).
  const { data: attachments, error: attErr } = await adminClient
    .from('chat_message_attachments')
    .select('id, r2_key, thumbnail_r2_key')
    .eq('message_id', messageId);

  if (attErr) {
    return jsonResponse({ error: attErr.message }, 500);
  }

  const expectedPrefix = `chat_media/${msg.channel_id}/`;
  const keySet = new Set<string>();
  for (const att of attachments ?? []) {
    for (const candidate of [att.r2_key, att.thumbnail_r2_key]) {
      if (
        typeof candidate === 'string' &&
        candidate.startsWith(expectedPrefix) &&
        !candidate.includes('..')
      ) {
        keySet.add(candidate);
      }
    }
  }

  const keys = Array.from(keySet);
  if (keys.length === 0) {
    return jsonResponse({ deleted: 0 });
  }

  if (!r2AccountId || !r2AccessKeyId || !r2SecretAccessKey) {
    return jsonResponse({ deleted: 0, skipped: true });
  }

  await deleteR2Keys(
    {
      accountId: r2AccountId,
      accessKeyId: r2AccessKeyId,
      secretAccessKey: r2SecretAccessKey,
    },
    r2BucketName,
    keys,
  );

  // Clear attachment rows so repeated invocations are idempotent
  await adminClient
    .from('chat_message_attachments')
    .delete()
    .eq('message_id', messageId);

  return jsonResponse({ deleted: keys.length });
});
