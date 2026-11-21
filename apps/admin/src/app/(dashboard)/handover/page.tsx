'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  currentAcademicYear,
  getExecutiveRoster,
  inviteExecutiveOfficer,
  updateExecutiveRoleOrStatus,
} from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import type { ExecutiveStaffRecord } from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Sparkline } from '@/components/ui/Sparkline';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FormField,
  FormSelect,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  UserCog,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  CheckCircle2,
  XCircle,
  Loader2,
  X,
} from 'lucide-react';

export default function ExecutiveHandoverPage() {
  const { role, user } = useAuth();
  const [roster, setRoster] = useState<ExecutiveStaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'invited' | 'revoked'>('all');
  const [viewMode, setViewMode] = useViewMode('handover', 'table');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Invite Modal State
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [inviteRole, setInviteRole] = useState<'exec' | 'admin'>('exec');
  const [academicYear, setAcademicYear] = useState(currentAcademicYear);
  const [inviting, setInviting] = useState(false);
  const inviteDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;
    getExecutiveRoster().then((data) => {
      if (active) {
        setRoster(data);
        setLoading(false);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  const openInviteModal = () => {
    setFullName('');
    setEmail('');
    setPortfolio('');
    setInviteRole('exec');
    setAcademicYear(currentAcademicYear());
    setTimeout(() => {
      inviteDialogRef.current?.showModal();
    }, 0);
  };

  const closeInviteModal = () => {
    inviteDialogRef.current?.close();
  };

  const handleInviteSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !portfolio.trim()) return;

    setInviting(true);
    const res = await inviteExecutiveOfficer({
      full_name: fullName,
      email,
      portfolio,
      role: inviteRole,
      academic_year: academicYear,
    });
    const updated = await getExecutiveRoster();
    setRoster(updated);
    setInviting(false);
    closeInviteModal();
    showToast(res.success ? 'success' : 'error', res.message);
  };

  const handleRoleToggle = async (exec: ExecutiveStaffRecord) => {
    const nextRole = exec.role === 'admin' ? 'exec' : 'admin';
    const prompt =
      nextRole === 'admin'
        ? `Make ${exec.full_name} (${exec.email}) a Super Admin? They will be able to manage roles and read audit logs.`
        : `Change ${exec.full_name} (${exec.email}) from Super Admin to Executive?`;
    if (!window.confirm(prompt)) return;

    setBusyId(exec.id);
    const res = await updateExecutiveRoleOrStatus(exec.id, { role: nextRole });
    const updated = await getExecutiveRoster();
    setRoster(updated);
    setBusyId(null);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  const handleStatusToggle = async (exec: ExecutiveStaffRecord) => {
    const nextStatus = exec.status === 'revoked' ? 'active' : 'revoked';
    if (
      nextStatus === 'revoked' &&
      !window.confirm(
        `Revoke executive dashboard access for ${exec.full_name} (${exec.email})? This action will be recorded in public.audit_logs.`,
      )
    ) {
      return;
    }
    setBusyId(exec.id);
    const res = await updateExecutiveRoleOrStatus(exec.id, { status: nextStatus });
    const updated = await getExecutiveRoster();
    setRoster(updated);
    setBusyId(null);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  if (role !== 'admin') {
    return (
      <div className="space-y-6">
        <TopHeader
          title="Executive Handover & Role Governance"
          subtitle="Restricted strictly to Super Administrators (role = 'admin')."
        />
        <SurfaceCard className="p-8 text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
          <h2 className="text-lg font-display text-slate-900 dark:text-white">
            Super Administrator Clearance Required
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Inviting incoming SRC executives, elevating roles, and revoking outgoing council staff
            via the <code className="font-mono">manage-exec-role</code> Edge Function requires{' '}
            <code className="font-mono">role = &apos;admin&apos;</code>.
          </p>
        </SurfaceCard>
      </div>
    );
  }

  const filteredRoster = roster.filter((r) =>
    filterStatus === 'all' ? true : r.status === filterStatus,
  );
  const activeCount = roster.filter((r) => r.status === 'active').length;
  const adminCount = roster.filter((r) => r.role === 'admin' && r.status === 'active').length;
  const revokedCount = roster.filter((r) => r.status === 'revoked').length;

  return (
    <div className="space-y-6">
      <TopHeader
        title="Executive Handover & Role Governance"
        badge="manage-exec-role Edge Enclave"
        subtitle="Invite incoming SRC executives via Supabase Admin API (with public signup disabled), manage council roles, and revoke outgoing administration access."
        rightSlot={
          <PillButton type="button" variant="primary" onClick={openInviteModal}>
            <UserPlus className="h-4 w-4" />
            <span>Invite Incoming Executive</span>
          </PillButton>
        }
      />

      {feedback ? (
        <div
          role="alert"
          aria-live="polite"
          className={`p-3 rounded-xl border text-xs flex items-center justify-between shadow-xs ${
            feedback.type === 'success'
              ? 'bg-[#EEF2FF] dark:bg-blue-950/40 border-[#1E45FB]/30 text-[#1E45FB] dark:text-blue-300'
              : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00E96E]" />
            ) : (
              <ShieldAlert className="h-4 w-4 shrink-0 text-rose-500" />
            )}
            <span className="font-medium">{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* 4-Column Divided KPI Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Active Council Officers
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              {currentAcademicYear()} Administration
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {activeCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Invite-only Supabase Auth
              </span>
            </div>
            <Sparkline data={[3, 3, 4, 4, 4, 4, 4, activeCount]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Super Administrators
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Lockout Guard On
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {adminCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Min 1 required at all times
              </span>
            </div>
            <Sparkline data={[1, 2, 2, 2, 2, 2, 2, adminCount]} color="#1E45FB" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Public Email Signup
            </span>
            <span className="text-[10px] font-semibold bg-[#CDF22B]/30 text-slate-900 dark:text-[#CDF22B] px-1.5 py-0.2 rounded">
              HARDENED
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white">
                DISABLED
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Enable Email Signup = OFF
              </span>
            </div>
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Revoked Past Officers
            </span>
            <span className="text-[10px] font-semibold text-slate-500">
              {currentAcademicYear()} Handover
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {revokedCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Audit trail preserved
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Segmented Pill Tab Bar + View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div
          role="tablist"
          aria-label="Executive roster status filters"
          className="inline-flex items-center p-1 sm:p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-1 min-w-max overflow-x-auto"
        >
          {(['all', 'active', 'invited', 'revoked'] as const).map((st) => (
            <button
              key={st}
              type="button"
              role="tab"
              aria-selected={filterStatus === st}
              onClick={() => setFilterStatus(st)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold capitalize transition-all cursor-pointer whitespace-nowrap ${
                filterStatus === st
                  ? 'bg-[#1E45FB] text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
              }`}
            >
              <UserCog className="h-3.5 w-3.5" />
              <span>{st === 'all' ? 'All Council Roster' : `${st} Officers`}</span>
            </button>
          ))}
        </div>
        <ViewModeToggle value={viewMode} onChange={setViewMode} />
      </div>

      {/* Roster Table / Cards Container */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        {loading ? (
          <div className="py-16 text-center">
            <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto" />
          </div>
        ) : viewMode === 'grid' ? (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredRoster.map((exec) => (
              <article
                key={exec.id}
                className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3 hover:border-[#1E45FB]/40 transition-colors"
              >
                <header className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md font-mono font-bold text-[10px] uppercase ${
                        exec.role === 'admin'
                          ? 'bg-[#1E45FB] text-white'
                          : 'bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400'
                      }`}
                    >
                      {exec.role}
                    </span>
                    <StatusBadge
                      status={
                        exec.status === 'active'
                          ? 'Active'
                          : exec.status === 'invited'
                            ? 'Invited'
                            : 'Revoked'
                      }
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white">
                      {exec.full_name}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {exec.email}
                    </p>
                  </div>
                </header>

                <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs space-y-0.5">
                  <p className="font-semibold text-slate-900 dark:text-white">{exec.portfolio}</p>
                  <p className="text-[11px] font-mono text-slate-400">Term: {exec.academic_year}</p>
                </div>

                <footer className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-end gap-2">
                  {exec.id === user?.id ? (
                    <span className="text-[11px] font-semibold text-slate-400">You</span>
                  ) : busyId === exec.id ? (
                    <Loader2 className="h-4 w-4 text-[#1E45FB] animate-spin" />
                  ) : exec.status !== 'revoked' ? (
                    <>
                      <button
                        type="button"
                        onClick={() => void handleRoleToggle(exec)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                      >
                        {exec.role === 'admin' ? 'Demote to Exec' : 'Promote Admin'}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleStatusToggle(exec)}
                        className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[11px] font-semibold hover:bg-rose-100 cursor-pointer"
                      >
                        Revoke
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleStatusToggle(exec)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[11px] font-semibold hover:bg-emerald-100 cursor-pointer"
                    >
                      Restore Access
                    </button>
                  )}
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="handover-table-caption"
            className="overflow-x-auto"
          >
            <table className="w-full text-left text-xs min-w-[780px]">
              <caption id="handover-table-caption" className="sr-only">
                KsTU SRC Executive Council Roster and Role Permissions
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Executive Officer
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Council Portfolio
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Tenure
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Access Role
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Account Status
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Handover Controls
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {filteredRoster.map((exec) => (
                  <tr
                    key={exec.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <th scope="row" className="py-3.5 px-4 font-normal">
                      <span className="font-semibold text-slate-900 dark:text-white block">
                        {exec.full_name}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400 block">
                        {exec.email}
                      </span>
                    </th>

                    <td className="py-3.5 px-3 font-medium text-slate-800 dark:text-slate-200">
                      {exec.portfolio}
                    </td>

                    <td className="py-3.5 px-3 font-mono text-slate-500">
                      {exec.academic_year}
                    </td>

                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2 py-0.5 rounded font-mono font-bold text-[10px] uppercase ${
                          exec.role === 'admin'
                            ? 'bg-[#EEF2FF] dark:bg-blue-950 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/30'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {exec.role === 'admin' ? 'SUPER ADMIN' : 'EXECUTIVE'}
                      </span>
                    </td>

                    <td className="py-3.5 px-3">
                      <StatusBadge
                        status={
                          exec.status === 'active'
                            ? 'Active'
                            : exec.status === 'invited'
                              ? 'Pending Invite'
                              : 'Rejected / Revoked'
                        }
                      />
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {exec.id === user?.id ? (
                        <span className="text-[11px] font-semibold text-slate-400">You</span>
                      ) : (
                      <div className="flex items-center justify-end gap-1.5">
                        <PillButton
                          type="button"
                          variant="subtle"
                          disabled={busyId !== null}
                          onClick={() => void handleRoleToggle(exec)}
                          className="py-1 px-2.5 text-[11px]"
                        >
                          {busyId === exec.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="h-3.5 w-3.5 text-[#1E45FB]" />
                          )}
                          <span>
                            {exec.role === 'admin' ? 'Set as Exec' : 'Promote Admin'}
                          </span>
                        </PillButton>

                        <PillButton
                          type="button"
                          variant={exec.status === 'revoked' ? 'success' : 'danger'}
                          disabled={busyId !== null}
                          onClick={() => void handleStatusToggle(exec)}
                          className="py-1 px-2.5 text-[11px]"
                        >
                          {exec.status === 'revoked' ? (
                            <>
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Restore</span>
                            </>
                          ) : (
                            <>
                              <XCircle className="h-3.5 w-3.5" />
                              <span>Revoke</span>
                            </>
                          )}
                        </PillButton>
                      </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* NATIVE <dialog> INVITE INCOMING EXECUTIVE MODAL */}
      <dialog
        ref={inviteDialogRef}
        aria-labelledby="invite-exec-title"
        className="max-w-md w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        <form onSubmit={handleInviteSubmit}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
            <h2
              id="invite-exec-title"
              className="text-lg font-display text-slate-900 dark:text-white"
            >
              Invite Incoming SRC Executive
            </h2>
            <button
              type="button"
              onClick={closeInviteModal}
              aria-label="Close invite dialog"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            <FormField
              id="inv-name"
              label="Executive Full Name"
              required
              placeholder="e.g. Hon. Samuel Boateng"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <FormField
              id="inv-email"
              label="Official Email Address"
              type="email"
              required
              placeholder="e.g. finance@src-kstu.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <FormField
              id="inv-portfolio"
              label="Council Portfolio / Office"
              required
              placeholder="e.g. SRC Financial Secretary"
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormSelect
                id="inv-role"
                label="Access Clearance"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'exec' | 'admin')}
              >
                <option value="exec">SRC Executive (exec)</option>
                <option value="admin">Super Admin (admin)</option>
              </FormSelect>

              <FormField
                id="inv-year"
                label="Academic Year"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-[11px] text-slate-500">
              Dispatches a single-use password setup link via{' '}
              <code className="font-mono">supabaseAdmin.auth.admin.inviteUserByEmail</code> and
              records an entry in <code className="font-mono">public.audit_logs</code>.
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <PillButton type="button" variant="subtle" onClick={closeInviteModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={inviting}>
              {inviting ? 'Dispatching...' : 'Send Executive Invite'}
            </PillButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
