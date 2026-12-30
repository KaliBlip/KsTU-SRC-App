'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getChannelInvites,
  getChannelMembers,
  getChannelMutes,
  getModerationChannels,
  getModerationReports,
  inviteExecToChannel,
  muteChannelUser,
  removeChannelInvite,
  resolveChatReport,
  searchInvitableExecutives,
  unmuteChannelUser,
  updateChannelSettings,
  type InvitableExecOption,
} from '@/lib/moderation-api';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/lib/toast';
import {
  ROLE_LABELS,
  type ChatChannelInvite,
  type ChatChannelMember,
  type ChatChannelMute,
  type ChatInviteRole,
  type ChatModerationReport,
  type ChatPostingMode,
  type ModerationChannelSummary,
} from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { FormSelect, PillButton, StatusBadge } from '@/components/ui/FormControls';
import { Loader2, Search, ShieldCheck, Trash2, UserMinus, UserPlus, Volume2, VolumeX } from 'lucide-react';

type ModerationTab = 'channels' | 'reports' | 'access';

const SLOW_MODE_OPTIONS = [
  { value: 0, label: 'Off' },
  { value: 15, label: '15 seconds' },
  { value: 30, label: '30 seconds' },
  { value: 60, label: '1 minute' },
  { value: 300, label: '5 minutes' },
];

export default function ChatModerationPage() {
  const { role } = useAuth();
  const [tab, setTab] = useState<ModerationTab>('channels');
  const [loading, setLoading] = useState(true);
  const [channels, setChannels] = useState<ModerationChannelSummary[]>([]);
  const [reports, setReports] = useState<ChatModerationReport[]>([]);
  const [reportFilter, setReportFilter] = useState<'pending' | 'actioned' | 'dismissed' | 'all'>('pending');

  const [selectedChannelId, setSelectedChannelId] = useState<string>('');
  const [invites, setInvites] = useState<ChatChannelInvite[]>([]);
  const [mutes, setMutes] = useState<ChatChannelMute[]>([]);
  const [members, setMembers] = useState<ChatChannelMember[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [execOptions, setExecOptions] = useState<InvitableExecOption[]>([]);
  const [execSearch, setExecSearch] = useState('');
  const [inviteRole, setInviteRole] = useState<ChatInviteRole>('speaker');
  const [muteHours, setMuteHours] = useState<string>('24');
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const loadBaseData = useCallback(async () => {
    const [ch, rep] = await Promise.all([
      getModerationChannels(),
      getModerationReports(reportFilter),
    ]);
    setChannels(ch);
    setReports(rep);
    setSelectedChannelId((prev) => (prev && ch.some((c) => c.id === prev) ? prev : ch[0]?.id || ''));
    setLoading(false);
  }, [reportFilter]);

  useEffect(() => {
    let active = true;
    Promise.all([
      getModerationChannels(),
      getModerationReports(reportFilter),
    ]).then(([ch, rep]) => {
      if (!active) return;
      setChannels(ch);
      setReports(rep);
      setSelectedChannelId((prev) => (prev && ch.some((c) => c.id === prev) ? prev : ch[0]?.id || ''));
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [reportFilter]);

  const selectedChannel = useMemo(
    () => channels.find((c) => c.id === selectedChannelId) ?? null,
    [channels, selectedChannelId],
  );

  const loadChannelDetails = useCallback(async () => {
    if (!selectedChannelId) return;
    const [inv, mut, mem, candidates] = await Promise.all([
      getChannelInvites(selectedChannelId),
      getChannelMutes(selectedChannelId),
      getChannelMembers(selectedChannelId, memberSearch),
      selectedChannel?.is_native_manager || role === 'admin'
        ? searchInvitableExecutives(selectedChannelId, execSearch)
        : Promise.resolve([] as InvitableExecOption[]),
    ]);
    setInvites(inv);
    setMutes(mut);
    setMembers(mem);
    setExecOptions(candidates);
  }, [selectedChannelId, memberSearch, execSearch, selectedChannel?.is_native_manager, role]);

  useEffect(() => {
    if (tab !== 'access' || !selectedChannelId) return;
    let active = true;
    Promise.all([
      getChannelInvites(selectedChannelId),
      getChannelMutes(selectedChannelId),
      getChannelMembers(selectedChannelId, memberSearch),
      selectedChannel?.is_native_manager || role === 'admin'
        ? searchInvitableExecutives(selectedChannelId, execSearch)
        : Promise.resolve([] as InvitableExecOption[]),
    ]).then(([inv, mut, mem, candidates]) => {
      if (!active) return;
      setInvites(inv);
      setMutes(mut);
      setMembers(mem);
      setExecOptions(candidates);
    });
    return () => {
      active = false;
    };
  }, [tab, selectedChannelId, memberSearch, execSearch, selectedChannel?.is_native_manager, role]);

  const handleUpdateMode = async (
    ch: ModerationChannelSummary,
    postingMode: ChatPostingMode,
    slowModeSeconds: number,
  ) => {
    setBusyKey(ch.id);
    try {
      await updateChannelSettings({
        channelId: ch.id,
        postingMode,
        slowModeSeconds,
      });
      toast.success('Channel updated', `${ch.name} settings saved.`);
      await loadBaseData();
    } catch (err) {
      toast.error('Update failed', err instanceof Error ? err.message : 'Could not update channel.');
    } finally {
      setBusyKey(null);
    }
  };

  const handleResolveReport = async (
    rep: ChatModerationReport,
    action: 'dismiss' | 'delete_message' | 'delete_and_mute',
  ) => {
    setBusyKey(`rep-${rep.id}`);
    try {
      await resolveChatReport({
        reportId: rep.id,
        messageId: rep.message_id,
        action,
        muteHours: action === 'delete_and_mute' ? 24 : null,
      });
      toast.success(
        'Moderation updated',
        action === 'dismiss'
          ? 'Report dismissed.'
          : action === 'delete_and_mute'
            ? 'Message removed and sender muted for 24 hours.'
            : 'Message removed.',
      );
      await loadBaseData();
    } catch (err) {
      toast.error('Action failed', err instanceof Error ? err.message : 'Could not resolve report.');
    } finally {
      setBusyKey(null);
    }
  };

  const pendingReportsCount = reports.filter((r) => r.status === 'pending').length;

  return (
    <div className="space-y-6">
      <TopHeader
        title="Chat moderation"
        badge={pendingReportsCount > 0 ? `${pendingReportsCount} pending` : undefined}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100">
          {[
            { id: 'channels' as const, label: 'Channels & modes', count: channels.length },
            { id: 'reports' as const, label: 'Flagged reports', count: reports.length },
            { id: 'access' as const, label: 'Invites & mutes' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {item.label}
              {item.count !== undefined ? ` (${item.count})` : ''}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Web portal is moderation-only. Send messages from the mobile app.
        </p>
      </div>

      {loading ? (
        <SurfaceCard className="p-12 flex items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
        </SurfaceCard>
      ) : tab === 'channels' ? (
        <SurfaceCard className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-xs text-slate-500">
                  <th className="py-3.5 px-6 font-medium">Channel</th>
                  <th className="py-3.5 px-4 font-medium">Scope</th>
                  <th className="py-3.5 px-4 font-medium">Members</th>
                  <th className="py-3.5 px-4 font-medium">Posting mode</th>
                  <th className="py-3.5 px-4 font-medium">Slow mode</th>
                  <th className="py-3.5 px-4 font-medium">Queue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {channels.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-slate-500">
                      No channels fall under your executive scope.
                    </td>
                  </tr>
                ) : (
                  channels.map((ch) => (
                    <tr key={ch.id} className="hover:bg-slate-50/70">
                      <td className="py-4 px-6">
                        <div className="font-semibold text-slate-900">{ch.name}</div>
                        <div className="text-xs text-slate-500 truncate max-w-xs">
                          {ch.description}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 capitalize">
                          {ch.scope}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {ch.member_count.toLocaleString()}
                      </td>
                      <td className="py-4 px-4">
                        <select
                          aria-label={`Posting mode for ${ch.name}`}
                          disabled={busyKey === ch.id}
                          value={ch.posting_mode}
                          onChange={(e) =>
                            void handleUpdateMode(
                              ch,
                              e.target.value as ChatPostingMode,
                              ch.slow_mode_seconds,
                            )
                          }
                          className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900"
                        >
                          <option value="open">Open (everyone)</option>
                          <option value="executives_only">Executives only</option>
                          <option value="locked">Locked (read-only)</option>
                        </select>
                      </td>
                      <td className="py-4 px-4">
                        <select
                          aria-label={`Slow mode for ${ch.name}`}
                          disabled={busyKey === ch.id}
                          value={ch.slow_mode_seconds}
                          onChange={(e) =>
                            void handleUpdateMode(
                              ch,
                              ch.posting_mode,
                              Number(e.target.value),
                            )
                          }
                          className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-900"
                        >
                          {SLOW_MODE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-4 px-4 text-xs text-slate-600">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedChannelId(ch.id);
                            setTab('access');
                          }}
                          className="text-[#1E45FB] font-semibold hover:underline cursor-pointer"
                        >
                          {ch.active_invites} invited · {ch.active_mutes} muted
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      ) : tab === 'reports' ? (
        <div className="space-y-4">
          <div className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100">
            {(['pending', 'actioned', 'dismissed', 'all'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setReportFilter(st)}
                className={`h-8 px-3 rounded-md text-sm font-semibold capitalize transition-colors cursor-pointer ${
                  reportFilter === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <SurfaceCard className="overflow-hidden p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-xs text-slate-500">
                    <th className="py-3.5 px-6 font-medium">Channel & sender</th>
                    <th className="py-3.5 px-4 font-medium">Message</th>
                    <th className="py-3.5 px-4 font-medium">Report reason</th>
                    <th className="py-3.5 px-4 font-medium">Status</th>
                    <th className="py-3.5 px-6 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {reports.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        No {reportFilter === 'all' ? '' : reportFilter} reports found.
                      </td>
                    </tr>
                  ) : (
                    reports.map((rep) => (
                      <tr key={rep.id} className="hover:bg-slate-50/70">
                        <td className="py-4 px-6">
                          <div className="font-semibold text-slate-900">{rep.sender_name}</div>
                          <div className="text-xs text-slate-500">{rep.channel_name}</div>
                        </td>
                        <td className="py-4 px-4 max-w-sm">
                          <div className="text-slate-800 line-clamp-2">
                            {rep.message_body || `[${rep.message_type}]`}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5">
                            Reported by {rep.reporter_name}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-slate-700">{rep.reason}</td>
                        <td className="py-4 px-4">
                          <StatusBadge
                            status={
                              rep.status === 'pending'
                                ? 'Pending'
                                : rep.status === 'actioned'
                                  ? 'Approved'
                                  : 'Closed'
                            }
                          />
                        </td>
                        <td className="py-4 px-6">
                          {rep.status === 'pending' ? (
                            <div className="flex items-center justify-end gap-2">
                              <PillButton
                                variant="subtle"
                                disabled={busyKey === `rep-${rep.id}`}
                                onClick={() => void handleResolveReport(rep, 'dismiss')}
                              >
                                Dismiss
                              </PillButton>
                              <PillButton
                                variant="subtle"
                                disabled={busyKey === `rep-${rep.id}`}
                                onClick={() => void handleResolveReport(rep, 'delete_message')}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-600" />
                                <span>Delete</span>
                              </PillButton>
                              <PillButton
                                variant="primary"
                                disabled={busyKey === `rep-${rep.id}`}
                                onClick={() => void handleResolveReport(rep, 'delete_and_mute')}
                              >
                                <VolumeX className="h-3.5 w-3.5" />
                                <span>Delete & mute 24h</span>
                              </PillButton>
                            </div>
                          ) : (
                            <div className="text-right text-xs text-slate-400">
                              {rep.resolution_note || 'Resolved'}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      ) : (
        <div className="space-y-5">
          <SurfaceCard className="p-5 flex flex-col sm:flex-row sm:items-end gap-4">
            <div className="flex-1 max-w-md">
              <FormSelect
                id="mod-channel-select"
                label="Select channel"
                value={selectedChannelId}
                onChange={(e) => setSelectedChannelId(e.target.value)}
              >
                {channels.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.scope})
                  </option>
                ))}
              </FormSelect>
            </div>
          </SurfaceCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Controlled Hierarchy Invites */}
            <SurfaceCard className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-display text-slate-900">
                    Invited executives (up hierarchy)
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Only native channel managers or admins can invite or remove upper-tier executives.
                  </p>
                </div>
                <ShieldCheck className="h-5 w-5 text-[#1E45FB]" />
              </div>

              {invites.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">No invited executives in this channel.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {invites.map((inv) => (
                    <div key={inv.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{inv.user_name}</div>
                        <div className="text-xs text-slate-500">
                          {ROLE_LABELS[inv.user_role] || inv.user_role} ·{' '}
                          {inv.invite_role === 'co_moderator' ? 'Co-moderator' : 'Speaker'}
                        </div>
                      </div>
                      {(selectedChannel?.is_native_manager || role === 'admin') ? (
                        <PillButton
                          variant="subtle"
                          onClick={() =>
                            void removeChannelInvite(selectedChannelId, inv.user_id)
                              .then(() => {
                                toast.success('Removed', `${inv.user_name} removed from channel.`);
                                return Promise.all([loadChannelDetails(), loadBaseData()]);
                              })
                              .catch((e) =>
                                toast.error('Remove failed', e instanceof Error ? e.message : 'Error'),
                              )
                          }
                        >
                          <UserMinus className="h-3.5 w-3.5 text-rose-600" />
                          <span>Remove</span>
                        </PillButton>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}

              {(selectedChannel?.is_native_manager || role === 'admin') ? (
                <div className="pt-3 border-t border-slate-100 space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[180px]">
                      <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={execSearch}
                        onChange={(e) => setExecSearch(e.target.value)}
                        placeholder="Find exec to invite…"
                        className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm"
                      />
                    </div>
                    <select
                      aria-label="Invite role"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as ChatInviteRole)}
                      className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                    >
                      <option value="speaker">Speaker</option>
                      <option value="co_moderator">Co-moderator</option>
                    </select>
                  </div>

                  <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                    {execOptions.slice(0, 8).map((cand) => (
                      <div key={cand.user_id} className="py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-slate-900 truncate">
                            {cand.name}
                          </div>
                          <div className="text-xs text-slate-500">
                            {cand.role} {cand.portfolio ? `· ${cand.portfolio}` : ''}
                          </div>
                        </div>
                        <PillButton
                          variant="subtle"
                          onClick={() =>
                            void inviteExecToChannel({
                              channelId: selectedChannelId,
                              userId: cand.user_id,
                              inviteRole,
                            })
                              .then(() => {
                                toast.success('Executive invited', `${cand.name} added to channel.`);
                                return Promise.all([loadChannelDetails(), loadBaseData()]);
                              })
                              .catch((e) =>
                                toast.error('Invite failed', e instanceof Error ? e.message : 'Error'),
                              )
                          }
                        >
                          <UserPlus className="h-3.5 w-3.5 text-[#1E45FB]" />
                          <span>{cand.already_invited ? 'Update' : 'Invite'}</span>
                        </PillButton>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </SurfaceCard>

            {/* Mutes & Member Sanctions */}
            <SurfaceCard className="p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-display text-slate-900">
                    Muted members & sanctions
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Muted students can still read announcements but cannot send messages.
                  </p>
                </div>
                <Volume2 className="h-5 w-5 text-amber-600" />
              </div>

              {mutes.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">No active mutes in this channel.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {mutes.map((mute) => (
                    <div key={mute.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{mute.user_name}</div>
                        <div className="text-xs text-slate-500">{mute.reason}</div>
                      </div>
                      <PillButton
                        variant="subtle"
                        onClick={() =>
                          void unmuteChannelUser(selectedChannelId, mute.user_id)
                            .then(() => {
                              toast.success('Unmuted', `${mute.user_name} can post again.`);
                              return Promise.all([loadChannelDetails(), loadBaseData()]);
                            })
                            .catch((e) =>
                              toast.error('Unmute failed', e instanceof Error ? e.message : 'Error'),
                            )
                        }
                      >
                        Unmute
                      </PillButton>
                    </div>
                  ))}
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1 min-w-[180px]">
                    <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Search channel member to mute…"
                      className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-sm"
                    />
                  </div>
                  <select
                    aria-label="Mute duration"
                    value={muteHours}
                    onChange={(e) => setMuteHours(e.target.value)}
                    className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="1">1 hour</option>
                    <option value="24">24 hours</option>
                    <option value="168">7 days</option>
                    <option value="0">Permanent</option>
                  </select>
                </div>
                <div className="max-h-48 overflow-y-auto divide-y divide-slate-100">
                  {members
                    .filter((m) => !m.is_native_manager && !m.is_muted)
                    .slice(0, 8)
                    .map((member) => {
                      const durationHrs = Number(muteHours) > 0 ? Number(muteHours) : null;
                      const durationLabel =
                        durationHrs === null
                          ? 'Permanent'
                          : durationHrs === 168
                            ? '7d'
                            : `${durationHrs}h`;
                      return (
                        <div key={member.user_id} className="py-2.5 flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-slate-900 truncate">
                              {member.name}
                            </div>
                            <div className="text-xs text-slate-500">
                              {member.current_level ? `Level ${member.current_level}` : member.role}
                            </div>
                          </div>
                          <PillButton
                            variant="subtle"
                            onClick={() =>
                              void muteChannelUser({
                                channelId: selectedChannelId,
                                userId: member.user_id,
                                reason: 'Muted from moderation console',
                                durationHours: durationHrs,
                              })
                                .then(() => {
                                  toast.success(
                                    `Muted (${durationLabel})`,
                                    `${member.name} muted.`,
                                  );
                                  return Promise.all([loadChannelDetails(), loadBaseData()]);
                                })
                                .catch((e) =>
                                  toast.error('Mute failed', e instanceof Error ? e.message : 'Error'),
                                )
                            }
                          >
                            <VolumeX className="h-3.5 w-3.5 text-amber-600" />
                            <span>Mute {durationLabel}</span>
                          </PillButton>
                        </div>
                      );
                    })}
                </div>
              </div>
            </SurfaceCard>
          </div>
        </div>
      )}
    </div>
  );
}
