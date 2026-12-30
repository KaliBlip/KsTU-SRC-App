import { useAudioPlayer, useAudioPlayerStatus } from 'expo-audio';
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import * as Sharing from 'expo-sharing';
import { useVideoPlayer, VideoView } from 'expo-video';
import {
  CheckCircle2,
  Download,
  FileText,
  Megaphone,
  Pause,
  Pin,
  Play,
  Video as VideoIcon,
  X,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ChatAttachment, ChatMessage } from '@/api/chat';
import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import {
  getActiveChatAudioKey,
  setActiveChatAudioKey,
  subscribeActiveChatAudio,
} from '@/lib/chat-audio-coordinator';
import { chatMediaUrl, userImageUrl } from '@/lib/format';
import { toast } from '@/lib/toast';
import { useTheme } from '@/theme/useTheme';

type Props = {
  message: ChatMessage;
  isOwn: boolean;
  onLongPress: (message: ChatMessage) => void;
  onToggleReaction: (messageId: number, emoji: string) => void;
  onVotePoll: (pollId: number, optionIds: string[]) => void;
  onOpenImage: (uri: string) => void;
  onOpenAnnouncement: (announcementId: number) => void;
};

function roleBadgeLabel(message: ChatMessage): string | null {
  if (message.sender_invite_role === 'co_moderator') return 'Invited Co-Mod';
  if (message.sender_invite_role === 'speaker') return 'Invited Speaker';
  switch (message.sender_role) {
    case 'admin':
      return 'Admin';
    case 'exec':
      return 'SRC Exec';
    case 'faculty_exec':
      return 'Faculty Exec';
    case 'dept_exec':
      return 'Dept Exec';
    case 'program_exec':
      return 'Program Exec';
    default:
      return null;
  }
}

function formatMs(ms?: number | null): string {
  const sec = Math.max(0, Math.floor((ms ?? 0) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return 'File';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

function ActiveAudioAttachmentRow({
  uri,
  attachment,
  isOwn,
}: {
  uri: string;
  attachment: ChatAttachment;
  isOwn: boolean;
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

  const togglePlay = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (status.didJustFinish || (status.duration > 0 && status.currentTime >= status.duration - 0.1)) {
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
        accessibilityLabel={status.playing ? 'Pause voice note' : 'Play voice note'}
        style={[
          styles.audioPlayBtn,
          {
            backgroundColor: isOwn
              ? 'rgba(255,255,255,0.22)'
              : brandPalette.ultramarineBlue,
          },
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
        <View
          style={[
            styles.audioTrackBg,
            {
              backgroundColor: isOwn
                ? 'rgba(255,255,255,0.25)'
                : theme.border,
            },
          ]}>
          <View
            style={[
              styles.audioTrackFill,
              {
                width: `${Math.round(progress * 100)}%`,
                backgroundColor: isOwn
                  ? '#FFFFFF'
                  : brandPalette.ultramarineBlue,
              },
            ]}
          />
        </View>
        <Text
          style={[
            styles.audioDuration,
            {
              color: isOwn ? 'rgba(255,255,255,0.85)' : theme.mutedText,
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

function AudioAttachmentRow({
  attachment,
  isOwn,
}: {
  attachment: ChatAttachment;
  isOwn: boolean;
}) {
  const theme = useTheme();
  const uri = chatMediaUrl(attachment.r2_key) ?? '';
  const audioKey = attachment.r2_key;
  const [activeKey, setActiveKey] = useState<string | null>(getActiveChatAudioKey);

  useEffect(() => {
    return subscribeActiveChatAudio(setActiveKey);
  }, []);

  if (activeKey === audioKey && uri) {
    return <ActiveAudioAttachmentRow uri={uri} attachment={attachment} isOwn={isOwn} />;
  }

  return (
    <View style={styles.audioRow}>
      <Pressable
        onPress={() => {
          if (!uri) return;
          setActiveChatAudioKey(audioKey);
        }}
        accessibilityLabel="Play voice note"
        style={[
          styles.audioPlayBtn,
          {
            backgroundColor: isOwn
              ? 'rgba(255,255,255,0.22)'
              : brandPalette.ultramarineBlue,
          },
        ]}>
        <Play size={16} color="#FFFFFF" />
      </Pressable>

      <View style={styles.audioTrackWrap}>
        <View
          style={[
            styles.audioTrackBg,
            {
              backgroundColor: isOwn
                ? 'rgba(255,255,255,0.25)'
                : theme.border,
            },
          ]}>
          <View style={[styles.audioTrackFill, { width: '0%' }]} />
        </View>
        <Text
          style={[
            styles.audioDuration,
            {
              color: isOwn ? 'rgba(255,255,255,0.85)' : theme.mutedText,
              fontFamily: roofiTypography.fontFamily.mono,
            },
          ]}>
          {formatMs(attachment.duration_ms ?? 0)}
        </Text>
      </View>
    </View>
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

export const ChatMessageBubble = React.memo(function ChatMessageBubble({
  message,
  isOwn,
  onLongPress,
  onToggleReaction,
  onVotePoll,
  onOpenImage,
  onOpenAnnouncement,
}: Props) {
  const theme = useTheme();
  const [activeVideoUri, setActiveVideoUri] = useState<string | null>(null);
  const badge = roleBadgeLabel(message);
  const avatarUrl = userImageUrl(message.sender_avatar);

  const handleOpenDocument = async (att: ChatAttachment) => {
    const url = chatMediaUrl(att.r2_key);
    if (!url) return;
    try {
      const safeName = att.file_name.replace(/[^a-zA-Z0-9._-]/g, '_') || 'attachment';
      const destination = new File(Paths.cache, `${message.id}_${safeName}`);
      const downloaded = await File.downloadFileAsync(url, destination, {
        idempotent: true,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(downloaded.uri, {
          mimeType: att.mime_type,
          dialogTitle: att.file_name,
        });
      }
    } catch {
      toast.error('Could not download attachment.');
    }
  };

  const bubbleBg = isOwn ? brandPalette.ultramarineBlue : theme.surface;
  const textColor = isOwn ? '#FFFFFF' : theme.foreground;
  const subtleTextColor = isOwn ? 'rgba(255,255,255,0.78)' : theme.mutedText;

  if (message.deleted_at) {
    return (
      <View style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}>
        <View
          style={[
            styles.deletedBubble,
            {
              backgroundColor: theme.surfaceSubtle,
              borderColor: theme.border,
            },
          ]}>
          <Text
            style={[
              styles.deletedText,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {message.delete_reason || 'Message deleted'}
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, isOwn ? styles.rowOwn : styles.rowOther]}>
      {!isOwn ? (
        avatarUrl ? (
          <Image source={{ uri: avatarUrl }} style={styles.avatar} contentFit="cover" />
        ) : (
          <View
            style={[
              styles.avatarFallback,
              { backgroundColor: brandPalette.chineseBlack },
            ]}>
            <Text style={styles.avatarInitial}>
              {(message.sender_name || 'S').charAt(0).toUpperCase()}
            </Text>
          </View>
        )
      ) : null}

      <Pressable
        onLongPress={() => onLongPress(message)}
        style={[
          styles.bubble,
          {
            backgroundColor: bubbleBg,
            borderColor: isOwn ? 'transparent' : theme.border,
            borderWidth: isOwn ? 0 : StyleSheet.hairlineWidth,
          },
        ]}>
        {/* Sender header */}
        {!isOwn || message.is_pinned ? (
          <View style={styles.senderHeader}>
            {!isOwn ? (
              <Text
                numberOfLines={1}
                style={[
                  styles.senderName,
                  {
                    color: theme.primary,
                    fontFamily: roofiTypography.fontFamily.ui,
                  },
                ]}>
                {message.sender_name}
              </Text>
            ) : null}
            {badge ? (
              <View
                style={[
                  styles.rolePill,
                  {
                    backgroundColor: isOwn
                      ? 'rgba(255,255,255,0.2)'
                      : theme.personal.surface,
                  },
                ]}>
                <Text
                  style={[
                    styles.rolePillText,
                    {
                      color: isOwn ? '#FFFFFF' : theme.personal.ink,
                      fontFamily: roofiTypography.fontFamily.mono,
                    },
                  ]}>
                  {badge}
                </Text>
              </View>
            ) : null}
            {message.is_pinned ? (
              <Pin
                size={12}
                color={isOwn ? '#F9D601' : theme.warning}
                strokeWidth={2.2}
              />
            ) : null}
          </View>
        ) : null}

        {/* Reply preview */}
        {message.reply_to_preview ? (
          <View
            style={[
              styles.replyBox,
              {
                backgroundColor: isOwn
                  ? 'rgba(255,255,255,0.14)'
                  : theme.surfaceSubtle,
                borderLeftColor: isOwn ? '#F9D601' : brandPalette.ultramarineBlue,
              },
            ]}>
            <Text
              numberOfLines={1}
              style={[
                styles.replyAuthor,
                {
                  color: isOwn ? '#F9D601' : theme.primary,
                  fontFamily: roofiTypography.fontFamily.ui,
                },
              ]}>
              {message.reply_to_preview.sender_name}
            </Text>
            <Text
              numberOfLines={2}
              style={[
                styles.replyBody,
                {
                  color: isOwn ? 'rgba(255,255,255,0.85)' : theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              {message.reply_to_preview.body || message.reply_to_preview.message_type}
            </Text>
          </View>
        ) : null}

        {/* Attachments */}
        {message.attachments.map((att, idx) => {
          const uri = chatMediaUrl(att.r2_key);
          if (!uri) return null;

          if (message.message_type === 'image' || att.mime_type.startsWith('image/')) {
            return (
              <Pressable
                key={`${att.r2_key}-${idx}`}
                onPress={() => onOpenImage(uri)}
                style={styles.imageWrap}>
                <Image
                  source={{ uri }}
                  style={styles.imagePreview}
                  contentFit="cover"
                />
              </Pressable>
            );
          }

          if (message.message_type === 'video' || att.mime_type.startsWith('video/')) {
            return (
              <Pressable
                key={`${att.r2_key}-${idx}`}
                onPress={() => setActiveVideoUri(uri)}
                style={[
                  styles.videoCard,
                  {
                    backgroundColor: isOwn
                      ? 'rgba(0,0,0,0.28)'
                      : theme.surfaceSubtle,
                  },
                ]}>
                <VideoIcon size={22} color={textColor} />
                <View style={styles.fileMeta}>
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.fileName,
                      { color: textColor, fontFamily: roofiTypography.fontFamily.ui },
                    ]}>
                    {att.file_name || 'Video clip'}
                  </Text>
                  <Text
                    style={[
                      styles.fileSize,
                      { color: subtleTextColor, fontFamily: roofiTypography.fontFamily.mono },
                    ]}>
                    Tap to play · {formatBytes(att.file_size)}
                  </Text>
                </View>
                <Play size={18} color={textColor} />
              </Pressable>
            );
          }

          if (message.message_type === 'audio' || att.mime_type.startsWith('audio/')) {
            return (
              <AudioAttachmentRow
                key={`${att.r2_key}-${idx}`}
                attachment={att}
                isOwn={isOwn}
              />
            );
          }

          return (
            <Pressable
              key={`${att.r2_key}-${idx}`}
              onPress={() => void handleOpenDocument(att)}
              style={[
                styles.fileCard,
                {
                  backgroundColor: isOwn
                    ? 'rgba(255,255,255,0.16)'
                    : theme.surfaceSubtle,
                },
              ]}>
              <FileText size={20} color={textColor} />
              <View style={styles.fileMeta}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.fileName,
                    { color: textColor, fontFamily: roofiTypography.fontFamily.ui },
                  ]}>
                  {att.file_name}
                </Text>
                <Text
                  style={[
                    styles.fileSize,
                    { color: subtleTextColor, fontFamily: roofiTypography.fontFamily.mono },
                  ]}>
                  {formatBytes(att.file_size)}
                </Text>
              </View>
              <Download size={16} color={subtleTextColor} />
            </Pressable>
          );
        })}

        {/* Shared Announcement */}
        {message.shared_announcement ? (
          <Pressable
            onPress={() => onOpenAnnouncement(message.shared_announcement!.id)}
            style={[
              styles.sharedCard,
              {
                backgroundColor: isOwn
                  ? 'rgba(255,255,255,0.15)'
                  : theme.personal.surface,
              },
            ]}>
            <View style={styles.sharedHeader}>
              <Megaphone
                size={14}
                color={isOwn ? '#F9D601' : theme.personal.ink}
              />
              <Text
                style={[
                  styles.sharedTag,
                  {
                    color: isOwn ? '#F9D601' : theme.personal.ink,
                    fontFamily: roofiTypography.fontFamily.mono,
                  },
                ]}>
                SRC ANNOUNCEMENT
              </Text>
            </View>
            <Text
              numberOfLines={2}
              style={[
                styles.sharedTitle,
                { color: textColor, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              {message.shared_announcement.title}
            </Text>
          </Pressable>
        ) : null}

        {/* Poll */}
        {message.poll ? (
          <View style={styles.pollContainer}>
            <Text
              style={[
                styles.pollQuestion,
                { color: textColor, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              {message.poll.question}
            </Text>
            {message.poll.options.map((opt) => {
              const count = Number(message.poll?.counts?.[opt.id] ?? 0);
              const total = Number(message.poll?.total_votes ?? 0);
              const pct = total > 0 ? Math.round((count / total) * 100) : 0;
              const voted = message.poll?.my_votes?.includes(opt.id) ?? false;

              const handleVote = () => {
                if (!message.poll) return;
                if (message.poll.allow_multiple) {
                  const current = new Set(message.poll.my_votes ?? []);
                  if (current.has(opt.id)) current.delete(opt.id);
                  else current.add(opt.id);
                  onVotePoll(message.poll.id, Array.from(current));
                } else {
                  onVotePoll(message.poll.id, voted ? [] : [opt.id]);
                }
              };

              return (
                <Pressable
                  key={opt.id}
                  onPress={handleVote}
                  style={[
                    styles.pollOption,
                    {
                      borderColor: voted
                        ? isOwn
                          ? '#F9D601'
                          : brandPalette.ultramarineBlue
                        : isOwn
                          ? 'rgba(255,255,255,0.28)'
                          : theme.border,
                      backgroundColor: isOwn
                        ? 'rgba(255,255,255,0.08)'
                        : theme.surfaceSubtle,
                    },
                  ]}>
                  <View
                    style={[
                      styles.pollProgress,
                      {
                        width: `${pct}%`,
                        backgroundColor: isOwn
                          ? 'rgba(255,255,255,0.18)'
                          : theme.personal.surface,
                      },
                    ]}
                  />
                  <View style={styles.pollOptionContent}>
                    <View style={styles.pollOptionLeft}>
                      {voted ? (
                        <CheckCircle2
                          size={15}
                          color={isOwn ? '#F9D601' : brandPalette.ultramarineBlue}
                        />
                      ) : null}
                      <Text
                        style={[
                          styles.pollOptionLabel,
                          { color: textColor, fontFamily: roofiTypography.fontFamily.body },
                        ]}>
                        {opt.label}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.pollPct,
                        { color: subtleTextColor, fontFamily: roofiTypography.fontFamily.mono },
                      ]}>
                      {pct}%
                    </Text>
                  </View>
                </Pressable>
              );
            })}
            <Text
              style={[
                styles.pollMeta,
                { color: subtleTextColor, fontFamily: roofiTypography.fontFamily.mono },
              ]}>
              {message.poll.total_votes} vote{message.poll.total_votes === 1 ? '' : 's'}
              {message.poll.is_anonymous ? ' · Anonymous' : ''}
            </Text>
          </View>
        ) : null}

        {/* Text body */}
        {message.body && message.message_type !== 'poll' ? (
          <Text
            style={[
              styles.bodyText,
              { color: textColor, fontFamily: roofiTypography.fontFamily.body },
            ]}>
            {message.body}
          </Text>
        ) : null}

        {/* Reactions + timestamp footer */}
        <View style={styles.footerRow}>
          {message.reactions.length > 0 ? (
            <View style={styles.reactionsRow}>
              {message.reactions.map((r) => (
                <Pressable
                  key={r.emoji}
                  onPress={() => onToggleReaction(message.id, r.emoji)}
                  style={[
                    styles.reactionPill,
                    {
                      backgroundColor: r.reacted_by_me
                        ? isOwn
                          ? 'rgba(255,255,255,0.28)'
                          : theme.personal.surface
                        : isOwn
                          ? 'rgba(255,255,255,0.12)'
                          : theme.surfaceSubtle,
                    },
                  ]}>
                  <Text style={styles.reactionText}>
                    {r.emoji} {r.count}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View />
          )}
          <Text
            style={[
              styles.timeText,
              { color: subtleTextColor, fontFamily: roofiTypography.fontFamily.mono },
            ]}>
            {formatTime(message.created_at)}
          </Text>
        </View>
      </Pressable>

      {activeVideoUri ? (
        <VideoModal
          uri={activeVideoUri}
          visible={Boolean(activeVideoUri)}
          onClose={() => setActiveVideoUri(null)}
        />
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    marginBottom: 10,
    paddingHorizontal: roofiSpacing[3],
    gap: 8,
  },
  rowOwn: {
    justifyContent: 'flex-end',
  },
  rowOther: {
    justifyContent: 'flex-start',
  },
  avatar: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
  avatarFallback: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  bubble: {
    maxWidth: '80%',
    borderRadius: roofiRadii.xl,
    borderCurve: 'continuous',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 6,
  },
  deletedBubble: {
    borderRadius: roofiRadii.xl,
    borderWidth: 1,
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: roofiSpacing[2],
  },
  deletedText: {
    fontSize: 13,
    fontStyle: 'italic',
  },
  senderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  senderName: {
    fontSize: 12.5,
    fontWeight: '600',
    flexShrink: 1,
  },
  rolePill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
  },
  rolePillText: {
    fontSize: 10,
    fontWeight: '600',
  },
  replyBox: {
    borderLeftWidth: 3,
    borderRadius: roofiRadii.md,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  replyAuthor: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  replyBody: {
    fontSize: 12,
  },
  imageWrap: {
    borderRadius: roofiRadii.lg,
    overflow: 'hidden',
  },
  imagePreview: {
    width: 220,
    height: 180,
    borderRadius: roofiRadii.lg,
  },
  videoCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: roofiRadii.lg,
    minWidth: 210,
  },
  fileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: roofiRadii.lg,
    minWidth: 210,
  },
  fileMeta: {
    flex: 1,
    gap: 2,
  },
  fileName: {
    fontSize: 13,
  },
  fileSize: {
    fontSize: 11,
  },
  audioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minWidth: 200,
    paddingVertical: 2,
  },
  audioPlayBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioTrackWrap: {
    flex: 1,
    gap: 4,
  },
  audioTrackBg: {
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
  },
  audioTrackFill: {
    height: '100%',
    borderRadius: 2,
  },
  audioDuration: {
    fontSize: 11,
  },
  sharedCard: {
    borderRadius: roofiRadii.lg,
    padding: 10,
    gap: 4,
    minWidth: 210,
  },
  sharedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  sharedTag: {
    fontSize: 10,
    fontWeight: '700',
  },
  sharedTitle: {
    fontSize: 13.5,
  },
  pollContainer: {
    minWidth: 225,
    gap: 6,
  },
  pollQuestion: {
    fontSize: 14.5,
    fontWeight: '600',
  },
  pollOption: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: roofiRadii.md,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: 'center',
  },
  pollProgress: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  pollOptionContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    gap: 8,
  },
  pollOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  pollOptionLabel: {
    fontSize: 13,
    flexShrink: 1,
  },
  pollPct: {
    fontSize: 11.5,
  },
  pollMeta: {
    fontSize: 11,
  },
  bodyText: {
    fontSize: 14.5,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  reactionsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    flex: 1,
  },
  reactionPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
  },
  reactionText: {
    fontSize: 12,
  },
  timeText: {
    fontSize: 10.5,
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
});
