import { router } from 'expo-router';
import {
  BellOff,
  Building2,
  Clock,
  GraduationCap,
  Layers,
  Lock,
  Megaphone,
  Search,
  ShieldCheck,
  Users,
  X,
} from '@/components/ui/icons';
import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  FadeIn,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  useReducedMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { ChatChannel, ChatScope } from '@/api/chat';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { LiquidGlassSurface } from '@/components/ui/LiquidGlassSurface';
import { PressableScale } from '@/components/ui/PressableScale';
import { TopScrollEdgeBlur } from '@/components/ui/TopScrollEdgeBlur';
import {
  BottomTabInset,
  brandPalette,
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useChatChannels } from '@/hooks/use-chat';
import { useManualRefresh } from '@/hooks/use-manual-refresh';
import { hapticSelection } from '@/lib/haptics';
import { useTabScrollToTop } from '@/lib/tab-scroll-top';
import { useTheme } from '@/theme/useTheme';

function scopeVisual(scope: ChatScope, isDark: boolean) {
  switch (scope) {
    case 'general':
      return {
        label: 'Campus-Wide',
        Icon: Megaphone,
        bg: brandPalette.ultramarineBlue,
        fg: '#FFFFFF',
      };
    case 'faculty':
      return {
        label: 'Faculty',
        Icon: Building2,
        bg: isDark ? '#1D2B4A' : '#0F2557',
        fg: '#FFFFFF',
      };
    case 'department':
      return {
        label: 'Department',
        Icon: Layers,
        bg: isDark ? '#1E3A2F' : '#0F766E',
        fg: '#FFFFFF',
      };
    case 'program_level':
      return {
        label: 'Class Level',
        Icon: Users,
        bg: isDark ? '#312E81' : '#4F46E5',
        fg: '#FFFFFF',
      };
    case 'program':
    default:
      return {
        label: 'Programme',
        Icon: GraduationCap,
        bg: isDark ? '#3B2C16' : '#B45309',
        fg: '#FFFFFF',
      };
  }
}

function relativeTime(iso: string | null): string {
  if (!iso) return '';
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  const minutes = Math.max(0, Math.floor((Date.now() - ts) / 60_000));
  if (minutes < 1) return 'now';
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1_440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1_440)}d`;
}

export default function ChatsScreen() {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const scrollRef = useRef<{ scrollTo: (opts: { y: number; animated?: boolean }) => void } | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState('');

  useTabScrollToTop(
    'chats',
    useCallback(() => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    }, []),
  );

  const toggleSearch = () => {
    setSearchOpen((prev) => {
      if (prev) setSearch('');
      return !prev;
    });
  };

  const channelsQuery = useChatChannels();
  const { refreshing, onRefresh } = useManualRefresh(() =>
    channelsQuery.refetch(),
  );

  const visibleChannels = useMemo(() => {
    const term = search.trim().toLowerCase();
    const list = channelsQuery.data ?? [];
    if (!term) return list;
    return list.filter((ch) =>
      `${ch.name} ${ch.description ?? ''} ${ch.last_message_preview ?? ''} ${ch.scope}`
        .toLowerCase()
        .includes(term),
    );
  }, [channelsQuery.data, search]);

  const sections = useMemo(() => {
    const campus = visibleChannels.filter(
      (c) => c.scope === 'general' && !c.my_invite_role,
    );
    const academic = visibleChannels.filter(
      (c) => c.scope !== 'general' && !c.my_invite_role,
    );
    const invited = visibleChannels.filter((c) => Boolean(c.my_invite_role));

    return [
      { key: 'campus', title: 'Campus-wide', channels: campus },
      { key: 'academic', title: 'Your groups', channels: academic },
      { key: 'invited', title: 'Invited channels', channels: invited },
    ].filter((s) => s.channels.length > 0);
  }, [visibleChannels]);

  const renderChannelRow = (ch: ChatChannel, index: number, total: number) => {
    const { Icon, bg, fg } = scopeVisual(ch.scope, isDark);
    const unreadCount = Number(ch.unread_count ?? 0);
    const hasUnread = unreadCount > 0;
    const isMuted = ch.notification_level === 'muted';
    const time = relativeTime(ch.last_message_at);
    const isLast = index === total - 1;

    return (
      <PressableScale
        key={ch.id}
        accessibilityRole="button"
        accessibilityLabel={`${ch.name}${hasUnread ? `, ${unreadCount} unread` : ''}${time ? `, ${time}` : ''}`}
        pressedScale={0.985}
        onPress={() => {
          hapticSelection();
          router.push({
            pathname: '/chat/[channelId]',
            params: { channelId: ch.id },
          });
        }}>
        <View style={styles.channelRow}>
          {/* Consistent 52px leading avatar slot so read & unread rows align */}
          <View style={styles.avatarWrap}>
            {hasUnread ? (
              <View
                pointerEvents="none"
                style={[
                  styles.unreadRing,
                  { borderColor: theme.primary },
                ]}
              />
            ) : null}
            <View style={[styles.avatarCircle, { backgroundColor: bg }]}>
              <Icon size={21} color={fg} strokeWidth={1.9} />
            </View>
          </View>

          {/* Right content column with Apple inset hairline divider */}
          <View
            style={[
              styles.rowBodyWrap,
              !isLast && {
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: theme.divider,
              },
            ]}>
            <View style={styles.rowBody}>
              <View style={styles.topLine}>
                <View style={styles.titleWrap}>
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
                  {ch.posting_mode === 'executives_only' ? (
                    <ShieldCheck size={13} color={theme.gold.ink} />
                  ) : ch.posting_mode === 'locked' ? (
                    <Lock size={13} color={theme.mutedText} />
                  ) : null}
                  {ch.slow_mode_seconds > 0 ? (
                    <Clock size={12} color={theme.mutedText} />
                  ) : null}
                </View>

                {time ? (
                  <Text
                    style={[
                      styles.timeLabel,
                      {
                        color: hasUnread ? theme.primaryText : theme.mutedText,
                        fontFamily: roofiTypography.fontFamily.mono,
                        fontWeight: hasUnread ? '600' : '400',
                      },
                    ]}>
                    {time}
                  </Text>
                ) : null}
              </View>

              <View style={styles.bottomLine}>
                <Text
                  numberOfLines={1}
                  style={[
                    styles.previewText,
                    {
                      color: hasUnread ? theme.foreground : theme.secondary,
                      fontFamily: roofiTypography.fontFamily.body,
                      fontWeight: hasUnread ? '500' : '400',
                    },
                  ]}>
                  {ch.last_message_preview ||
                    ch.description ||
                    `${ch.member_count.toLocaleString()} members`}
                </Text>

                <View style={styles.rightMeta}>
                  {isMuted ? (
                    <BellOff size={13} color={theme.mutedText} />
                  ) : null}
                  {hasUnread ? (
                    <View
                      style={[
                        styles.unreadDotBadge,
                        { backgroundColor: theme.primary },
                      ]}>
                      <Text
                        style={[
                          styles.unreadDotText,
                          { fontFamily: roofiTypography.fontFamily.mono },
                        ]}>
                        {unreadCount > 99 ? '99+' : unreadCount}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            </View>
          </View>
        </View>
      </PressableScale>
    );
  };

  const headerOverlayHeight = insets.top + (searchOpen ? 120 : 64);

  return (
    <View
      style={[
        styles.safe,
        {
          backgroundColor: theme.background,
        },
      ]}>
      {/* Grouped Channel Collection scrolls smoothly underneath fixed header */}
      <ScrollView
        ref={(node) => {
          scrollRef.current = node;
        }}
        style={styles.scroll}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: headerOverlayHeight + 8,
            paddingBottom: BottomTabInset + roofiSpacing[6],
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={theme.primary}
            progressViewOffset={headerOverlayHeight}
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
        ) : sections.length === 0 ? (
          <EmptyState
            title={search.trim() ? 'No matching channels' : 'No group chats available'}
            description={
              search.trim()
                ? 'Try a different channel name or keyword.'
                : 'Complete your academic profile to join your Faculty, Department, and Programme group chats.'
            }
          />
        ) : (
          <View style={styles.sectionsWrap}>
            {sections.map((section) => (
              <View key={section.key} style={styles.sectionBlock}>
                <Text
                  style={[
                    styles.sectionLabel,
                    { color: theme.mutedText },
                  ]}>
                  {section.title}
                </Text>
                <View
                  style={[
                    styles.sectionCard,
                    {
                      backgroundColor: theme.surface,
                      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
                      borderColor: theme.border,
                    },
                    !isDark && styles.sectionCardShadow,
                  ]}>
                  {section.channels.map((ch, idx) =>
                    renderChannelRow(ch, idx, section.channels.length),
                  )}
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Fixed iOS 26 Progressive Fade + Header & Collapsible Search Bar */}
      <View
        pointerEvents="box-none"
        style={[styles.fixedHeaderWrap, { paddingTop: insets.top }]}>
        <TopScrollEdgeBlur height={headerOverlayHeight + 24} zIndex={0} />

        {/* Sovra iOS 26 + Autis Editorial Header */}
        <View style={styles.header}>
          <View style={styles.headerTextWrap}>
            <Text
              style={[
                styles.pageTitle,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.display,
                },
              ]}>
              Your Channels
            </Text>
          </View>

          <LiquidGlassSurface
            borderRadius={22}
            intensity={68}
            tint={theme.scheme}
            glassStyle="regular"
            interactive
            style={styles.searchOrb}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={searchOpen ? 'Close search' : 'Search channels'}
              onPress={toggleSearch}
              hitSlop={8}
              style={({ pressed }) => [
                styles.searchOrbInner,
                pressed && { opacity: 0.72 },
              ]}>
              {searchOpen ? (
                <X size={18} color={theme.foreground} strokeWidth={2} />
              ) : (
                <Search size={18} color={theme.foreground} strokeWidth={1.9} />
              )}
            </Pressable>
          </LiquidGlassSurface>
        </View>

        {/* Collapsible Floating Pill Search Bar */}
        {searchOpen ? (
          <Animated.View
            entering={
              reduceMotion
                ? FadeIn.duration(140)
                : FadeInUp.duration(180).easing(roofiMotion.easeOut)
            }
            exiting={
              reduceMotion
                ? FadeOut.duration(120)
                : FadeOutUp.duration(140).easing(roofiMotion.easeOut)
            }
            style={[
              styles.searchBar,
              {
                backgroundColor: theme.surface,
                borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'transparent',
                borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
              },
              !isDark && styles.searchShadow,
            ]}>
            <Search size={18} color={theme.mutedText} strokeWidth={1.9} />
            <TextInput
              autoFocus
              value={search}
              onChangeText={setSearch}
              placeholder="Search channels…"
              placeholderTextColor={theme.mutedText}
              selectionColor={brandPalette.ultramarineBlue}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              accessibilityLabel="Search channels"
              style={[
                styles.searchInput,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}
            />
            {search.length > 0 ? (
              <Pressable
                onPress={() => setSearch('')}
                hitSlop={14}
                accessibilityLabel="Clear search">
                <X size={16} color={theme.mutedText} />
              </Pressable>
            ) : null}
          </Animated.View>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  fixedHeaderWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    paddingBottom: 12,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  headerTextWrap: {
    flex: 1,
    gap: 1,
  },
  searchOrb: {
    width: 44,
    height: 44,
  },
  searchOrbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageTitle: {
    fontSize: 32,
    lineHeight: 36,
    letterSpacing: -0.7,
  },
  searchBar: {
    marginHorizontal: 20,
    height: 48,
    borderRadius: 24,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    zIndex: 2,
  },
  searchShadow: {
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
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    flexGrow: 1,
  },
  center: {
    paddingVertical: 80,
    alignItems: 'center',
  },
  sectionsWrap: {
    gap: 20,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionLabel: {
    fontSize: 13,
    lineHeight: 18,
    paddingHorizontal: 6,
    fontFamily: roofiTypography.fontFamily.ui,
  },
  sectionCard: {
    borderRadius: 22,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  sectionCardShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.05,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 3 },
      },
      android: { elevation: 2 },
    }),
  },
  channelRow: {
    minHeight: 74,
    paddingLeft: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatarWrap: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadRing: {
    position: 'absolute',
    width: 52,
    height: 52,
    borderRadius: 26,
    borderWidth: 2.5,
  },
  avatarCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBodyWrap: {
    flex: 1,
    alignSelf: 'stretch',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingRight: 16,
  },
  rowBody: {
    gap: 3,
  },
  topLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  channelName: {
    flexShrink: 1,
    fontSize: 15,
    letterSpacing: -0.1,
  },
  timeLabel: {
    fontSize: 11,
    fontVariant: ['tabular-nums'],
  },
  bottomLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  previewText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
  rightMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  unreadDotBadge: {
    minWidth: 22,
    height: 22,
    borderRadius: roofiRadii.pill,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDotText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
});
