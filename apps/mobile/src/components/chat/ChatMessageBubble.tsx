import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import {
  useVideoPlayer,
  VideoView,
  type VideoThumbnail,
} from 'expo-video';
import {
  BarChart3,
  Check,
  ChevronRight,
  CornerDownRight,
  Download,
  FileText,
  Image as ImageIcon,
  Megaphone,
  Mic,
  Pause,
  Pin,
  Play,
  Reply as ReplyIcon,
  Video as VideoIcon,
  X,
} from '@/components/ui/icons';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import type { ChatAttachment, ChatMessage } from '@/api/chat';
import { LiquidGlassSurface } from '@/components/ui/LiquidGlassSurface';
import { PressableScale } from '@/components/ui/PressableScale';
import { brandPalette, roofiRadii, roofiTypography } from '@/constants/theme';
import {
  getActiveChatAudioKey,
  setActiveChatAudioKey,
  stopActiveChatAudio,
  subscribeActiveChatAudio,
} from '@/lib/chat-audio-coordinator';
import { extractVideoFrame } from '@/lib/chat-media-thumbnails';
import { chatMediaUrl, userImageUrl } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type Props = {
  message: ChatMessage;
  isOwn: boolean;
  isFirstInGroup?: boolean;
  isHighlighted?: boolean;
  onLongPress: (message: ChatMessage) => void;
  onReply?: (message: ChatMessage) => void;
  onJumpToMessage?: (messageId: number) => void;
  onToggleReaction: (messageId: number, emoji: string) => void;
  onVotePoll: (pollId: number, optionIds: string[]) => void;
  onOpenImage: (uri: string) => void;
  onOpenAnnouncement: (announcementId: number) => void;
};

const SWIPE_REPLY_THRESHOLD = 52;
const SWIPE_REPLY_MAX = 74;

function roleBadgeLabel(message: ChatMessage): string | null {
  if (message.sender_invite_role === 'co_moderator') return 'Invited Co-Mod';
  if (message.sender_invite_role === 'speaker') return 'Invited Speaker';
  switch (message.sender_role) {
    case 'admin':
      return 'Super Admin';
    case 'exec':
      return 'SRC Executive';
    case 'faculty_exec':
      return 'Faculty Executive';
    case 'dept_exec':
      return 'Dept Executive';
    case 'program_exec':
      return 'Program Executive';
    default:
      return null;
  }
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatFileSize(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatMs(ms?: number | null): string {
  if (!ms || ms <= 0) return '0:00';
  const totalSec = Math.round(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

function renderFormattedBody(
  body: string,
  textColor: string,
  mentionColor: string,
) {
  const parts = body.split(/(@[A-Za-z0-9_]+(?:\s[A-Za-z0-9_]+)?)/g);
  return (
    <Text
      style={[
        styles.bodyText,
        {
          color: textColor,
          fontFamily: roofiTypography.fontFamily.body,
        },
      ]}>
      {parts.map((part, idx) =>
        part.startsWith('@') ? (
          <Text
            key={idx}
            style={{
              color: mentionColor,
              fontWeight: '600',
            }}>
            {part}
          </Text>
        ) : (
          <React.Fragment key={idx}>{part}</React.Fragment>
        ),
      )}
    </Text>
  );
}

function ActiveAudioAttachmentRow({
  uri,
  attachment,
}: {
  uri: string;
  attachment: ChatAttachment;
}) {
  const theme = useTheme();
  const pendingPlayRef = useRef(true);
  const player = useAudioPlayer(uri);
  const status = useAudioPlayerStatus(player);

  useEffect(() => {
    if (pendingPlayRef.current && status.isLoaded) {
      player.play();
      pendingPlayRef.current = false;
    }
  }, [status.isLoaded, player]);

  useEffect(() => {
    if (status.didJustFinish) {
      stopActiveChatAudio();
    }
  }, [status.didJustFinish]);

  const togglePlay = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (
      status.didJustFinish ||
      (status.duration > 0 && status.currentTime >= status.duration - 0.1)
    ) {
      await player.seekTo(0);
    }
    player.play();
  };

  const progress =
    status.duration > 0 ? Math.min(1, status.currentTime / status.duration) : 0;

  return (
    <View style={styles.audioRow}>
      <Pressable
        onPress={() => void togglePlay()}
        accessibilityRole="button"
        accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'}
        hitSlop={8}
        style={[
          styles.audioPlayBtn,
          { backgroundColor: brandPalette.ultramarineBlue },
        ]}>
        {!status.isLoaded ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : status.playing ? (
          <Pause size={16} color="#FFFFFF" />
        ) : (
          <Play size={16} color="#FFFFFF" />
        )}
      </Pressable>

      <View style={styles.audioTrackWrap}>
        <View style={[styles.audioTrackBg, { backgroundColor: theme.border }]}>
          <View
            style={[
              styles.audioTrackFill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor: brandPalette.ultramarineBlue,
              },
            ]}
          />
        </View>
        <Text
          style={[
            styles.audioDuration,
            {
              color: theme.mutedText,
              fontFamily: roofiTypography.fontFamily.mono,
            },
          ]}>
          {status.playing
            ? formatMs(status.currentTime * 1000)
            : formatMs(attachment.duration_ms ?? status.duration * 1000)}
        </Text>
      </View>
    </View>
  );
}

function AudioAttachmentRow({ attachment }: { attachment: ChatAttachment }) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const uri = chatMediaUrl(attachment.r2_key) ?? '';
  const audioKey = attachment.r2_key;
  const [activeKey, setActiveKey] = useState<string | null>(getActiveChatAudioKey);

  useEffect(() => {
    return subscribeActiveChatAudio(setActiveKey);
  }, []);

  const cardStyle = [
    styles.surfaceCard,
    {
      backgroundColor: theme.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: 'rgba(255,255,255,0.08)',
    },
    !isDark && styles.cardShadow,
  ];

  if (activeKey === audioKey && uri) {
    return (
      <View style={cardStyle}>
        <ActiveAudioAttachmentRow uri={uri} attachment={attachment} />
      </View>
    );
  }

  return (
    <View style={cardStyle}>
      <View style={styles.audioRow}>
        <Pressable
          onPress={() => {
            if (!uri) return;
            setActiveChatAudioKey(audioKey);
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Play voice note"
          style={[
            styles.audioPlayBtn,
            { backgroundColor: brandPalette.ultramarineBlue },
          ]}>
          <Play size={16} color="#FFFFFF" />
        </Pressable>

        <View style={styles.audioTrackWrap}>
          <View style={[styles.audioTrackBg, { backgroundColor: theme.border }]}>
            <View style={[styles.audioTrackFill, { width: '0%' }]} />
          </View>
          <Text
            style={[
              styles.audioDuration,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            {formatMs(attachment.duration_ms ?? 0)}
          </Text>
        </View>
      </View>
    </View>
  );
}

const MAX_VIDEO_THUMB_CACHE = 18;
const videoThumbCache = new Map<string, VideoThumbnail>();
const videoThumbRefCounts = new Map<string, number>();

function evictUnmountedVideoThumbs() {
  if (videoThumbCache.size <= MAX_VIDEO_THUMB_CACHE) return;
  for (const [key, thumb] of videoThumbCache) {
    if (videoThumbCache.size <= MAX_VIDEO_THUMB_CACHE) break;
    if ((videoThumbRefCounts.get(key) ?? 0) > 0) continue;
    videoThumbCache.delete(key);
    try {
      thumb.release();
    } catch {
      // Ignore release errors
    }
  }
}

function retainVideoThumb(uri: string) {
  videoThumbRefCounts.set(uri, (videoThumbRefCounts.get(uri) ?? 0) + 1);
}

function releaseVideoThumbRef(uri: string) {
  const next = (videoThumbRefCounts.get(uri) ?? 1) - 1;
  if (next <= 0) {
    videoThumbRefCounts.delete(uri);
    evictUnmountedVideoThumbs();
  } else {
    videoThumbRefCounts.set(uri, next);
  }
}

function setVideoThumbCacheEntry(uri: string, thumb: VideoThumbnail) {
  if (videoThumbCache.has(uri)) {
    const prev = videoThumbCache.get(uri);
    videoThumbCache.delete(uri);
    if (prev && prev !== thumb && (videoThumbRefCounts.get(uri) ?? 0) <= 0) {
      try {
        prev.release();
      } catch {
        // Ignore release errors on already-disposed refs
      }
    }
  }
  videoThumbCache.set(uri, thumb);
  evictUnmountedVideoThumbs();
}

function clampMediaAspectRatio(
  width?: number | null,
  height?: number | null,
  fallback = 4 / 3,
): number {
  if (!width || !height || width <= 0 || height <= 0) return fallback;
  return Math.min(1.78, Math.max(0.75, width / height));
}

function VideoAttachmentCard({
  uri,
  thumbnailUrl,
  fileSize,
  durationMs,
  width,
  height,
  isDark,
  onPress,
  onLongPress,
}: {
  uri: string;
  thumbnailUrl: string | null;
  fileSize: number;
  durationMs?: number | null;
  width?: number | null;
  height?: number | null;
  isDark: boolean;
  onPress: () => void;
  onLongPress: () => void;
}) {
  const [fallbackThumb, setFallbackThumb] = useState<VideoThumbnail | null>(
    () => (thumbnailUrl ? null : videoThumbCache.get(uri) ?? null),
  );
  const displayFallback = thumbnailUrl
    ? null
    : videoThumbCache.get(uri) ?? fallbackThumb;

  useEffect(() => {
    if (thumbnailUrl || Platform.OS === 'web') return;
    retainVideoThumb(uri);
    return () => {
      releaseVideoThumbRef(uri);
    };
  }, [thumbnailUrl, uri]);

  useEffect(() => {
    if (thumbnailUrl || Platform.OS === 'web' || videoThumbCache.has(uri)) {
      return;
    }

    let cancelled = false;

    void (async () => {
      const first = await extractVideoFrame(uri);
      if (first) {
        if (cancelled) {
          try {
            first.release();
          } catch {
            // Ignore release errors
          }
          return;
        }
        setVideoThumbCacheEntry(uri, first);
        setFallbackThumb(first);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [thumbnailUrl, uri]);

  const hasThumb = Boolean(thumbnailUrl || displayFallback);
  const aspectRatio = clampMediaAspectRatio(width, height, 16 / 10);
  const durationText =
    durationMs && durationMs > 0 ? formatMs(durationMs) : null;
  const sizeText = formatFileSize(fileSize);
  const pillText = durationText
    ? sizeText
      ? `${durationText} · ${sizeText}`
      : durationText
    : sizeText
      ? `Video · ${sizeText}`
      : 'Video';

  return (
    <PressableScale
      pressedScale={0.985}
      accessibilityRole="button"
      accessibilityLabel={`Play video, ${pillText}`}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={320}
      style={styles.fullWidth}>
      <View
        style={[
          styles.videoCard,
          { aspectRatio },
          isDark && {
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: 'rgba(255,255,255,0.1)',
          },
          !isDark && styles.cardShadow,
        ]}>
        {thumbnailUrl ? (
          <Image
            source={{ uri: thumbnailUrl }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={180}
          />
        ) : displayFallback ? (
          <Image
            source={displayFallback}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            transition={180}
          />
        ) : null}

        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor: hasThumb
                ? 'rgba(0, 0, 0, 0.22)'
                : 'rgba(15, 23, 42, 0.85)',
            },
          ]}
        />

        <LiquidGlassSurface
          borderRadius={28}
          intensity={72}
          tint="dark"
          glassStyle="regular"
          interactive={false}
          style={styles.videoPlayOrb}>
          <View style={styles.videoPlayOrbInner}>
            <Play size={22} color="#FFFFFF" fill="#FFFFFF" strokeWidth={1.8} />
          </View>
        </LiquidGlassSurface>

        <View style={styles.videoBadgePill} pointerEvents="none">
          <VideoIcon size={12} color="#FFFFFF" strokeWidth={2} />
          <Text
            style={[
              styles.videoBadgeText,
              { fontFamily: roofiTypography.fontFamily.mono },
            ]}>
            {pillText}
          </Text>
        </View>
      </View>
    </PressableScale>
  );
}

function VideoModal({
  uri,
  visible,
  onClose,
}: {
  uri: string;
  visible: boolean;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const player = useVideoPlayer(visible ? uri : null, (p) => {
    p.play();
  });

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <View style={styles.videoModalBackdrop}>
        <Pressable
          onPress={onClose}
          accessibilityLabel="Close video"
          hitSlop={10}
          style={[styles.videoCloseBtn, { top: insets.top + 12 }]}>
          <X size={22} color="#FFFFFF" />
        </Pressable>
        <VideoView
          style={styles.videoPlayer}
          player={player}
          fullscreenOptions={{ enable: true }}
          allowsPictureInPicture
        />
      </View>
    </Modal>
  );
}

function DocumentPreviewModal({
  attachment,
  onDownload,
  onClose,
}: {
  attachment: ChatAttachment;
  onDownload: (att: ChatAttachment) => void;
  onClose: () => void;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const rawUrl = chatMediaUrl(attachment.r2_key);
  const viewerUrl = rawUrl
    ? Platform.OS === 'ios'
      ? rawUrl
      : `https://docs.google.com/gview?embedded=true&url=${encodeURIComponent(rawUrl)}`
    : null;

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'}
      onRequestClose={onClose}>
      <View
        style={[
          styles.docPreviewContainer,
          { backgroundColor: theme.background },
        ]}>
        <View
          style={[
            styles.docPreviewHeader,
            {
              backgroundColor: theme.surface,
              borderBottomColor: theme.border,
              paddingTop: Platform.OS === 'ios' ? 14 : Math.max(insets.top, 14),
            },
          ]}>
          <View style={styles.docPreviewTitleWrap}>
            <Text
              numberOfLines={1}
              style={[
                styles.docPreviewTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.ui,
                },
              ]}>
              {attachment.file_name}
            </Text>
            <Text
              style={[
                styles.docPreviewSubtitle,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              {formatFileSize(attachment.file_size)}
            </Text>
          </View>
          <View style={styles.docPreviewActions}>
            <Pressable
              onPress={() => onDownload(attachment)}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Download or share file"
              style={({ pressed }) => [
                styles.docPreviewIconBtn,
                {
                  backgroundColor: theme.surfaceSubtle,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <Download size={18} color={theme.foreground} />
            </Pressable>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close preview"
              style={({ pressed }) => [
                styles.docPreviewIconBtn,
                {
                  backgroundColor: theme.surfaceSubtle,
                  opacity: pressed ? 0.75 : 1,
                },
              ]}>
              <X size={18} color={theme.foreground} />
            </Pressable>
          </View>
        </View>

        <View style={styles.docPreviewBody}>
          {!viewerUrl || loadError ? (
            <View style={styles.docPreviewFallback}>
              <View
                style={[
                  styles.docPreviewFallbackIcon,
                  { backgroundColor: brandPalette.ultramarineBlue },
                ]}>
                <FileText size={28} color="#FFFFFF" strokeWidth={1.8} />
              </View>
              <Text
                style={[
                  styles.docPreviewFallbackTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                Preview unavailable
              </Text>
              <Text
                style={[
                  styles.docPreviewFallbackHint,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                Download or share this file to open it in another app.
              </Text>
              <PressableScale
                pressedScale={0.97}
                onPress={() => onDownload(attachment)}
                style={[
                  styles.docPreviewDownloadBtn,
                  { backgroundColor: brandPalette.ultramarineBlue },
                ]}>
                <Download size={16} color="#FFFFFF" />
                <Text
                  style={[
                    styles.docPreviewDownloadBtnText,
                    { fontFamily: roofiTypography.fontFamily.ui },
                  ]}>
                  Download / Share
                </Text>
              </PressableScale>
            </View>
          ) : (
            <>
              <WebView
                source={{ uri: viewerUrl }}
                style={[
                  styles.docPreviewWebView,
                  { backgroundColor: theme.background },
                ]}
                onLoadEnd={() => setLoading(false)}
                onError={() => {
                  setLoading(false);
                  setLoadError(true);
                }}
                scalesPageToFit
                allowsBackForwardNavigationGestures={false}
              />
              {loading ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.docPreviewLoadingOverlay,
                    { backgroundColor: theme.background },
                  ]}>
                  <ActivityIndicator size="large" color={theme.primary} />
                </View>
              ) : null}
            </>
          )}
        </View>
      </View>
    </Modal>
  );
}

export const ChatMessageBubble = React.memo(function ChatMessageBubble({
  message,
  isOwn,
  isFirstInGroup = true,
  isHighlighted = false,
  onLongPress,
  onReply,
  onJumpToMessage,
  onToggleReaction,
  onVotePoll,
  onOpenImage,
  onOpenAnnouncement,
}: Props) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const [activeVideoUri, setActiveVideoUri] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<ChatAttachment | null>(null);
  const badge = roleBadgeLabel(message);
  const avatarUrl = userImageUrl(message.sender_avatar);

  const highlightOpacity = useSharedValue(0);
  useEffect(() => {
    if (isHighlighted) {
      highlightOpacity.value = withSequence(
        withTiming(1, { duration: 160 }),
        withTiming(1, { duration: 550 }),
        withTiming(0, { duration: 450 }),
      );
    }
  }, [highlightOpacity, isHighlighted]);

  const highlightStyle = useAnimatedStyle(() => ({
    opacity: highlightOpacity.value,
  }));

  const canSwipeReply = Boolean(onReply && !message.deleted_at);
  const translateX = useSharedValue(0);
  const thresholdCrossed = useSharedValue(false);

  const triggerSwipeHaptic = useCallback(() => {
    hapticSelection();
  }, []);

  const triggerSwipeReply = useCallback(() => {
    onReply?.(message);
  }, [message, onReply]);

  const panGesture = Gesture.Pan()
    .enabled(canSwipeReply)
    .activeOffsetX(-14)
    .failOffsetX(10)
    .failOffsetY([-10, 10])
    .onStart(() => {
      thresholdCrossed.value = false;
    })
    .onUpdate((e) => {
      if (e.translationX >= 0) {
        translateX.value = 0;
        if (thresholdCrossed.value) {
          thresholdCrossed.value = false;
        }
        return;
      }
      const raw = -e.translationX;
      const clamped =
        raw <= SWIPE_REPLY_THRESHOLD
          ? raw
          : SWIPE_REPLY_THRESHOLD +
            Math.min(
              SWIPE_REPLY_MAX - SWIPE_REPLY_THRESHOLD,
              (raw - SWIPE_REPLY_THRESHOLD) * 0.35,
            );
      translateX.value = -clamped;

      if (raw >= SWIPE_REPLY_THRESHOLD && !thresholdCrossed.value) {
        thresholdCrossed.value = true;
        runOnJS(triggerSwipeHaptic)();
      } else if (raw < SWIPE_REPLY_THRESHOLD && thresholdCrossed.value) {
        thresholdCrossed.value = false;
      }
    })
    .onEnd(() => {
      if (thresholdCrossed.value) {
        runOnJS(triggerSwipeReply)();
      }
    })
    .onFinalize(() => {
      thresholdCrossed.value = false;
      translateX.value = withSpring(0, {
        damping: 22,
        stiffness: 320,
        mass: 0.7,
      });
    });

  const rowAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.value }],
  }));

  const replyIndicatorStyle = useAnimatedStyle(() => {
    const drag = -translateX.value;
    const opacity = interpolate(
      drag,
      [10, SWIPE_REPLY_THRESHOLD],
      [0, 1],
      Extrapolation.CLAMP,
    );
    const scale = interpolate(
      drag,
      [10, SWIPE_REPLY_THRESHOLD, SWIPE_REPLY_MAX],
      [0.55, 1, 1.12],
      Extrapolation.CLAMP,
    );
    const offsetX = interpolate(
      drag,
      [0, SWIPE_REPLY_THRESHOLD],
      [18, 0],
      Extrapolation.CLAMP,
    );
    return {
      opacity,
      transform: [{ translateX: offsetX }, { scale }],
    };
  });

  const handleOpenDocument = async (att: ChatAttachment) => {
    const url = chatMediaUrl(att.r2_key);
    if (!url) return;
    try {
      const safeName =
        att.file_name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'attachment';
      const destination = new File(Paths.cache, `${message.id}_${safeName}`);
      const downloaded = await File.downloadFileAsync(url, destination, {
        idempotent: true,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: att.mime_type,
          dialogTitle: att.file_name,
        });
      } else {
        toast.info('Sharing is not available on this device.');
      }
    } catch {
      toast.error('Could not download attachment.');
    }
  };

  const cardSurfaceStyle = [
    styles.surfaceCard,
    {
      backgroundColor: theme.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: 'rgba(255,255,255,0.08)',
    },
    !isDark && styles.cardShadow,
  ];

  return (
    <View style={styles.swipeContainer}>
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? 'rgba(96, 165, 250, 0.18)'
              : 'rgba(30, 69, 251, 0.12)',
          },
          highlightStyle,
        ]}
      />
      {canSwipeReply ? (
        <View pointerEvents="none" style={styles.swipeReplyAnchor}>
          <Animated.View
            style={[
              styles.swipeReplyBadge,
              {
                backgroundColor: isDark
                  ? 'rgba(255, 255, 255, 0.14)'
                  : 'rgba(15, 23, 42, 0.08)',
              },
              replyIndicatorStyle,
            ]}>
            <ReplyIcon size={16} color={theme.foreground} strokeWidth={2.1} />
          </Animated.View>
        </View>
      ) : null}
      <GestureDetector gesture={panGesture}>
        <Animated.View style={rowAnimatedStyle}>
          <Pressable
            onLongPress={message.deleted_at ? undefined : () => onLongPress(message)}
            delayLongPress={320}
            accessibilityHint="Swipe left to reply, or long-press for reactions and actions"
            accessibilityActions={
              canSwipeReply
                ? [
                    { name: 'reply', label: 'Reply to message' },
                    { name: 'longpress', label: 'Message actions' },
                  ]
                : [{ name: 'longpress', label: 'Message actions' }]
            }
            onAccessibilityAction={(e) => {
              if (e.nativeEvent.actionName === 'reply' && canSwipeReply) {
                onReply?.(message);
              } else if (e.nativeEvent.actionName === 'longpress') {
                onLongPress(message);
              }
            }}
            style={[
              styles.row,
              isOwn && styles.rowOwn,
              {
                paddingTop: isFirstInGroup ? 10 : 2,
                paddingBottom: 3,
              },
            ]}>
      {/* Left 38px Avatar Column (incoming messages only) */}
      {!isOwn ? (
        isFirstInGroup ? (
          <View
            style={[
              styles.avatar,
              { backgroundColor: theme.surfaceSubtle },
            ]}>
            {avatarUrl ? (
              <Image
                source={{ uri: avatarUrl }}
                style={styles.avatarImg}
                contentFit="cover"
              />
            ) : (
              <Text
                style={[
                  styles.avatarInitial,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                {(message.sender_name || 'S').charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
        ) : (
          <View style={styles.avatarSpacer} />
        )
      ) : null}

      {/* Message Content Column */}
      <View style={[styles.contentCol, isOwn && styles.contentColOwn]}>
        {/* Sender Name + Role + Timestamp Header */}
        {isFirstInGroup ? (
          <View style={[styles.headerRow, isOwn && styles.headerRowOwn]}>
            {!isOwn ? (
              <>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.senderName,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.ui,
                    },
                  ]}>
                  {message.sender_name}
                </Text>
                {badge ? (
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.roleInline,
                      {
                        color: theme.primaryText,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {badge}
                  </Text>
                ) : null}
              </>
            ) : null}
            {message.is_pinned && isOwn ? (
              <Pin size={11} color={theme.mutedText} />
            ) : null}
            <Text
              style={[
                styles.timeStamp,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              {formatTime(message.created_at)}
            </Text>
            {message.is_pinned && !isOwn ? (
              <Pin size={11} color={theme.mutedText} />
            ) : null}
          </View>
        ) : null}

        {/* Soft-deleted Tombstone */}
        {message.deleted_at ? (
          <Text
            style={[
              styles.deletedText,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {message.delete_reason || 'This message was deleted'}
          </Text>
        ) : (
          <>
            {/* Reply Preview (content-hugging quote card with vertical accent rail) */}
            {message.reply_to_preview ? (() => {
              const preview = message.reply_to_preview;
              const type = preview.message_type;
              const cleanBody = (preview.body || '').trim();
              const isDeleted = preview.deleted;
              const ReplyTypeIcon =
                isDeleted
                  ? null
                  : type === 'image'
                    ? ImageIcon
                    : type === 'video'
                      ? VideoIcon
                      : type === 'audio'
                        ? Mic
                        : type === 'file'
                          ? FileText
                          : type === 'poll'
                            ? BarChart3
                            : type === 'announcement_share'
                              ? Megaphone
                              : null;
              const fallbackLabel =
                type === 'image'
                  ? 'Photo'
                  : type === 'video'
                    ? 'Video'
                    : type === 'audio'
                      ? 'Voice note'
                      : type === 'file'
                        ? 'Document'
                        : type === 'poll'
                          ? 'Poll'
                          : type === 'announcement_share'
                            ? 'Shared announcement'
                            : 'Message';
              const snippetText = isDeleted
                ? 'Message deleted'
                : cleanBody || fallbackLabel;

              const canJump = Boolean(message.reply_to_id && onJumpToMessage && !isDeleted);

              return (
                <Pressable
                  disabled={!canJump}
                  accessibilityRole={canJump ? 'button' : undefined}
                  accessibilityLabel={canJump ? 'Jump to replied message' : undefined}
                  onPress={() => {
                    if (!message.reply_to_id || !onJumpToMessage) return;
                    hapticSelection();
                    onJumpToMessage(message.reply_to_id);
                  }}
                  onLongPress={() => onLongPress(message)}
                  delayLongPress={320}
                  style={({ pressed }) => [
                    styles.replyBox,
                    isOwn && styles.replyBoxOwn,
                    {
                      backgroundColor: isDark
                        ? 'rgba(255, 255, 255, 0.06)'
                        : 'rgba(15, 23, 42, 0.045)',
                    },
                    canJump && pressed && { opacity: 0.72 },
                  ]}>
                  <View
                    style={[
                      styles.replyAccentRail,
                      {
                        backgroundColor: isDeleted
                          ? theme.mutedText
                          : brandPalette.ultramarineBlue,
                      },
                    ]}
                  />
                  <View style={styles.replyContent}>
                    <View style={styles.replyHeaderRow}>
                      <CornerDownRight
                        size={11}
                        color={isDeleted ? theme.mutedText : theme.primary}
                        strokeWidth={2.2}
                      />
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.replySender,
                          {
                            color: isDeleted ? theme.mutedText : theme.primary,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        {preview.sender_name || 'Reply'}
                      </Text>
                    </View>
                    <View style={styles.replySnippetRow}>
                      {ReplyTypeIcon ? (
                        <ReplyTypeIcon
                          size={12}
                          color={theme.mutedText}
                          strokeWidth={1.9}
                        />
                      ) : null}
                      <Text
                        numberOfLines={2}
                        style={[
                          styles.replySnippet,
                          {
                            color: isDeleted ? theme.mutedText : theme.secondary,
                            fontStyle: isDeleted ? 'italic' : 'normal',
                            fontFamily: roofiTypography.fontFamily.body,
                          },
                        ]}>
                        {snippetText}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })() : null}

            {/* Message Text Bubble (iMessage right-aligned blue for own, elevated surface for incoming) */}
            {message.body && message.message_type !== 'poll' ? (
              <View
                style={[
                  styles.textBubble,
                  isOwn
                    ? [
                        styles.textBubbleOwn,
                        { backgroundColor: theme.primary },
                      ]
                    : [
                        styles.textBubbleOther,
                        {
                          backgroundColor: theme.surface,
                          borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
                          borderColor: theme.border,
                        },
                        !isDark && styles.cardShadow,
                      ],
                ]}>
                {renderFormattedBody(
                  message.body,
                  isOwn ? theme.onPrimary : theme.foreground,
                  isOwn ? '#FFF59D' : theme.primaryText,
                )}
              </View>
            ) : null}

            {/* Shared SRC Announcement Card (Autis Event/Card style) */}
            {message.message_type === 'announcement_share' &&
            message.shared_announcement_id ? (
              <PressableScale
                pressedScale={0.985}
                onPress={() => onOpenAnnouncement(message.shared_announcement_id!)}
                onLongPress={() => onLongPress(message)}
                delayLongPress={320}
                style={styles.fullWidth}>
                <View style={cardSurfaceStyle}>
                  <View style={styles.cardTagRow}>
                    <View style={styles.cardTagLeft}>
                      <Megaphone
                        size={16}
                        color={theme.primary}
                        strokeWidth={2.1}
                      />
                      <Text
                        style={[
                          styles.cardTagText,
                          {
                            color: theme.primary,
                            fontFamily: roofiTypography.fontFamily.display,
                          },
                        ]}>
                        SRC Notice
                      </Text>
                    </View>
                    <ChevronRight size={16} color={theme.mutedText} />
                  </View>
                  <Text
                    numberOfLines={2}
                    style={[
                      styles.cardTitle,
                      {
                        color: theme.foreground,
                        fontFamily: roofiTypography.fontFamily.display,
                      },
                    ]}>
                    {message.shared_announcement?.title || 'View Announcement'}
                  </Text>
                </View>
              </PressableScale>
            ) : null}

            {/* Attachments (Images, Videos, Audio, Documents) */}
            {message.attachments.map((att, idx) => {
              const url = chatMediaUrl(att.r2_key);
              if (!url) return null;

              if (att.mime_type.startsWith('image/')) {
                const thumbUrl = att.thumbnail_r2_key
                  ? chatMediaUrl(att.thumbnail_r2_key)
                  : null;
                const aspectRatio = clampMediaAspectRatio(
                  att.width,
                  att.height,
                  4 / 3,
                );
                return (
                  <PressableScale
                    key={`${att.r2_key}-${idx}`}
                    accessibilityRole="button"
                    accessibilityLabel="View full screen photo"
                    pressedScale={0.985}
                    onPress={() => onOpenImage(url)}
                    onLongPress={() => onLongPress(message)}
                    delayLongPress={320}
                    style={[
                      styles.mediaCardWrap,
                      !isDark && styles.cardShadow,
                    ]}>
                    <Image
                      source={{ uri: url }}
                      placeholder={thumbUrl ? { uri: thumbUrl } : undefined}
                      placeholderContentFit="cover"
                      transition={160}
                      style={[
                        styles.imagePreview,
                        {
                          aspectRatio,
                          backgroundColor: theme.surfaceSubtle,
                        },
                      ]}
                      contentFit="cover"
                    />
                  </PressableScale>
                );
              }

              if (att.mime_type.startsWith('video/')) {
                const thumbUrl = att.thumbnail_r2_key
                  ? chatMediaUrl(att.thumbnail_r2_key)
                  : null;
                return (
                  <VideoAttachmentCard
                    key={`${att.r2_key}-${idx}`}
                    uri={url}
                    thumbnailUrl={thumbUrl}
                    fileSize={att.file_size}
                    durationMs={att.duration_ms}
                    width={att.width}
                    height={att.height}
                    isDark={isDark}
                    onPress={() => {
                      stopActiveChatAudio();
                      setActiveVideoUri(url);
                    }}
                    onLongPress={() => onLongPress(message)}
                  />
                );
              }

              if (att.mime_type.startsWith('audio/')) {
                return (
                  <View key={`${att.r2_key}-${idx}`} style={styles.fullWidth}>
                    <AudioAttachmentRow attachment={att} />
                  </View>
                );
              }

              return (
                <PressableScale
                  key={`${att.r2_key}-${idx}`}
                  pressedScale={0.985}
                  onPress={() => setPreviewDoc(att)}
                  onLongPress={() => onLongPress(message)}
                  delayLongPress={320}
                  style={styles.fullWidth}>
                  <View style={[...cardSurfaceStyle, styles.docRow]}>
                    <View
                      style={[
                        styles.docIconBox,
                        { backgroundColor: brandPalette.ultramarineBlue },
                      ]}>
                      <FileText size={24} color="#FFFFFF" strokeWidth={1.9} />
                    </View>
                    <View style={styles.docInfo}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.docName,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        {att.file_name}
                      </Text>
                      <Text
                        style={[
                          styles.docSize,
                          {
                            color: theme.mutedText,
                            fontFamily: roofiTypography.fontFamily.mono,
                          },
                        ]}>
                        {formatFileSize(att.file_size)}
                      </Text>
                    </View>
                    <Pressable
                      hitSlop={10}
                      accessibilityRole="button"
                      accessibilityLabel="Download file"
                      onPress={(e) => {
                        e.stopPropagation();
                        void handleOpenDocument(att);
                      }}
                      style={({ pressed }) => ({
                        padding: 4,
                        opacity: pressed ? 0.6 : 1,
                      })}>
                      <Download size={17} color={theme.secondary} />
                    </Pressable>
                  </View>
                </PressableScale>
              );
            })}

            {/* Autis Interactive Poll Card */}
            {message.poll ? (
              <View style={[...cardSurfaceStyle, styles.pollCard]}>
                <View style={styles.pollHeader}>
                  <View style={styles.pollHeaderLeft}>
                    <BarChart3
                      size={16}
                      color={theme.primary}
                      strokeWidth={2.1}
                    />
                    <Text
                      style={[
                        styles.pollTagText,
                        {
                          color: theme.primary,
                          fontFamily: roofiTypography.fontFamily.display,
                        },
                      ]}>
                      Poll
                    </Text>
                  </View>
                  <Text
                    style={[
                      styles.pollVoteCount,
                      {
                        color: theme.mutedText,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    {message.poll.total_votes}{' '}
                    {message.poll.total_votes === 1 ? 'vote' : 'votes'}
                  </Text>
                </View>

                <Text
                  style={[
                    styles.pollQuestion,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.ui,
                    },
                  ]}>
                  {message.poll.question}
                </Text>

                <View style={styles.pollOptionsList}>
                  {message.poll.options.map((opt) => {
                    const count = message.poll?.counts?.[opt.id] ?? 0;
                    const total = message.poll?.total_votes ?? 0;
                    const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                    const selected =
                      message.poll?.my_votes?.includes(opt.id) ?? false;

                    return (
                      <PressableScale
                        key={opt.id}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                        accessibilityLabel={`${opt.label}${total > 0 ? `, ${pct}% (${count})` : ''}`}
                        pressedScale={0.985}
                        onPress={() => {
                          hapticSelection();
                          const current = message.poll?.my_votes ?? [];
                          const next = message.poll?.allow_multiple
                            ? selected
                              ? current.filter((v) => v !== opt.id)
                              : [...current, opt.id]
                            : [opt.id];
                          onVotePoll(message.poll!.id, next);
                        }}
                        style={[
                          styles.pollOption,
                          {
                            backgroundColor: theme.surfaceSubtle,
                            borderColor: selected
                              ? brandPalette.ultramarineBlue
                              : 'transparent',
                            borderWidth: selected ? 1.5 : 0,
                          },
                        ]}>
                        {pct > 0 ? (
                          <View
                            style={[
                              styles.pollOptionFill,
                              {
                                width: `${pct}%`,
                                backgroundColor: selected
                                  ? isDark
                                    ? 'rgba(30,69,251,0.28)'
                                    : 'rgba(30,69,251,0.12)'
                                  : isDark
                                    ? 'rgba(255,255,255,0.08)'
                                    : 'rgba(15,23,42,0.06)',
                              },
                            ]}
                          />
                        ) : null}

                        <View style={styles.pollOptionInner}>
                          <View style={styles.pollOptionLeft}>
                            {selected ? (
                              <View
                                style={[
                                  styles.pollCheckCircle,
                                  { backgroundColor: brandPalette.ultramarineBlue },
                                ]}>
                                <Check size={11} color="#FFFFFF" strokeWidth={2.6} />
                              </View>
                            ) : (
                              <View
                                style={[
                                  styles.pollRadioCircle,
                                  { borderColor: theme.border },
                                ]}
                              />
                            )}
                            <Text
                              style={[
                                styles.pollOptionLabel,
                                {
                                  color: selected
                                    ? brandPalette.ultramarineBlue
                                    : theme.foreground,
                                  fontFamily: roofiTypography.fontFamily.body,
                                  fontWeight: selected ? '600' : '400',
                                },
                              ]}>
                              {opt.label}
                            </Text>
                          </View>

                          {total > 0 ? (
                            <Text
                              style={[
                                styles.pollOptionPct,
                                {
                                  color: selected
                                    ? brandPalette.ultramarineBlue
                                    : theme.secondary,
                                  fontFamily: roofiTypography.fontFamily.body,
                                  fontWeight: selected ? '600' : '400',
                                },
                              ]}>
                              {pct}% · {count}
                            </Text>
                          ) : null}
                        </View>
                      </PressableScale>
                    );
                  })}
                </View>

                <Text
                  style={[
                    styles.pollFooter,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {(message.poll.my_votes?.length ?? 0) > 0
                    ? 'You voted · Tap another option to change'
                    : message.poll.is_anonymous
                      ? 'Anonymous poll · Tap an option to vote'
                      : 'Tap an option to vote'}
                </Text>
              </View>
            ) : null}
          </>
        )}

        {/* Reaction Pills */}
        {!message.deleted_at && message.reactions.length > 0 ? (
          <View style={[styles.reactionsRow, isOwn && styles.reactionsRowOwn]}>
            {message.reactions.map((rx) => (
              <PressableScale
                key={rx.emoji}
                accessibilityRole="button"
                accessibilityState={{ selected: rx.reacted_by_me }}
                accessibilityLabel={`${rx.emoji} ${rx.count}`}
                pressedScale={0.9}
                hitSlop={7}
                onPress={() => {
                  hapticSelection();
                  onToggleReaction(message.id, rx.emoji);
                }}
                style={[
                  styles.reactionPill,
                  {
                    backgroundColor: rx.reacted_by_me
                      ? brandPalette.ultramarineBlue
                      : theme.surface,
                    borderWidth: !rx.reacted_by_me && isDark ? 1 : 0,
                    borderColor: theme.border,
                  },
                  !isDark && !rx.reacted_by_me && styles.reactionShadow,
                ]}>
                <Text style={styles.reactionEmoji}>{rx.emoji}</Text>
                <Text
                  style={[
                    styles.reactionCount,
                    {
                      color: rx.reacted_by_me ? '#FFFFFF' : theme.foreground,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  {rx.count}
                </Text>
              </PressableScale>
            ))}
          </View>
        ) : null}
      </View>

      {activeVideoUri ? (
        <VideoModal
          uri={activeVideoUri}
          visible={Boolean(activeVideoUri)}
          onClose={() => setActiveVideoUri(null)}
        />
      ) : null}

      {previewDoc ? (
        <DocumentPreviewModal
          attachment={previewDoc}
          onDownload={(att) => {
            setPreviewDoc(null);
            // Allow iOS pageSheet Modal dismissal to complete before presenting UIActivityViewController
            if (Platform.OS === 'ios') {
              setTimeout(() => void handleOpenDocument(att), 240);
            } else {
              void handleOpenDocument(att);
            }
          }}
          onClose={() => setPreviewDoc(null)}
        />
      ) : null}
          </Pressable>
        </Animated.View>
      </GestureDetector>
    </View>
  );
});

const styles = StyleSheet.create({
  swipeContainer: {
    position: 'relative',
    overflow: 'hidden',
  },
  swipeReplyAnchor: {
    position: 'absolute',
    right: 16,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  swipeReplyBadge: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 16,
    gap: 10,
  },
  rowOwn: {
    justifyContent: 'flex-end',
    paddingLeft: 56,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 2,
  },
  avatarSpacer: {
    width: 38,
  },
  avatarImg: {
    width: 38,
    height: 38,
  },
  avatarInitial: {
    fontSize: 15,
  },
  contentCol: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 4,
  },
  contentColOwn: {
    alignItems: 'flex-end',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    flexWrap: 'wrap',
    gap: 8,
  },
  headerRowOwn: {
    justifyContent: 'flex-end',
  },
  senderName: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  roleInline: {
    fontSize: 11.5,
    opacity: 0.85,
  },
  timeStamp: {
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
  textBubble: {
    maxWidth: '94%',
    borderRadius: 20,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 9,
  },
  textBubbleOwn: {
    borderBottomRightRadius: 6,
  },
  textBubbleOther: {
    borderBottomLeftRadius: 6,
  },
  bodyText: {
    fontSize: 15,
    lineHeight: 21,
  },
  deletedText: {
    fontSize: 13.5,
    fontStyle: 'italic',
  },
  fullWidth: {
    width: '100%',
  },
  surfaceCard: {
    width: '100%',
    borderRadius: 20,
    borderCurve: 'continuous',
    padding: 14,
    gap: 8,
    marginTop: 3,
  },
  cardShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.06,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 3 },
      },
      android: {
        elevation: 2,
      },
    }),
  },
  replyBox: {
    alignSelf: 'flex-start',
    maxWidth: '94%',
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 9,
    borderRadius: 12,
    borderCurve: 'continuous',
    paddingVertical: 7,
    paddingLeft: 8,
    paddingRight: 12,
    marginBottom: 4,
  },
  replyBoxOwn: {
    alignSelf: 'flex-end',
  },
  replyAccentRail: {
    width: 3,
    borderRadius: 2,
    alignSelf: 'stretch',
  },
  replyContent: {
    flexShrink: 1,
    gap: 2,
  },
  replyHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  replySender: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600',
  },
  replySnippetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  replySnippet: {
    fontSize: 12.5,
    lineHeight: 17,
    flexShrink: 1,
  },
  cardTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTagLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardTagText: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontSize: 15,
    lineHeight: 20,
  },
  mediaCardWrap: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    marginTop: 3,
  },
  imagePreview: {
    width: '100%',
    maxHeight: 320,
    borderRadius: 20,
    borderCurve: 'continuous',
  },
  videoCard: {
    width: '100%',
    maxHeight: 320,
    borderRadius: 20,
    borderCurve: 'continuous',
    backgroundColor: '#111318',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    marginTop: 3,
  },
  videoPlayOrb: {
    width: 56,
    height: 56,
  },
  videoPlayOrbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingLeft: 2,
  },
  videoBadgePill: {
    position: 'absolute',
    left: 10,
    bottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(15, 17, 21, 0.62)',
  },
  videoBadgeText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    lineHeight: 14,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  audioPlayBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioTrackWrap: {
    flex: 1,
    gap: 5,
  },
  audioTrackBg: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
  },
  audioTrackFill: {
    height: 5,
    borderRadius: 3,
  },
  audioDuration: {
    fontSize: 11,
  },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 6,
    paddingRight: 16,
    gap: 12,
  },
  docIconBox: {
    width: 54,
    height: 54,
    borderRadius: 14,
    borderCurve: 'continuous',
    alignItems: 'center',
    justifyContent: 'center',
  },
  docInfo: {
    flex: 1,
    gap: 2,
  },
  docName: {
    fontSize: 14,
    fontWeight: '600',
  },
  docSize: {
    fontSize: 11,
  },
  pollCard: {
    padding: 15,
    gap: 12,
  },
  pollHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  pollHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pollTagText: {
    fontSize: 14,
    lineHeight: 18,
    letterSpacing: -0.2,
  },
  pollVoteCount: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  pollQuestion: {
    fontSize: 16,
    fontWeight: '600',
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  pollOptionsList: {
    gap: 8,
  },
  pollOption: {
    minHeight: 44,
    borderRadius: 13,
    borderCurve: 'continuous',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  pollOptionFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  pollOptionInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 10,
  },
  pollOptionLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
  },
  pollCheckCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pollRadioCircle: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
  },
  pollOptionLabel: {
    flex: 1,
    fontSize: 14,
  },
  pollOptionPct: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  pollFooter: {
    fontSize: 11.5,
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 4,
  },
  reactionsRowOwn: {
    justifyContent: 'flex-end',
  },
  reactionPill: {
    minHeight: 30,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  reactionShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.06,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
      },
      android: {
        elevation: 1,
      },
    }),
  },
  reactionEmoji: {
    fontSize: 13.5,
  },
  reactionCount: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  videoModalBackdrop: {
    flex: 1,
    backgroundColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoCloseBtn: {
    position: 'absolute',
    top: 52,
    right: 20,
    zIndex: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoPlayer: {
    width: '100%',
    height: '70%',
  },
  docPreviewContainer: {
    flex: 1,
  },
  docPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  docPreviewTitleWrap: {
    flex: 1,
    gap: 2,
  },
  docPreviewTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  docPreviewSubtitle: {
    fontSize: 12,
  },
  docPreviewActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  docPreviewIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docPreviewBody: {
    flex: 1,
  },
  docPreviewWebView: {
    flex: 1,
  },
  docPreviewLoadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  docPreviewFallback: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    gap: 10,
  },
  docPreviewFallbackIcon: {
    width: 60,
    height: 60,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  docPreviewFallbackTitle: {
    fontSize: 17,
    fontWeight: '600',
  },
  docPreviewFallbackHint: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  docPreviewDownloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    marginTop: 8,
  },
  docPreviewDownloadBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
