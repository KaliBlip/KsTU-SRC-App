import * as Clipboard from 'expo-clipboard';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowUp,
  Ban,
  ChevronLeft,
  ChevronRight,
  Copy,
  Flag,
  Lock,
  Pin,
  Plus,
  Reply,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  VolumeX,
  X,
} from '@/components/ui/icons';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  uploadChatMedia,
  type ChatChannelMember,
  type ChatMessage,
} from '@/api/chat';
import { AttachmentSheet } from '@/components/chat/AttachmentSheet';
import { ChatMessageBubble } from '@/components/chat/ChatMessageBubble';
import { PollCreatorModal } from '@/components/chat/PollCreatorModal';
import { VoiceNoteRecorder } from '@/components/chat/VoiceNoteRecorder';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { ImageGalleryModal } from '@/components/ui/ImageGalleryModal';
import { LiquidGlassGroup, LiquidGlassSurface } from '@/components/ui/LiquidGlassSurface';
import { PressableScale } from '@/components/ui/PressableScale';
import { TopScrollEdgeBlur } from '@/components/ui/TopScrollEdgeBlur';
import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import { useNoticeBoard, useTrendingNews } from '@/hooks/use-announcements';
import {
  useBlockUserMutation,
  useChannelMembers,
  useChannelMessages,
  useChannelSettingsMutations,
  useChatChannels,
  useDeleteMessage,
  useMarkChannelRead,
  usePinMessage,
  useSendMessage,
  useToggleReaction,
  useVotePoll,
} from '@/hooks/use-chat';
import { stopActiveChatAudio } from '@/lib/chat-audio-coordinator';
import { generateChatThumbnail } from '@/lib/chat-media-thumbnails';
import { chatMediaUrl } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { safeBack } from '@/lib/navigation';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useSettingsStore } from '@/stores/settings-store';
import { useTheme } from '@/theme/useTheme';

const QUICK_REACTIONS = ['👍', '❤️', '😂', '👏', '🔥', '🙏'];
const REPORT_REASONS = [
  'Spam or unsolicited promotion',
  'Harassment or hate speech',
  'Misinformation',
  'Inappropriate media',
];

function isSameCalendarDay(aIso: string, bIso: string): boolean {
  const a = new Date(aIso);
  const b = new Date(bIso);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatDateDivider(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((todayStart - targetStart) / 86_400_000);
  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function ShareableAnnouncementsList({
  onSelect,
}: {
  onSelect: (id: number, title: string) => void;
}) {
  const theme = useTheme();
  const noticesQuery = useNoticeBoard();
  const trendingQuery = useTrendingNews();

  const items = useMemo(() => {
    const notices = noticesQuery.data?.pages[0]?.data ?? [];
    const trending = trendingQuery.data?.pages[0]?.data ?? [];
    const seen = new Set<number>();
    const combined = [...notices.slice(0, 6), ...trending.slice(0, 6)];
    return combined.filter((item) => {
      if (seen.has(item.id)) return false;
      seen.add(item.id);
      return true;
    });
  }, [noticesQuery.data, trendingQuery.data]);

  if (noticesQuery.isLoading && trendingQuery.isLoading) {
    return (
      <View style={{ paddingVertical: 24, alignItems: 'center' }}>
        <ActivityIndicator size="small" color={theme.primary} />
      </View>
    );
  }

  return (
    <ScrollView style={{ maxHeight: 340 }}>
      {items.map((item) => (
        <Pressable
          key={item.id}
          onPress={() => onSelect(item.id, item.title)}
          style={[styles.annRow, { borderBottomColor: theme.divider }]}>
          <Text
            numberOfLines={2}
            style={[
              styles.annTitle,
              { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
            ]}>
            {item.title}
          </Text>
        </Pressable>
      ))}
    </ScrollView>
  );
}

export default function ChatRoomScreen() {
  const { channelId } = useLocalSearchParams<{ channelId: string }>();
  const cid = String(channelId ?? '');
  return <ChatRoomScreenContent key={cid} cid={cid} />;
}

function ChatRoomScreenContent({ cid }: { cid: string }) {
  const [isFocused, setIsFocused] = useState(true);
  useFocusEffect(
    useCallback(() => {
      setIsFocused(true);
      return () => {
        setIsFocused(false);
        stopActiveChatAudio();
      };
    }, []),
  );
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const userId = String(useAuthStore((s) => s.user?.id ?? ''));

  const channelsQuery = useChatChannels();
  const channel = useMemo(
    () => (channelsQuery.data ?? []).find((c) => c.id === cid) ?? null,
    [channelsQuery.data, cid],
  );

  const messagesQuery = useChannelMessages(cid, isFocused);
  const sendMutation = useSendMessage(cid);
  const markReadMutation = useMarkChannelRead(cid);
  const reactionMutation = useToggleReaction(cid);
  const voteMutation = useVotePoll(cid);
  const pinMutation = usePinMessage(cid);
  const deleteMutation = useDeleteMessage(cid);
  const settingsMutations = useChannelSettingsMutations(cid);
  const blockUserMutation = useBlockUserMutation();
  const chatGuidelinesAccepted = useSettingsStore((s) => s.chatGuidelinesAccepted);
  const setSetting = useSettingsStore((s) => s.setSetting);

  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [mentionedEntries, setMentionedEntries] = useState<
    { id: string; name: string }[]
  >([]);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);

  const [attachSheetOpen, setAttachSheetOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [announcementModalOpen, setAnnouncementModalOpen] = useState(false);
  const [galleryImageUri, setGalleryImageUri] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<ChatMessage | null>(null);
  const [reportTarget, setReportTarget] = useState<ChatMessage | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const showEvent = Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow';
    const hideEvent = Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide';
    const showSub = Keyboard.addListener(showEvent, () => setKeyboardVisible(true));
    const hideSub = Keyboard.addListener(hideEvent, () => setKeyboardVisible(false));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const mentionMatch = draft.match(/@([A-Za-z0-9_ ]{1,24})$/);
  const mentionQuery = mentionMatch ? mentionMatch[1].trim() : '';
  const membersQuery = useChannelMembers(cid, mentionQuery, Boolean(mentionMatch));

  const messages = useMemo(
    () => messagesQuery.data?.pages.flatMap((page) => page) ?? [],
    [messagesQuery.data],
  );

  const pinnedMessages = useMemo(
    () => messages.filter((m) => m.is_pinned && !m.deleted_at),
    [messages],
  );

  const latestMessageId = messages[0]?.id ?? null;
  const lastMarkedIdRef = useRef<number>(0);
  const pickingDocRef = useRef<boolean>(false);
  const pickingMediaRef = useRef<boolean>(false);
  const sendingTextRef = useRef<boolean>(false);
  const scrollRetryCountRef = useRef<number>(0);
  const scrollRetryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const listRef = useRef<FlatList<ChatMessage>>(null);
  const composerInputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [highlightedMessageId, setHighlightedMessageId] = useState<number | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
      if (scrollRetryTimerRef.current) clearTimeout(scrollRetryTimerRef.current);
    };
  }, []);

  const flashMessageHighlight = useCallback((messageId: number) => {
    if (highlightTimerRef.current) clearTimeout(highlightTimerRef.current);
    setHighlightedMessageId(messageId);
    highlightTimerRef.current = setTimeout(() => {
      setHighlightedMessageId((curr) => (curr === messageId ? null : curr));
    }, 1250);
  }, []);

  const handleJumpToMessage = useCallback(
    (targetId: number) => {
      if (scrollRetryTimerRef.current) {
        clearTimeout(scrollRetryTimerRef.current);
        scrollRetryTimerRef.current = null;
      }
      scrollRetryCountRef.current = 0;
      const idx = messages.findIndex((m) => m.id === targetId);
      if (idx !== -1) {
        listRef.current?.scrollToIndex({
          index: idx,
          animated: true,
          viewPosition: 0.5,
        });
        flashMessageHighlight(targetId);
        return;
      }
      if (messagesQuery.hasNextPage && !messagesQuery.isFetchingNextPage) {
        void messagesQuery.fetchNextPage().then((result) => {
          const allLoaded = result.data?.pages.flatMap((page) => page) ?? [];
          const nextIdx = allLoaded.findIndex((m) => m.id === targetId);
          if (nextIdx !== -1) {
            requestAnimationFrame(() => {
              listRef.current?.scrollToIndex({
                index: nextIdx,
                animated: true,
                viewPosition: 0.5,
              });
              flashMessageHighlight(targetId);
            });
          } else {
            toast.info('Original message is further up in history.');
          }
        });
      } else {
        toast.info('Original message is no longer available.');
      }
    },
    [flashMessageHighlight, messages, messagesQuery],
  );

  const handleStartReply = useCallback((msg: ChatMessage) => {
    setReplyTo(msg);
    requestAnimationFrame(() => {
      composerInputRef.current?.focus();
    });
  }, []);

  useEffect(() => {
    lastMarkedIdRef.current = 0;
  }, [cid]);

  useEffect(() => {
    if (!cid || !isFocused || !chatGuidelinesAccepted || !latestMessageId) return;
    if (latestMessageId <= lastMarkedIdRef.current) return;
    const prevMarked = lastMarkedIdRef.current;
    lastMarkedIdRef.current = latestMessageId;
    markReadMutation.mutate(latestMessageId, {
      onError: () => {
        if (lastMarkedIdRef.current === latestMessageId) {
          lastMarkedIdRef.current = prevMarked;
        }
      },
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cid, isFocused, chatGuidelinesAccepted, latestMessageId]);

  const isPrivileged = Boolean(channel?.is_manager || channel?.my_invite_role);
  const postingBlockedReason = useMemo(() => {
    if (!channel) return null;
    if (channel.is_muted) return 'You are muted in this channel.';
    if (channel.is_archived || channel.posting_mode === 'locked') {
      return 'This channel is locked (read-only).';
    }
    if (channel.posting_mode === 'executives_only' && !isPrivileged) {
      return 'Only executives can send messages right now.';
    }
    return null;
  }, [channel, isPrivileged]);

  const handleInsertMention = (member: ChatChannelMember) => {
    const replaced = draft.replace(/@([A-Za-z0-9_ ]{1,24})$/, `@${member.name} `);
    setDraft(replaced);
    setMentionedEntries((prev) =>
      prev.some((m) => m.id === member.user_id)
        ? prev
        : [...prev, { id: member.user_id, name: member.name }],
    );
  };

  const scrollToLatest = useCallback(() => {
    requestAnimationFrame(() => {
      listRef.current?.scrollToOffset({ offset: 0, animated: true });
    });
  }, []);

  const handleSendText = async () => {
    const clean = draft.trim();
    if (!clean || sendMutation.isPending || sendingTextRef.current) return;
    sendingTextRef.current = true;
    const activeMentionIds = mentionedEntries
      .filter((m) => clean.includes(`@${m.name}`))
      .map((m) => m.id);
    try {
      await sendMutation.mutateAsync({
        messageType: 'text',
        body: clean,
        replyToId: replyTo?.id ?? null,
        mentionedUserIds: activeMentionIds,
      });
      setDraft('');
      setReplyTo(null);
      setMentionedEntries([]);
      scrollToLatest();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to send message.');
    } finally {
      sendingTextRef.current = false;
    }
  };

  const handleUploadAndSend = async (
    type: 'image' | 'video' | 'audio' | 'file',
    file: {
      uri: string;
      name: string;
      mimeType: string;
      size?: number;
      durationMs?: number;
      width?: number;
      height?: number;
    },
  ) => {
    if (!cid) return;
    setUploadingMedia(true);
    try {
      const thumb =
        type === 'image' || type === 'video'
          ? await generateChatThumbnail(type, file.uri)
          : null;
      const attachment = await uploadChatMedia(cid, {
        ...file,
        width: file.width ?? thumb?.width,
        height: file.height ?? thumb?.height,
        thumbnailUri: thumb?.uri ?? null,
      });
      await sendMutation.mutateAsync({
        messageType: type,
        body: '',
        replyToId: replyTo?.id ?? null,
        attachments: [attachment],
      });
      setReplyTo(null);
      scrollToLatest();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handlePickCamera = async () => {
    if (pickingMediaRef.current) return;
    pickingMediaRef.current = true;
    try {
      if (Platform.OS === 'ios') {
        await new Promise((resolve) => setTimeout(resolve, 180));
      }
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        toast.error('Camera permission is required.');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      const asset = res.assets?.[0];
      if (res.canceled || !asset) return;
      await handleUploadAndSend('image', {
        uri: asset.uri,
        name: asset.fileName || `photo_${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        size: asset.fileSize,
        width: asset.width,
        height: asset.height,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open camera.');
    } finally {
      pickingMediaRef.current = false;
    }
  };

  const handlePickImage = async () => {
    if (pickingMediaRef.current) return;
    pickingMediaRef.current = true;
    try {
      if (Platform.OS === 'ios') {
        await new Promise((resolve) => setTimeout(resolve, 180));
      }
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        toast.error('Photo library permission is required.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
      });
      const asset = res.assets?.[0];
      if (res.canceled || !asset) return;
      await handleUploadAndSend('image', {
        uri: asset.uri,
        name: asset.fileName || `image_${Date.now()}.jpg`,
        mimeType: asset.mimeType || 'image/jpeg',
        size: asset.fileSize,
        width: asset.width,
        height: asset.height,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open photo library.');
    } finally {
      pickingMediaRef.current = false;
    }
  };

  const handlePickVideo = async () => {
    if (pickingMediaRef.current) return;
    pickingMediaRef.current = true;
    try {
      if (Platform.OS === 'ios') {
        await new Promise((resolve) => setTimeout(resolve, 180));
      }
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        toast.error('Photo library permission is required.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        videoMaxDuration: 60,
        quality: 0.7,
      });
      const asset = res.assets?.[0];
      if (res.canceled || !asset) return;
      await handleUploadAndSend('video', {
        uri: asset.uri,
        name: asset.fileName || `clip_${Date.now()}.mp4`,
        mimeType: asset.mimeType || 'video/mp4',
        size: asset.fileSize,
        durationMs: asset.duration ?? undefined,
        width: asset.width,
        height: asset.height,
      });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not open video library.');
    } finally {
      pickingMediaRef.current = false;
    }
  };

  const handlePickDocument = async () => {
    if (pickingDocRef.current) return;
    pickingDocRef.current = true;
    try {
      // Allow AttachmentSheet modal dismissal to finish on iOS before presenting UIDocumentPicker
      if (Platform.OS === 'ios') {
        await new Promise((resolve) => setTimeout(resolve, 180));
      }
      const res = await DocumentPicker.getDocumentAsync({
        type: [
          'application/pdf',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/vnd.ms-excel',
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'application/vnd.ms-powerpoint',
          'application/vnd.openxmlformats-officedocument.presentationml.presentation',
          'text/plain',
          'application/zip',
        ],
        copyToCacheDirectory: true,
      });
      const asset = res.assets?.[0];
      if (res.canceled || !asset) return;
      await handleUploadAndSend('file', {
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType || 'application/pdf',
        size: asset.size,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (!msg.toLowerCase().includes('different document picking in progress')) {
        toast.error(msg || 'Could not open document picker.');
      }
    } finally {
      pickingDocRef.current = false;
    }
  };

  const handleSubmitPoll = async (poll: {
    question: string;
    options: { id: string; label: string }[];
    allow_multiple: boolean;
    is_anonymous: boolean;
  }) => {
    try {
      await sendMutation.mutateAsync({
        messageType: 'poll',
        body: poll.question,
        poll,
      });
      scrollToLatest();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not post poll.');
      throw err;
    }
  };

  const handleShareAnnouncement = async (announcementId: number, title: string) => {
    setAnnouncementModalOpen(false);
    try {
      await sendMutation.mutateAsync({
        messageType: 'announcement_share',
        body: title,
        sharedAnnouncementId: announcementId,
      });
      scrollToLatest();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not share notice.');
    }
  };

  const { galleryImages, galleryInitialIndex } = useMemo(() => {
    if (!galleryImageUri) {
      return { galleryImages: [] as { uri: string }[], galleryInitialIndex: 0 };
    }
    const allImageUrls = messages
      .flatMap((m) => m.attachments)
      .filter((a) => a.mime_type.startsWith('image/'))
      .map((a) => chatMediaUrl(a.r2_key))
      .filter((u): u is string => Boolean(u));
    const unique = Array.from(new Set(allImageUrls));
    const idx = unique.indexOf(galleryImageUri);
    if (idx === -1) {
      return {
        galleryImages: [{ uri: galleryImageUri }, ...unique.map((uri) => ({ uri }))],
        galleryInitialIndex: 0,
      };
    }
    return {
      galleryImages: unique.map((uri) => ({ uri })),
      galleryInitialIndex: idx,
    };
  }, [galleryImageUri, messages]);

  const confirmMuteSender = (msg: ChatMessage) => {
    const runMute = (reason: string, durationHours: number | null) => {
      void settingsMutations.muteUser
        .mutateAsync({ userId: msg.sender_id, reason, durationHours })
        .then(() => toast.success(`Muted ${msg.sender_name}.`))
        .catch((e) =>
          toast.error(e instanceof Error ? e.message : 'Could not mute member.'),
        );
    };

    Alert.alert(
      `Mute ${msg.sender_name}?`,
      'Choose how long to mute this member from posting in this group.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: '1 hour',
          onPress: () => runMute('Muted by channel moderator', 1),
        },
        {
          text: '24 hours',
          onPress: () => runMute('Muted by channel moderator', 24),
        },
        {
          text: 'Permanent',
          style: 'destructive',
          onPress: () => runMute('Permanently muted by moderator', null),
        },
      ],
    );
  };

  const isDark = theme.scheme === 'dark';

  return (
    <KeyboardAvoidingView
      style={[styles.safe, { backgroundColor: theme.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      {/* Floating iOS 26 Liquid Glass Header + Optional Pinned Pill */}
      <View
        pointerEvents="box-none"
        style={[
          styles.chatHeader,
          { paddingTop: insets.top + 8 },
        ]}>
        <TopScrollEdgeBlur
          height={insets.top + 72 + (pinnedMessages.length > 0 ? 44 : 0)}
          zIndex={0}
        />
        <LiquidGlassGroup spacing={10} style={styles.chatHeaderInner}>
          <LiquidGlassSurface
            borderRadius={22}
            intensity={72}
            tint={theme.scheme}
            glassStyle="regular"
            interactive
            style={styles.backOrb}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back to channels"
              onPress={() => {
                hapticSelection();
                safeBack('/chats');
              }}
              hitSlop={8}
              style={({ pressed }) => [styles.backOrbInner, pressed && { opacity: 0.72 }]}>
              <ChevronLeft size={20} color={theme.foreground} strokeWidth={2.1} />
            </Pressable>
          </LiquidGlassSurface>

          <LiquidGlassSurface
            borderRadius={22}
            intensity={72}
            tint={theme.scheme}
            glassStyle="regular"
            interactive
            style={styles.headerTitleGlass}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Channel info and settings"
              onPress={() => {
                hapticSelection();
                router.push({
                  pathname: '/chat/[channelId]/settings',
                  params: { channelId: cid },
                });
              }}
              style={({ pressed }) => [
                styles.headerTitleBtn,
                { opacity: pressed ? 0.72 : 1 },
              ]}>
              <View style={styles.headerTitleCol}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.headerTitle,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  {channel?.name || 'Group Chat'}
                </Text>
                {channel ? (
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.headerSubtitle,
                      {
                        color: theme.secondary,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {`${channel.member_count.toLocaleString()} members${
                      channel.posting_mode === 'executives_only'
                        ? ' · Executives only'
                        : channel.posting_mode === 'locked'
                          ? ' · Locked'
                          : channel.slow_mode_seconds > 0
                            ? ` · Slow ${channel.slow_mode_seconds}s`
                            : ''
                    }`}
                  </Text>
                ) : null}
              </View>
              <ChevronRight size={16} color={theme.mutedText} />
            </Pressable>
          </LiquidGlassSurface>
        </LiquidGlassGroup>

        {/* Pinned messages pill */}
        {pinnedMessages.length > 0 ? (
          <View
            style={[
              styles.pinnedBanner,
              {
                backgroundColor: theme.personal.surface,
                borderColor: isDark ? theme.border : 'transparent',
                borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
              },
            ]}>
            <Pin size={14} color={theme.personal.ink} />
            <Text
              numberOfLines={1}
              style={[
                styles.pinnedText,
                { color: theme.personal.ink, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              Pinned: {pinnedMessages[0].body || pinnedMessages[0].message_type}
            </Text>
            {pinnedMessages.length > 1 ? (
              <Text
                style={[
                  styles.pinnedCount,
                  { color: theme.personal.ink, fontFamily: roofiTypography.fontFamily.mono },
                ]}>
                +{pinnedMessages.length - 1}
              </Text>
            ) : null}
          </View>
        ) : null}
      </View>

      {/* Messages feed */}
      {messagesQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      ) : messagesQuery.isError ? (
        <ErrorRetryState
          message="Could not load messages. Check your connection and try again."
          onRetry={() => void messagesQuery.refetch()}
        />
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          inverted
          keyExtractor={(item) => String(item.id)}
          onScrollToIndexFailed={(info) => {
            if (scrollRetryCountRef.current >= 2) return;
            scrollRetryCountRef.current += 1;
            listRef.current?.scrollToOffset({
              offset: info.averageItemLength * info.index,
              animated: true,
            });
            if (scrollRetryTimerRef.current) {
              clearTimeout(scrollRetryTimerRef.current);
            }
            scrollRetryTimerRef.current = setTimeout(() => {
              scrollRetryTimerRef.current = null;
              if (info.index < messages.length) {
                listRef.current?.scrollToIndex({
                  index: info.index,
                  animated: true,
                  viewPosition: 0.5,
                });
              }
            }, 220);
          }}
          contentContainerStyle={[
            styles.listContent,
            {
              paddingBottom:
                insets.top + 68 + (pinnedMessages.length > 0 ? 46 : 0),
            },
          ]}
          onEndReachedThreshold={0.35}
          keyboardDismissMode="interactive"
          keyboardShouldPersistTaps="handled"
          onEndReached={() => {
            if (messagesQuery.hasNextPage && !messagesQuery.isFetchingNextPage) {
              void messagesQuery.fetchNextPage();
            }
          }}
          ListFooterComponent={
            messagesQuery.isFetchingNextPage ? (
              <ActivityIndicator
                size="small"
                color={theme.primary}
                style={{ marginVertical: 12 }}
              />
            ) : undefined
          }
          ListEmptyComponent={
            <View style={[styles.emptyWrap, { transform: [{ scaleY: -1 }] }]}>
              <Text
                style={[
                  styles.emptyText,
                  { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.body },
                ]}>
                No messages here yet. Start the conversation!
              </Text>
            </View>
          }
          renderItem={({ item, index }) => {
            // In an inverted FlatList, index + 1 is the chronologically previous message.
            const prevChrono = index < messages.length - 1 ? messages[index + 1] : null;
            const showDateHeader =
              !prevChrono || !isSameCalendarDay(prevChrono.created_at, item.created_at);
            const gapMinutes = prevChrono
              ? (Date.parse(item.created_at) - Date.parse(prevChrono.created_at)) / 60_000
              : Infinity;
            const isFirstInGroup =
              showDateHeader ||
              !prevChrono ||
              prevChrono.sender_id !== item.sender_id ||
              Boolean(prevChrono.deleted_at) ||
              Boolean(item.deleted_at) ||
              gapMinutes > 7;

            return (
              <View>
                {showDateHeader ? (
                  <View style={styles.datePillWrap}>
                    <View
                      style={[
                        styles.datePill,
                        {
                          backgroundColor: isDark
                            ? theme.surfaceSubtle
                            : theme.surface,
                        },
                        !isDark && styles.headerShadow,
                      ]}>
                      <Text
                        style={[
                          styles.datePillText,
                          {
                            color: theme.secondary,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        {formatDateDivider(item.created_at)}
                      </Text>
                    </View>
                  </View>
                ) : null}
                <ChatMessageBubble
                  message={item}
                  isOwn={item.sender_id === userId}
                  isFirstInGroup={isFirstInGroup}
                  isHighlighted={highlightedMessageId === item.id}
                  onLongPress={setActionMessage}
                  onReply={!postingBlockedReason ? handleStartReply : undefined}
                  onJumpToMessage={handleJumpToMessage}
                  onToggleReaction={(messageId, emoji) =>
                    reactionMutation.mutate({ messageId, emoji })
                  }
                  onVotePoll={(pollId, optionIds) =>
                    voteMutation.mutate({ pollId, optionIds })
                  }
                  onOpenImage={setGalleryImageUri}
                  onOpenAnnouncement={(id) =>
                    router.push({
                      pathname: '/announcement/[id]',
                      params: { id: String(id) },
                    })
                  }
                />
              </View>
            );
          }}
        />
      )}

      {/* @mention suggestions */}
      {mentionMatch && (membersQuery.data?.length ?? 0) > 0 ? (
        <View
          style={[
            styles.mentionTray,
            { backgroundColor: theme.surface, borderTopColor: theme.border },
          ]}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.mentionScroll}>
            {(membersQuery.data ?? []).slice(0, 8).map((member) => (
              <Pressable
                key={member.user_id}
                onPress={() => handleInsertMention(member)}
                style={[
                  styles.mentionChip,
                  { backgroundColor: theme.personal.surface },
                ]}>
                <Text
                  style={[
                    styles.mentionChipText,
                    { color: theme.personal.ink, fontFamily: roofiTypography.fontFamily.ui },
                  ]}>
                  @{member.name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Floating Reply Preview Card */}
      {replyTo ? (
        <View
          style={[
            styles.replyStrip,
            {
              backgroundColor: theme.surface,
              borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
              borderColor: theme.border,
            },
            !isDark && styles.headerShadow,
          ]}>
          <View
            style={[
              styles.replyStripRail,
              { backgroundColor: brandPalette.ultramarineBlue },
            ]}
          />
          <View style={styles.replyStripBody}>
            <Text
              numberOfLines={1}
              style={[
                styles.replyStripTitle,
                { color: theme.primary, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              Replying to {replyTo.sender_name}
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.replyStripText,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {replyTo.body?.trim() ||
                (replyTo.message_type === 'image'
                  ? 'Photo'
                  : replyTo.message_type === 'video'
                    ? 'Video'
                    : replyTo.message_type === 'audio'
                      ? 'Voice note'
                      : replyTo.message_type === 'file'
                        ? 'Document'
                        : replyTo.message_type === 'poll'
                          ? 'Poll'
                          : replyTo.message_type === 'announcement_share'
                            ? 'Shared announcement'
                            : 'Message')}
            </Text>
          </View>
          <Pressable
            onPress={() => setReplyTo(null)}
            accessibilityRole="button"
            accessibilityLabel="Cancel reply"
            hitSlop={12}
            style={[
              styles.replyStripCloseBtn,
              { backgroundColor: theme.surfaceSubtle },
            ]}>
            <X size={15} color={theme.secondary} strokeWidth={2} />
          </Pressable>
        </View>
      ) : null}

      {/* Composer / Read-only notice */}
      <View
        style={[
          styles.composerWrap,
          {
            backgroundColor: theme.background,
            paddingBottom: keyboardVisible ? 10 : Math.max(insets.bottom, 10),
          },
        ]}>
        {postingBlockedReason ? (
          <View
            style={[
              styles.blockedBar,
              { backgroundColor: theme.surfaceSubtle },
            ]}>
            {channel?.is_muted ? (
              <VolumeX size={16} color={theme.error} />
            ) : channel?.posting_mode === 'locked' ? (
              <Lock size={16} color={theme.error} />
            ) : (
              <ShieldAlert size={16} color={theme.warning} />
            )}
            <Text
              style={[
                styles.blockedText,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              {postingBlockedReason}
            </Text>
          </View>
        ) : (
          <View style={styles.composerRow}>
            {!isRecordingVoice ? (
              <PressableScale
                disabled={uploadingMedia}
                onPress={() => setAttachSheetOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Attach media or poll"
                pressedScale={0.9}
                hitSlop={6}
                style={[
                  styles.plusBtn,
                  {
                    backgroundColor: theme.surface,
                    borderWidth: StyleSheet.hairlineWidth,
                    borderColor: theme.border,
                  },
                ]}>
                {uploadingMedia ? (
                  <ActivityIndicator size="small" color={theme.primary} />
                ) : (
                  <Plus size={20} color={theme.foreground} strokeWidth={2} />
                )}
              </PressableScale>
            ) : null}

            <View
              style={[
                styles.inputPill,
                {
                  backgroundColor: theme.surface,
                  borderWidth: StyleSheet.hairlineWidth,
                  borderColor: theme.border,
                },
              ]}>
              {!isRecordingVoice ? (
                <TextInput
                  ref={composerInputRef}
                  value={draft}
                  onChangeText={setDraft}
                  accessibilityLabel="Message"
                  placeholder="Message"
                  placeholderTextColor={theme.mutedText}
                  selectionColor={theme.primary}
                  keyboardAppearance={isDark ? 'dark' : 'light'}
                  multiline
                  maxLength={2000}
                  style={[
                    styles.textInput,
                    draft.length === 0
                      ? styles.textInputCollapsed
                      : styles.textInputExpanded,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}
                />
              ) : null}

              {!isRecordingVoice && draft.trim().length > 0 ? (
                <PressableScale
                  disabled={sendMutation.isPending}
                  onPress={() => void handleSendText()}
                  accessibilityRole="button"
                  accessibilityLabel="Send message"
                  pressedScale={0.88}
                  hitSlop={4}
                  style={[
                    styles.sendBtn,
                    { backgroundColor: theme.primary },
                  ]}>
                  {sendMutation.isPending ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <ArrowUp size={17} color="#FFFFFF" strokeWidth={2.5} />
                  )}
                </PressableScale>
              ) : (
                <VoiceNoteRecorder
                  inline
                  disabled={uploadingMedia || sendMutation.isPending}
                  onRecordingStateChange={setIsRecordingVoice}
                  onRecorded={(audio) =>
                    void handleUploadAndSend('audio', audio)
                  }
                />
              )}
            </View>
          </View>
        )}
      </View>

      <AttachmentSheet
        visible={attachSheetOpen}
        onClose={() => setAttachSheetOpen(false)}
        onPickCamera={() => void handlePickCamera()}
        onPickImage={() => void handlePickImage()}
        onPickVideo={() => void handlePickVideo()}
        onPickDocument={() => void handlePickDocument()}
        onCreatePoll={() => setPollModalOpen(true)}
        onShareAnnouncement={() => setAnnouncementModalOpen(true)}
      />

      <PollCreatorModal
        visible={pollModalOpen}
        onClose={() => setPollModalOpen(false)}
        onSubmit={(poll) => handleSubmitPoll(poll)}
      />

      {/* Share Announcement Picker Modal */}
      <Modal
        visible={announcementModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setAnnouncementModalOpen(false)}>
        <Pressable
          onPress={() => setAnnouncementModalOpen(false)}
          style={styles.modalBackdrop}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surface,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}>
            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Share Announcement
              </Text>
              <Pressable
                onPress={() => setAnnouncementModalOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={12}>
                <X size={20} color={theme.secondary} />
              </Pressable>
            </View>
            {announcementModalOpen ? (
              <ShareableAnnouncementsList
                onSelect={(id, title) => void handleShareAnnouncement(id, title)}
              />
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Long-press Message Action Modal */}
      <Modal
        visible={Boolean(actionMessage)}
        animationType="fade"
        transparent
        onRequestClose={() => setActionMessage(null)}>
        <Pressable
          onPress={() => setActionMessage(null)}
          style={styles.modalBackdrop}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surface,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}>
            {actionMessage ? (
              <>
                <View style={styles.quickEmojiRow}>
                  {QUICK_REACTIONS.map((emoji) => (
                    <Pressable
                      key={emoji}
                      accessibilityRole="button"
                      accessibilityLabel={`React with ${emoji}`}
                      onPress={() => {
                        hapticSelection();
                        reactionMutation.mutate({
                          messageId: actionMessage.id,
                          emoji,
                        });
                        setActionMessage(null);
                      }}
                      style={[
                        styles.emojiBtn,
                        { backgroundColor: theme.surfaceSubtle },
                      ]}>
                      <Text style={{ fontSize: 22 }}>{emoji}</Text>
                    </Pressable>
                  ))}
                </View>

                {!postingBlockedReason ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Reply to message"
                    onPress={() => {
                      handleStartReply(actionMessage);
                      setActionMessage(null);
                    }}
                    style={styles.actionRow}>
                    <Reply size={18} color={theme.foreground} />
                    <Text
                      style={[
                        styles.actionText,
                        { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      Reply
                    </Text>
                  </Pressable>
                ) : null}

                {actionMessage.body?.trim() ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Copy message text"
                    onPress={() => {
                      hapticSelection();
                      void Clipboard.setStringAsync(actionMessage.body!.trim());
                      toast.success('Copied to clipboard');
                      setActionMessage(null);
                    }}
                    style={styles.actionRow}>
                    <Copy size={18} color={theme.foreground} />
                    <Text
                      style={[
                        styles.actionText,
                        { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      Copy
                    </Text>
                  </Pressable>
                ) : null}

                {channel?.is_manager ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={
                      actionMessage.is_pinned ? 'Unpin message' : 'Pin message'
                    }
                    onPress={() => {
                      pinMutation.mutate({
                        messageId: actionMessage.id,
                        pinned: !actionMessage.is_pinned,
                      });
                      setActionMessage(null);
                    }}
                    style={styles.actionRow}>
                    <Pin size={18} color={theme.foreground} />
                    <Text
                      style={[
                        styles.actionText,
                        { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      {actionMessage.is_pinned ? 'Unpin message' : 'Pin message'}
                    </Text>
                  </Pressable>
                ) : null}

                {channel?.is_manager && actionMessage.sender_id !== userId ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Mute ${actionMessage.sender_name}`}
                    onPress={() => {
                      const target = actionMessage;
                      setActionMessage(null);
                      confirmMuteSender(target);
                    }}
                    style={styles.actionRow}>
                    <VolumeX size={18} color={theme.warning} />
                    <Text
                      style={[
                        styles.actionText,
                        { color: theme.warning, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      Mute {actionMessage.sender_name}
                    </Text>
                  </Pressable>
                ) : null}

                {actionMessage.sender_id === userId || channel?.is_manager ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Delete message"
                    onPress={() => {
                      const targetId = actionMessage.id;
                      setActionMessage(null);
                      Alert.alert(
                        'Delete message?',
                        'This message and any attached media will be permanently removed.',
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Delete',
                            style: 'destructive',
                            onPress: () => deleteMutation.mutate({ messageId: targetId }),
                          },
                        ],
                      );
                    }}
                    style={styles.actionRow}>
                    <Trash2 size={18} color={theme.error} />
                    <Text
                      style={[
                        styles.actionText,
                        { color: theme.error, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      Delete message
                    </Text>
                  </Pressable>
                ) : null}

                {actionMessage.sender_id !== userId ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Report message"
                      onPress={() => {
                        setReportTarget(actionMessage);
                        setActionMessage(null);
                      }}
                      style={styles.actionRow}>
                      <Flag size={18} color={theme.error} />
                      <Text
                        style={[
                          styles.actionText,
                          { color: theme.error, fontFamily: roofiTypography.fontFamily.ui },
                        ]}>
                        Report message
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Block ${actionMessage.sender_name}`}
                      onPress={() => {
                        const target = actionMessage;
                        setActionMessage(null);
                        Alert.alert(
                          `Block ${target.sender_name}?`,
                          'You will immediately stop seeing messages and notifications from this user. You can unblock them anytime in Profile → Blocked Users.',
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Block User',
                              style: 'destructive',
                              onPress: () => {
                                void blockUserMutation
                                  .mutateAsync({
                                    blockedUserId: target.sender_id,
                                    reason: 'Blocked from group chat',
                                  })
                                  .then(() =>
                                    toast.success(
                                      `${target.sender_name} has been blocked.`,
                                    ),
                                  )
                                  .catch(() => {});
                              },
                            },
                          ],
                        );
                      }}
                      style={styles.actionRow}>
                      <Ban size={18} color={theme.error} />
                      <Text
                        style={[
                          styles.actionText,
                          { color: theme.error, fontFamily: roofiTypography.fontFamily.ui },
                        ]}>
                        Block {actionMessage.sender_name}
                      </Text>
                    </Pressable>
                  </>
                ) : null}
              </>
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>

      {/* Report Reason Modal */}
      <Modal
        visible={Boolean(reportTarget)}
        animationType="fade"
        transparent
        onRequestClose={() => setReportTarget(null)}>
        <Pressable
          onPress={() => setReportTarget(null)}
          style={styles.modalBackdrop}>
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surface,
                paddingBottom: Math.max(insets.bottom, 16) + 12,
              },
            ]}>
            <View style={styles.modalHeader}>
              <Text
                style={[
                  styles.modalTitle,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Report Message
              </Text>
              <Pressable
                onPress={() => setReportTarget(null)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={12}>
                <X size={20} color={theme.secondary} />
              </Pressable>
            </View>
            <Text
              style={[
                styles.reportNote,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
              ]}>
              Reports are reviewed by SRC moderators within 24 hours. Offending content and abusive users are removed.
            </Text>
            {REPORT_REASONS.map((reason) => (
              <Pressable
                key={reason}
                accessibilityRole="button"
                accessibilityLabel={`Report for ${reason}`}
                onPress={() => {
                  if (!reportTarget) return;
                  void settingsMutations.reportMessage
                    .mutateAsync({ messageId: reportTarget.id, reason })
                    .then(() =>
                      toast.success(
                        'Report submitted. Our moderators review all reports within 24 hours.',
                      ),
                    )
                    .catch((e) =>
                      toast.error(e instanceof Error ? e.message : 'Report failed.'),
                    );
                  setReportTarget(null);
                }}
                style={[styles.annRow, { borderBottomColor: theme.divider }]}>
                <Text
                  style={[
                    styles.annTitle,
                    { color: theme.foreground, fontFamily: roofiTypography.fontFamily.body },
                  ]}>
                  {reason}
                </Text>
              </Pressable>
            ))}
          </Pressable>
        </Pressable>
      </Modal>

      {/* First-Time Community Guidelines & EULA Acceptance Modal (Guideline 1.2) */}
      <Modal
        visible={!chatGuidelinesAccepted}
        animationType="fade"
        transparent
        onRequestClose={() => safeBack('/chats')}>
        <View style={styles.guidelinesBackdrop}>
          <View
            style={[
              styles.guidelinesCard,
              {
                backgroundColor: theme.surface,
                paddingBottom: Math.max(insets.bottom, 20),
              },
            ]}>
            <View
              style={[
                styles.guidelinesIconWrap,
                { backgroundColor: theme.personal.surface },
              ]}>
              <ShieldCheck size={28} color={brandPalette.ultramarineBlue} strokeWidth={1.9} />
            </View>
            <Text
              style={[
                styles.guidelinesTitle,
                { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
              ]}>
              KsTU SRC Community Guidelines
            </Text>
            <Text
              style={[
                styles.guidelinesBody,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
              ]}>
              KsTU SRC has zero tolerance for objectionable content, harassment, hate speech, spam, or abusive behavior in student group chats.
              {'\n\n'}• Long-press any message to report objectionable content or block abusive users immediately.
              {'\n'}• Moderators review all reports within 24 hours and remove violating content or accounts.
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Agree to Community Guidelines and continue"
              onPress={() => {
                hapticSelection();
                setSetting('chatGuidelinesAccepted', true);
              }}
              style={({ pressed }) => [
                styles.guidelinesPrimaryBtn,
                { backgroundColor: brandPalette.ultramarineBlue },
                pressed && { opacity: 0.85 },
              ]}>
              <Text
                style={[
                  styles.guidelinesPrimaryText,
                  { fontFamily: roofiTypography.fontFamily.display },
                ]}>
                I Agree &amp; Continue
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Leave group chat"
              onPress={() => safeBack('/chats')}
              style={styles.guidelinesSecondaryBtn}>
              <Text
                style={[
                  styles.guidelinesSecondaryText,
                  { color: theme.secondary, fontFamily: roofiTypography.fontFamily.ui },
                ]}>
                Not Now
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ImageGalleryModal
        visible={Boolean(galleryImageUri)}
        images={galleryImages}
        initialIndex={galleryInitialIndex}
        onClose={() => setGalleryImageUri(null)}
      />
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 8,
    zIndex: 20,
  },
  chatHeaderInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 2,
  },
  backOrb: {
    width: 44,
    height: 44,
  },
  backOrbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleGlass: {
    flex: 1,
    height: 44,
  },
  headerShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.06,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 2,
      },
    }),
  },
  headerTitleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
  },
  headerTitleCol: {
    flex: 1,
    gap: 0,
  },
  headerTitle: {
    fontSize: 15,
    lineHeight: 19,
  },
  headerSubtitle: {
    fontSize: 11.5,
    lineHeight: 14,
  },
  datePillWrap: {
    alignItems: 'center',
    paddingVertical: 12,
  },
  datePill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: roofiRadii.pill,
  },
  datePillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    minHeight: 38,
    borderRadius: 19,
    borderCurve: 'continuous',
    paddingLeft: 14,
    paddingRight: 4,
    paddingVertical: 4,
    gap: 6,
  },
  sendBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pinnedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 14,
    borderCurve: 'continuous',
    zIndex: 2,
  },
  pinnedText: {
    flex: 1,
    fontSize: 12.5,
  },
  pinnedCount: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  listContent: {
    paddingVertical: roofiSpacing[3],
  },
  emptyWrap: {
    padding: roofiSpacing[8],
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  mentionTray: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  mentionScroll: {
    paddingHorizontal: roofiSpacing[3],
    gap: 8,
  },
  mentionChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: roofiRadii.pill,
  },
  mentionChipText: {
    fontSize: 12.5,
  },
  replyStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: roofiSpacing[3],
    marginBottom: 2,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 16,
    borderCurve: 'continuous',
  },
  replyStripRail: {
    width: 3,
    height: 30,
    borderRadius: 2,
  },
  replyStripBody: {
    flex: 1,
    gap: 1,
  },
  replyStripCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  replyStripTitle: {
    fontSize: 12,
    fontWeight: '600',
  },
  replyStripText: {
    fontSize: 12,
  },
  composerWrap: {
    paddingHorizontal: roofiSpacing[3],
    paddingTop: 8,
  },
  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    lineHeight: 20,
    paddingTop: Platform.OS === 'ios' ? 5 : 4,
    paddingBottom: Platform.OS === 'ios' ? 5 : 4,
    textAlignVertical: 'center',
  },
  textInputCollapsed: {
    height: 30,
  },
  textInputExpanded: {
    minHeight: 30,
    maxHeight: 118,
  },
  blockedBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 42,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 14,
  },
  blockedText: {
    fontSize: 13,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: roofiSpacing[5],
    paddingBottom: roofiSpacing[8],
    gap: 12,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 17,
  },
  annRow: {
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  annTitle: {
    fontSize: 14,
  },
  quickEmojiRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  emojiBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  actionText: {
    fontSize: 15,
  },
  reportNote: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: 4,
  },
  guidelinesBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.56)',
    justifyContent: 'flex-end',
  },
  guidelinesCard: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 24,
    gap: 12,
  },
  guidelinesIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  guidelinesTitle: {
    fontSize: 22,
    lineHeight: 27,
    textAlign: 'center',
  },
  guidelinesBody: {
    fontSize: 14,
    lineHeight: 21,
  },
  guidelinesPrimaryBtn: {
    minHeight: 50,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  guidelinesPrimaryText: {
    color: '#FFFFFF',
    fontSize: 15,
  },
  guidelinesSecondaryBtn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  guidelinesSecondaryText: {
    fontSize: 14,
  },
});
