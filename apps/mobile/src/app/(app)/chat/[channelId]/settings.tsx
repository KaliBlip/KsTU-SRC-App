import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import {
  Bell,
  Clock,
  Crown,
  Search,
  ShieldCheck,
  UserMinus,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react-native';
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
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  fetchMyExecRoleRequests,
  searchInvitableExecutives,
  submitProgramExecNomination,
  type ChatChannelMember,
  type ChatInviteRole,
  type ChatNotificationLevel,
  type ChatPostingMode,
} from '@/api/chat';
import { ErrorRetryState } from '@/components/ui/ErrorRetryState';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { brandPalette, roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';
import {
  useChannelInvites,
  useChannelMembers,
  useChannelMutes,
  useChannelSettingsMutations,
  useChatChannels,
} from '@/hooks/use-chat';
import { toast } from '@/lib/toast';
import { useAuthStore } from '@/stores/auth-store';
import { useTheme } from '@/theme/useTheme';

const NOTIF_OPTIONS: { value: ChatNotificationLevel; label: string }[] = [
  { value: 'all', label: 'All Messages' },
  { value: 'mentions_and_execs', label: 'Mentions & Execs' },
  { value: 'muted', label: 'Muted' },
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

export default function ChatChannelSettingsScreen() {
  const { channelId } = useLocalSearchParams<{ channelId: string }>();
  const cid = String(channelId ?? '');
  return <ChatChannelSettingsContent key={cid} cid={cid} />;
}

function ChatChannelSettingsContent({ cid }: { cid: string }) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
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
  const [nomineePortfolio, setNomineePortfolio] = useState('Program Executive');
  const [nomineeNotes, setNomineeNotes] = useState('');
  const [submittingNomination, setSubmittingNomination] = useState(false);

  const membersQuery = useChannelMembers(cid, memberSearch);
  const invitesQuery = useChannelInvites(cid);
  const mutesQuery = useChannelMutes(cid, Boolean(channel?.is_manager));
  const mutations = useChannelSettingsMutations(cid);

  const canNominateProgramExec =
    Boolean(channel?.scope === 'program' && channel?.program_id) &&
    (currentUser?.role === 'admin' ||
      (currentUser?.role === 'dept_exec' &&
        Number(currentUser.dept_id) === Number(channel?.dept_id)) ||
      (currentUser?.role === 'program_exec' && Boolean(channel?.is_native_manager)));

  const invitableQuery = useQuery({
    queryKey: ['chat', 'invitable', cid, execSearch],
    queryFn: () => searchInvitableExecutives(cid, execSearch),
    enabled: inviteModalOpen && Boolean(channel?.is_native_manager || currentUser?.role === 'admin'),
  });

  const requestsQuery = useQuery({
    queryKey: ['chat', 'exec-requests'],
    queryFn: fetchMyExecRoleRequests,
    enabled: canNominateProgramExec,
  });

  if (!channel) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
        <TopHeader leftMode="back" title="Channel Settings" />
        {channelsQuery.isLoading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        ) : (
          <ErrorRetryState
            message={
              channelsQuery.isError
                ? 'Could not load channel settings. Check your connection and try again.'
                : 'You no longer have access to this channel.'
            }
            onRetry={() => void channelsQuery.refetch()}
          />
        )}
      </SafeAreaView>
    );
  }

  const handleModeChange = (mode: ChatPostingMode) => {
    void mutations.updateSettings
      .mutateAsync({
        postingMode: mode,
        slowModeSeconds: channel.slow_mode_seconds,
      })
      .then(() => toast.success(`Posting mode updated to ${mode.replace('_', ' ')}.`))
      .catch((e) => toast.error(e instanceof Error ? e.message : 'Update failed.'));
  };

  const handleSlowModeChange = (seconds: number) => {
    void mutations.updateSettings
      .mutateAsync({
        postingMode: channel.posting_mode,
        slowModeSeconds: seconds,
      })
      .then(() =>
        toast.success(seconds === 0 ? 'Slow mode turned off.' : `Slow mode set to ${seconds}s.`),
      )
      .catch((e) => toast.error(e instanceof Error ? e.message : 'Update failed.'));
  };

  const handleSubmitNomination = async () => {
    if (!nomineeTarget || !channel.program_id) return;
    setSubmittingNomination(true);
    try {
      await submitProgramExecNomination({
        targetUserId: nomineeTarget.user_id,
        programId: channel.program_id,
        portfolio: nomineePortfolio.trim() || 'Program Executive',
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
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]} edges={['top']}>
      <TopHeader
        leftMode="back"
        fallbackHref={{ pathname: '/chat/[channelId]', params: { channelId: cid } }}
        title="Group Settings"
        subtitle={channel.name}
      />

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom, 24) + 16 },
        ]}>
        {/* Group Overview */}
        <SurfaceCard style={styles.card}>
          <Text
            style={[
              styles.cardTitle,
              { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
            ]}>
            {channel.name}
          </Text>
          {channel.description ? (
            <Text
              style={[
                styles.description,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {channel.description}
            </Text>
          ) : null}
          <Text
            style={[
              styles.metaMono,
              { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.mono },
            ]}>
            {channel.member_count.toLocaleString()} members · {channel.scope.toUpperCase()}
          </Text>
        </SurfaceCard>

        {/* Notifications */}
        <SurfaceCard style={styles.card}>
          <View style={styles.sectionHeader}>
            <Bell size={16} color={theme.primary} />
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
              ]}>
              Notifications
            </Text>
          </View>
          <View style={styles.pillGroup}>
            {NOTIF_OPTIONS.map((opt) => {
              const active = channel.notification_level === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() =>
                    void mutations.updateNotifications
                      .mutateAsync(opt.value)
                      .then(() => toast.success(`Notifications: ${opt.label}`))
                      .catch((e) =>
                        toast.error(
                          e instanceof Error ? e.message : 'Could not update notifications.',
                        ),
                      )
                  }
                  style={[
                    styles.choicePill,
                    {
                      backgroundColor: active
                        ? brandPalette.ultramarineBlue
                        : theme.surfaceSubtle,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.choicePillText,
                      {
                        color: active ? '#FFFFFF' : theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
                      },
                    ]}>
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </SurfaceCard>

        {/* Manager Controls */}
        {channel.is_manager ? (
          <SurfaceCard style={styles.card}>
            <View style={styles.sectionHeader}>
              <ShieldCheck size={16} color={theme.primary} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Manager Controls
              </Text>
            </View>

            <Text
              style={[
                styles.subLabel,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.ui },
              ]}>
              Posting Mode
            </Text>
            <View style={styles.pillGroup}>
              {POSTING_MODES.map((m) => {
                const active = channel.posting_mode === m.value;
                return (
                  <Pressable
                    key={m.value}
                    onPress={() => handleModeChange(m.value)}
                    style={[
                      styles.choicePill,
                      {
                        backgroundColor: active
                          ? brandPalette.chineseBlack
                          : theme.surfaceSubtle,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.choicePillText,
                        {
                          color: active ? '#FFFFFF' : theme.foreground,
                          fontFamily: roofiTypography.fontFamily.ui,
                        },
                      ]}>
                      {m.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={[styles.subRow, { marginTop: 6 }]}>
              <Clock size={14} color={theme.secondary} />
              <Text
                style={[
                  styles.subLabel,
                  { color: theme.secondary, fontFamily: roofiTypography.fontFamily.ui },
                ]}>
                Slow Mode (students)
              </Text>
            </View>
            <View style={styles.pillGroup}>
              {SLOW_MODES.map((s) => {
                const active = channel.slow_mode_seconds === s.value;
                return (
                  <Pressable
                    key={s.value}
                    onPress={() => handleSlowModeChange(s.value)}
                    style={[
                      styles.choicePill,
                      {
                        backgroundColor: active
                          ? brandPalette.ultramarineBlue
                          : theme.surfaceSubtle,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.choicePillText,
                        {
                          color: active ? '#FFFFFF' : theme.foreground,
                          fontFamily: roofiTypography.fontFamily.mono,
                        },
                      ]}>
                      {s.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </SurfaceCard>
        ) : null}

        {/* Controlled Hierarchy Invites */}
        {channel.is_native_manager || currentUser?.role === 'admin' ? (
          <SurfaceCard style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={styles.sectionHeader}>
                <Crown size={16} color={theme.primary} />
                <Text
                  style={[
                    styles.sectionTitle,
                    { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                  ]}>
                  Invited Executives
                </Text>
              </View>
              <Pressable
                onPress={() => setInviteModalOpen(true)}
                style={[
                  styles.smallBtn,
                  { backgroundColor: theme.personal.surface },
                ]}>
                <UserPlus size={14} color={theme.personal.ink} />
                <Text
                  style={[
                    styles.smallBtnText,
                    { color: theme.personal.ink, fontFamily: roofiTypography.fontFamily.ui },
                  ]}>
                  Invite Up
                </Text>
              </Pressable>
            </View>

            {(invitesQuery.data?.length ?? 0) === 0 ? (
              <Text
                style={[
                  styles.emptyHint,
                  { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.body },
                ]}>
                No external executives invited. You can invite higher-tier executives here and remove them anytime.
              </Text>
            ) : (
              invitesQuery.data?.map((inv) => (
                <View
                  key={inv.id}
                  style={[styles.listRow, { borderTopColor: theme.divider }]}>
                  <View style={styles.listRowBody}>
                    <Text
                      style={[
                        styles.memberName,
                        { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      {inv.user_name}
                    </Text>
                    <Text
                      style={[
                        styles.memberSub,
                        { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.mono },
                      ]}>
                      {inv.user_role} · {inv.invite_role === 'co_moderator' ? 'Co-Moderator' : 'Speaker'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      Alert.alert(
                        'Remove Executive?',
                        `Remove ${inv.user_name} from this channel?`,
                        [
                          { text: 'Cancel', style: 'cancel' },
                          {
                            text: 'Remove',
                            style: 'destructive',
                            onPress: () =>
                              void mutations.removeInvite
                                .mutateAsync(inv.user_id)
                                .then(() => toast.success('Executive removed from channel.'))
                                .catch((e) =>
                                  toast.error(
                                    e instanceof Error ? e.message : 'Could not remove executive.',
                                  ),
                                ),
                          },
                        ],
                      )
                    }
                    style={[styles.iconChip, { backgroundColor: theme.errorSurface }]}>
                    <UserMinus size={15} color={theme.error} />
                  </Pressable>
                </View>
              ))
            )}
          </SurfaceCard>
        ) : null}

        {/* Active Mutes */}
        {channel.is_manager && (mutesQuery.data?.length ?? 0) > 0 ? (
          <SurfaceCard style={styles.card}>
            <View style={styles.sectionHeader}>
              <Volume2 size={16} color={theme.warning} />
              <Text
                style={[
                  styles.sectionTitle,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Muted Members ({mutesQuery.data?.length ?? 0})
              </Text>
            </View>
            {mutesQuery.data?.map((mute) => (
              <View
                key={mute.id}
                style={[styles.listRow, { borderTopColor: theme.divider }]}>
                <View style={styles.listRowBody}>
                  <Text
                    style={[
                      styles.memberName,
                      { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                    ]}>
                    {mute.user_name}
                  </Text>
                  <Text
                    style={[
                      styles.memberSub,
                      { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.body },
                    ]}>
                    {mute.reason}
                  </Text>
                </View>
                <Pressable
                  onPress={() =>
                    void mutations.unmuteUser
                      .mutateAsync(mute.user_id)
                      .then(() => toast.success(`Unmuted ${mute.user_name}.`))
                      .catch((e) =>
                        toast.error(e instanceof Error ? e.message : 'Could not unmute member.'),
                      )
                  }
                  style={[styles.smallBtn, { backgroundColor: theme.company.surface }]}>
                  <Text
                    style={[
                      styles.smallBtnText,
                      { color: theme.company.ink, fontFamily: roofiTypography.fontFamily.ui },
                    ]}>
                    Unmute
                  </Text>
                </Pressable>
              </View>
            ))}
          </SurfaceCard>
        ) : null}

        {/* Program Executive Nomination Status */}
        {canNominateProgramExec && (requestsQuery.data?.length ?? 0) > 0 ? (
          <SurfaceCard style={styles.card}>
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
              ]}>
              Program Exec Nominations
            </Text>
            {requestsQuery.data?.slice(0, 5).map((req) => (
              <View
                key={req.id}
                style={[styles.listRow, { borderTopColor: theme.divider }]}>
                <View style={styles.listRowBody}>
                  <Text
                    style={[
                      styles.memberName,
                      { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                    ]}>
                    {req.target_name} · {req.program_name}
                  </Text>
                  <Text
                    style={[
                      styles.memberSub,
                      { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.mono },
                    ]}>
                    Status: {req.status}
                  </Text>
                </View>
              </View>
            ))}
          </SurfaceCard>
        ) : null}

        {/* Member Directory */}
        <SurfaceCard style={styles.card}>
          <View style={styles.sectionHeader}>
            <Users size={16} color={theme.primary} />
            <Text
              style={[
                styles.sectionTitle,
                { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
              ]}>
              Members
            </Text>
          </View>

          <View
            style={[
              styles.searchBox,
              { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
            ]}>
            <Search size={16} color={theme.mutedText} />
            <TextInput
              value={memberSearch}
              onChangeText={setMemberSearch}
              placeholder="Search members…"
              placeholderTextColor={theme.mutedText}
              style={[styles.searchInput, { color: theme.foreground }]}
            />
          </View>

          {membersQuery.isLoading ? (
            <ActivityIndicator size="small" color={theme.primary} />
          ) : (
            (membersQuery.data ?? []).map((member) => (
              <View
                key={member.user_id}
                style={[styles.listRow, { borderTopColor: theme.divider }]}>
                <View style={styles.listRowBody}>
                  <Text
                    style={[
                      styles.memberName,
                      { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                    ]}>
                    {member.name}
                  </Text>
                  <Text
                    style={[
                      styles.memberSub,
                      { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.mono },
                    ]}>
                    {member.is_native_manager
                      ? `Manager · ${member.role}`
                      : member.invite_role
                        ? `Invited ${member.invite_role}`
                        : member.current_level
                          ? `Level ${member.current_level}`
                          : member.role}
                    {member.is_muted ? ' · Muted' : ''}
                  </Text>
                </View>

                {canNominateProgramExec && member.role === 'student' ? (
                  <Pressable
                    onPress={() => {
                      setNomineeTarget(member);
                      setNominateModalOpen(true);
                    }}
                    style={[
                      styles.smallBtn,
                      { backgroundColor: theme.personal.surface },
                    ]}>
                    <Text
                      style={[
                        styles.smallBtnText,
                        { color: theme.personal.ink, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      Nominate Rep
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </SurfaceCard>
      </ScrollView>

      {/* Invite Upper-Tier Exec Modal */}
      <Modal
        visible={inviteModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setInviteModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.surface }]}>
            <View style={styles.rowBetween}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Invite Executive Up Hierarchy
              </Text>
              <Pressable
                onPress={() => setInviteModalOpen(false)}
                accessibilityLabel="Close"
                hitSlop={10}>
                <X size={20} color={theme.secondary} />
              </Pressable>
            </View>

            <View style={styles.pillGroup}>
              {(['speaker', 'co_moderator'] as ChatInviteRole[]).map((r) => (
                <Pressable
                  key={r}
                  onPress={() => setInviteRole(r)}
                  style={[
                    styles.choicePill,
                    {
                      backgroundColor:
                        inviteRole === r
                          ? brandPalette.ultramarineBlue
                          : theme.surfaceSubtle,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.choicePillText,
                      {
                        color: inviteRole === r ? '#FFFFFF' : theme.foreground,
                        fontFamily: roofiTypography.fontFamily.ui,
                      },
                    ]}>
                    {r === 'co_moderator' ? 'Co-Moderator' : 'Speaker Only'}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.surfaceSubtle, borderColor: theme.border },
              ]}>
              <Search size={16} color={theme.mutedText} />
              <TextInput
                value={execSearch}
                onChangeText={setExecSearch}
                placeholder="Search SRC, Faculty, or Dept execs…"
                placeholderTextColor={theme.mutedText}
                style={[styles.searchInput, { color: theme.foreground }]}
              />
            </View>

            <ScrollView style={{ maxHeight: 320 }}>
              {(invitableQuery.data ?? []).map((cand) => (
                <View
                  key={cand.user_id}
                  style={[styles.listRow, { borderTopColor: theme.divider }]}>
                  <View style={styles.listRowBody}>
                    <Text
                      style={[
                        styles.memberName,
                        { color: theme.foreground, fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      {cand.name}
                    </Text>
                    <Text
                      style={[
                        styles.memberSub,
                        { color: theme.mutedText, fontFamily: roofiTypography.fontFamily.mono },
                      ]}>
                      {cand.role} · {cand.portfolio || 'Executive'}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() =>
                      void mutations.inviteExec
                        .mutateAsync({ userId: cand.user_id, inviteRole })
                        .then(() => {
                          toast.success(`Invited ${cand.name} to ${channel.name}.`);
                          setInviteModalOpen(false);
                        })
                        .catch((e) =>
                          toast.error(e instanceof Error ? e.message : 'Invite failed.'),
                        )
                    }
                    style={[
                      styles.smallBtn,
                      { backgroundColor: brandPalette.ultramarineBlue },
                    ]}>
                    <Text
                      style={[
                        styles.smallBtnText,
                        { color: '#FFFFFF', fontFamily: roofiTypography.fontFamily.ui },
                      ]}>
                      {cand.already_invited ? 'Update' : 'Invite'}
                    </Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Nominate Program Exec Modal */}
      <Modal
        visible={nominateModalOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setNominateModalOpen(false)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalBackdrop}>
          <View style={[styles.modalSheet, { backgroundColor: theme.surface }]}>
            <View style={styles.rowBetween}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: theme.foreground, fontFamily: roofiTypography.fontFamily.display },
                ]}>
                Nominate Program Executive
              </Text>
              <Pressable
                onPress={() => setNominateModalOpen(false)}
                accessibilityLabel="Close"
                hitSlop={10}>
                <X size={20} color={theme.secondary} />
              </Pressable>
            </View>
            <Text
              style={[
                styles.description,
                { color: theme.secondary, fontFamily: roofiTypography.fontFamily.body },
              ]}>
              Nominating {nomineeTarget?.name} for {channel.name}. Super Admin approval is required before access is activated.
            </Text>
            <TextInput
              value={nomineePortfolio}
              onChangeText={setNomineePortfolio}
              placeholder="Portfolio title (e.g. Programme Class Rep)"
              placeholderTextColor={theme.mutedText}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.surfaceSubtle,
                  color: theme.foreground,
                  borderColor: theme.border,
                },
              ]}
            />
            <TextInput
              value={nomineeNotes}
              onChangeText={setNomineeNotes}
              placeholder="Reason or handover notes (optional)"
              placeholderTextColor={theme.mutedText}
              style={[
                styles.modalInput,
                {
                  backgroundColor: theme.surfaceSubtle,
                  color: theme.foreground,
                  borderColor: theme.border,
                },
              ]}
            />
            <Pressable
              disabled={submittingNomination}
              onPress={() => void handleSubmitNomination()}
              style={[
                styles.submitBtn,
                { backgroundColor: brandPalette.ultramarineBlue },
              ]}>
              <Text
                style={[
                  styles.submitText,
                  { fontFamily: roofiTypography.fontFamily.ui },
                ]}>
                {submittingNomination ? 'Submitting…' : 'Submit for Admin Approval'}
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: {
    padding: roofiSpacing[4],
    gap: roofiSpacing[4],
  },
  card: {
    padding: roofiSpacing[4],
    gap: 10,
  },
  cardTitle: {
    fontSize: 18,
  },
  description: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  metaMono: {
    fontSize: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 15.5,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subLabel: {
    fontSize: 13,
  },
  pillGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choicePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: roofiRadii.pill,
  },
  choicePillText: {
    fontSize: 12.5,
  },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  smallBtnText: {
    fontSize: 12,
  },
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHint: {
    fontSize: 13,
    lineHeight: 18,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  listRowBody: {
    flex: 1,
    gap: 2,
  },
  memberName: {
    fontSize: 14,
  },
  memberSub: {
    fontSize: 12,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    height: 40,
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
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
  modalInput: {
    height: 44,
    borderRadius: roofiRadii.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 14,
  },
  submitBtn: {
    height: 46,
    borderRadius: roofiRadii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitText: {
    color: '#FFFFFF',
    fontSize: 14.5,
  },
});
