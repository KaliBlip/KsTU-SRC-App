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
const ACTIVE_SCREEN_WINDOW_MS = 30_000;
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
) {
  if (externalIds.length === 0) return;

  for (let i = 0; i < externalIds.length; i += ONESIGNAL_BATCH_SIZE) {
    const chunk = externalIds.slice(i, i + ONESIGNAL_BATCH_SIZE);
    await fetch('https://api.onesignal.com/notifications', {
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
  }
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

  // Determine cooldown for general chatter
  let allowGeneralBroadcast = isExecPost;
  let batchedCount = 0;

  if (!isExecPost) {
    const { data: throttle } = await adminClient
      .from('chat_push_throttle')
      .select('*')
      .eq('channel_id', channel.id)
      .maybeSingle();

    const now = Date.now();
    const lastSentMs = throttle?.last_batch_push_at
      ? new Date(throttle.last_batch_push_at).getTime()
      : 0;

    if (!throttle || now - lastSentMs >= BATCH_COOLDOWN_SECONDS * 1000) {
      allowGeneralBroadcast = true;
      batchedCount = throttle?.pending_count ?? 0;
      await adminClient.from('chat_push_throttle').upsert({
        channel_id: channel.id,
        last_batch_push_at: new Date(now).toISOString(),
        pending_count: 0,
      });
    } else {
      await adminClient.from('chat_push_throttle').upsert({
        channel_id: channel.id,
        last_batch_push_at: throttle.last_batch_push_at,
        pending_count: (throttle.pending_count ?? 0) + 1,
      });
    }
  }

  // Load member states (mutes, notification_level, active-screen timestamps)
  const { data: states } = await adminClient
    .from('chat_member_states')
    .select('user_id, notification_level, last_active_at')
    .eq('channel_id', channel.id);

  const stateMap = new Map<
    string,
    { notification_level: string | null; last_active_at: string | null }
  >();
  for (const s of states ?? []) {
    stateMap.set(s.user_id, {
      notification_level: s.notification_level,
      last_active_at: s.last_active_at,
    });
  }

  const defaultLevel =
    channel.scope === 'general' || channel.scope === 'faculty'
      ? 'mentions_and_execs'
      : 'all';
  const nowMs = Date.now();

  const isEligible = (uid: string, isDirectMentionOrReply: boolean): boolean => {
    if (uid === message.sender_id) return false;
    const st = stateMap.get(uid);
    const level = st?.notification_level || defaultLevel;
    if (level === 'muted') return false;
    if (st?.last_active_at) {
      const activeMs = new Date(st.last_active_at).getTime();
      if (nowMs - activeMs <= ACTIVE_SCREEN_WINDOW_MS) return false;
    }
    if (isDirectMentionOrReply || isExecPost) return true;
    return level === 'all';
  };

  // Fetch scope members + invited execs
  let membersQuery = adminClient
    .from('profiles')
    .select('id')
    .eq('status', 1)
    .eq('profile_completed', true);

  if (channel.scope === 'faculty' && channel.faculty_id) {
    membersQuery = membersQuery.eq('faculty_id', channel.faculty_id);
  } else if (channel.scope === 'department' && channel.dept_id) {
    membersQuery = membersQuery.eq('dept_id', channel.dept_id);
  } else if (channel.scope === 'program' && channel.program_id) {
    membersQuery = membersQuery.eq('program_id', channel.program_id);
  }

  const [{ data: scopeMembers }, { data: activeInvites }] = await Promise.all([
    allowGeneralBroadcast ? membersQuery : Promise.resolve({ data: [] as Array<{ id: string }> }),
    allowGeneralBroadcast
      ? adminClient
          .from('chat_channel_invites')
          .select('user_id')
          .eq('channel_id', channel.id)
          .is('revoked_at', null)
      : Promise.resolve({ data: [] as Array<{ user_id: string }> }),
  ]);

  const directRecipientIds: string[] = [];
  for (const uid of directTargetIds) {
    if (isEligible(uid, true)) {
      directRecipientIds.push(uid);
    }
  }

  const generalRecipientSet = new Set<string>();
  if (allowGeneralBroadcast) {
    for (const row of scopeMembers ?? []) {
      if (!directTargetIds.has(row.id) && isEligible(row.id, false)) {
        generalRecipientSet.add(row.id);
      }
    }
    for (const inv of activeInvites ?? []) {
      if (!directTargetIds.has(inv.user_id) && isEligible(inv.user_id, false)) {
        generalRecipientSet.add(inv.user_id);
      }
    }
  }

  const preview = formatPreview(message.message_type, message.body || '');

  if (directRecipientIds.length > 0) {
    await sendOneSignalBatch(
      oneSignalAppId,
      oneSignalRestKey,
      directRecipientIds,
      `${channel.name}`,
      `${sender.name} mentioned or replied to you: ${preview}`,
      channel.id,
      message.id,
      `chat_direct_${message.id}`,
    );
  }

  const generalRecipients = Array.from(generalRecipientSet);
  if (generalRecipients.length > 0) {
    const generalText =
      !isExecPost && batchedCount > 0
        ? `${batchedCount + 1} new messages • ${sender.name}: ${preview}`
        : `${sender.name}: ${preview}`;

    await sendOneSignalBatch(
      oneSignalAppId,
      oneSignalRestKey,
      generalRecipients,
      isExecPost ? `${channel.name} • Executive` : channel.name,
      generalText,
      channel.id,
      message.id,
      isExecPost ? `chat_exec_${message.id}` : `chat_burst_${channel.id}`,
    );
  }

  return jsonResponse({
    sent: true,
    direct_count: directRecipientIds.length,
    general_count: generalRecipients.length,
  });
});
