import {
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';

import {
  blockChatUser,
  deleteChatMessage,
  fetchChannelInvites,
  fetchChannelMembers,
  fetchChannelMessages,
  fetchChannelMutes,
  fetchMyBlockedUsers,
  fetchMyChatChannels,
  inviteExecToChannel,
  markChannelRead,
  muteChannelUser,
  removeChannelInvite,
  reportChatMessage,
  sendChatMessage,
  setChannelNotificationLevel,
  toggleMessageReaction,
  togglePinMessage,
  touchChannelPresence,
  unblockChatUser,
  unmuteChannelUser,
  updateChannelSettings,
  voteChatPoll,
  type ChatInviteRole,
  type ChatNotificationLevel,
  type ChatPostingMode,
  type SendMessageInput,
} from '@/api/chat';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';

export const CHAT_KEYS = {
  channels: ['chat', 'channels'] as const,
  messages: (channelId: string) => ['chat', 'messages', channelId] as const,
  members: (channelId: string, search: string) =>
    ['chat', 'members', channelId, search] as const,
  invites: (channelId: string) => ['chat', 'invites', channelId] as const,
  mutes: (channelId: string) => ['chat', 'mutes', channelId] as const,
  blockedUsers: ['chat', 'blocked-users'] as const,
};

const PAGE_SIZE = 40;

export function broadcastChatEvent(channelId: string, event: string) {
  const topic = `realtime:chat:${channelId}`;
  const existing = supabase
    .getChannels()
    .find((ch) => ch.topic === topic && ch.state === 'joined');
  if (!existing) return;
  void existing.send({
    type: 'broadcast',
    event,
    payload: { channelId, at: Date.now() },
  });
}

/**
 * Mount ONCE at the app root (`(app)/_layout.tsx`) to keep channel summaries
 * and unread counts live without channel-name collisions across screens.
 */
export function useChatChannelsRealtime() {
  const userId = useAuthStore((s) => s.user?.id);
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!userId) return;

    let timer: ReturnType<typeof setTimeout> | null = null;
    const scheduleRefresh = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
      }, 250);
    };

    const channel = supabase
      .channel('chat_channels_live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_channels' },
        scheduleRefresh,
      )
      .subscribe();

    return () => {
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [queryClient, userId]);
}

export function useChatChannels() {
  const userId = useAuthStore((s) => s.user?.id);

  const query = useQuery({
    queryKey: CHAT_KEYS.channels,
    queryFn: fetchMyChatChannels,
    enabled: Boolean(userId),
    staleTime: 15_000,
  });

  const totalUnread = useMemo(
    () =>
      (query.data ?? []).reduce(
        (sum, ch) => sum + Number(ch.unread_count ?? 0),
        0,
      ),
    [query.data],
  );

  return {
    ...query,
    totalUnread,
  };
}

export function useChannelMessages(channelId: string, isFocused = true) {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  const [appActive, setAppActive] = useState(
    () => AppState.currentState === 'active',
  );

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      setAppActive(state === 'active');
    });
    return () => sub.remove();
  }, []);

  const query = useInfiniteQuery({
    queryKey: CHAT_KEYS.messages(channelId),
    queryFn: ({ pageParam }) =>
      fetchChannelMessages(channelId, pageParam, PAGE_SIZE),
    initialPageParam: null as number | null,
    getNextPageParam: (lastPage) => {
      if (!lastPage || lastPage.length < PAGE_SIZE) return undefined;
      return lastPage[lastPage.length - 1]?.id ?? undefined;
    },
    enabled: Boolean(channelId && userId),
  });

  const isLive = Boolean(channelId && userId && isFocused && appActive);
  const hasBeenLiveRef = useRef(false);

  useEffect(() => {
    if (!isLive) return;

    if (hasBeenLiveRef.current) {
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(channelId),
      });
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
    } else {
      hasBeenLiveRef.current = true;
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    const refresh = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        void queryClient.invalidateQueries({
          queryKey: CHAT_KEYS.messages(channelId),
        });
        void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
      }, 250);
    };

    const rt = supabase
      .channel(`chat:${channelId}`, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'message_changed' }, refresh)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_messages',
          filter: `channel_id=eq.${channelId}`,
        },
        refresh,
      )
      .subscribe();

    const heartbeat = setInterval(() => {
      void touchChannelPresence(channelId);
    }, 20_000);
    void touchChannelPresence(channelId);

    return () => {
      if (timer) clearTimeout(timer);
      clearInterval(heartbeat);
      void supabase.removeChannel(rt);
    };
  }, [channelId, isLive, queryClient]);

  return query;
}

export function useSendMessage(channelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<SendMessageInput, 'channelId'>) =>
      sendChatMessage({ ...input, channelId }),
    onSuccess: () => {
      broadcastChatEvent(channelId, 'message_changed');
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(channelId),
      });
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
    },
  });
}

export function useMarkChannelRead(channelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (lastMessageId: number) =>
      markChannelRead(channelId, lastMessageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
    },
  });
}

export function useToggleReaction(channelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, emoji }: { messageId: number; emoji: string }) =>
      toggleMessageReaction(messageId, emoji),
    onSuccess: () => {
      broadcastChatEvent(channelId, 'message_changed');
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(channelId),
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not update reaction.');
    },
  });
}

export function useVotePoll(channelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ pollId, optionIds }: { pollId: number; optionIds: string[] }) =>
      voteChatPoll(pollId, optionIds),
    onSuccess: () => {
      broadcastChatEvent(channelId, 'message_changed');
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(channelId),
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not submit vote.');
    },
  });
}

export function usePinMessage(channelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, pinned }: { messageId: number; pinned: boolean }) =>
      togglePinMessage(messageId, pinned),
    onSuccess: () => {
      broadcastChatEvent(channelId, 'message_changed');
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(channelId),
      });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not update pin.');
    },
  });
}

export function useDeleteMessage(channelId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ messageId, reason }: { messageId: number; reason?: string }) =>
      deleteChatMessage(messageId, reason),
    onSuccess: () => {
      broadcastChatEvent(channelId, 'message_changed');
      void queryClient.invalidateQueries({
        queryKey: CHAT_KEYS.messages(channelId),
      });
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not delete message.');
    },
  });
}

export function useChannelMembers(channelId: string, search = '', enabled = true) {
  return useQuery({
    queryKey: CHAT_KEYS.members(channelId, search),
    queryFn: () => fetchChannelMembers(channelId, search, 60, 0),
    enabled: Boolean(channelId) && enabled,
  });
}

export function useChannelInvites(channelId: string) {
  return useQuery({
    queryKey: CHAT_KEYS.invites(channelId),
    queryFn: () => fetchChannelInvites(channelId),
    enabled: Boolean(channelId),
  });
}

export function useChannelMutes(channelId: string, enabled = true) {
  return useQuery({
    queryKey: CHAT_KEYS.mutes(channelId),
    queryFn: () => fetchChannelMutes(channelId),
    enabled: Boolean(channelId) && enabled,
  });
}

export function useChannelSettingsMutations(channelId: string) {
  const queryClient = useQueryClient();
  const invalidateAll = () => {
    broadcastChatEvent(channelId, 'message_changed');
    void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
    void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.invites(channelId) });
    void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.mutes(channelId) });
    void queryClient.invalidateQueries({ queryKey: ['chat', 'members', channelId] });
    void queryClient.invalidateQueries({ queryKey: ['chat', 'invitable', channelId] });
  };

  return {
    updateNotifications: useMutation({
      mutationFn: (level: ChatNotificationLevel) =>
        setChannelNotificationLevel(channelId, level),
      onSuccess: () => {
        void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
      },
    }),
    updateSettings: useMutation({
      mutationFn: ({
        postingMode,
        slowModeSeconds,
        description,
      }: {
        postingMode: ChatPostingMode;
        slowModeSeconds: number;
        description?: string;
      }) =>
        updateChannelSettings(channelId, postingMode, slowModeSeconds, description),
      onSuccess: invalidateAll,
    }),
    inviteExec: useMutation({
      mutationFn: ({
        userId,
        inviteRole,
        expiresAt,
      }: {
        userId: string;
        inviteRole: ChatInviteRole;
        expiresAt?: string | null;
      }) => inviteExecToChannel(channelId, userId, inviteRole, expiresAt),
      onSuccess: invalidateAll,
    }),
    removeInvite: useMutation({
      mutationFn: (userId: string) => removeChannelInvite(channelId, userId),
      onSuccess: invalidateAll,
    }),
    muteUser: useMutation({
      mutationFn: ({
        userId,
        reason,
        durationHours,
      }: {
        userId: string;
        reason: string;
        durationHours?: number | null;
      }) => muteChannelUser(channelId, userId, reason, durationHours),
      onSuccess: invalidateAll,
    }),
    unmuteUser: useMutation({
      mutationFn: (userId: string) => unmuteChannelUser(channelId, userId),
      onSuccess: invalidateAll,
    }),
    reportMessage: useMutation({
      mutationFn: ({
        messageId,
        reason,
        details,
      }: {
        messageId: number;
        reason: string;
        details?: string;
      }) => reportChatMessage(messageId, reason, details),
    }),
  };
}

export function useBlockedUsers(enabled = true) {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: CHAT_KEYS.blockedUsers,
    queryFn: fetchMyBlockedUsers,
    enabled: Boolean(userId) && enabled,
    staleTime: 30_000,
  });
}

export function useBlockUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      blockedUserId,
      reason,
    }: {
      blockedUserId: string;
      reason?: string;
    }) => blockChatUser(blockedUserId, reason),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.blockedUsers });
      void queryClient.invalidateQueries({ queryKey: ['chat', 'messages'] });
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.channels });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not block user.');
    },
  });
}

export function useUnblockUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (blockedUserId: string) => unblockChatUser(blockedUserId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: CHAT_KEYS.blockedUsers });
      void queryClient.invalidateQueries({ queryKey: ['chat', 'messages'] });
    },
    onError: (err) => {
      toast.error(err instanceof Error ? err.message : 'Could not unblock user.');
    },
  });
}
