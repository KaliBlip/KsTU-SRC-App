import { router } from 'expo-router';
import {
  BellOff,
  Building2,
  ChevronRight,
  Clock,
  GraduationCap,
  Layers,
  Lock,
  Megaphone,
  ShieldCheck,
  Users,
} from 'lucide-react-native';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated from 'react-native-reanimated';

import type { ChatChannel, ChatScope } from '@/api/chat';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  BottomTabInset,
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useChatChannels } from '@/hooks/use-chat';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { useScrollHeader } from '@/hooks/use-scroll-header';
import { useTheme } from '@/theme/useTheme';

function scopeMeta(scope: ChatScope) {
  switch (scope) {
    case 'general':
      return { label: 'Campus-Wide', Icon: Megaphone };
    case 'faculty':
      return { label: 'Faculty', Icon: Building2 };
    case 'department':
      return { label: 'Department', Icon: Layers };
    case 'program':
    default:
      return { label: 'Programme', Icon: GraduationCap };
  }
}

function formatChatTime(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const now = new Date();
  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();
  if (sameDay) {
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export default function ChatsScreen() {
  const theme = useTheme();
  const channelsQuery = useChatChannels();
  const { refreshing, onRefresh } = useManualRefresh(() =>
    channelsQuery.refetch(),
  );
  const { topInset, onScroll, animatedStyle } = useScrollHeader();

  const channels = channelsQuery.data ?? [];

  const renderChannel = (ch: ChatChannel) => {
    const { label, Icon } = scopeMeta(ch.scope);
    const hasUnread = Number(ch.unread_count) > 0;
    const isMuted = ch.notification_level === 'muted';

    return (
      <Pressable
        key={ch.id}
        onPress={() =>
          router.push({
            pathname: '/(app)/chat/[channelId]',
            params: { channelId: ch.id },
          } as never)
        }
        style={({ pressed }) => [pressed && styles.pressed]}>
        <SurfaceCard style={styles.card}>
          <View style={styles.cardRow}>
            <View
              style={[
                styles.iconBadge,
                {
                  backgroundColor:
                    ch.scope === 'general'
                      ? theme.personal.surface
                      : theme.surfaceSubtle,
                },
              ]}>
              <Icon
                size={21}
                color={
                  ch.scope === 'general' ? theme.personal.ink : theme.foreground
                }
                strokeWidth={1.9}
              />
            </View>

            <View style={styles.cardBody}>
              <View style={styles.topLine}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.channelName,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.display,
                    },
                  ]}>
                  {ch.name}
                </Text>
                <Text
                  style={[
                    styles.timeLabel,
                    {
                      color: hasUnread ? theme.primary : theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.mono,
                    },
                  ]}>
                  {formatChatTime(ch.last_message_at)}
                </Text>
              </View>

              <View style={styles.metaLine}>
                <Text
                  style={[
                    styles.scopeTag,
                    {
                      color: theme.secondary,
                      fontFamily: roofiTypography.fontFamily.mono,
                    },
                  ]}>
                  {label} · {ch.member_count.toLocaleString()}
                </Text>
                {ch.posting_mode === 'executives_only' ? (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: theme.gold.surface },
                    ]}>
                    <ShieldCheck size={11} color={theme.gold.ink} />
                    <Text
                      style={[
                        styles.statusPillText,
                        {
                          color: theme.gold.ink,
                          fontFamily: roofiTypography.fontFamily.mono,
                        },
                      ]}>
                      Execs only
                    </Text>
                  </View>
                ) : null}
                {ch.posting_mode === 'locked' ? (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: theme.errorSurface },
                    ]}>
                    <Lock size={11} color={theme.error} />
                    <Text
                      style={[
                        styles.statusPillText,
                        {
                          color: theme.error,
                          fontFamily: roofiTypography.fontFamily.mono,
                        },
                      ]}>
                      Locked
                    </Text>
                  </View>
                ) : null}
                {ch.slow_mode_seconds > 0 ? (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: theme.surfaceSubtle },
                    ]}>
                    <Clock size={11} color={theme.secondary} />
                    <Text
                      style={[
                        styles.statusPillText,
                        {
                          color: theme.secondary,
                          fontFamily: roofiTypography.fontFamily.mono,
                        },
                      ]}>
                      {ch.slow_mode_seconds}s
                    </Text>
                  </View>
                ) : null}
                {ch.my_invite_role ? (
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: theme.personal.surface },
                    ]}>
                    <Text
                      style={[
                        styles.statusPillText,
                        {
                          color: theme.personal.ink,
                          fontFamily: roofiTypography.fontFamily.mono,
                        },
                      ]}>
                      Invited
                    </Text>
                  </View>
                ) : null}
              </View>

              <View style={styles.previewRow}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.previewText,
                    {
                      color: hasUnread ? theme.foreground : theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                      fontWeight: hasUnread ? '600' : '400',
                    },
                  ]}>
                  {ch.last_message_preview || ch.description || 'No messages yet'}
                </Text>

                <View style={styles.rightIndicators}>
                  {isMuted ? (
                    <BellOff size={14} color={theme.mutedText} />
                  ) : null}
                  {hasUnread ? (
                    <View
                      style={[
                        styles.unreadBadge,
                        { backgroundColor: brandPalette.ultramarineBlue },
                      ]}>
                      <Text
                        style={[
                          styles.unreadText,
                          { fontFamily: roofiTypography.fontFamily.mono },
                        ]}>
                        {ch.unread_count > 99 ? '99+' : ch.unread_count}
                      </Text>
                    </View>
                  ) : (
                    <ChevronRight size={16} color={theme.mutedText} />
                  )}
                </View>
              </View>
            </View>
          </View>
        </SurfaceCard>
      </Pressable>
    );
  };

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        animatedStyle={animatedStyle}
        title="Group Chats"
        subtitle="SRC · Faculty · Dept · Programme"
      />

      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.content,
          { paddingTop: topInset + 12, paddingBottom: BottomTabInset + 24 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            progressViewOffset={topInset}
          />
        }>
        {channelsQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : channelsQuery.isError ? (
          <ErrorRetryState
            message={channelsQuery.error?.message || 'Could not load chats.'}
            onRetry={() => void channelsQuery.refetch()}
          />
        ) : channels.length === 0 ? (
          <EmptyState
            title="No group chats available"
            description="Complete your academic profile to join your Faculty, Department, and Programme group chats."
          />
        ) : (
          <View style={styles.list}>
            <View
              style={[
                styles.hintBanner,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              <Users size={15} color={theme.secondary} />
              <Text
                style={[
                  styles.hintText,
                  {
                    color: theme.secondary,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}>
                You are automatically placed in your official KsTU groups based on your student profile.
              </Text>
            </View>

            {channels.map(renderChannel)}
          </View>
        )}
      </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  content: {
    paddingHorizontal: roofiSpacing[4],
    gap: roofiSpacing[3],
  },
  center: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  list: {
    gap: roofiSpacing[3],
  },
  hintBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: roofiRadii.xl,
  },
  hintText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 17,
  },
  card: {
    padding: roofiSpacing[4],
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  iconBadge: {
    width: 48,
    height: 48,
    borderRadius: roofiRadii.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  channelName: {
    flex: 1,
    fontSize: 15.5,
  },
  timeLabel: {
    fontSize: 11,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  scopeTag: {
    fontSize: 11.5,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: roofiRadii.pill,
  },
  statusPillText: {
    fontSize: 10,
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 2,
  },
  previewText: {
    flex: 1,
    fontSize: 13.5,
  },
  rightIndicators: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: 11,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.78,
  },
});
