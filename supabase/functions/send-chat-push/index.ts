/**
 * Supabase Edge Function: `send-chat-push`
 *
 * Dispatches targeted, thread-grouped, cooldown-aware OneSignal push
 * notifications for new group chat messages:
 * - Immediate push for executive posts, pinned announcements, @mentions, and replies.
 * - Cooldown-batched (60s) push for general student chatter in `all`-notify rooms.
 * - Excludes muted users, users viewing the channel in the last 30s, and the sender.
 * - Groups OS notifications by `thread_id` / `android_group` (`chat_<channel_id>`).
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { getCorsHeaders, jsonResponse as baseJsonResponse } from '../_shared/cors.ts';

const DEFAULT_ONESIGNAL_APP_ID = 'a8a3a92a-86cd-41b5-8efe-2e5badaf01d0';
const BATCH_COOLDOWN_SECONDS = 60;
const ONESIGNAL_BATCH_SIZE = 2000;

function formatPreview(type: string, body: string): string {
  const clean = body.trim();
  switch (type) {
    case 'image':
      return clean ? `Photo: ${clean}` : 'Sent a photo';
    case 'video':
      return clean ? `Video: ${clean}` : 'Sent a video';
    case 'audio':
      return 'Sent a voice note';
    case 'file':
      return clean ? `Document: ${clean}` : 'Sent a document';
    case 'poll':
      return `Poll: ${clean}`;
    case 'announcement_share':
      return clean || 'Shared an SRC announcement';
    default:
      return clean.slice(0, 140);
  }
}

async function sendOneSignalBatch(
  appId: string,
  restKey: string,
  externalIds: string[],
  heading: string,
  content: string,
  channelId: string,
  messageId: number,
  collapseId: string,
): Promise<{ sentBatches: number; failedBatches: number }> {
  if (externalIds.length === 0) return { sentBatches: 0, failedBatches: 0 };

  let sentBatches = 0;
  let failedBatches = 0;

  for (let i = 0; i < externalIds.length; i += ONESIGNAL_BATCH_SIZE) {
    const chunk = externalIds.slice(i, i + ONESIGNAL_BATCH_SIZE);
    try {
      const res = await fetch('https://api.onesignal.com/notifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Key ${restKey}`,
        },
        body: JSON.stringify({
          app_id: appId,
          target_channel: 'push',
          include_aliases: { external_id: chunk },
          headings: { en: heading },
          contents: { en: content },
          thread_id: `chat_${channelId}`,
          android_group: `chat_${channelId}`,
          collapse_id: collapseId,
          data: {
            chat_channel_id: channelId,
            message_id: messageId,
          },
        }),
      });
      if (!res.ok) {
        failedBatches += 1;
        const errText = await res.text().catch(() => '');
        console.error(
          `[send-chat-push] OneSignal batch failed (${res.status}): ${errText.slice(0, 300)}`,
        );
      } else {
        sentBatches += 1;
      }
    } catch (err) {
      failedBatches += 1;
      console.error('[send-chat-push] OneSignal fetch error:', err);
    }
  }

  return { sentBatches, failedBatches };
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
  const oneSignalAppId = Deno.env.get('ONESIGNAL_APP_ID') || DEFAULT_ONESIGNAL_APP_ID;
  const oneSignalRestKey = Deno.env.get('ONESIGNAL_REST_API_KEY');

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
  }

  if (!oneSignalRestKey) {
    return jsonResponse({ sent: false, skipped: true, reason: 'ONESIGNAL_REST_API_KEY not configured' });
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
    error: authErr,
  } = await callerClient.auth.getUser();

  if (authErr || !user) {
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

  const { data: message, error: msgErr } = await adminClient
    .from('chat_messages')
    .select('id, channel_id, sender_id, message_type, body, reply_to_id, mentioned_user_ids, is_pinned, deleted_at')
    .eq('id', messageId)
    .single();

  if (msgErr || !message || message.deleted_at) {
    return jsonResponse({ sent: false, skipped: true, reason: 'Message not found or deleted' });
  }

  if (message.sender_id !== user.id) {
    return jsonResponse({ error: 'Only message sender can dispatch push' }, 403);
  }

  // Atomically claim push dispatch for this message (prevents replay/flood abuse)
  const { data: claimed, error: claimErr } = await adminClient.rpc(
    'claim_chat_push_dispatch',
    { p_message_id: messageId },
  );
  if (claimErr) {
    return jsonResponse({ error: claimErr.message }, 500);
  }
  if (!claimed) {
    return jsonResponse({
      sent: false,
      skipped: true,
      reason: 'Push already dispatched or message expired',
    });
  }

  const [{ data: channel }, { data: sender }, { data: isMgr }, { data: isInvited }] =
    await Promise.all([
      adminClient.from('chat_channels').select('*').eq('id', message.channel_id).single(),
      adminClient.from('profiles').select('id, name, role').eq('id', message.sender_id).single(),
      adminClient.rpc('is_channel_manager', {
        p_channel_id: message.channel_id,
        p_user_id: message.sender_id,
      }),
      adminClient.rpc('has_active_channel_invite', {
        p_channel_id: message.channel_id,
        p_user_id: message.sender_id,
      }),
    ]);

  if (!channel || !sender) {
    return jsonResponse({ sent: false, skipped: true, reason: 'Channel or sender missing' });
  }

  const isExecPost = Boolean(isMgr) || Boolean(isInvited) || Boolean(message.is_pinned);
  const directTargetIds = new Set<string>(
    Array.isArray(message.mentioned_user_ids) ? message.mentioned_user_ids : [],
  );

  if (message.reply_to_id) {
    const { data: replyMsg } = await adminClient
      .from('chat_messages')
      .select('sender_id')
      .eq('id', message.reply_to_id)
      .maybeSingle();
    if (replyMsg?.sender_id && replyMsg.sender_id !== message.sender_id) {
      directTargetIds.add(replyMsg.sender_id);
    }
  }
  directTargetIds.delete(message.sender_id);

  // Determine cooldown atomically for general chatter
  let allowGeneralBroadcast = isExecPost;
  let batchedCount = 0;

  if (!isExecPost) {
    const { data: throttleRows, error: throttleErr } = await adminClient.rpc(
      'check_and_update_chat_push_throttle',
      {
        p_channel_id: channel.id,
        p_cooldown_seconds: BATCH_COOLDOWN_SECONDS,
      },
    );
    if (throttleErr) {
      return jsonResponse({ error: throttleErr.message }, 500);
    }
    const row = Array.isArray(throttleRows) ? throttleRows[0] : throttleRows;
    allowGeneralBroadcast = Boolean(row?.allow_batch);
    batchedCount = Number(row?.pending_count ?? 0);
  }

  // Keyset-paginate get_chat_push_recipients to bypass PostgREST's 1,000-row cap
  const PAGE_LIMIT = 1000;
  const directRecipientIds: string[] = [];
  const generalRecipients: string[] = [];
  let afterUserId: string | null = null;
  const directIdsArr = Array.from(directTargetIds);

  while (true) {
    const { data: page, error: recErr } = await adminClient.rpc(
      'get_chat_push_recipients',
      {
        p_channel_id: channel.id,
        p_sender_id: message.sender_id,
        p_is_exec_post: isExecPost,
        p_direct_ids: directIdsArr,
        p_allow_batch: allowGeneralBroadcast,
        p_after_user_id: afterUserId,
        p_limit: PAGE_LIMIT,
      },
    );

    if (recErr) {
      return jsonResponse({ error: recErr.message }, 500);
    }

    const rows = (page ?? []) as Array<{ user_id: string; is_direct: boolean }>;
    for (const row of rows) {
      if (row.is_direct) {
        directRecipientIds.push(row.user_id);
      } else {
        generalRecipients.push(row.user_id);
      }
    }

    if (rows.length < PAGE_LIMIT) {
      break;
    }
    afterUserId = rows[rows.length - 1].user_id;
  }

  const preview = formatPreview(message.message_type, message.body || '');
  let failedBatches = 0;

  if (directRecipientIds.length > 0) {
    const res = await sendOneSignalBatch(
      oneSignalAppId,
      oneSignalRestKey,
      directRecipientIds,
      `${channel.name}`,
      `${sender.name} mentioned or replied to you: ${preview}`,
      channel.id,
      message.id,
      `chat_direct_${message.id}`,
    );
    failedBatches += res.failedBatches;
  }

  if (generalRecipients.length > 0) {
    const generalText =
      !isExecPost && batchedCount > 0
        ? `${batchedCount + 1} new messages • ${sender.name}: ${preview}`
        : `${sender.name}: ${preview}`;

    const res = await sendOneSignalBatch(
      oneSignalAppId,
      oneSignalRestKey,
      generalRecipients,
      isExecPost ? `${channel.name} • Executive` : channel.name,
      generalText,
      channel.id,
      message.id,
      isExecPost ? `chat_exec_${message.id}` : `chat_burst_${channel.id}`,
    );
    failedBatches += res.failedBatches;
  }

  return jsonResponse({
    sent: failedBatches === 0,
    partial_failure: failedBatches > 0,
    failed_batches: failedBatches,
    direct_count: directRecipientIds.length,
    general_count: generalRecipients.length,
  });
});
