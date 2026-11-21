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
import {
  FormField,
  FormSelect,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  Loader2,
  X,
  Plus,
} from 'lucide-react';

export default function ExecutiveHandoverPage() {
  const { role, user } = useAuth();
  const [roster, setRoster] = useState<ExecutiveStaffRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'invited' | 'revoked'>('all');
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
        <TopHeader title="Executives" />
        <SurfaceCard className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900">Only super admins can manage executives</p>
          <p className="text-sm text-slate-500 mt-1">Ask a super admin if you need a role changed.</p>
        </SurfaceCard>
      </div>
    );
  }

  const filteredRoster = roster.filter((r) =>
    filterStatus === 'all' ? true : r.status === filterStatus,
  );
  const countFor = (st: 'all' | 'active' | 'invited' | 'revoked') =>
    st === 'all' ? roster.length : roster.filter((r) => r.status === st).length;
  const statusText = (st: string) =>
    st === 'active' ? 'Active' : st === 'invited' ? 'Invited' : 'Revoked';
  const textButton = 'text-sm font-semibold hover:underline cursor-pointer disabled:opacity-40 disabled:no-underline';

  return (
    <div className="space-y-6">
      <TopHeader
        title="Executives"
        rightSlot={
          <PillButton type="button" variant="primary" onClick={openInviteModal}>
            <Plus className="h-4 w-4" />
            <span>Invite executive</span>
          </PillButton>
        }
      />

      {feedback ? (
        <div
          role="alert"
          aria-live="polite"
          className={`px-4 py-3 rounded-xl text-sm flex items-center justify-between gap-4 ${
            feedback.type === 'success' ? 'bg-[#EEF2FF] text-[#1E45FB]' : 'bg-rose-50 text-rose-700'
          }`}
        >
          <span className="font-medium">{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss"
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div role="tablist" aria-label="Filter executives" className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100">
        {(['all', 'active', 'invited', 'revoked'] as const).map((st) => (
          <button
            key={st}
            type="button"
            role="tab"
            aria-selected={filterStatus === st}
            onClick={() => setFilterStatus(st)}
            className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
              filterStatus === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {st === 'all' ? 'All' : statusText(st)}
            <span className="ml-1.5 text-slate-400 tabular-nums">{loading ? '' : countFor(st)}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <SurfaceCard className="py-16 flex justify-center">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
        </SurfaceCard>
      ) : filteredRoster.length === 0 ? (
        <SurfaceCard className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900">No one here</p>
        </SurfaceCard>
      ) : (
        <SurfaceCard className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-labelledby="handover-table-caption" className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[680px]">
              <caption id="handover-table-caption" className="sr-only">
                Executives
              </caption>
              <thead className="text-slate-500 border-b border-slate-100">
                <tr>
                  <th scope="col" className="py-3.5 px-6 font-medium">Name</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Role</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Term</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Status</th>
                  <th scope="col" className="py-3.5 px-6">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoster.map((exec) => {
                  const isSelf = exec.id === user?.id;
                  const busy = busyId === exec.id;
                  return (
                    <tr key={exec.id} className="hover:bg-slate-50 transition-colors">
                      <th scope="row" className="py-4 px-6 font-normal">
                        <p className="font-semibold text-slate-900">{exec.full_name}</p>
                        <p className="mt-1 text-slate-500">{exec.email}</p>
                      </th>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-700">
                        {exec.role === 'admin' ? 'Super admin' : 'Executive'}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-500 tabular-nums">
                        {exec.academic_year}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StatusBadge status={statusText(exec.status)} />
                      </td>
                      <td className="py-4 px-6 whitespace-nowrap">
                        <div className="flex items-center justify-end gap-4">
                          {isSelf ? (
                            <span className="text-sm text-slate-400">You</span>
                          ) : busy ? (
                            <Loader2 className="h-4 w-4 text-slate-400 animate-spin" aria-label="Updating" />
                          ) : exec.status === 'revoked' ? (
                            <button
                              type="button"
                              disabled={busyId !== null}
                              onClick={() => void handleStatusToggle(exec)}
                              className={`${textButton} text-[#1E45FB]`}
                            >
                              Restore
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void handleRoleToggle(exec)}
                                className={`${textButton} text-[#1E45FB]`}
                              >
                                {exec.role === 'admin' ? 'Make executive' : 'Make admin'}
                              </button>
                              <button
                                type="button"
                                disabled={busyId !== null}
                                onClick={() => void handleStatusToggle(exec)}
                                className={`${textButton} text-rose-600`}
                              >
                                Revoke
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      <dialog
        ref={inviteDialogRef}
        aria-labelledby="invite-exec-title"
        className="max-w-md w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        <form onSubmit={handleInviteSubmit}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2
              id="invite-exec-title"
              className="text-lg font-display text-slate-900 dark:text-white"
            >
              Invite executive
            </h2>
            <button
              type="button"
              onClick={closeInviteModal}
              aria-label="Close"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-4">
            <FormField
              id="inv-name"
              label="Full name"
              required
              placeholder="e.g. Hon. Samuel Boateng"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />

            <FormField
              id="inv-email"
              label="Email"
              type="email"
              required
              placeholder="e.g. finance@src-kstu.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <FormField
              id="inv-portfolio"
              label="Portfolio"
              required
              placeholder="e.g. SRC Financial Secretary"
              value={portfolio}
              onChange={(e) => setPortfolio(e.target.value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <FormSelect
                id="inv-role"
                label="Role"
                value={inviteRole}
                onChange={(e) => setInviteRole(e.target.value as 'exec' | 'admin')}
              >
                <option value="exec">Executive</option>
                <option value="admin">Super admin</option>
              </FormSelect>

              <FormField
                id="inv-year"
                label="Academic year"
                required
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
              />
            </div>

            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/70 dark:border-slate-700 text-xs text-slate-500">
              Dispatches a single-use password setup link via{' '}
              <code className="">supabaseAdmin.auth.admin.inviteUserByEmail</code> and
              records an entry in <code className="">public.audit_logs</code>.
            </div>
          </div>

          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <PillButton type="button" variant="subtle" onClick={closeInviteModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={inviting}>
              {inviting ? 'Sending…' : 'Send invite'}
            </PillButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
