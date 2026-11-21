'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  getDepartments,
  getExecutiveRoster,
  getFaculties,
  inviteExecutiveOfficer,
  sendExecutivePasswordReset,
  updateExecutiveOfficer,
  updateExecutiveRoleOrStatus,
} from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import {
  DEFAULT_EXEC_MODULES,
  EXEC_TOGGLEABLE_MODULES,
  ROLE_LABELS,
  STAFF_ROLES,
  type AdminModuleKey,
  type Department,
  type ExecutiveStaffRecord,
  type Faculty,
  type StaffRole,
} from '@kstu-src/shared';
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
  Building2,
  CheckCircle2,
  Edit,
  KeyRound,
  Loader2,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  UserCog,
  UserPlus,
  Users,
  X,
  XCircle,
} from 'lucide-react';

const ROLE_BADGE_STYLES: Record<StaffRole, string> = {
  admin:
    'bg-[#1E45FB]/10 text-[#1E45FB] border-[#1E45FB]/25 dark:bg-blue-950/60 dark:text-blue-300 dark:border-blue-800',
  exec:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  faculty_exec:
    'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  dept_exec:
    'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800',
};

export default function UsersAndRolesPage() {
  const { role } = useAuth();
  const [roster, setRoster] = useState<ExecutiveStaffRecord[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState<'all' | StaffRole>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'revoked'>('all');
  const [viewMode, setViewMode] = useViewMode('handover', 'table');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Invite / Edit Modal State
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editingExec, setEditingExec] = useState<ExecutiveStaffRecord | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [selectedRole, setSelectedRole] = useState<StaffRole>('exec');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [facultyId, setFacultyId] = useState<string>('');
  const [deptId, setDeptId] = useState<string>('');
  const [selectedModules, setSelectedModules] = useState<AdminModuleKey[]>(DEFAULT_EXEC_MODULES);
  const [submitting, setSubmitting] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 5000);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getExecutiveRoster(), getFaculties(), getDepartments()]).then(
      ([staff, facs, depts]) => {
        if (!active) return;
        setRoster(staff);
        setFaculties(facs);
        setDepartments(depts);
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  const filteredDepartments = useMemo(() => {
    if (!facultyId) return departments;
    return departments.filter((d) => String(d.faculty_id) === facultyId);
  }, [departments, facultyId]);

  const openModal = (existing?: ExecutiveStaffRecord) => {
    if (existing) {
      setEditingExec(existing);
      setFullName(existing.full_name);
      setEmail(existing.email);
      setPortfolio(existing.portfolio || '');
      setSelectedRole(existing.role);
      setAcademicYear(existing.academic_year || '2025/2026');
      setFacultyId(existing.faculty_id ? String(existing.faculty_id) : '');
      setDeptId(existing.dept_id ? String(existing.dept_id) : '');
      setSelectedModules(
        existing.permissions && existing.permissions.length > 0
          ? existing.permissions
          : DEFAULT_EXEC_MODULES,
      );
    } else {
      setEditingExec(null);
      setFullName('');
      setEmail('');
      setPortfolio('');
      setSelectedRole('exec');
      setAcademicYear('2025/2026');
      setFacultyId('');
      setDeptId('');
      setSelectedModules(DEFAULT_EXEC_MODULES);
    }
    setTimeout(() => dialogRef.current?.showModal(), 0);
  };

  const closeModal = () => {
    dialogRef.current?.close();
    setEditingExec(null);
  };

  const toggleModule = (modKey: AdminModuleKey) => {
    setSelectedModules((prev) =>
      prev.includes(modKey) ? prev.filter((k) => k !== modKey) : [...prev, modKey],
    );
  };

  const handleSaveSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!fullName.trim() || (!editingExec && !email.trim())) {
      showToast('error', 'Please fill in both Full Name and Email.');
      return;
    }
    if (selectedRole === 'faculty_exec' && !facultyId) {
      showToast('error', 'Please select a Faculty for a Faculty Executive.');
      return;
    }
    if (selectedRole === 'dept_exec' && (!facultyId || !deptId)) {
      showToast('error', 'Please select both Faculty and Department for a Department Executive.');
      return;
    }
    if (selectedRole === 'exec' && selectedModules.length === 0) {
      showToast('error', 'Select at least one operational module for this SRC Executive.');
      return;
    }

    setSubmitting(true);
    const allModulesSelected =
      selectedModules.length === DEFAULT_EXEC_MODULES.length;
    const payloadPermissions =
      selectedRole === 'exec' ? (allModulesSelected ? null : selectedModules) : null;

    const res = editingExec
      ? await updateExecutiveOfficer(editingExec.id, {
          full_name: fullName.trim(),
          portfolio: portfolio.trim(),
          role: selectedRole,
          academic_year: academicYear.trim(),
          faculty_id:
            selectedRole === 'faculty_exec' || selectedRole === 'dept_exec'
              ? Number(facultyId)
              : null,
          dept_id: selectedRole === 'dept_exec' ? Number(deptId) : null,
          permissions: payloadPermissions,
        })
      : await inviteExecutiveOfficer({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          portfolio: portfolio.trim() || ROLE_LABELS[selectedRole],
          role: selectedRole,
          academic_year: academicYear.trim(),
          faculty_id:
            selectedRole === 'faculty_exec' || selectedRole === 'dept_exec'
              ? Number(facultyId)
              : null,
          dept_id: selectedRole === 'dept_exec' ? Number(deptId) : null,
          permissions: payloadPermissions,
        });

    const refreshed = await getExecutiveRoster();
    setRoster(refreshed);
    setSubmitting(false);

    if (res.success) {
      closeModal();
      showToast('success', res.message);
    } else {
      showToast('error', res.message);
    }
  };

  const handleStatusToggle = async (exec: ExecutiveStaffRecord) => {
    const nextStatus = exec.status === 'revoked' ? 'active' : 'revoked';
    if (
      nextStatus === 'revoked' &&
      !window.confirm(
        `Revoke dashboard access for ${exec.full_name} (${exec.email})? They will remain listed under Revoked so you can restore them later.`,
      )
    ) {
      return;
    }
    const res = await updateExecutiveRoleOrStatus(exec.id, {
      status: nextStatus,
      role: exec.previous_role ?? exec.role,
    });
    const updated = await getExecutiveRoster();
    setRoster(updated);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  const handlePasswordReset = async (exec: ExecutiveStaffRecord) => {
    const res = await sendExecutivePasswordReset(exec.id);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  if (role !== 'admin') {
    return (
      <div className="space-y-6">
        <TopHeader
          title="Users & Role Management"
          subtitle="Restricted strictly to Super Administrators."
        />
        <SurfaceCard className="p-8 text-center space-y-3">
          <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
          <h2 className="text-lg font-display text-slate-900 dark:text-white">
            Super Administrator Clearance Required
          </h2>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Inviting executives, configuring Faculty/Department scopes, and managing per-module
            permissions requires <code className="font-mono">Super Admin</code> privileges.
          </p>
        </SurfaceCard>
      </div>
    );
  }

  const filteredRoster = roster.filter((r) => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (filterRole !== 'all' && r.role !== filterRole) return false;
    return true;
  });

  const activeCount = roster.filter((r) => r.status === 'active').length;
  const centralCount = roster.filter(
    (r) => (r.role === 'admin' || r.role === 'exec') && r.status === 'active',
  ).length;
  const scopedCount = roster.filter(
    (r) => (r.role === 'faculty_exec' || r.role === 'dept_exec') && r.status === 'active',
  ).length;
  const revokedCount = roster.filter((r) => r.status === 'revoked').length;

  const describeScope = (exec: ExecutiveStaffRecord) => {
    if (exec.role === 'admin') return 'Full University & Governance';
    if (exec.role === 'faculty_exec') return exec.faculty_name || 'Assigned Faculty';
    if (exec.role === 'dept_exec') {
      return exec.dept_name
        ? `${exec.dept_name}${exec.faculty_name ? ` (${exec.faculty_name})` : ''}`
        : 'Assigned Department';
    }
    if (!exec.permissions || exec.permissions.length === 0) {
      return 'All Operational Modules';
    }
    return `${exec.permissions.length} of ${DEFAULT_EXEC_MODULES.length} Modules`;
  };

  return (
    <div className="space-y-6">
      <TopHeader
        title="Users & Role Management"
        badge="RBAC & Executive Handover"
        subtitle="Invite or promote Super Admins, SRC Central Executives (with module permissions), Faculty Executives, and Department Executives."
        rightSlot={
          <PillButton type="button" variant="primary" onClick={() => openModal()}>
            <UserPlus className="h-4 w-4" />
            <span>Add / Promote Executive</span>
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

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Active Staff
            </span>
            <Users className="h-4 w-4 text-[#1E45FB]" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {activeCount}
            </span>
            <Sparkline data={[1, 2, 2, 3, 4, Math.max(4, activeCount)]} color="#1E45FB" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Central SRC &amp; Admins
            </span>
            <ShieldCheck className="h-4 w-4 text-[#00E96E]" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {centralCount}
            </span>
            <Sparkline data={[1, 1, 2, 2, 3, Math.max(3, centralCount)]} color="#00E96E" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Faculty &amp; Dept Execs
            </span>
            <Building2 className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {scopedCount}
            </span>
            <Sparkline data={[0, 1, 1, 2, 2, Math.max(2, scopedCount)]} color="#f59e0b" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Revoked / Past Terms
            </span>
            <XCircle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {revokedCount}
            </span>
            <Sparkline data={[0, 0, 1, 1, 1, Math.max(1, revokedCount)]} color="#f43f5e" />
          </div>
        </SurfaceCard>
      </div>

      {/* Filters & Roster */}
      <SurfaceCard className="p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', ...STAFF_ROLES] as const).map((r) => {
              const active = filterRole === r;
              return (
                <button
                  key={r}
                  type="button"
                  onClick={() => setFilterRole(r)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1E45FB] text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {r === 'all' ? 'All Roles' : ROLE_LABELS[r]}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              {(['all', 'active', 'revoked'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setFilterStatus(st)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize cursor-pointer transition-all ${
                    filterStatus === st
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="h-5 w-5 animate-spin text-[#1E45FB]" />
            <span>Loading executive roster...</span>
          </div>
        ) : filteredRoster.length === 0 ? (
          <div className="py-16 text-center space-y-2">
            <UserCog className="h-7 w-7 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-slate-900 dark:text-white">
              No executives match this filter
            </p>
            <p className="text-xs text-slate-500">
              Click &ldquo;Add / Promote Executive&rdquo; to invite a new officer or elevate an
              existing student account.
            </p>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3.5">Executive</th>
                  <th className="py-2.5 px-3">Role</th>
                  <th className="py-2.5 px-3">Scope &amp; Permissions</th>
                  <th className="py-2.5 px-3">Term</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {filteredRoster.map((exec) => (
                  <tr
                    key={exec.id}
                    className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <td className="py-3 px-3.5">
                      <div className="font-semibold text-slate-900 dark:text-white">
                        {exec.full_name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {exec.email} · {exec.portfolio}
                      </div>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${ROLE_BADGE_STYLES[exec.role]}`}
                      >
                        {ROLE_LABELS[exec.role]}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-slate-600 dark:text-slate-300">
                      {describeScope(exec)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap text-slate-500">
                      {exec.academic_year}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusBadge
                        status={exec.status === 'active' ? 'Approved' : 'Rejected'}
                      />
                    </td>
                    <td className="py-3 px-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        {exec.status === 'active' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => openModal(exec)}
                              title="Edit role, scope & permissions"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#1E45FB] hover:bg-blue-50 dark:hover:bg-blue-950/40 cursor-pointer"
                            >
                              <Edit className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handlePasswordReset(exec)}
                              title="Send password reset email"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                          </>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => void handleStatusToggle(exec)}
                          title={exec.status === 'revoked' ? 'Restore Access' : 'Revoke Access'}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            exec.status === 'revoked'
                              ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                              : 'text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                          }`}
                        >
                          {exec.status === 'revoked' ? (
                            <RotateCcw className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {filteredRoster.map((exec) => (
              <article
                key={exec.id}
                className="data-card p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${ROLE_BADGE_STYLES[exec.role]}`}
                    >
                      {ROLE_LABELS[exec.role]}
                    </span>
                    <StatusBadge
                      status={exec.status === 'active' ? 'Approved' : 'Rejected'}
                    />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                      {exec.full_name}
                    </h3>
                    <p className="text-xs text-slate-500">{exec.portfolio}</p>
                    <p className="text-[11px] text-slate-400 truncate mt-0.5">{exec.email}</p>
                  </div>
                  <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 px-2.5 py-1.5 rounded-lg">
                    <span className="font-semibold">Scope:</span> {describeScope(exec)}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Term {exec.academic_year}</span>
                  <div className="flex items-center gap-1">
                    {exec.status === 'active' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => openModal(exec)}
                          className="px-2 py-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-semibold cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handlePasswordReset(exec)}
                          className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 text-amber-600 cursor-pointer"
                          title="Send password reset"
                        >
                          <KeyRound className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : null}
                    <button
                      type="button"
                      onClick={() => void handleStatusToggle(exec)}
                      className={`px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                        exec.status === 'revoked'
                          ? 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
                          : 'text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40'
                      }`}
                    >
                      {exec.status === 'revoked' ? 'Restore' : 'Revoke'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </SurfaceCard>

      {/* Invite / Edit Executive Modal */}
      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
      >
        <form onSubmit={handleSaveSubmit} className="flex flex-col max-h-[88vh]">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div>
              <h2 className="text-base font-display font-bold">
                {editingExec ? 'Edit Executive Role & Scope' : 'Add or Promote Executive'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {editingExec
                  ? 'Changes apply immediately to Admin Portal access and Supabase RLS.'
                  : 'New emails receive an invite link; existing student accounts are automatically promoted.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-5 space-y-4 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField
                id="exec-name"
                label="Full Name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Kwame Boateng"
              />
              <FormField
                id="exec-email"
                label="Email Address"
                type="email"
                required
                disabled={Boolean(editingExec)}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="e.g. pro@src-kstu.com"
              />
              <FormSelect
                id="exec-role"
                label="Role"
                required
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as StaffRole)}
              >
                {STAFF_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </FormSelect>
              <FormField
                id="exec-portfolio"
                label="Portfolio / Title"
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
                placeholder="e.g. SRC PRO, FAST President"
              />
              <FormField
                id="exec-year"
                label="Academic Year / Term"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="2025/2026"
              />
            </div>

            {/* Faculty / Department Scope */}
            {(selectedRole === 'faculty_exec' || selectedRole === 'dept_exec') ? (
              <div className="rounded-xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/50 dark:bg-amber-950/20 p-4 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                  Academic Scope Assignment
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormSelect
                    id="exec-faculty"
                    label="Assigned Faculty"
                    required
                    value={facultyId}
                    onChange={(e) => {
                      setFacultyId(e.target.value);
                      setDeptId('');
                    }}
                  >
                    <option value="">Select Faculty...</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </FormSelect>

                  {selectedRole === 'dept_exec' ? (
                    <FormSelect
                      id="exec-dept"
                      label="Assigned Department"
                      required
                      value={deptId}
                      onChange={(e) => setDeptId(e.target.value)}
                    >
                      <option value="">Select Department...</option>
                      {filteredDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </FormSelect>
                  ) : null}
                </div>
                <p className="text-[11px] text-slate-600 dark:text-slate-400">
                  Access granted: <strong>Overview</strong>,{' '}
                  <strong>Targeted Announcements</strong>, <strong>Campus Resources</strong>, and{' '}
                  <strong>Student Directory</strong> strictly scoped to this{' '}
                  {selectedRole === 'faculty_exec' ? 'faculty' : 'department'}.
                </p>
              </div>
            ) : null}

            {/* Per-Executive Module Checkboxes for SRC Central Exec */}
            {selectedRole === 'exec' ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/30 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Allowed Admin Modules (Optional Restrictions)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedModules(DEFAULT_EXEC_MODULES)}
                    className="text-[11px] font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                  >
                    Select All
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {EXEC_TOGGLEABLE_MODULES.map((mod) => {
                    const checked = selectedModules.includes(mod.key);
                    return (
                      <label
                        key={mod.key}
                        className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs cursor-pointer transition-all ${
                          checked
                            ? 'bg-white dark:bg-slate-900 border-[#1E45FB]/40 shadow-2xs'
                            : 'bg-slate-100/50 dark:bg-slate-900/30 border-slate-200 dark:border-slate-800 opacity-70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(mod.key)}
                          className="mt-0.5 rounded border-slate-300 text-[#1E45FB] focus:ring-[#1E45FB]"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900 dark:text-white">
                            {mod.label}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug">
                            {mod.description}
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>

          <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 shrink-0">
            <PillButton type="button" variant="subtle" onClick={closeModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{editingExec ? 'Save Changes' : 'Send Invite / Promote'}</span>
            </PillButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
