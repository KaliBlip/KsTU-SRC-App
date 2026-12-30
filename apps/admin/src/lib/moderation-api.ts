import { supabase } from './supabase';
import type {
  ChatChannelInvite,
  ChatChannelMember,
  ChatChannelMute,
  ChatInviteRole,
  ChatModerationReport,
  ChatPostingMode,
  InvitableExecOption,
  ModerationChannelSummary,
} from '@kstu-src/shared';

export type { InvitableExecOption };

export async function getModerationChannels(): Promise<ModerationChannelSummary[]> {
  const { data, error } = await supabase.rpc('get_moderation_channels');
  if (error || !data) {
    if (error) console.error('Failed to load moderation channels:', error.message);
    return [];
  }
  return data as ModerationChannelSummary[];
}

export async function getModerationReports(
  status: 'pending' | 'actioned' | 'dismissed' | 'all' = 'pending',
): Promise<ChatModerationReport[]> {
  const { data, error } = await supabase.rpc('get_moderation_reports', {
    p_status: status,
  });
  if (error || !data) {
    if (error) console.error('Failed to load moderation reports:', error.message);
    return [];
  }
  return data as ChatModerationReport[];
}

export async function resolveChatReport(input: {
  reportId: number;
  messageId: number;
  action: 'dismiss' | 'delete_message' | 'delete_and_mute';
  note?: string;
  muteHours?: number | null;
}): Promise<void> {
  const { data, error } = await supabase.rpc('resolve_chat_report', {
    p_report_id: input.reportId,
    p_action: input.action,
    p_note: input.note ?? null,
    p_mute_hours: input.muteHours ?? null,
  });
  if (error) {
    throw new Error(error.message || 'Failed to resolve report.');
  }

  const r2Keys = Array.isArray(data) ? (data as string[]) : [];
  if (r2Keys.length > 0) {
    supabase.functions
      .invoke('delete-chat-media', {
        body: { message_id: input.messageId },
      })
      .then(({ error: fnErr }) => {
        if (fnErr) {
          console.error('[moderation] Failed to delete chat media from R2:', fnErr.message);
        }
      })
      .catch((err) => {
        console.error('[moderation] Failed to invoke delete-chat-media:', err);
      });
  }
}

export async function updateChannelSettings(input: {
  channelId: string;
  postingMode: ChatPostingMode;
  slowModeSeconds: number;
  description?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('update_channel_settings', {
    p_channel_id: input.channelId,
    p_posting_mode: input.postingMode,
    p_slow_mode_seconds: input.slowModeSeconds,
    p_description: input.description ?? null,
  });
  if (error) {
    throw new Error(error.message || 'Failed to update channel settings.');
  }
}

export async function getChannelInvites(channelId: string): Promise<ChatChannelInvite[]> {
  const { data, error } = await supabase.rpc('get_channel_invites', {
    p_channel_id: channelId,
  });
  if (error) {
    console.error('[moderation] Failed to load channel invites:', error.message);
    throw new Error(error.message || 'Could not load channel invites.');
  }
  return (data ?? []) as ChatChannelInvite[];
}

export async function searchInvitableExecutives(
  channelId: string,
  search?: string,
): Promise<InvitableExecOption[]> {
  const { data, error } = await supabase.rpc('search_invitable_executives', {
    p_channel_id: channelId,
    p_search: search ?? null,
  });
  if (error) {
    console.error('[moderation] Failed to search invitable executives:', error.message);
    throw new Error(error.message || 'Could not search executives.');
  }
  return (data ?? []) as InvitableExecOption[];
}

export async function inviteExecToChannel(input: {
  channelId: string;
  userId: string;
  inviteRole: ChatInviteRole;
}): Promise<void> {
  const { error } = await supabase.rpc('invite_exec_to_channel', {
    p_channel_id: input.channelId,
    p_user_id: input.userId,
    p_invite_role: input.inviteRole,
    p_expires_at: null,
  });
  if (error) {
    throw new Error(error.message || 'Failed to invite executive.');
  }
}

export async function removeChannelInvite(channelId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_channel_invite', {
    p_channel_id: channelId,
    p_user_id: userId,
  });
  if (error) {
    throw new Error(error.message || 'Failed to remove executive.');
  }
}

export async function getChannelMutes(channelId: string): Promise<ChatChannelMute[]> {
  const { data, error } = await supabase.rpc('get_channel_mutes', {
    p_channel_id: channelId,
  });
  if (error) {
    console.error('[moderation] Failed to load channel mutes:', error.message);
    throw new Error(error.message || 'Could not load muted members.');
  }
  return (data ?? []) as ChatChannelMute[];
}

export async function getChannelMembers(
  channelId: string,
  search?: string,
): Promise<ChatChannelMember[]> {
  const { data, error } = await supabase.rpc('get_channel_members', {
    p_channel_id: channelId,
    p_search: search ?? null,
    p_limit: 50,
    p_offset: 0,
  });
  if (error) {
    console.error('[moderation] Failed to load channel members:', error.message);
    throw new Error(error.message || 'Could not load channel members.');
  }
  return (data ?? []) as ChatChannelMember[];
}

export async function muteChannelUser(input: {
  channelId: string;
  userId: string;
  reason: string;
  durationHours?: number | null;
}): Promise<void> {
  const { error } = await supabase.rpc('mute_channel_user', {
    p_channel_id: input.channelId,
    p_user_id: input.userId,
    p_reason: input.reason,
    p_duration_hours: input.durationHours ?? null,
  });
  if (error) {
    throw new Error(error.message || 'Failed to mute user.');
  }
}

export async function unmuteChannelUser(channelId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('unmute_channel_user', {
    p_channel_id: channelId,
    p_user_id: userId,
  });
  if (error) {
    throw new Error(error.message || 'Failed to unmute user.');
  }
}
