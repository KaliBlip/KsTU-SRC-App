'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  getFaculties,
  saveFaculty,
  getDepartments,
  saveDepartment,
  getPrograms,
  saveProgram,
  getStudentDirectory,
  submitProgramExecNomination,
} from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import { toast } from '@/lib/toast';
import {
  PROGRAM_TYPE_OPTIONS,
  levelsForProgram,
  type Faculty,
  type Department,
  type AcademicProgram,
  type ProgramType,
  type StudentProfileRecord,
} from '@kstu-src/shared';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import {
  FormField,
  FormSelect,
  PillButton,
} from '@/components/ui/FormControls';
import {
  Plus,
  Search,
  Loader2,
  X,
} from '@/components/icons';

export default function AcademicsRegistryPage() {
  const { role } = useAuth();
  const isScopedExec = role === 'faculty_exec' || role === 'dept_exec';
  const [activeTab, setActiveTab] = useState<'students' | 'programs' | 'departments' | 'faculties'>(
    'students',
  );
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<AcademicProgram[]>([]);
  const [students, setStudents] = useState<StudentProfileRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Add Item Modal State
  const [modalMode, setModalMode] = useState<'faculty' | 'department' | 'program' | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState<number>(1);
  const [selectedDeptId, setSelectedDeptId] = useState<number>(101);
  const [programType, setProgramType] = useState<ProgramType>('B.TECH');
  const [saving, setSaving] = useState(false);
  const [nominatingId, setNominatingId] = useState<string | null>(null);
  const [nomineeConfirm, setNomineeConfirm] = useState<StudentProfileRecord | null>(null);
  const [nomineeLevel, setNomineeLevel] = useState<string>('100');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const nominateDialogRef = useRef<HTMLDialogElement>(null);

  const handleNominateStudent = (s: StudentProfileRecord) => {
    if (!s.program_id) {
      toast.error('Nomination unavailable', 'Student has not completed their programme selection.');
      return;
    }
    const prog = programs.find((p) => p.id === s.program_id);
    const validLevels = levelsForProgram(prog?.program_type, prog?.level_count);
    const defaultLevel = validLevels.includes(s.current_level)
      ? s.current_level
      : validLevels[0] ?? '100';
    setNomineeLevel(defaultLevel);
    setNomineeConfirm(s);
    nominateDialogRef.current?.showModal();
  };

  const closeNominateDialog = () => {
    nominateDialogRef.current?.close();
    setNomineeConfirm(null);
  };

  const confirmNominateStudent = async () => {
    if (!nomineeConfirm || nomineeConfirm.program_id == null) return;
    const s = nomineeConfirm;
    const programId = nomineeConfirm.program_id;
    setNominatingId(s.id);
    const res = await submitProgramExecNomination({
      target_user_id: s.id,
      program_id: programId,
      exec_level: nomineeLevel,
    });
    setNominatingId(null);
    closeNominateDialog();
    if (res.success) {
      toast.success('Nomination submitted', res.message);
    } else {
      toast.error('Nomination failed', res.message);
    }
  };

  useEffect(() => {
    let active = true;

    async function loadAll() {
      setLoading(true);
      const [facs, depts, progs, studs] = await Promise.all([
        getFaculties(),
        getDepartments(),
        getPrograms(),
        getStudentDirectory(searchQuery),
      ]);
      if (active) {
        setFaculties(facs);
        setDepartments(depts);
        setPrograms(progs);
        setStudents(studs);
        if (facs.length > 0) setSelectedFacultyId(facs[0].id);
        if (depts.length > 0) setSelectedDeptId(depts[0].id);
        setLoading(false);
      }
    }

    void loadAll();
    return () => {
      active = false;
    };
  }, [searchQuery]);

  const openModal = (mode: 'faculty' | 'department' | 'program') => {
    setModalMode(mode);
    setItemName('');
    setItemCode('');
    setTimeout(() => {
      dialogRef.current?.showModal();
    }, 0);
  };

  const closeModal = () => {
    dialogRef.current?.close();
    setModalMode(null);
  };

  const handleSaveItem = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!itemName.trim()) return;

    setSaving(true);
    if (modalMode === 'faculty') {
      const created = await saveFaculty({
        name: itemName,
        code: itemCode || itemName.slice(0, 4),
      });
      setFaculties((prev) => [created, ...prev]);
      toast.success('Faculty Added', `Added "${created.name}" (${created.code}).`);
    } else if (modalMode === 'department') {
      const created = await saveDepartment({
        faculty_id: selectedFacultyId,
        name: itemName,
        code: itemCode || itemName.slice(0, 4),
      });
      setDepartments((prev) => [created, ...prev]);
      toast.success('Department Added', `Added "${created.name}".`);
    } else if (modalMode === 'program') {
      const created = await saveProgram({
        department_id: selectedDeptId,
        name: itemName,
        program_type: programType,
      });
      setPrograms((prev) => [created, ...prev]);
      toast.success(
        'Programme Added',
        `Added "${created.name}" (${created.program_type}, ${created.level_count} ${created.level_count === 1 ? 'level' : 'levels'}).`,
      );
    }
    setSaving(false);
    closeModal();
  };

  const addAction =
    activeTab === 'programs'
      ? { mode: 'program' as const, label: 'Add programme' }
      : activeTab === 'departments'
        ? { mode: 'department' as const, label: 'Add department' }
        : activeTab === 'faculties'
          ? { mode: 'faculty' as const, label: 'Add faculty' }
          : null;

  const th = 'py-3.5 px-4 font-medium first:px-6';
  const td = 'py-4 px-4';

  const tables = {
    programs: {
      caption: 'Programmes',
      head: ['Programme', 'Department', 'Type', 'Levels'],
      rows: programs.map((p) => ({
        key: p.id,
        cells: [
          p.name,
          p.department_name,
          p.program_type,
          `${p.level_count} ${p.level_count === 1 ? 'level' : 'levels'}`,
        ],
      })),
    },
    departments: {
      caption: 'Departments',
      head: ['Department', 'Code', 'Faculty'],
      rows: departments.map((d) => ({ key: d.id, cells: [d.name, d.code, d.faculty_name] })),
    },
    faculties: {
      caption: 'Faculties',
      head: ['Faculty', 'Code'],
      rows: faculties.map((f) => ({ key: f.id, cells: [f.name, f.code] })),
    },
  } as const;

  const renderSimpleTable = (id: keyof typeof tables) => {
    const t = tables[id];
    return (
      <SurfaceCard className="!p-0 overflow-hidden">
        <div tabIndex={0} role="region" aria-label={t.caption} className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[560px]">
            <caption className="sr-only">{t.caption}</caption>
            <thead className="text-slate-500 border-b border-slate-100">
              <tr>
                {t.head.map((h) => (
                  <th key={h} scope="col" className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {t.rows.map((r) => (
                <tr key={r.key} className="hover:bg-slate-50 transition-colors">
                  {r.cells.map((c, i) =>
                    i === 0 ? (
                      <th key={i} scope="row" className="py-4 px-6 font-semibold text-slate-900">
                        {c}
                      </th>
                    ) : (
                      <td key={i} className={`${td} text-slate-600`}>
                        {c || '—'}
                      </td>
                    ),
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SurfaceCard>
    );
  };

  return (
    <div className="space-y-6">
      <TopHeader
        title={isScopedExec ? 'Student Directory' : 'Academics'}
        rightSlot={
          !isScopedExec && addAction ? (
            <PillButton type="button" variant="primary" onClick={() => openModal(addAction.mode)}>
              <Plus className="h-4 w-4" />
              <span>{addAction.label}</span>
            </PillButton>
          ) : undefined
        }
      />

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div role="tablist" aria-label="Academic records" className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100 self-start overflow-x-auto max-w-full">
          {(
            isScopedExec
              ? ([{ id: 'students', label: 'Students', count: students.length }] as const)
              : ([
                  { id: 'students', label: 'Students', count: students.length },
                  { id: 'programs', label: 'Programmes', count: programs.length },
                  { id: 'departments', label: 'Departments', count: departments.length },
                  { id: 'faculties', label: 'Faculties', count: faculties.length },
                ] as const)
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={activeTab === t.id}
              onClick={() => setActiveTab(t.id)}
              className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
              <span className="ml-1.5 text-slate-400 tabular-nums">{loading ? '' : t.count}</span>
            </button>
          ))}
        </div>
        {activeTab === 'students' ? (
          <div className="relative flex-1 max-w-md lg:ml-auto">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              aria-label="Search students"
              placeholder="Search by name, index number or email"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]"
            />
          </div>
        ) : null}
      </div>

      {loading ? (
        <SurfaceCard className="py-16 flex justify-center">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
        </SurfaceCard>
      ) : (
        <>
          <div role="tabpanel" aria-labelledby="tab-students" hidden={activeTab !== 'students'}>
            {students.length === 0 ? (
              <SurfaceCard className="py-16 text-center">
                <p className="text-base font-semibold text-slate-900">No students found</p>
                <p className="text-sm text-slate-500 mt-1">
                  Students appear here after they sign in to the app.
                </p>
              </SurfaceCard>
            ) : (
              <SurfaceCard className="!p-0 overflow-hidden">
                <div tabIndex={0} role="region" aria-label="Students" className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[680px]">
                    <caption className="sr-only">Students</caption>
                    <thead className="text-slate-500 border-b border-slate-100">
                      <tr>
                        {['Student', 'Index number', 'Programme', 'Level'].map((h) => (
                          <th key={h} scope="col" className={th}>
                            {h}
                          </th>
                        ))}
                        {role === 'dept_exec' ? (
                          <th scope="col" className={`${th} text-right pr-6`}>
                            Action
                          </th>
                        ) : null}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {students.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-50 transition-colors">
                          <th scope="row" className="py-4 px-6 font-normal">
                            <p className="font-semibold text-slate-900">{s.full_name}</p>
                            <p className="mt-1 text-slate-500">{s.email}</p>
                          </th>
                          <td className={`${td} text-slate-700 tabular-nums`}>{s.index_no || '—'}</td>
                          <td className={`${td} max-w-[260px]`}>
                            <p className="text-slate-700 truncate">{s.program_name || '—'}</p>
                            <p className="mt-1 text-slate-500 truncate">{s.department_name}</p>
                          </td>
                          <td className={`${td} text-slate-700`}>{s.current_level || '—'}</td>
                          {role === 'dept_exec' ? (
                            <td className={`${td} pr-6 text-right whitespace-nowrap`}>
                              <PillButton
                                type="button"
                                variant="subtle"
                                disabled={!s.program_id || nominatingId === s.id}
                                onClick={() => void handleNominateStudent(s)}
                              >
                                {nominatingId === s.id ? 'Submitting…' : 'Nominate rep'}
                              </PillButton>
                            </td>
                          ) : null}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </SurfaceCard>
            )}
          </div>

          <div role="tabpanel" aria-labelledby="tab-programs" hidden={activeTab !== 'programs'}>
            {renderSimpleTable('programs')}
          </div>
          <div role="tabpanel" aria-labelledby="tab-departments" hidden={activeTab !== 'departments'}>
            {renderSimpleTable('departments')}
          </div>
          <div role="tabpanel" aria-labelledby="tab-faculties" hidden={activeTab !== 'faculties'}>
            {renderSimpleTable('faculties')}
          </div>
        </>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="academic-modal-title"
        onClose={() => setModalMode(null)}
        className="max-w-md w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        {modalMode ? (
          <form onSubmit={handleSaveItem}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h2
                id="academic-modal-title"
                className="text-lg font-display text-slate-900"
              >
                {modalMode === 'program' ? 'Add programme' : `Add ${modalMode}`}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {modalMode === 'department' ? (
                <FormSelect
                  id="parent-faculty"
                  label="Faculty"
                  value={selectedFacultyId}
                  onChange={(e) => setSelectedFacultyId(Number(e.target.value))}
                >
                  {faculties.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name} ({f.code})
                    </option>
                  ))}
                </FormSelect>
              ) : null}

              {modalMode === 'program' ? (
                <>
                  <FormSelect
                    id="parent-dept"
                    label="Department"
                    value={selectedDeptId}
                    onChange={(e) => setSelectedDeptId(Number(e.target.value))}
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </FormSelect>

                  <FormSelect
                    id="prog-type"
                    label="Programme type"
                    value={programType}
                    onChange={(e) => setProgramType(e.target.value as ProgramType)}
                  >
                    {PROGRAM_TYPE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </FormSelect>
                </>
              ) : null}

              <FormField
                id="item-name"
                label="Name"
                required
                placeholder={
                  modalMode === 'faculty'
                    ? 'e.g. Faculty of Applied Sciences and Technology'
                    : modalMode === 'department'
                      ? 'e.g. Computer Science (COMPSSA)'
                      : 'e.g. BTech Artificial Intelligence'
                }
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
              />

              {modalMode !== 'program' ? (
                <FormField
                  id="item-code"
                  label="Short code"
                  required
                  placeholder={modalMode === 'faculty' ? 'e.g. FAST' : 'e.g. CS'}
                  value={itemCode}
                  onChange={(e) => setItemCode(e.target.value)}
                />
              ) : null}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
              <PillButton type="button" variant="subtle" onClick={closeModal}>
                Cancel
              </PillButton>
              <PillButton type="submit" variant="primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save'}
              </PillButton>
            </div>
          </form>
        ) : null}
      </dialog>

      <dialog
        ref={nominateDialogRef}
        onCancel={(e) => {
          e.preventDefault();
          closeNominateDialog();
        }}
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl backdrop:bg-slate-900/40"
      >
        {nomineeConfirm ? (
          <div className="space-y-4">
            <div>
              <h3 className="text-lg font-display text-slate-900">
                Nominate Program Executive?
              </h3>
              <p className="text-sm text-slate-600 mt-1">
                Nominate {nomineeConfirm.full_name} as Level {nomineeLevel} Program Executive
                for {nomineeConfirm.program_name}. Once approved by a Super Admin, they will
                manage both the main programme group and the Level {nomineeLevel} group.
              </p>
            </div>
            <FormSelect
              id="nominate-exec-level"
              label="Assigned level"
              value={nomineeLevel}
              onChange={(e) => setNomineeLevel(e.target.value)}
            >
              {levelsForProgram(
                programs.find((p) => p.id === nomineeConfirm.program_id)?.program_type,
                programs.find((p) => p.id === nomineeConfirm.program_id)?.level_count,
              ).map((lvl) => (
                <option key={lvl} value={lvl}>
                  Level {lvl}
                </option>
              ))}
            </FormSelect>
            <div className="flex items-center justify-end gap-2 pt-2">
              <PillButton type="button" variant="subtle" onClick={closeNominateDialog}>
                Cancel
              </PillButton>
              <PillButton
                type="button"
                variant="primary"
                disabled={nominatingId === nomineeConfirm.id}
                onClick={() => void confirmNominateStudent()}
              >
                {nominatingId === nomineeConfirm.id ? 'Submitting…' : 'Submit nomination'}
              </PillButton>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
