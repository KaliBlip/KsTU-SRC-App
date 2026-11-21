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
} from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import type {
  Faculty,
  Department,
  AcademicProgram,
  StudentProfileRecord,
} from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { Sparkline } from '@/components/ui/Sparkline';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FormField,
  FormSelect,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  BookOpen,
  Users,
  Building,
  Layers,
  Plus,
  Search,
  CheckCircle2,
  Loader2,
  X,
} from 'lucide-react';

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
  const [feedback, setFeedback] = useState<string | null>(null);
  const [viewMode, setViewMode] = useViewMode('academics', 'table');

  // Add Item Modal State
  const [modalMode, setModalMode] = useState<'faculty' | 'department' | 'program' | null>(null);
  const [itemName, setItemName] = useState('');
  const [itemCode, setItemCode] = useState('');
  const [selectedFacultyId, setSelectedFacultyId] = useState<number>(1);
  const [selectedDeptId, setSelectedDeptId] = useState<number>(101);
  const [degreeType, setDegreeType] = useState<'BTech' | 'HND' | 'MTech' | 'Diploma'>('BTech');
  const [durationYears, setDurationYears] = useState<number>(4);
  const [saving, setSaving] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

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
      setFeedback(`Added faculty "${created.name}" (${created.code}).`);
    } else if (modalMode === 'department') {
      const created = await saveDepartment({
        faculty_id: selectedFacultyId,
        name: itemName,
        code: itemCode || itemName.slice(0, 4),
      });
      setDepartments((prev) => [created, ...prev]);
      setFeedback(`Added department "${created.name}".`);
    } else if (modalMode === 'program') {
      const created = await saveProgram({
        department_id: selectedDeptId,
        name: itemName,
        degree_type: degreeType,
        duration_years: durationYears,
      });
      setPrograms((prev) => [created, ...prev]);
      setFeedback(`Added programme "${created.name}".`);
    }
    setSaving(false);
    closeModal();
    setTimeout(() => setFeedback(null), 4000);
  };

  return (
    <div className="space-y-6">
      <TopHeader
        title={isScopedExec ? 'Student Directory' : 'Academic Registry & Student Directory'}
        badge={
          isScopedExec
            ? `${students.length} Students in Scope`
            : `${faculties.length} Faculties • ${programs.length} Programmes`
        }
        subtitle={
          isScopedExec
            ? 'Verified KsTU students registered under your assigned faculty or department.'
            : 'Manage official KsTU faculties, departments, and accredited programmes used for Microsoft Entra student profile onboarding.'
        }
        rightSlot={
          !isScopedExec ? (
            <div className="flex items-center gap-2 flex-wrap">
              <PillButton
                type="button"
                variant="subtle"
                onClick={() => openModal('faculty')}
              >
                <Plus className="h-3.5 w-3.5 text-[#1E45FB]" />
                <span>New Faculty</span>
              </PillButton>
              <PillButton
                type="button"
                variant="subtle"
                onClick={() => openModal('department')}
              >
                <Plus className="h-3.5 w-3.5 text-[#1E45FB]" />
                <span>New Dept</span>
              </PillButton>
              <PillButton
                type="button"
                variant="primary"
                onClick={() => openModal('program')}
              >
                <Plus className="h-4 w-4" />
                <span>New Programme</span>
              </PillButton>
            </div>
          ) : undefined
        }
      />

      {feedback ? (
        <div
          role="alert"
          aria-live="polite"
          className="p-3 rounded-xl border bg-[#EEF2FF] dark:bg-blue-950/40 border-[#1E45FB]/30 text-[#1E45FB] dark:text-blue-300 text-xs flex items-center justify-between shadow-xs"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00E96E]" />
            <span className="font-medium">{feedback}</span>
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
              Verified Students
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              Entra SSO
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                12,480
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                @kstu.edu.gh directory
              </span>
            </div>
            <Sparkline data={[20, 24, 28, 31, 35, 38, 41, 45]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              KsTU Faculties
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Active
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {faculties.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                FAST, FOE, FBMS, FBNE, FHS, FCAT
              </span>
            </div>
            <Sparkline data={[5, 5, 5, 6, 6, 6, 6, 6]} color="#1E45FB" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Academic Departments
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              COMPSSA &amp; Associations
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {departments.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Mapped to faculties
              </span>
            </div>
            <Sparkline data={[18, 20, 22, 24, 25, 26, 27, 28]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Accredited Programmes
            </span>
            <span className="text-[10px] font-semibold bg-[#CDF22B]/30 text-slate-900 dark:text-[#CDF22B] px-1.5 py-0.2 rounded">
              BTech / HND
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {programs.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Onboarding dropdowns
              </span>
            </div>
            <Sparkline data={[40, 45, 50, 54, 58, 62, 65, 68]} color="#1E45FB" />
          </div>
        </div>
      </div>

      {/* Segmented Pill Tab Bar + View Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-1">
        <div
          role="tablist"
          aria-label="Academic Registry Tabs"
          className="inline-flex items-center p-1 sm:p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-1 min-w-max overflow-x-auto"
        >
          <button
            type="button"
            role="tab"
            id="tab-students"
            aria-selected={activeTab === 'students'}
            onClick={() => setActiveTab('students')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              activeTab === 'students'
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <Users className="h-3.5 w-3.5" />
            <span>Verified Student Directory</span>
          </button>

          {!isScopedExec ? (
            <>
              <button
                type="button"
                role="tab"
                id="tab-programs"
                aria-selected={activeTab === 'programs'}
                onClick={() => setActiveTab('programs')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'programs'
                    ? 'bg-[#1E45FB] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Programmes ({programs.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-departments"
                aria-selected={activeTab === 'departments'}
                onClick={() => setActiveTab('departments')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'departments'
                    ? 'bg-[#1E45FB] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                }`}
              >
                <Layers className="h-3.5 w-3.5" />
                <span>Departments ({departments.length})</span>
              </button>

              <button
                type="button"
                role="tab"
                id="tab-faculties"
                aria-selected={activeTab === 'faculties'}
                onClick={() => setActiveTab('faculties')}
                className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  activeTab === 'faculties'
                    ? 'bg-[#1E45FB] text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
                }`}
              >
                <Building className="h-3.5 w-3.5" />
                <span>Faculties ({faculties.length})</span>
              </button>
            </>
          ) : null}
        </div>
        <ViewModeToggle value={viewMode} onChange={setViewMode} />
      </div>

      {/* TAB 1: VERIFIED STUDENT DIRECTORY */}
      <div role="tabpanel" aria-labelledby="tab-students" hidden={activeTab !== 'students'}>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800">
            <div className="relative max-w-md">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Search students by name, index number, email, or programme"
                placeholder="Search students by name, index number, @kstu.edu.gh email, or programme..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] transition-all"
              />
            </div>
          </div>

          {loading ? (
            <div className="py-14 text-center">
              <Loader2 className="h-6 w-6 text-[#1E45FB] animate-spin mx-auto" />
            </div>
          ) : viewMode === 'grid' ? (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {students.map((student) => (
                <article
                  key={student.id}
                  className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3"
                >
                  <header className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-[#CDF22B]/30 text-slate-900 dark:text-[#CDF22B] font-mono font-bold text-[10px]">
                        LEVEL {student.current_level}
                      </span>
                      <StatusBadge status="Verified SSO" />
                    </div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white">
                      {student.full_name}
                    </h3>
                    <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {student.email}
                    </p>
                  </header>
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 text-xs space-y-0.5">
                    <p className="font-semibold text-slate-900 dark:text-white">
                      {student.program_name}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {student.department_name}
                    </p>
                  </div>
                  <footer className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>Index: {student.index_no}</span>
                    <span>{student.contact}</span>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="students-table-caption"
              className="overflow-x-auto"
            >
              <table className="w-full text-left text-xs min-w-[760px]">
                <caption id="students-table-caption" className="sr-only">
                  KsTU Verified Student Directory
                </caption>
                <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      Student Name &amp; Entra Email
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Index Number
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Department &amp; Programme
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Level
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      SSO Verification
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                  {students.map((s) => (
                    <tr
                      key={s.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <th scope="row" className="py-3.5 px-4 font-normal">
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {s.full_name}
                        </span>
                        <span className="text-[11px] font-mono text-slate-400 block">
                          {s.email} • {s.contact}
                        </span>
                      </th>
                      <td className="py-3.5 px-3 font-mono font-bold text-[#1E45FB] dark:text-blue-400">
                        {s.index_no}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {s.program_name}
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          {s.department_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded bg-[#CDF22B]/30 text-slate-900 dark:text-[#CDF22B] border border-[#CDF22B]/60 font-mono font-bold text-[10px]">
                          LEVEL {s.current_level}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <StatusBadge status="Active Entra OID" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* TAB 2: PROGRAMMES */}
      <div role="tabpanel" aria-labelledby="tab-programs" hidden={activeTab !== 'programs'}>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          {viewMode === 'grid' ? (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {programs.map((p) => (
                <article
                  key={p.id}
                  className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3"
                >
                  <header className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px]">
                        {p.degree_type}
                      </span>
                      <StatusBadge status="Active" />
                    </div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white leading-snug">
                      {p.name}
                    </h3>
                  </header>
                  <footer className="pt-2 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="truncate max-w-[70%]">{p.department_name}</span>
                    <span className="font-mono">{p.duration_years} yrs</span>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="programs-table-caption"
              className="overflow-x-auto"
            >
            <table className="w-full text-left text-xs min-w-[680px]">
              <caption id="programs-table-caption" className="sr-only">
                KsTU Accredited Academic Programmes
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Programme Name
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Department
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Degree Type
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Duration
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {programs.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <th scope="row" className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {p.name}
                    </th>
                    <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">
                      {p.department_name}
                    </td>
                    <td className="py-3.5 px-3">
                      <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px]">
                        {p.degree_type}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 font-mono text-slate-500">
                      {p.duration_years} Years
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <StatusBadge status="Active" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>

      {/* TAB 3: DEPARTMENTS */}
      <div
        role="tabpanel"
        aria-labelledby="tab-departments"
        hidden={activeTab !== 'departments'}
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          {viewMode === 'grid' ? (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {departments.map((d) => (
                <article
                  key={d.id}
                  className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3"
                >
                  <header className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px]">
                        {d.code}
                      </span>
                      <StatusBadge status="Active" />
                    </div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white leading-snug">
                      {d.name}
                    </h3>
                  </header>
                  <footer className="pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400">
                    {d.faculty_name}
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="departments-table-caption"
              className="overflow-x-auto"
            >
            <table className="w-full text-left text-xs min-w-[640px]">
              <caption id="departments-table-caption" className="sr-only">
                KsTU Academic Departments
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Department Name
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Code
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Parent Faculty
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {departments.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <th scope="row" className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {d.name}
                    </th>
                    <td className="py-3.5 px-3 font-mono font-bold text-[#1E45FB] dark:text-blue-400">
                      {d.code}
                    </td>
                    <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300">
                      {d.faculty_name}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <StatusBadge status="Active" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>

      {/* TAB 4: FACULTIES */}
      <div role="tabpanel" aria-labelledby="tab-faculties" hidden={activeTab !== 'faculties'}>
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          {viewMode === 'grid' ? (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {faculties.map((f) => (
                <article
                  key={f.id}
                  className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3"
                >
                  <header className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px]">
                        {f.code}
                      </span>
                      <StatusBadge status="Active" />
                    </div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white leading-snug">
                      {f.name}
                    </h3>
                  </header>
                  <footer className="pt-2 border-t border-slate-200/70 dark:border-slate-800 text-[11px] font-mono text-slate-400">
                    Faculty ID #{f.id}
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="faculties-table-caption"
              className="overflow-x-auto"
            >
            <table className="w-full text-left text-xs min-w-[580px]">
              <caption id="faculties-table-caption" className="sr-only">
                KsTU Faculties
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Faculty Name
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Acronym / Code
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {faculties.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <th scope="row" className="py-3.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {f.name}
                    </th>
                    <td className="py-3.5 px-3 font-mono font-bold text-[#1E45FB] dark:text-blue-400">
                      {f.code}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <StatusBadge status="Active" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          )}
        </div>
      </div>

      {/* NATIVE <dialog> MODAL FOR ADDING FACULTY / DEPARTMENT / PROGRAMME */}
      <dialog
        ref={dialogRef}
        aria-labelledby="academic-modal-title"
        onClose={() => setModalMode(null)}
        className="max-w-md w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        {modalMode ? (
          <form onSubmit={handleSaveItem}>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
              <h2
                id="academic-modal-title"
                className="text-lg font-display text-slate-900 dark:text-white capitalize"
              >
                Add New {modalMode}
              </h2>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close dialog"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {modalMode === 'department' ? (
                <FormSelect
                  id="parent-faculty"
                  label="Parent Faculty"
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
                    label="Parent Department"
                    value={selectedDeptId}
                    onChange={(e) => setSelectedDeptId(Number(e.target.value))}
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.code})
                      </option>
                    ))}
                  </FormSelect>

                  <div className="grid grid-cols-2 gap-3">
                    <FormSelect
                      id="prog-degree"
                      label="Degree Type"
                      value={degreeType}
                      onChange={(e) =>
                        setDegreeType(
                          e.target.value as 'BTech' | 'HND' | 'MTech' | 'Diploma',
                        )
                      }
                    >
                      <option value="BTech">BTech (4 Years)</option>
                      <option value="HND">HND (3 Years)</option>
                      <option value="MTech">MTech (2 Years)</option>
                      <option value="Diploma">Diploma (2 Years)</option>
                    </FormSelect>

                    <FormField
                      id="prog-duration"
                      label="Duration (Years)"
                      type="number"
                      min={1}
                      max={6}
                      value={durationYears}
                      onChange={(e) => setDurationYears(Number(e.target.value))}
                    />
                  </div>
                </>
              ) : null}

              <FormField
                id="item-name"
                label={`${modalMode.charAt(0).toUpperCase() + modalMode.slice(1)} Name`}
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
                  label="Acronym / Short Code"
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
                {saving ? 'Saving...' : `Save ${modalMode}`}
              </PillButton>
            </div>
          </form>
        ) : null}
      </dialog>
    </div>
  );
}
