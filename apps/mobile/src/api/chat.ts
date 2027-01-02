import type {
  ChatAttachment,
  ChatChannel,
  ChatChannelInvite,
  ChatChannelMember,
  ChatChannelMute,
  ChatInviteRole,
  ChatMessage,
  ChatMessageType,
  ChatNotificationLevel,
  ChatPostingMode,
  ChatScope,
  ExecRoleRequest,
} from '@kstu-src/shared';

import { File } from 'expo-file-system';

import { supabase } from '@/lib/supabase';

export type {
  ChatAttachment,
  ChatChannel,
  ChatChannelInvite,
  ChatChannelMember,
  ChatChannelMute,
  ChatInviteRole,
  ChatMessage,
  ChatMessageType,
  ChatNotificationLevel,
  ChatPostingMode,
  ChatScope,
  ExecRoleRequest,
};

export interface SendMessageInput {
  channelId: string;
  messageType: ChatMessageType;
  body?: string;
  replyToId?: number | null;
  mentionedUserIds?: string[];
  sharedAnnouncementId?: number | null;
  attachments?: ChatAttachment[];
  poll?: {
    question: string;
    options: { id: string; label: string }[];
    allow_multiple: boolean;
    is_anonymous: boolean;
    closes_at?: string | null;
  } | null;
}

export interface UploadChatFileInput {
  uri: string;
  name: string;
  mimeType: string;
  size?: number;
  durationMs?: number | null;
  width?: number | null;
  height?: number | null;
  thumbnailUri?: string | null;
}

export async function fetchMyChatChannels(): Promise<ChatChannel[]> {
  const { data, error } = await supabase.rpc('get_my_chat_channels');
  if (error) {
    throw new Error(error.message || 'Could not load group chats.');
  }
  return (data ?? []) as ChatChannel[];
}

export async function fetchChannelMessages(
  channelId: string,
  beforeId?: number | null,
  limit = 40,
): Promise<ChatMessage[]> {
  const { data, error } = await supabase.rpc('get_channel_messages', {
    p_channel_id: channelId,
    p_before_id: beforeId ?? null,
    p_limit: limit,
  });
  if (error) {
    throw new Error(error.message || 'Could not load messages.');
  }
  return (data ?? []) as ChatMessage[];
}

const MAX_CHAT_MEDIA_BYTES = {
  video: 30 * 1024 * 1024,
  file: 15 * 1024 * 1024,
  default: 10 * 1024 * 1024,
};

async function putFileToR2(
  channelId: string,
  opts: {
    uri: string;
    name: string;
    contentType: string;
    maxBytes: number;
  },
): Promise<{ objectKey: string; byteLength: number }> {
  const extFromName = opts.name.includes('.')
    ? opts.name.split('.').pop()?.toLowerCase()
    : undefined;

  const { data: presignData, error: presignError } =
    await supabase.functions.invoke<{
      uploadUrl?: string;
      objectKey?: string;
      error?: string;
    }>('r2-presign-upload', {
      body: {
        folder: 'chat_media',
        channelId,
        fileName: opts.name,
        contentType: opts.contentType,
        extension: extFromName,
      },
    });

  if (
    presignError ||
    presignData?.error ||
    !presignData?.uploadUrl ||
    !presignData?.objectKey
  ) {
    let detailedMessage = presignData?.error;
    if (!detailedMessage && presignError) {
      const ctx = (
        presignError as {
          context?: { json?: () => Promise<{ error?: string }> };
        }
      ).context;
      if (ctx && typeof ctx.json === 'function') {
        try {
          const parsed = await ctx.json();
          if (parsed?.error) detailedMessage = parsed.error;
        } catch {
          // ignore non-JSON error body
        }
      }
    }
    throw new Error(
      detailedMessage ||
        presignError?.message ||
        'Could not authorize media upload.',
    );
  }

  const localRes = await fetch(opts.uri);
  const buffer = await localRes.arrayBuffer();

  if (buffer.byteLength > opts.maxBytes) {
    const maxMb = Math.round(opts.maxBytes / (1024 * 1024));
    throw new Error(`Attachment exceeds the ${maxMb} MB limit.`);
  }

  const putRes = await fetch(presignData.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': opts.contentType },
    body: buffer,
  });

  if (!putRes.ok) {
    throw new Error('Failed to upload attachment to storage.');
  }

  return { objectKey: presignData.objectKey, byteLength: buffer.byteLength };
}

export async function uploadChatMedia(
  channelId: string,
  file: UploadChatFileInput,
): Promise<ChatAttachment> {
  const contentType = (file.mimeType || 'application/octet-stream')
    .split(';')[0]
    .trim()
    .toLowerCase();
  const maxBytes = contentType.startsWith('video/')
    ? MAX_CHAT_MEDIA_BYTES.video
    : contentType.startsWith('image/') || contentType.startsWith('audio/')
      ? MAX_CHAT_MEDIA_BYTES.default
      : MAX_CHAT_MEDIA_BYTES.file;

  let knownSize = file.size;
  if (knownSize == null) {
    try {
      const f = new File(file.uri);
      if (f.exists && typeof f.size === 'number' && f.size > 0) {
        knownSize = f.size;
      }
    } catch {
      // Fallback to post-read size check for non-file URIs
    }
  }

  if (knownSize && knownSize > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    throw new Error(`Attachment exceeds the ${maxMb} MB limit.`);
  }

  const mainUploaded = await putFileToR2(channelId, {
    uri: file.uri,
    name: file.name,
    contentType,
    maxBytes,
  });

  const thumbnailR2Key = file.thumbnailUri
    ? await putFileToR2(channelId, {
        uri: file.thumbnailUri,
        name: `thumb_${Date.now()}.jpg`,
        contentType: 'image/jpeg',
        maxBytes: 2 * 1024 * 1024,
      })
        .then((res) => res.objectKey)
        .catch(() => null)
    : null;

  return {
    r2_key: mainUploaded.objectKey,
    mime_type: contentType,
    file_name: file.name,
    file_size: Math.round(file.size ?? mainUploaded.byteLength),
    duration_ms:
      file.durationMs != null && Number.isFinite(file.durationMs)
        ? Math.round(file.durationMs)
        : null,
    width:
      file.width != null && Number.isFinite(file.width)
        ? Math.round(file.width)
        : null,
    height:
      file.height != null && Number.isFinite(file.height)
        ? Math.round(file.height)
        : null,
    thumbnail_r2_key: thumbnailR2Key,
  };
}

export async function sendChatMessage(
  input: SendMessageInput,
): Promise<{ message_id: number; created_at: string }> {
  const { data, error } = await supabase.rpc('send_chat_message', {
    p_channel_id: input.channelId,
    p_message_type: input.messageType,
    p_body: input.body ?? '',
    p_reply_to_id: input.replyToId ?? null,
    p_mentioned_user_ids: input.mentionedUserIds ?? [],
    p_shared_announcement_id: input.sharedAnnouncementId ?? null,
    p_attachments: input.attachments ?? [],
    p_poll: input.poll ?? null,
  });

  if (error || !data?.[0]) {
    throw new Error(error?.message || 'Could not send message.');
  }

  const created = data[0] as { message_id: number; created_at: string };

  // Fire-and-forget smart OneSignal notification dispatch
  void supabase.functions.invoke('send-chat-push', {
    body: { message_id: created.message_id },
  });

  return created;
}

export async function markChannelRead(
  channelId: string,
  lastMessageId: number,
): Promise<void> {
  const { error } = await supabase.rpc('mark_channel_read', {
    p_channel_id: channelId,
    p_last_message_id: lastMessageId,
  });
  if (error) {
    throw new Error(error.message || 'Could not mark channel read.');
  }
}

export async function touchChannelPresence(channelId: string): Promise<void> {
  await supabase.rpc('touch_channel_presence', { p_channel_id: channelId });
}

export async function setChannelNotificationLevel(
  channelId: string,
  level: ChatNotificationLevel,
): Promise<void> {
  const { error } = await supabase.rpc('set_channel_notification_level', {
    p_channel_id: channelId,
    p_level: level,
  });
  if (error) throw new Error(error.message || 'Could not update notifications.');
}

export async function toggleMessageReaction(
  messageId: number,
  emoji: string,
): Promise<boolean> {
  const { data, error } = await supabase.rpc('toggle_message_reaction', {
    p_message_id: messageId,
    p_emoji: emoji,
  });
  if (error) throw new Error(error.message || 'Could not react to message.');
  return Boolean(data);
}

export async function voteChatPoll(
  pollId: number,
  optionIds: string[],
): Promise<void> {
  const { error } = await supabase.rpc('vote_chat_poll', {
    p_poll_id: pollId,
    p_option_ids: optionIds,
  });
  if (error) throw new Error(error.message || 'Could not submit poll vote.');
}

export async function togglePinMessage(
  messageId: number,
  pinned: boolean,
): Promise<void> {
  const { error } = await supabase.rpc('toggle_pin_message', {
    p_message_id: messageId,
    p_pinned: pinned,
  });
  if (error) throw new Error(error.message || 'Could not update pinned message.');
}

export async function deleteChatMessage(
  messageId: number,
  reason?: string,
): Promise<void> {
  const { data, error } = await supabase.rpc('delete_chat_message', {
    p_message_id: messageId,
    p_reason: reason ?? null,
  });
  if (error) throw new Error(error.message || 'Could not delete message.');

  const r2Keys = Array.isArray(data) ? (data as string[]) : [];
  if (r2Keys.length > 0) {
    void supabase.functions.invoke('delete-chat-media', {
      body: { message_id: messageId, r2_keys: r2Keys },
    });
  }
}

export async function updateChannelSettings(
  channelId: string,
  postingMode: ChatPostingMode,
  slowModeSeconds: number,
  description?: string,
): Promise<void> {
  const { error } = await supabase.rpc('update_channel_settings', {
    p_channel_id: channelId,
    p_posting_mode: postingMode,
    p_slow_mode_seconds: slowModeSeconds,
    p_description: description ?? null,
  });
  if (error) throw new Error(error.message || 'Could not update channel settings.');
}

export async function inviteExecToChannel(
  channelId: string,
  userId: string,
  inviteRole: ChatInviteRole = 'speaker',
  expiresAt?: string | null,
): Promise<void> {
  const { error } = await supabase.rpc('invite_exec_to_channel', {
    p_channel_id: channelId,
    p_user_id: userId,
    p_invite_role: inviteRole,
    p_expires_at: expiresAt ?? null,
  });
  if (error) throw new Error(error.message || 'Could not invite executive.');
}

export async function removeChannelInvite(
  channelId: string,
  userId: string,
): Promise<void> {
  const { error } = await supabase.rpc('remove_channel_invite', {
    p_channel_id: channelId,
    p_user_id: userId,
  });
  if (error) throw new Error(error.message || 'Could not remove executive.');
}

export async function muteChannelUser(
  channelId: string,
  userId: string,
  reason: string,
  durationHours?: number | null,
): Promise<void> {
  const { error } = await supabase.rpc('mute_channel_user', {
    p_channel_id: channelId,
    p_user_id: userId,
    p_reason: reason,
    p_duration_hours: durationHours ?? null,
  });
  if (error) throw new Error(error.message || 'Could not mute member.');
}

export async function unmuteChannelUser(
  channelId: string,
  userId: string,
): Promise<void> {
  const { error } = await supabase.rpc('unmute_channel_user', {
    p_channel_id: channelId,
    p_user_id: userId,
  });
  if (error) throw new Error(error.message || 'Could not unmute member.');
}

export async function reportChatMessage(
  messageId: number,
  reason: string,
  details?: string,
): Promise<void> {
  const { error } = await supabase.rpc('report_chat_message', {
    p_message_id: messageId,
    p_reason: reason,
    p_details: details ?? null,
  });
  if (error) throw new Error(error.message || 'Could not submit report.');
}

export async function fetchChannelMembers(
  channelId: string,
  search?: string,
  limit = 50,
  offset = 0,
): Promise<ChatChannelMember[]> {
  const { data, error } = await supabase.rpc('get_channel_members', {
    p_channel_id: channelId,
    p_search: search ?? null,
    p_limit: limit,
    p_offset: offset,
  });
  if (error) throw new Error(error.message || 'Could not load members.');
  return (data ?? []) as ChatChannelMember[];
}

export async function fetchChannelInvites(
  channelId: string,
): Promise<ChatChannelInvite[]> {
  const { data, error } = await supabase.rpc('get_channel_invites', {
    p_channel_id: channelId,
  });
  if (error) throw new Error(error.message || 'Could not load invited executives.');
  return (data ?? []) as ChatChannelInvite[];
}

export async function fetchChannelMutes(
  channelId: string,
): Promise<ChatChannelMute[]> {
  const { data, error } = await supabase.rpc('get_channel_mutes', {
    p_channel_id: channelId,
  });
  if (error) throw new Error(error.message || 'Could not load muted members.');
  return (data ?? []) as ChatChannelMute[];
}

export interface InvitableExecCandidate {
  user_id: string;
  name: string;
  user_img: string | null;
  role: string;
  portfolio: string | null;
  faculty_id: number | null;
  dept_id: number | null;
  already_invited: boolean;
  invite_role: ChatInviteRole | null;
}

export async function searchInvitableExecutives(
  channelId: string,
  search?: string,
): Promise<InvitableExecCandidate[]> {
  const { data, error } = await supabase.rpc('search_invitable_executives', {
    p_channel_id: channelId,
    p_search: search ?? null,
  });
  if (error) throw new Error(error.message || 'Could not search executives.');
  return (data ?? []) as InvitableExecCandidate[];
}

export async function submitProgramExecNomination(input: {
  targetUserId: string;
  programId: number;
  execLevel?: string | null;
  portfolio?: string;
  academicYear?: string;
  notes?: string;
}): Promise<number> {
  const { data, error } = await supabase.rpc('submit_program_exec_nomination', {
    p_target_user_id: input.targetUserId,
    p_program_id: input.programId,
    p_portfolio: input.portfolio ?? 'Program Executive',
    p_academic_year: input.academicYear ?? undefined,
    p_notes: input.notes ?? null,
    p_exec_level: input.execLevel ?? null,
  });
  if (error) throw new Error(error.message || 'Could not submit nomination.');
  return Number(data);
}

export async function fetchMyExecRoleRequests(): Promise<ExecRoleRequest[]> {
  const { data, error } = await supabase.rpc('get_exec_role_requests', {
    p_status: 'all',
  });
  if (error) throw new Error(error.message || 'Could not load nominations.');
  return (data ?? []) as ExecRoleRequest[];
}

export interface BlockedChatUser {
  blocked_user_id: string;
  name: string;
  user_img: string | null;
  role: string;
  reason: string;
  created_at: string;
}

export async function blockChatUser(
  blockedUserId: string,
  reason?: string,
): Promise<void> {
  const { error } = await supabase.rpc('block_chat_user', {
    p_blocked_user_id: blockedUserId,
    p_reason: reason?.trim() || null,
  });
  if (error) throw new Error(error.message || 'Could not block user.');
}

export async function unblockChatUser(blockedUserId: string): Promise<void> {
  const { error } = await supabase.rpc('unblock_chat_user', {
    p_blocked_user_id: blockedUserId,
  });
  if (error) throw new Error(error.message || 'Could not unblock user.');
}

export async function fetchMyBlockedUsers(): Promise<BlockedChatUser[]> {
  const { data, error } = await supabase.rpc('get_my_blocked_users');
  if (error) throw new Error(error.message || 'Could not load blocked users.');
  return (data ?? []) as BlockedChatUser[];
}
