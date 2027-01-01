'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  currentAcademicYear,
  getDepartments,
  getExecRoleRequests,
  getExecutiveRoster,
  getFaculties,
  getPrograms,
  inviteExecutiveOfficer,
  reviewProgramExecRequest,
  sendExecutivePasswordReset,
  updateExecutiveOfficer,
  updateExecutiveRoleOrStatus,
} from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/lib/toast';
import {
  DEFAULT_EXEC_MODULES,
  EXEC_TOGGLEABLE_MODULES,
  ROLE_LABELS,
  STAFF_ROLES,
  levelsForProgram,
  type AcademicProgram,
  type AdminModuleKey,
  type Department,
  type ExecRoleRequest,
  type ExecutiveStaffRecord,
  type Faculty,
  type StaffRole,
} from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FormField,
  FormSelect,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  Edit,
  KeyRound,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  UserPlus,
  X,
  XCircle,
} from '@/components/icons';

const ROLE_BADGE_STYLES: Record<StaffRole, string> = {
  admin: 'bg-[#EEF2FF] text-[#1E45FB]',
  exec: 'bg-emerald-50 text-emerald-700',
  faculty_exec: 'bg-amber-50 text-amber-800',
  dept_exec: 'bg-purple-50 text-purple-700',
  program_exec: 'bg-sky-50 text-sky-700',
};

export default function UsersAndRolesPage() {
  const { user, role } = useAuth();
  const [roster, setRoster] = useState<ExecutiveStaffRecord[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<AcademicProgram[]>([]);
  const [pendingRequests, setPendingRequests] = useState<ExecRoleRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterRole, setFilterRole] = useState<'all' | StaffRole>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'revoked'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useViewMode('handover', 'table');
  const [busyId, setBusyId] = useState<string | null>(null);

  // Invite / Edit Modal State
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [editingExec, setEditingExec] = useState<ExecutiveStaffRecord | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [portfolio, setPortfolio] = useState('');
  const [selectedRole, setSelectedRole] = useState<StaffRole>('exec');
  const [academicYear, setAcademicYear] = useState(currentAcademicYear());
  const [facultyId, setFacultyId] = useState<string>('');
  const [deptId, setDeptId] = useState<string>('');
  const [programId, setProgramId] = useState<string>('');
  const [execLevel, setExecLevel] = useState<string>('100');
  const [selectedModules, setSelectedModules] = useState<AdminModuleKey[]>(DEFAULT_EXEC_MODULES);
  const [submitting, setSubmitting] = useState(false);

  // Nomination Rejection Dialog State
  const [rejectTarget, setRejectTarget] = useState<ExecRoleRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const rejectDialogRef = useRef<HTMLDialogElement>(null);

  const showToast = (type: 'success' | 'error', text: string) => {
    if (type === 'success') {
      toast.success('Users & Roles', text);
    } else {
      toast.error('Role Action Failed', text);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      getExecutiveRoster(),
      getFaculties(),
      getDepartments(),
      getPrograms(),
      getExecRoleRequests('pending'),
    ]).then(([staff, facs, depts, progs, reqs]) => {
      if (!active) return;
      setRoster(staff);
      setFaculties(facs);
      setDepartments(depts);
      setPrograms(progs);
      setPendingRequests(reqs);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const filteredDepartments = useMemo(() => {
    if (!facultyId) return departments;
    return departments.filter((d) => String(d.faculty_id) === facultyId);
  }, [departments, facultyId]);

  const filteredPrograms = useMemo(() => {
    if (!deptId) return programs;
    return programs.filter((p) => String(p.department_id) === deptId);
  }, [programs, deptId]);

  const selectedProgram = useMemo(
    () => programs.find((p) => String(p.id) === programId) ?? null,
    [programs, programId],
  );

  const availableExecLevels = useMemo(
    () => levelsForProgram(selectedProgram?.program_type, selectedProgram?.level_count),
    [selectedProgram],
  );

  const openModal = (existing?: ExecutiveStaffRecord) => {
    if (existing) {
      setEditingExec(existing);
      setFullName(existing.full_name);
      setEmail(existing.email);
      setPortfolio(existing.portfolio || '');
      setSelectedRole(existing.role);
      setAcademicYear(existing.academic_year || currentAcademicYear());
      setFacultyId(existing.faculty_id ? String(existing.faculty_id) : '');
      setDeptId(existing.dept_id ? String(existing.dept_id) : '');
      setProgramId(existing.program_id ? String(existing.program_id) : '');
      setExecLevel(existing.exec_level || '100');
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
      setAcademicYear(currentAcademicYear());
      setFacultyId('');
      setDeptId('');
      setProgramId('');
      setExecLevel('100');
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
      showToast('error', 'Please fill in both full name and email.');
      return;
    }
    if (selectedRole === 'faculty_exec' && !facultyId) {
      showToast('error', 'Please select a faculty for a Faculty Executive.');
      return;
    }
    if (selectedRole === 'dept_exec' && (!facultyId || !deptId)) {
      showToast('error', 'Please select both a faculty and a department.');
      return;
    }
    if (selectedRole === 'program_exec' && (!facultyId || !deptId || !programId || !execLevel)) {
      showToast('error', 'Please select faculty, department, programme, and academic level.');
      return;
    }
    if (selectedRole === 'exec' && selectedModules.length === 0) {
      showToast('error', 'Select at least one module for this SRC Executive.');
      return;
    }

    setSubmitting(true);
    const allModulesSelected =
      selectedModules.length === DEFAULT_EXEC_MODULES.length;
    const payloadPermissions =
      selectedRole === 'exec' ? (allModulesSelected ? null : selectedModules) : null;

    const scopedFacultyId =
      selectedRole === 'faculty_exec' ||
      selectedRole === 'dept_exec' ||
      selectedRole === 'program_exec'
        ? Number(facultyId)
        : null;
    const scopedDeptId =
      selectedRole === 'dept_exec' || selectedRole === 'program_exec'
        ? Number(deptId)
        : null;
    const scopedProgramId = selectedRole === 'program_exec' ? Number(programId) : null;
    const scopedExecLevel = selectedRole === 'program_exec' ? execLevel : null;

    const res = editingExec
      ? await updateExecutiveOfficer(editingExec.id, {
          full_name: fullName.trim(),
          portfolio: portfolio.trim(),
          role: selectedRole,
          academic_year: academicYear.trim(),
          faculty_id: scopedFacultyId,
          dept_id: scopedDeptId,
          program_id: scopedProgramId,
          exec_level: scopedExecLevel,
          permissions: payloadPermissions,
        })
      : await inviteExecutiveOfficer({
          full_name: fullName.trim(),
          email: email.trim().toLowerCase(),
          portfolio:
            portfolio.trim() ||
            (selectedRole === 'program_exec' && scopedExecLevel
              ? `Level ${scopedExecLevel} Program Executive`
              : ROLE_LABELS[selectedRole]),
          role: selectedRole,
          academic_year: academicYear.trim(),
          faculty_id: scopedFacultyId,
          dept_id: scopedDeptId,
          program_id: scopedProgramId,
          exec_level: scopedExecLevel,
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
        `Revoke portal access for ${exec.full_name} (${exec.email})? They will remain listed under Revoked so you can restore them later.`,
      )
    ) {
      return;
    }
    setBusyId(exec.id);
    const res = await updateExecutiveRoleOrStatus(exec.id, {
      status: nextStatus,
      role: exec.previous_role ?? exec.role,
    });
    const updated = await getExecutiveRoster();
    setRoster(updated);
    setBusyId(null);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  const handlePasswordReset = async (exec: ExecutiveStaffRecord) => {
    setBusyId(exec.id);
    const res = await sendExecutivePasswordReset(exec.id);
    setBusyId(null);
    showToast(res.success ? 'success' : 'error', res.message);
  };

  if (role !== 'admin') {
    return (
      <div className="space-y-6">
        <TopHeader title="Users & roles" />
        <SurfaceCard className="p-8 text-center space-y-3">
          <ShieldAlert className="h-7 w-7 text-rose-500 mx-auto" />
          <h2 className="text-lg font-display text-slate-900">
            Super Admin access required
          </h2>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Only Super Administrators can invite executives, assign Faculty or Department scopes,
            and configure module permissions.
          </p>
        </SurfaceCard>
      </div>
    );
  }

  const filteredRoster = roster.filter((r) => {
    if (filterStatus !== 'all' && r.status !== filterStatus) return false;
    if (filterRole !== 'all' && r.role !== filterRole) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        r.full_name.toLowerCase().includes(q) ||
        r.email.toLowerCase().includes(q) ||
        r.portfolio.toLowerCase().includes(q) ||
        (r.faculty_name || '').toLowerCase().includes(q) ||
        (r.dept_name || '').toLowerCase().includes(q) ||
        (r.program_name || '').toLowerCase().includes(q)
      );
    }
    return true;
  });

  const openRejectDialog = (req: ExecRoleRequest) => {
    setRejectTarget(req);
    setRejectReason('');
    rejectDialogRef.current?.showModal();
  };

  const closeRejectDialog = () => {
    rejectDialogRef.current?.close();
    setRejectTarget(null);
    setRejectReason('');
  };

  const executeReviewNomination = async (
    req: ExecRoleRequest,
    decision: 'approve' | 'reject',
    rejectionReason?: string,
  ) => {
    setBusyId(`nom-${req.id}`);
    const res = await reviewProgramExecRequest({
      request_id: req.id,
      decision,
      rejection_reason: rejectionReason,
    });
    const [updatedRoster, updatedReqs] = await Promise.all([
      getExecutiveRoster(),
      getExecRoleRequests('pending'),
    ]);
    setRoster(updatedRoster);
    setPendingRequests(updatedReqs);
    setBusyId(null);
    closeRejectDialog();
    showToast(res.success ? 'success' : 'error', res.message);
  };

  const handleReviewNomination = async (
    req: ExecRoleRequest,
    decision: 'approve' | 'reject',
  ) => {
    if (decision === 'reject') {
      openRejectDialog(req);
      return;
    }
    await executeReviewNomination(req, 'approve');
  };

  const describeScope = (exec: ExecutiveStaffRecord) => {
    if (exec.role === 'admin') return 'Full portal & governance';
    if (exec.role === 'faculty_exec') return exec.faculty_name || 'Assigned faculty';
    if (exec.role === 'dept_exec') {
      return exec.dept_name
        ? `${exec.dept_name}${exec.faculty_name ? ` · ${exec.faculty_name}` : ''}`
        : 'Assigned department';
    }
    if (exec.role === 'program_exec') {
      const levelSuffix = exec.exec_level ? ` · Level ${exec.exec_level}` : '';
      return exec.program_name
        ? `${exec.program_name}${levelSuffix}${exec.dept_name ? ` · ${exec.dept_name}` : ''}`
        : `Assigned programme${levelSuffix} (chat moderation only)`;
    }
    if (!exec.permissions || exec.permissions.length === 0) {
      return 'All operational modules';
    }
    return `${exec.permissions.length} of ${DEFAULT_EXEC_MODULES.length} modules`;
  };

  const iconButton =
    'h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40';
  const th = 'py-3.5 px-4 font-medium first:px-6';
  const td = 'py-4 px-4';

  return (
    <div className="space-y-6">
      <TopHeader
        title="Users & roles"
        badge={loading ? undefined : String(roster.filter((r) => r.status === 'active').length)}
        rightSlot={
          <PillButton type="button" variant="primary" onClick={() => openModal()}>
            <UserPlus className="h-4 w-4" />
            <span>Add executive</span>
          </PillButton>
        }
      />

      {pendingRequests.length > 0 ? (
        <SurfaceCard className="p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-display text-slate-900">
                Pending Program Executive nominations ({pendingRequests.length})
              </h2>
              <p className="text-xs text-slate-500">
                Submitted by Department or Program Executives for your approval.
              </p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingRequests.map((req) => (
              <div
                key={req.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-slate-900">
                    {req.target_name} · {req.program_name}
                    {req.exec_level ? ` · Level ${req.exec_level}` : ''}
                  </div>
                  <div className="text-xs text-slate-500">
                    {req.portfolio} ({req.academic_year}) · Requested by {req.requested_by_name}
                    {req.notes ? ` · "${req.notes}"` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <PillButton
                    type="button"
                    variant="subtle"
                    disabled={busyId === `nom-${req.id}`}
                    onClick={() => void handleReviewNomination(req, 'reject')}
                  >
                    Reject
                  </PillButton>
                  <PillButton
                    type="button"
                    variant="primary"
                    disabled={busyId === `nom-${req.id}`}
                    onClick={() => void handleReviewNomination(req, 'approve')}
                  >
                    Approve
                  </PillButton>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      ) : null}

      {/* Filter Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center gap-3">
        <div
          role="tablist"
          aria-label="Filter by role"
          className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100 self-start overflow-x-auto max-w-full"
        >
          {(['all', ...STAFF_ROLES] as const).map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={filterRole === r}
              onClick={() => setFilterRole(r)}
              className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                filterRole === r
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {r === 'all' ? 'All roles' : ROLE_LABELS[r]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 xl:ml-auto">
          <div className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100">
            {(['all', 'active', 'revoked'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFilterStatus(st)}
                className={`h-8 px-3 rounded-md text-sm font-semibold capitalize transition-colors cursor-pointer ${
                  filterStatus === st
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative flex-1 min-w-[200px] sm:w-60">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              aria-label="Search executives"
              placeholder="Search name, email, faculty"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]"
            />
          </div>

          <ViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {/* Roster */}
      {loading ? (
        <SurfaceCard className="py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1E45FB] mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading executives...</p>
        </SurfaceCard>
      ) : filteredRoster.length === 0 ? (
        <SurfaceCard className="py-16 text-center space-y-2">
          <p className="text-base font-display text-slate-900">No executives found</p>
          <p className="text-sm text-slate-500">
            Add an incoming officer or adjust your role and status filters.
          </p>
        </SurfaceCard>
      ) : viewMode === 'table' ? (
        <SurfaceCard className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Executives roster" className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[760px]">
              <caption className="sr-only">Executives and roles</caption>
              <thead className="text-slate-500 border-b border-slate-100">
                <tr>
                  <th scope="col" className={th}>Executive</th>
                  <th scope="col" className={th}>Role</th>
                  <th scope="col" className={th}>Scope &amp; access</th>
                  <th scope="col" className={th}>Term</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={`${th} text-right pr-6`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoster.map((exec) => {
                  const isSelf = exec.id === user?.id;
                  const isBusy = busyId === exec.id;
                  return (
                    <tr key={exec.id} className="hover:bg-slate-50 transition-colors">
                      <th scope="row" className="py-4 px-6 font-normal text-left">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-900">{exec.full_name}</span>
                          {isSelf ? (
                            <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                              You
                            </span>
                          ) : null}
                        </div>
                        <div className="text-slate-500 text-xs mt-0.5">
                          {exec.email} · {exec.portfolio}
                        </div>
                      </th>
                      <td className={`${td} whitespace-nowrap`}>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${ROLE_BADGE_STYLES[exec.role]}`}
                        >
                          {ROLE_LABELS[exec.role]}
                        </span>
                      </td>
                      <td className={`${td} text-slate-600`}>{describeScope(exec)}</td>
                      <td className={`${td} whitespace-nowrap text-slate-500 tabular-nums`}>
                        {exec.academic_year}
                      </td>
                      <td className={`${td} whitespace-nowrap`}>
                        <StatusBadge status={exec.status === 'active' ? 'Active' : 'Revoked'} />
                      </td>
                      <td className={`${td} pr-6 text-right whitespace-nowrap`}>
                        {isSelf ? (
                          <span className="text-xs text-slate-400">Signed in</span>
                        ) : (
                          <div className="inline-flex items-center gap-1">
                            {exec.status === 'active' ? (
                              <>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => openModal(exec)}
                                  title="Edit role & permissions"
                                  aria-label={`Edit ${exec.full_name}`}
                                  className={iconButton}
                                >
                                  <Edit className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => void handlePasswordReset(exec)}
                                  title="Send password reset email"
                                  aria-label={`Send password reset to ${exec.full_name}`}
                                  className={iconButton}
                                >
                                  <KeyRound className="h-4 w-4" />
                                </button>
                              </>
                            ) : null}
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void handleStatusToggle(exec)}
                              title={exec.status === 'revoked' ? 'Restore access' : 'Revoke access'}
                              aria-label={
                                exec.status === 'revoked'
                                  ? `Restore ${exec.full_name}`
                                  : `Revoke ${exec.full_name}`
                              }
                              className={`${iconButton} ${
                                exec.status === 'revoked'
                                  ? 'hover:text-emerald-700 hover:bg-emerald-50'
                                  : 'hover:text-rose-600 hover:bg-rose-50'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : exec.status === 'revoked' ? (
                                <RotateCcw className="h-4 w-4" />
                              ) : (
                                <XCircle className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredRoster.map((exec) => {
            const isSelf = exec.id === user?.id;
            const isBusy = busyId === exec.id;
            return (
              <SurfaceCard key={exec.id} className="flex flex-col justify-between gap-4">
                <article className="data-card space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${ROLE_BADGE_STYLES[exec.role]}`}
                    >
                      {ROLE_LABELS[exec.role]}
                    </span>
                    <StatusBadge status={exec.status === 'active' ? 'Active' : 'Revoked'} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-display text-slate-900">{exec.full_name}</h3>
                      {isSelf ? (
                        <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-600">
                          You
                        </span>
                      ) : null}
                    </div>
                    <p className="text-sm text-slate-600">{exec.portfolio}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">{exec.email}</p>
                  </div>
                  <p className="text-sm text-slate-600 bg-slate-50 px-3 py-2 rounded-lg">
                    {describeScope(exec)}
                  </p>
                </article>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>Term {exec.academic_year}</span>
                  {isSelf ? (
                    <span className="text-slate-400">Signed in</span>
                  ) : (
                    <div className="flex items-center gap-1">
                      {exec.status === 'active' ? (
                        <>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => openModal(exec)}
                            className="px-2.5 py-1 rounded-lg hover:bg-slate-100 text-slate-700 font-semibold cursor-pointer"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void handlePasswordReset(exec)}
                            className={iconButton}
                            title="Send password reset"
                          >
                            <KeyRound className="h-4 w-4" />
                          </button>
                        </>
                      ) : null}
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleStatusToggle(exec)}
                        className={`px-2.5 py-1 rounded-lg font-semibold cursor-pointer ${
                          exec.status === 'revoked'
                            ? 'text-emerald-700 hover:bg-emerald-50'
                            : 'text-rose-600 hover:bg-rose-50'
                        }`}
                      >
                        {exec.status === 'revoked' ? 'Restore' : 'Revoke'}
                      </button>
                    </div>
                  )}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Invite / Edit Executive Modal */}
      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-xl rounded-2xl border-0 bg-white text-slate-900 p-0 shadow-2xl"
      >
        <form onSubmit={handleSaveSubmit} className="flex flex-col max-h-[88vh]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
            <div>
              <h2 className="text-lg font-display text-slate-900">
                {editingExec ? 'Edit executive' : 'Add or promote executive'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                {editingExec
                  ? 'Updates take effect immediately.'
                  : 'New emails receive an invite; existing student accounts are promoted.'}
              </p>
            </div>
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close"
              className={iconButton}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="exec-name"
                label="Full name"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Kwame Boateng"
              />
              <FormField
                id="exec-email"
                label="Email address"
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
                label="Portfolio"
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
                placeholder="e.g. SRC PRO, FAST President"
              />
              <FormField
                id="exec-year"
                label="Academic year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder={currentAcademicYear()}
              />
            </div>

            {(selectedRole === 'faculty_exec' ||
              selectedRole === 'dept_exec' ||
              selectedRole === 'program_exec') ? (
              <div className="rounded-xl bg-amber-50/70 p-4 space-y-3">
                <p className="text-xs font-semibold text-amber-900">Academic scope</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormSelect
                    id="exec-faculty"
                    label="Faculty"
                    required
                    value={facultyId}
                    onChange={(e) => {
                      setFacultyId(e.target.value);
                      setDeptId('');
                      setProgramId('');
                    }}
                  >
                    <option value="">Select faculty...</option>
                    {faculties.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </FormSelect>

                  {(selectedRole === 'dept_exec' || selectedRole === 'program_exec') ? (
                    <FormSelect
                      id="exec-dept"
                      label="Department"
                      required
                      value={deptId}
                      onChange={(e) => {
                        setDeptId(e.target.value);
                        setProgramId('');
                      }}
                    >
                      <option value="">Select department...</option>
                      {filteredDepartments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </FormSelect>
                  ) : null}

                  {selectedRole === 'program_exec' ? (
                    <>
                      <FormSelect
                        id="exec-program"
                        label="Programme"
                        required
                        value={programId}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          setProgramId(nextId);
                          const prog = programs.find((p) => String(p.id) === nextId);
                          const valid = levelsForProgram(prog?.program_type, prog?.level_count);
                          if (!valid.includes(execLevel as '100' | '200' | '300' | '400')) {
                            setExecLevel(valid[0] ?? '100');
                          }
                        }}
                      >
                        <option value="">Select programme...</option>
                        {filteredPrograms.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.program_type})
                          </option>
                        ))}
                      </FormSelect>

                      <FormSelect
                        id="exec-level"
                        label="Assigned level"
                        required
                        value={execLevel}
                        onChange={(e) => setExecLevel(e.target.value)}
                      >
                        {availableExecLevels.map((lvl) => (
                          <option key={lvl} value={lvl}>
                            Level {lvl}
                          </option>
                        ))}
                      </FormSelect>
                    </>
                  ) : null}
                </div>
                <p className="text-xs text-slate-600">
                  {selectedRole === 'program_exec'
                    ? 'Multiple Program Executives can be assigned per programme (one or more per level). Each manages both the main Programme group and their assigned Level group.'
                    : `Access includes Overview, targeted Announcements, Campus Resources, Chat Moderation, and the Student Directory strictly for this ${selectedRole === 'faculty_exec' ? 'faculty' : 'department'}.`}
                </p>
              </div>
            ) : null}

            {selectedRole === 'exec' ? (
              <div className="rounded-xl bg-slate-50 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700">
                    Allowed modules (optional restrictions)
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedModules(DEFAULT_EXEC_MODULES)}
                    className="text-xs font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                  >
                    Select all
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {EXEC_TOGGLEABLE_MODULES.map((mod) => {
                    const checked = selectedModules.includes(mod.key);
                    return (
                      <label
                        key={mod.key}
                        className={`flex items-start gap-2.5 p-3 rounded-xl border text-sm cursor-pointer transition-colors ${
                          checked
                            ? 'bg-white border-[#1E45FB]/40'
                            : 'bg-slate-100/60 border-slate-200 opacity-70'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleModule(mod.key)}
                          className="mt-1 rounded border-slate-300 text-[#1E45FB] focus:ring-[#1E45FB]"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-slate-900">{mod.label}</div>
                          <div className="text-xs text-slate-500 leading-snug">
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

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50/70 shrink-0">
            <PillButton type="button" variant="subtle" onClick={closeModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={submitting}>
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{editingExec ? 'Save changes' : 'Send invite'}</span>
            </PillButton>
          </div>
        </form>
      </dialog>

      <dialog
        ref={rejectDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeRejectDialog();
        }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-900/40"
      >
        {rejectTarget ? (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-display text-slate-900">
                Decline nomination?
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Decline {rejectTarget.target_name}&apos;s Program Executive nomination for{' '}
                {rejectTarget.program_name}.
              </p>
            </div>
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="reject-nomination-reason"
                className="block text-sm font-semibold text-slate-800"
              >
                Reason (optional)
              </label>
              <textarea
                id="reject-nomination-reason"
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Add a brief reason for the nominator…"
                className="w-full px-3 py-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 min-h-[84px]"
              />
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <PillButton type="button" variant="subtle" onClick={closeRejectDialog}>
                Cancel
              </PillButton>
              <PillButton
                type="button"
                variant="danger"
                disabled={busyId === `nom-${rejectTarget.id}`}
                onClick={() =>
                  void executeReviewNomination(
                    rejectTarget,
                    'reject',
                    rejectReason.trim() || undefined,
                  )
                }
              >
                Decline nomination
              </PillButton>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
