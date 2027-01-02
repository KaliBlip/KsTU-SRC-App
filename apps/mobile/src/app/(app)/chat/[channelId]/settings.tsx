import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import {
  Bell,
  BellOff,
  BellRing,
  Building2,
  Check,
  GraduationCap,
  Layers,
  Megaphone,
  Search,
  UserMinus,
  UserPlus,
  Users,
  X,
} from '@/components/ui/icons';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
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
  fetchMyExecRoleRequests,
  searchInvitableExecutives,
  submitProgramExecNomination,
  type ChatChannelMember,
  type ChatInviteRole,
  type ChatNotificationLevel,
  type ChatPostingMode,
  type ChatScope,
} from '@/api/chat';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { PressableScale } from '@/components/ui/PressableScale';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  brandPalette,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import {
  useBlockUserMutation,
  useChannelInvites,
  useChannelMembers,
  useChannelMutes,
  useChannelSettingsMutations,
  useChatChannels,
} from '@/hooks/use-chat';
import { useScrollHeader } from '@/hooks/use-scroll-header';
import { userImageUrl } from '@/lib/format';
import { hapticSelection } from '@/lib/haptics';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const NOTIF_OPTIONS: {
  value: ChatNotificationLevel;
  label: string;
  description: string;
  Icon: typeof Bell;
}[] = [
  {
    value: 'all',
    label: 'All Messages',
    description: 'Notify for every new message in this group',
    Icon: BellRing,
  },
  {
    value: 'mentions_and_execs',
    label: 'Mentions & Executives',
    description: 'Only @mentions, replies, and executive broadcasts',
    Icon: Bell,
  },
  {
    value: 'muted',
    label: 'Muted',
    description: 'Silence push alerts from this group',
    Icon: BellOff,
  },
];

const POSTING_MODES: { value: ChatPostingMode; label: string }[] = [
  { value: 'open', label: 'Open' },
  { value: 'executives_only', label: 'Execs Only' },
  { value: 'locked', label: 'Locked' },
];

const SLOW_MODES = [
  { value: 0, label: 'Off' },
  { value: 15, label: '15s' },
  { value: 30, label: '30s' },
  { value: 60, label: '1m' },
  { value: 300, label: '5m' },
];

function formatRoleLabel(role: string): string {
  switch (role) {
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
    case 'student':
      return 'Student';
    default:
      return role;
  }
}

function scopeVisual(scope: ChatScope, isDark: boolean, level?: string | null) {
  switch (scope) {
    case 'general':
      return {
        label: 'Campus-Wide',
        Icon: Megaphone,
        bg: brandPalette.ultramarineBlue,
      };
    case 'faculty':
      return {
        label: 'Faculty',
        Icon: Building2,
        bg: isDark ? '#1D2B4A' : '#0F2557',
      };
    case 'department':
      return {
        label: 'Department',
        Icon: Layers,
        bg: isDark ? '#1E3A2F' : '#0F766E',
      };
    case 'program_level':
      return {
        label: level ? `Level ${level}` : 'Class Level',
        Icon: Users,
        bg: isDark ? '#312E81' : '#4F46E5',
      };
    case 'program':
    default:
      return {
        label: 'Programme',
        Icon: GraduationCap,
        bg: isDark ? '#3B2C16' : '#B45309',
      };
  }
}

function formatPostingModeLabel(mode: ChatPostingMode): string {
  if (mode === 'executives_only') return 'Executives only';
  if (mode === 'locked') return 'Locked';
  return 'Open';
}

function AvatarCircle({
  name,
  avatarPath,
  size = 38,
}: {
  name: string;
  avatarPath?: string | null;
  size?: number;
}) {
  const theme = useTheme();
  const uri = userImageUrl(avatarPath);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: theme.surfaceSubtle,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      {uri ? (
        <Image
          source={{ uri }}
          style={{ width: size, height: size }}
          contentFit="cover"
        />
      ) : (
        <Text
          style={{
            color: theme.foreground,
            fontFamily: roofiTypography.fontFamily.display,
            fontSize: Math.round(size * 0.4),
          }}>
          {(name || 'S').trim().charAt(0).toUpperCase()}
        </Text>
      )}
    </View>
  );
}

export default function ChatChannelSettingsScreen() {
  const { channelId } = useLocalSearchParams<{ channelId: string }>();
  const cid = String(channelId ?? '');
  return <ChatChannelSettingsContent key={cid} cid={cid} />;
}

function ChatChannelSettingsContent({ cid }: { cid: string }) {
  const theme = useTheme();
  const isDark = theme.scheme === 'dark';
  const insets = useSafeAreaInsets();
  const { topInset } = useScrollHeader();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);

  const channelsQuery = useChatChannels();
  const channel = useMemo(
    () => (channelsQuery.data ?? []).find((c) => c.id === cid) ?? null,
    [channelsQuery.data, cid],
  );

  const [memberSearch, setMemberSearch] = useState('');
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [execSearch, setExecSearch] = useState('');
  const [inviteRole, setInviteRole] = useState<ChatInviteRole>('speaker');
  const [nominateModalOpen, setNominateModalOpen] = useState(false);
  const [nomineeTarget, setNomineeTarget] = useState<ChatChannelMember | null>(null);
  const [nomineeLevel, setNomineeLevel] = useState<string>('100');
  const [nomineePortfolio, setNomineePortfolio] = useState('Program Executive');
  const [nomineeNotes, setNomineeNotes] = useState('');
  const [submittingNomination, setSubmittingNomination] = useState(false);

  const membersQuery = useChannelMembers(cid, memberSearch);
  const invitesQuery = useChannelInvites(cid);
  const mutesQuery = useChannelMutes(cid, Boolean(channel?.is_manager));
  const mutations = useChannelSettingsMutations(cid);
  const blockUserMutation = useBlockUserMutation();

  const canManageInvites = Boolean(
    channel?.is_native_manager || currentUser?.role === 'admin',
  );

  const canNominateProgramExec =
    Boolean(
      (channel?.scope === 'program' || channel?.scope === 'program_level') &&
        channel?.program_id,
    ) &&
    (currentUser?.role === 'admin' ||
      (currentUser?.role === 'dept_exec' &&
        Number(currentUser.dept_id) === Number(channel?.dept_id)) ||
      (currentUser?.role === 'program_exec' && Boolean(channel?.is_native_manager)));

  const invitableQuery = useQuery({
    queryKey: ['chat', 'invitable', cid, execSearch],
    queryFn: () => searchInvitableExecutives(cid, execSearch),
    enabled: inviteModalOpen && canManageInvites,
  });

  const requestsQuery = useQuery({
    queryKey: ['chat', 'exec-requests'],
    queryFn: fetchMyExecRoleRequests,
    enabled: canNominateProgramExec,
  });

  const cardSurfaceStyle = [
    styles.groupedCard,
    {
      backgroundColor: theme.surface,
      borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
      borderColor: 'rgba(255,255,255,0.08)',
    },
    !isDark && styles.cardShadow,
  ];

  if (!channel) {
    return (
      <View style={[styles.safe, { backgroundColor: theme.background }]}>
        <TopHeader
          floating
          leftMode="back"
          fallbackHref="/chats"
          title="Group Info"
        />
        <View style={[styles.center, { paddingTop: topInset }]}>
          {channelsQuery.isLoading ? (
            <ActivityIndicator size="large" color={theme.primary} />
          ) : (
            <ErrorRetryState
              message={
                channelsQuery.isError
                  ? 'Could not load group info. Check your connection and try again.'
                  : 'You no longer have access to this group.'
              }
              onRetry={() => void channelsQuery.refetch()}
            />
          )}
        </View>
      </View>
    );
  }

  const { label: scopeLabel, Icon: ScopeIcon, bg: scopeBg } = scopeVisual(
    channel.scope,
    isDark,
    channel.level,
  );

  const handleModeChange = (mode: ChatPostingMode) => {
    if (channel.posting_mode === mode || mutations.updateSettings.isPending) return;
    hapticSelection();
    void mutations.updateSettings
      .mutateAsync({
        postingMode: mode,
        slowModeSeconds: channel.slow_mode_seconds,
      })
      .then(() =>
        toast.success(`Posting mode set to ${formatPostingModeLabel(mode)}.`),
      )
      .catch((e) =>
        toast.error(e instanceof Error ? e.message : 'Update failed.'),
      );
  };

  const handleSlowModeChange = (seconds: number) => {
    if (channel.slow_mode_seconds === seconds || mutations.updateSettings.isPending) return;
    hapticSelection();
    void mutations.updateSettings
      .mutateAsync({
        postingMode: channel.posting_mode,
        slowModeSeconds: seconds,
      })
      .then(() =>
        toast.success(
          seconds === 0 ? 'Slow mode turned off.' : `Slow mode set to ${seconds}s.`,
        ),
      )
      .catch((e) =>
        toast.error(e instanceof Error ? e.message : 'Update failed.'),
      );
  };

  const handleSubmitNomination = async () => {
    if (!nomineeTarget || !channel.program_id) return;
    setSubmittingNomination(true);
    try {
      await submitProgramExecNomination({
        targetUserId: nomineeTarget.user_id,
        programId: channel.program_id,
        execLevel: nomineeLevel,
        portfolio: nomineePortfolio.trim() || `Level ${nomineeLevel} Program Executive`,
        notes: nomineeNotes.trim() || undefined,
      });
      toast.success('Nomination submitted for Super Admin approval.');
      setNominateModalOpen(false);
      setNomineeTarget(null);
      setNomineeNotes('');
      void queryClient.invalidateQueries({ queryKey: ['chat', 'exec-requests'] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Nomination failed.');
    } finally {
      setSubmittingNomination(false);
    }
  };

  return (
    <View style={[styles.safe, { backgroundColor: theme.background }]}>
      <TopHeader
        floating
        leftMode="back"
        fallbackHref={{ pathname: '/chat/[channelId]', params: { channelId: cid } }}
        title="Group Info"
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topInset + 8,
            paddingBottom: Math.max(insets.bottom, 24) + 24,
          },
        ]}>
        {/* Centered Apple HIG Group Identity Hero */}
        <View style={styles.hero}>
          <View
            style={[
              styles.heroBadge,
              { backgroundColor: scopeBg },
              !isDark && styles.heroShadow,
            ]}>
            <ScopeIcon size={34} color="#FFFFFF" strokeWidth={1.8} />
          </View>

          <Text
            style={[
              styles.heroTitle,
              {
                color: theme.foreground,
                fontFamily: roofiTypography.fontFamily.display,
              },
            ]}>
            {channel.name}
          </Text>

          <Text
            style={[
              styles.heroMeta,
              {
                color: theme.secondary,
                fontFamily: roofiTypography.fontFamily.body,
              },
            ]}>
            {scopeLabel} · {channel.member_count.toLocaleString()} members ·{' '}
            {formatPostingModeLabel(channel.posting_mode)}
          </Text>

          {channel.description ? (
            <Text
              style={[
                styles.heroDesc,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              {channel.description}
            </Text>
          ) : null}
        </View>

        {/* Notifications (Inset Grouped Radio List) */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            NOTIFICATIONS
          </Text>

          <View style={cardSurfaceStyle}>
            {NOTIF_OPTIONS.map((opt, idx) => {
              const active = channel.notification_level === opt.value;
              const Icon = opt.Icon;
              return (
                <Pressable
                  key={opt.value}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: active }}
                  accessibilityLabel={`${opt.label}. ${opt.description}`}
                  onPress={() => {
                    if (active) return;
                    hapticSelection();
                    void mutations.updateNotifications
                      .mutateAsync(opt.value)
                      .then(() => toast.success(`Notifications: ${opt.label}`))
                      .catch((e) =>
                        toast.error(
                          e instanceof Error
                            ? e.message
                            : 'Could not update notifications.',
                        ),
                      );
                  }}
                  style={({ pressed }) => [
                    styles.insetRow,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.divider,
                    },
                    pressed && { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  <View
                    style={[
                      styles.rowIconWrap,
                      {
                        backgroundColor: active
                          ? theme.personal.surface
                          : theme.surfaceSubtle,
                      },
                    ]}>
                    <Icon
                      size={17}
                      color={
                        active ? brandPalette.ultramarineBlue : theme.secondary
                      }
                      strokeWidth={1.9}
                    />
                  </View>
                  <View style={styles.rowTextCol}>
                    <Text
                      style={[
                        styles.rowTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {opt.label}
                    </Text>
                    <Text
                      style={[
                        styles.rowSubtitle,
                        {
                          color: theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {opt.description}
                    </Text>
                  </View>
                  {active ? (
                    <Check
                      size={18}
                      color={brandPalette.ultramarineBlue}
                      strokeWidth={2.4}
                    />
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>

        {/* Manager Controls (Segmented Controls) */}
        {channel.is_manager ? (
          <View style={styles.sectionBlock}>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              MODERATION & POSTING
            </Text>

            <View style={[...cardSurfaceStyle, styles.controlsCard]}>
              <View style={styles.controlGroup}>
                <Text
                  style={[
                    styles.controlLabel,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.ui,
                    },
                  ]}>
                  Who can post
                </Text>
                <View
                  style={[
                    styles.segmentedTrack,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  {POSTING_MODES.map((m) => {
                    const active = channel.posting_mode === m.value;
                    return (
                      <Pressable
                        key={m.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => handleModeChange(m.value)}
                        style={[
                          styles.segmentedThumb,
                          active && [
                            styles.segmentedThumbActive,
                            {
                              backgroundColor: isDark
                                ? brandPalette.ultramarineBlue
                                : '#FFFFFF',
                            },
                          ],
                        ]}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.segmentedText,
                            {
                              color: active
                                ? isDark
                                  ? '#FFFFFF'
                                  : theme.foreground
                                : theme.secondary,
                              fontFamily: roofiTypography.fontFamily.ui,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}>
                          {m.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View
                style={[styles.innerDivider, { backgroundColor: theme.divider }]}
              />

              <View style={styles.controlGroup}>
                <Text
                  style={[
                    styles.controlLabel,
                    {
                      color: theme.foreground,
                      fontFamily: roofiTypography.fontFamily.ui,
                    },
                  ]}>
                  Slow mode
                </Text>
                <View
                  style={[
                    styles.segmentedTrack,
                    { backgroundColor: theme.surfaceSubtle },
                  ]}>
                  {SLOW_MODES.map((s) => {
                    const active = channel.slow_mode_seconds === s.value;
                    return (
                      <Pressable
                        key={s.value}
                        accessibilityRole="button"
                        accessibilityState={{ selected: active }}
                        onPress={() => handleSlowModeChange(s.value)}
                        style={[
                          styles.segmentedThumb,
                          active && [
                            styles.segmentedThumbActive,
                            {
                              backgroundColor: isDark
                                ? brandPalette.ultramarineBlue
                                : '#FFFFFF',
                            },
                          ],
                        ]}>
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.segmentedText,
                            {
                              color: active
                                ? isDark
                                  ? '#FFFFFF'
                                  : theme.foreground
                                : theme.secondary,
                              fontFamily: roofiTypography.fontFamily.mono,
                              fontWeight: active ? '600' : '500',
                            },
                          ]}>
                          {s.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            <Text
              style={[
                styles.sectionFootnote,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}>
              Slow mode limits how often regular members can send messages. Channel executives are exempt.
            </Text>
          </View>
        ) : null}

        {/* Invited Executives */}
        {canManageInvites ? (
          <View style={styles.sectionBlock}>
            <View style={styles.sectionHeaderRow}>
              <Text
                style={[
                  styles.sectionLabel,
                  {
                    color: theme.mutedText,
                    fontFamily: roofiTypography.fontFamily.mono,
                  },
                ]}>
                INVITED EXECUTIVES
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Invite senior executive"
                hitSlop={10}
                onPress={() => {
                  hapticSelection();
                  setInviteModalOpen(true);
                }}
                style={({ pressed }) => [
                  styles.sectionActionBtn,
                  pressed && { opacity: 0.65 },
                ]}>
                <UserPlus size={14} color={brandPalette.ultramarineBlue} />
                <Text
                  style={[
                    styles.sectionActionText,
                    {
                      color: brandPalette.ultramarineBlue,
                      fontFamily: roofiTypography.fontFamily.ui,
                    },
                  ]}>
                  Invite
                </Text>
              </Pressable>
            </View>

            <View style={cardSurfaceStyle}>
              {(invitesQuery.data?.length ?? 0) === 0 ? (
                <View style={styles.emptyCardRow}>
                  <Text
                    style={[
                      styles.emptyHint,
                      {
                        color: theme.mutedText,
                        fontFamily: roofiTypography.fontFamily.body,
                      },
                    ]}>
                    No senior executives invited. Invite higher-tier executives to speak or co-moderate here.
                  </Text>
                </View>
              ) : (
                invitesQuery.data?.map((inv, idx) => (
                  <View
                    key={inv.id}
                    style={[
                      styles.insetRow,
                      idx > 0 && {
                        borderTopWidth: StyleSheet.hairlineWidth,
                        borderTopColor: theme.divider,
                      },
                    ]}>
                    <AvatarCircle name={inv.user_name} avatarPath={inv.user_img} />
                    <View style={styles.rowTextCol}>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowTitle,
                          {
                            color: theme.foreground,
                            fontFamily: roofiTypography.fontFamily.ui,
                          },
                        ]}>
                        {inv.user_name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          styles.rowSubtitle,
                          {
                            color: theme.mutedText,
                            fontFamily: roofiTypography.fontFamily.body,
                          },
                        ]}>
                        {formatRoleLabel(inv.user_role)} ·{' '}
                        {inv.invite_role === 'co_moderator'
                          ? 'Co-Moderator'
                          : 'Speaker'}
                      </Text>
                    </View>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove ${inv.user_name}`}
                      hitSlop={8}
                      onPress={() =>
                        Alert.alert(
                          'Remove Executive?',
                          `Remove ${inv.user_name} from ${channel.name}?`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Remove',
                              style: 'destructive',
                              onPress: () =>
                                void mutations.removeInvite
                                  .mutateAsync(inv.user_id)
                                  .then(() =>
                                    toast.success('Executive removed from channel.'),
                                  )
                                  .catch((e) =>
                                    toast.error(
                                      e instanceof Error
                                        ? e.message
                                        : 'Could not remove executive.',
                                    ),
                                  ),
                            },
                          ],
                        )
                      }
                      style={({ pressed }) => [
                        styles.destructiveIconBtn,
                        { backgroundColor: theme.errorSurface },
                        pressed && { opacity: 0.7 },
                      ]}>
                      <UserMinus size={15} color={theme.error} />
                    </Pressable>
                  </View>
                ))
              )}
            </View>
          </View>
        ) : null}

        {/* Muted Members */}
        {channel.is_manager && (mutesQuery.data?.length ?? 0) > 0 ? (
          <View style={styles.sectionBlock}>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              MUTED MEMBERS ({mutesQuery.data?.length ?? 0})
            </Text>

            <View style={cardSurfaceStyle}>
              {mutesQuery.data?.map((mute, idx) => (
                <View
                  key={mute.id}
                  style={[
                    styles.insetRow,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.divider,
                    },
                  ]}>
                  <AvatarCircle name={mute.user_name} avatarPath={mute.user_img} />
                  <View style={styles.rowTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {mute.user_name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowSubtitle,
                        {
                          color: theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {mute.reason}
                    </Text>
                  </View>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`Unmute ${mute.user_name}`}
                    hitSlop={6}
                    onPress={() => {
                      hapticSelection();
                      void mutations.unmuteUser
                        .mutateAsync(mute.user_id)
                        .then(() => toast.success(`Unmuted ${mute.user_name}.`))
                        .catch((e) =>
                          toast.error(
                            e instanceof Error
                              ? e.message
                              : 'Could not unmute member.',
                          ),
                        );
                    }}
                    style={[
                      styles.pillActionBtn,
                      { backgroundColor: theme.company.surface },
                    ]}>
                    <Text
                      style={[
                        styles.pillActionText,
                        {
                          color: theme.company.ink,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      Unmute
                    </Text>
                  </PressableScale>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Program Executive Nominations */}
        {canNominateProgramExec && (requestsQuery.data?.length ?? 0) > 0 ? (
          <View style={styles.sectionBlock}>
            <Text
              style={[
                styles.sectionLabel,
                {
                  color: theme.mutedText,
                  fontFamily: roofiTypography.fontFamily.mono,
                },
              ]}>
              PROGRAM EXECUTIVE NOMINATIONS
            </Text>

            <View style={cardSurfaceStyle}>
              {requestsQuery.data?.slice(0, 5).map((req, idx) => (
                <View
                  key={req.id}
                  style={[
                    styles.insetRow,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.divider,
                    },
                  ]}>
                  <View style={styles.rowTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {req.target_name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowSubtitle,
                        {
                          color: theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {req.program_name}
                      {req.exec_level ? ` · Level ${req.exec_level}` : ''}
                    </Text>
                  </View>
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor:
                          req.status === 'approved'
                            ? theme.successSurface
                            : req.status === 'rejected'
                              ? theme.errorSurface
                              : theme.gold.surface,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color:
                            req.status === 'approved'
                              ? theme.success
                              : req.status === 'rejected'
                                ? theme.error
                                : theme.gold.ink,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        ) : null}

        {/* Member Directory */}
        <View style={styles.sectionBlock}>
          <Text
            style={[
              styles.sectionLabel,
              {
                color: theme.mutedText,
                fontFamily: roofiTypography.fontFamily.mono,
              },
            ]}>
            MEMBERS ({channel.member_count.toLocaleString()})
          </Text>

          <View
            style={[
              styles.searchPill,
              {
                backgroundColor: theme.surface,
                borderWidth: isDark ? StyleSheet.hairlineWidth : 0,
                borderColor: 'rgba(255,255,255,0.08)',
              },
              !isDark && styles.cardShadow,
            ]}>
            <Search size={17} color={theme.mutedText} strokeWidth={1.9} />
            <TextInput
              value={memberSearch}
              onChangeText={setMemberSearch}
              placeholder="Search members…"
              placeholderTextColor={theme.mutedText}
              selectionColor={brandPalette.ultramarineBlue}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              accessibilityLabel="Search members"
              style={[
                styles.searchInput,
                {
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}
            />
            {memberSearch.length > 0 ? (
              <Pressable
                onPress={() => setMemberSearch('')}
                hitSlop={14}
                accessibilityLabel="Clear member search">
                <X size={16} color={theme.mutedText} />
              </Pressable>
            ) : null}
          </View>

          <View style={cardSurfaceStyle}>
            {membersQuery.isLoading ? (
              <View style={styles.emptyCardRow}>
                <ActivityIndicator size="small" color={theme.primary} />
              </View>
            ) : (membersQuery.data?.length ?? 0) === 0 ? (
              <View style={styles.emptyCardRow}>
                <Text
                  style={[
                    styles.emptyHint,
                    {
                      color: theme.mutedText,
                      fontFamily: roofiTypography.fontFamily.body,
                    },
                  ]}>
                  No matching members found.
                </Text>
              </View>
            ) : (
              (membersQuery.data ?? []).map((member, idx) => (
                <View
                  key={member.user_id}
                  style={[
                    styles.insetRow,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.divider,
                    },
                  ]}>
                  <AvatarCircle
                    name={member.name}
                    avatarPath={member.user_img}
                  />
                  <View style={styles.rowTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {member.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowSubtitle,
                        {
                          color: member.is_native_manager
                            ? brandPalette.ultramarineBlue
                            : theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {member.is_native_manager
                        ? member.role === 'program_exec' && member.exec_level
                          ? `Level ${member.exec_level} · ${formatRoleLabel(member.role)}`
                          : formatRoleLabel(member.role)
                        : member.invite_role
                          ? member.invite_role === 'co_moderator'
                            ? 'Invited Co-Moderator'
                            : 'Invited Speaker'
                          : member.current_level
                            ? `Level ${member.current_level}`
                            : formatRoleLabel(member.role)}
                      {member.is_muted ? ' · Muted' : ''}
                    </Text>
                  </View>

                  <View style={styles.memberActionsRow}>
                    {canNominateProgramExec && member.role === 'student' ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`Nominate ${member.name} as Program Executive`}
                        hitSlop={6}
                        onPress={() => {
                          hapticSelection();
                          const defaultLvl =
                            channel.level || member.current_level || '100';
                          setNomineeTarget(member);
                          setNomineeLevel(defaultLvl);
                          setNomineePortfolio(`Level ${defaultLvl} Program Executive`);
                          setNominateModalOpen(true);
                        }}
                        style={[
                          styles.pillActionBtn,
                          { backgroundColor: theme.personal.surface },
                        ]}>
                        <Text
                          style={[
                            styles.pillActionText,
                            {
                              color: theme.personal.ink,
                              fontFamily: roofiTypography.fontFamily.ui,
                            },
                          ]}>
                          Nominate
                        </Text>
                      </PressableScale>
                    ) : null}

                    {String(member.user_id) !== String(currentUser?.id ?? '') ? (
                      <PressableScale
                        accessibilityRole="button"
                        accessibilityLabel={`Block ${member.name}`}
                        hitSlop={6}
                        onPress={() => {
                          hapticSelection();
                          Alert.alert(
                            `Block ${member.name}?`,
                            'You will immediately stop seeing messages and notifications from this user. You can unblock them anytime in Profile → Blocked Users.',
                            [
                              { text: 'Cancel', style: 'cancel' },
                              {
                                text: 'Block User',
                                style: 'destructive',
                                onPress: () => {
                                  void blockUserMutation
                                    .mutateAsync({
                                      blockedUserId: member.user_id,
                                      reason: 'Blocked from group info',
                                    })
                                    .then(() =>
                                      toast.success(`${member.name} has been blocked.`),
                                    )
                                    .catch(() => {});
                                },
                              },
                            ],
                          );
                        }}
                        style={[
                          styles.pillActionBtn,
                          { backgroundColor: theme.errorSurface },
                        ]}>
                        <Text
                          style={[
                            styles.pillActionText,
                            {
                              color: theme.error,
                              fontFamily: roofiTypography.fontFamily.ui,
                            },
                          ]}>
                          Block
                        </Text>
                      </PressableScale>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      {/* Invite Senior Executive Sheet */}
      <Modal
        visible={inviteModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setInviteModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss invite sheet"
            style={StyleSheet.absoluteFill}
            onPress={() => setInviteModalOpen(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surface,
                paddingBottom: Math.max(insets.bottom, 20) + 8,
              },
            ]}>
            <View
              style={[styles.grabber, { backgroundColor: theme.border }]}
            />
            <View style={styles.sheetHeaderRow}>
              <Text
                style={[
                  styles.sheetTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                Invite Executive
              </Text>
              <Pressable
                onPress={() => setInviteModalOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={12}
                style={[
                  styles.sheetCloseBtn,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <X size={18} color={theme.secondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.segmentedTrack,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              {(['speaker', 'co_moderator'] as ChatInviteRole[]).map((r) => {
                const active = inviteRole === r;
                return (
                  <Pressable
                    key={r}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticSelection();
                      setInviteRole(r);
                    }}
                    style={[
                      styles.segmentedThumb,
                      active && [
                        styles.segmentedThumbActive,
                        {
                          backgroundColor: isDark
                            ? brandPalette.ultramarineBlue
                            : '#FFFFFF',
                        },
                      ],
                    ]}>
                    <Text
                      style={[
                        styles.segmentedText,
                        {
                          color: active
                            ? isDark
                              ? '#FFFFFF'
                              : theme.foreground
                            : theme.secondary,
                          fontFamily: roofiTypography.fontFamily.ui,
                          fontWeight: active ? '600' : '500',
                        },
                      ]}>
                      {r === 'co_moderator' ? 'Co-Moderator' : 'Speaker'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.sheetSearchBox,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              <Search size={16} color={theme.mutedText} />
              <TextInput
                value={execSearch}
                onChangeText={setExecSearch}
                placeholder="Search SRC, Faculty, or Dept executives…"
                placeholderTextColor={theme.mutedText}
                selectionColor={brandPalette.ultramarineBlue}
                keyboardAppearance={isDark ? 'dark' : 'light'}
                style={[
                  styles.searchInput,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.body,
                  },
                ]}
              />
            </View>

            <ScrollView style={{ maxHeight: 320 }} keyboardShouldPersistTaps="handled">
              {(invitableQuery.data ?? []).map((cand, idx) => (
                <View
                  key={cand.user_id}
                  style={[
                    styles.insetRow,
                    { paddingHorizontal: 4 },
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: theme.divider,
                    },
                  ]}>
                  <AvatarCircle name={cand.name} avatarPath={cand.user_img} />
                  <View style={styles.rowTextCol}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowTitle,
                        {
                          color: theme.foreground,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {cand.name}
                    </Text>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.rowSubtitle,
                        {
                          color: theme.mutedText,
                          fontFamily: roofiTypography.fontFamily.body,
                        },
                      ]}>
                      {formatRoleLabel(cand.role)}
                      {cand.portfolio ? ` · ${cand.portfolio}` : ''}
                    </Text>
                  </View>
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel={`${cand.already_invited ? 'Update' : 'Invite'} ${cand.name}`}
                    onPress={() => {
                      hapticSelection();
                      void mutations.inviteExec
                        .mutateAsync({ userId: cand.user_id, inviteRole })
                        .then(() => {
                          toast.success(`Invited ${cand.name} to ${channel.name}.`);
                          setInviteModalOpen(false);
                        })
                        .catch((e) =>
                          toast.error(
                            e instanceof Error ? e.message : 'Invite failed.',
                          ),
                        );
                    }}
                    style={[
                      styles.pillActionBtn,
                      { backgroundColor: brandPalette.ultramarineBlue },
                    ]}>
                    <Text
                      style={[
                        styles.pillActionText,
                        {
                          color: '#FFFFFF',
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {cand.already_invited ? 'Update' : 'Invite'}
                    </Text>
                  </PressableScale>
                </View>
              ))}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Nominate Program Executive Sheet */}
      <Modal
        visible={nominateModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setNominateModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss nomination sheet"
            style={StyleSheet.absoluteFill}
            onPress={() => setNominateModalOpen(false)}
          />
          <View
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.surface,
                paddingBottom: Math.max(insets.bottom, 20) + 8,
              },
            ]}>
            <View
              style={[styles.grabber, { backgroundColor: theme.border }]}
            />
            <View style={styles.sheetHeaderRow}>
              <Text
                style={[
                  styles.sheetTitle,
                  {
                    color: theme.foreground,
                    fontFamily: roofiTypography.fontFamily.display,
                  },
                ]}>
                Nominate Representative
              </Text>
              <Pressable
                onPress={() => setNominateModalOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close"
                hitSlop={12}
                style={[
                  styles.sheetCloseBtn,
                  { backgroundColor: theme.surfaceSubtle },
                ]}>
                <X size={18} color={theme.secondary} />
              </Pressable>
            </View>

            <Text
              style={[
                styles.heroDesc,
                {
                  color: theme.secondary,
                  fontFamily: roofiTypography.fontFamily.body,
                  textAlign: 'left',
                },
              ]}>
              Nominating {nomineeTarget?.name} as Level {nomineeLevel} Program Executive.
              Once approved, they will manage both the main programme group and the Level{' '}
              {nomineeLevel} group.
            </Text>

            <View
              style={[
                styles.segmentedTrack,
                { backgroundColor: theme.surfaceSubtle },
              ]}>
              {(['100', '200', '300', '400'] as const).map((lvl) => {
                const active = nomineeLevel === lvl;
                return (
                  <Pressable
                    key={lvl}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    onPress={() => {
                      hapticSelection();
                      setNomineeLevel(lvl);
                      setNomineePortfolio(`Level ${lvl} Program Executive`);
                    }}
                    style={[
                      styles.segmentedThumb,
                      active && [
                        styles.segmentedThumbActive,
                        {
                          backgroundColor: isDark ? theme.primary : '#FFFFFF',
                        },
                      ],
                    ]}>
                    <Text
                      style={[
                        styles.segmentedText,
                        {
                          color: active
                            ? isDark
                              ? theme.onPrimary
                              : theme.foreground
                            : theme.secondary,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      L{lvl}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <TextInput
              value={nomineePortfolio}
              onChangeText={setNomineePortfolio}
              placeholder="Portfolio title (e.g. Programme Class Rep)"
              placeholderTextColor={theme.mutedText}
              selectionColor={brandPalette.ultramarineBlue}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.surfaceSubtle,
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}
            />

            <TextInput
              value={nomineeNotes}
              onChangeText={setNomineeNotes}
              placeholder="Reason or handover notes (optional)"
              placeholderTextColor={theme.mutedText}
              selectionColor={brandPalette.ultramarineBlue}
              keyboardAppearance={isDark ? 'dark' : 'light'}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.surfaceSubtle,
                  color: theme.foreground,
                  fontFamily: roofiTypography.fontFamily.body,
                },
              ]}
            />

            <PressableScale
              disabled={submittingNomination}
              onPress={() => void handleSubmitNomination()}
              style={[
                styles.submitBtn,
                {
                  backgroundColor: brandPalette.ultramarineBlue,
                  opacity: submittingNomination ? 0.65 : 1,
                },
              ]}>
              <Text
                style={[
                  styles.submitText,
                  { fontFamily: roofiTypography.fontFamily.ui },
                ]}>
                {submittingNomination
                  ? 'Submitting…'
                  : 'Submit for Admin Approval'}
              </Text>
            </PressableScale>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: roofiSpacing[6],
  },
  content: {
    paddingHorizontal: 20,
    gap: 24,
  },
  hero: {
    alignItems: 'center',
    gap: 6,
    paddingTop: 4,
    paddingBottom: 4,
  },
  heroBadge: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  heroShadow: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.14,
        shadowRadius: 16,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 4 },
    }),
  },
  heroTitle: {
    fontSize: 22,
    lineHeight: 27,
    letterSpacing: -0.3,
    textAlign: 'center',
  },
  heroMeta: {
    fontSize: 13.5,
    lineHeight: 18,
    textAlign: 'center',
  },
  heroDesc: {
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
    marginTop: 2,
    maxWidth: 320,
  },
  sectionBlock: {
    gap: 8,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sectionLabel: {
    fontSize: 11.5,
    fontWeight: '600',
    letterSpacing: 0.9,
    paddingHorizontal: 4,
  },
  sectionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 2,
  },
  sectionActionText: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  sectionFootnote: {
    fontSize: 12,
    lineHeight: 17,
    paddingHorizontal: 6,
  },
  groupedCard: {
    borderRadius: 20,
    borderCurve: 'continuous',
    overflow: 'hidden',
  },
  cardShadow: {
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
  insetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 54,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  rowIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
    lineHeight: 20,
  },
  rowSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  controlsCard: {
    padding: 14,
    gap: 14,
  },
  controlGroup: {
    gap: 8,
  },
  controlLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  innerDivider: {
    height: StyleSheet.hairlineWidth,
  },
  segmentedTrack: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 3,
    borderRadius: 12,
    gap: 3,
  },
  segmentedThumb: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  segmentedThumbActive: {
    ...Platform.select({
      ios: {
        shadowColor: '#0F172A',
        shadowOpacity: 0.08,
        shadowRadius: 4,
        shadowOffset: { width: 0, height: 1 },
      },
      android: { elevation: 1 },
    }),
  },
  segmentedText: {
    fontSize: 12.5,
  },
  emptyCardRow: {
    padding: 16,
    alignItems: 'center',
  },
  emptyHint: {
    fontSize: 13.5,
    lineHeight: 19,
    textAlign: 'center',
  },
  destructiveIconBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pillActionBtn: {
    minHeight: 36,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillActionText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: roofiRadii.pill,
  },
  statusBadgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  searchPill: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 0,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.42)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderCurve: 'continuous',
    paddingHorizontal: 20,
    paddingTop: 10,
    gap: 14,
  },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 4,
  },
  sheetHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontSize: 19,
  },
  sheetCloseBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sheetSearchBox: {
    height: 42,
    borderRadius: 12,
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modalInput: {
    height: 46,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
  },
  submitBtn: {
    height: 48,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '600',
  },
});
