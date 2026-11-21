'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  deleteCampusResource,
  formatFileSize,
  getCampusResources,
  resolveResourcePublicUrl,
  saveCampusResource,
  toggleResourceStatus,
  uploadResourceFile,
} from '@/lib/resources-api';
import { getDepartments, getFaculties, getPrograms } from '@/lib/governance-api';
import { useAuth } from '@/context/AuthContext';
import {
  RESOURCE_CATEGORIES,
  type AcademicProgram,
  type CampusResource,
  type Department,
  type Faculty,
  type ResourceCategory,
} from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Sparkline } from '@/components/ui/Sparkline';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  BooleanPillSelector,
  FormField,
  FormSelect,
  FormTextarea,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Download,
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  FolderOpen,
  Loader2,
  Plus,
  Scale,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const CATEGORY_META: Record<
  ResourceCategory,
  {
    label: string;
    shortLabel: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  past_questions: {
    label: 'Past Questions',
    shortLabel: 'Past Qs',
    badgeClass:
      'bg-blue-50 text-[#1E45FB] border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
    icon: BookOpen,
  },
  legal: {
    label: 'Legal & Governance',
    shortLabel: 'Legal',
    badgeClass:
      'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
    icon: Scale,
  },
  timetables: {
    label: 'Timetables',
    shortLabel: 'Timetables',
    badgeClass:
      'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
    icon: CalendarClock,
  },
  other: {
    label: 'Other Documents',
    shortLabel: 'Other',
    badgeClass:
      'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
    icon: FileText,
  },
};

const LEVELS = ['100', '200', '300', '400'];

export default function CampusResourcesConsolePage() {
  const { role, profile } = useAuth();
  const isFacultyExec = role === 'faculty_exec';
  const isDeptExec = role === 'dept_exec';

  const [resources, setResources] = useState<CampusResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useViewMode('resources', 'table');

  // Academic Registry dropdown options
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<AcademicProgram[]>([]);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Create/Edit Modal State
  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [editingResource, setEditingResource] = useState<CampusResource | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ResourceCategory>('past_questions');
  const [fileKey, setFileKey] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileSize, setFileSize] = useState(0);
  const [mimeType, setMimeType] = useState('application/pdf');
  const [facultyId, setFacultyId] = useState<string>('');
  const [departmentId, setDepartmentId] = useState<string>('');
  const [programId, setProgramId] = useState<string>('');
  const [courseCode, setCourseCode] = useState('');
  const [courseTitle, setCourseTitle] = useState('');
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [level, setLevel] = useState('');
  const [semester, setSemester] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const [uploadingFile, setUploadingFile] = useState(false);
  const [saving, setSaving] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  useEffect(() => {
    let active = true;
    Promise.all([getFaculties(), getDepartments(), getPrograms()]).then(
      ([facs, depts, progs]) => {
        if (!active) return;
        setFaculties(facs);
        setDepartments(depts);
        setPrograms(progs);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadResources() {
      setLoading(true);
      const data = await getCampusResources({
        category: categoryFilter,
        query: searchQuery || undefined,
      });
      if (active) {
        setResources(data);
        setLoading(false);
      }
    }
    void loadResources();
    return () => {
      active = false;
    };
  }, [categoryFilter, searchQuery]);

  const filteredDepartments = useMemo(() => {
    if (!facultyId) return departments;
    return departments.filter((d) => String(d.faculty_id) === facultyId);
  }, [departments, facultyId]);

  const filteredPrograms = useMemo(() => {
    if (departmentId) {
      return programs.filter((p) => String(p.department_id) === departmentId);
    }
    if (facultyId) {
      const deptIds = new Set(filteredDepartments.map((d) => d.id));
      return programs.filter((p) => deptIds.has(p.department_id));
    }
    return programs;
  }, [programs, departmentId, facultyId, filteredDepartments]);

  const stats = useMemo(() => {
    const total = resources.length;
    const pastQuestions = resources.filter((r) => r.category === 'past_questions').length;
    const legalDocs = resources.filter((r) => r.category === 'legal').length;
    const downloads = resources.reduce((sum, r) => sum + Number(r.downloads ?? 0), 0);
    return { total, pastQuestions, legalDocs, downloads };
  }, [resources]);

  const openModal = (existing?: CampusResource) => {
    if (existing) {
      setEditingResource(existing);
      setTitle(existing.title);
      setDescription(existing.description || '');
      setCategory(existing.category);
      setFileKey(existing.file_key);
      setFileName(existing.file_name);
      setFileSize(existing.file_size || 0);
      setMimeType(existing.mime_type || 'application/pdf');
      setFacultyId(existing.faculty_id ? String(existing.faculty_id) : '');
      setDepartmentId(existing.department_id ? String(existing.department_id) : '');
      setProgramId(existing.program_id ? String(existing.program_id) : '');
      setCourseCode(existing.course_code || '');
      setCourseTitle(existing.course_title || '');
      setAcademicYear(existing.academic_year || '');
      setLevel(existing.level || '');
      setSemester(existing.semester ? String(existing.semester) : '');
      setIsFeatured(Boolean(existing.is_featured));
      setIsPublished(existing.status === 1);
    } else {
      setEditingResource(null);
      setTitle('');
      setDescription('');
      setCategory(categoryFilter === 'all' ? 'past_questions' : categoryFilter);
      setFileKey('');
      setFileName('');
      setFileSize(0);
      setMimeType('application/pdf');
      setFacultyId(
        (isFacultyExec || isDeptExec) && profile?.faculty_id
          ? String(profile.faculty_id)
          : '',
      );
      setDepartmentId(
        isDeptExec && profile?.dept_id ? String(profile.dept_id) : '',
      );
      setProgramId('');
      setCourseCode('');
      setCourseTitle('');
      setAcademicYear('2025/2026');
      setLevel('');
      setSemester('');
      setIsFeatured(false);
      setIsPublished(true);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
    setTimeout(() => dialogRef.current?.showModal(), 0);
  };

  const closeModal = () => {
    dialogRef.current?.close();
    setEditingResource(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFile(true);
    const res = await uploadResourceFile(file);
    setUploadingFile(false);

    if (res.error || !res.file_key) {
      showToast('error', res.error || 'Failed to upload file to Cloudflare R2.');
      return;
    }

    setFileKey(res.file_key);
    setFileName(res.file_name);
    setFileSize(res.file_size);
    setMimeType(res.mime_type);
    if (!title.trim()) {
      setTitle(
        res.file_name
          .replace(/\.[^.]+$/, '')
          .replace(/[_-]+/g, ' ')
          .trim(),
      );
    }
    showToast('success', `Uploaded "${res.file_name}" to R2 (${formatFileSize(res.file_size)}).`);
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('error', 'Please enter a resource title.');
      return;
    }
    if (!fileKey.trim()) {
      showToast('error', 'Please upload a PDF or document file first.');
      return;
    }

    setSaving(true);
    const result = await saveCampusResource(
      {
        title: title.trim(),
        description: description.trim() || null,
        category,
        file_key: fileKey.trim(),
        file_name: fileName.trim() || fileKey.split('/').pop() || 'document.pdf',
        file_size: fileSize,
        mime_type: mimeType || 'application/pdf',
        faculty_id: facultyId ? Number(facultyId) : null,
        department_id: departmentId ? Number(departmentId) : null,
        program_id: programId ? Number(programId) : null,
        course_code: courseCode.trim() || null,
        course_title: courseTitle.trim() || null,
        academic_year: academicYear.trim() || null,
        level: level || null,
        semester: semester ? Number(semester) : null,
        is_featured: isFeatured,
        status: isPublished ? 1 : 0,
      },
      editingResource?.id,
    );

    const refreshed = await getCampusResources({
      category: categoryFilter,
      query: searchQuery || undefined,
    });
    setResources(refreshed);
    setSaving(false);

    if (result.success) {
      closeModal();
      showToast(
        'success',
        editingResource
          ? `Updated resource "${title.trim()}".`
          : `Published resource "${title.trim()}" to Campus Resources.`,
      );
    } else {
      showToast('error', result.error || 'Failed to save resource.');
    }
  };

  const handleToggleStatus = async (item: CampusResource) => {
    const nextStatus = await toggleResourceStatus(item.id, item.status);
    setResources((prev) =>
      prev.map((r) => (r.id === item.id ? { ...r, status: nextStatus } : r)),
    );
    showToast(
      'success',
      nextStatus === 1
        ? `"${item.title}" is now visible to students.`
        : `"${item.title}" moved to Draft.`,
    );
  };

  const handleDelete = async (item: CampusResource) => {
    if (!window.confirm(`Delete "${item.title}" from Campus Resources?`)) return;
    const ok = await deleteCampusResource(item.id);
    if (ok) {
      setResources((prev) => prev.filter((r) => r.id !== item.id));
      showToast('success', `Deleted "${item.title}".`);
    } else {
      showToast('error', 'Failed to delete resource.');
    }
  };

  const showAcademicFields =
    category === 'past_questions' ||
    category === 'timetables' ||
    isFacultyExec ||
    isDeptExec;

  return (
    <div className="space-y-5">
      <TopHeader
        title="Campus Resources"
        subtitle="Upload and curate Examination Past Questions, SRC Legal Documents, Timetables, and Campus Guides."
        rightSlot={
          <PillButton variant="primary" onClick={() => openModal()}>
            <Plus className="h-4 w-4" />
            <span>Upload Resource</span>
          </PillButton>
        }
      />

      {feedback ? (
        <div
          className={`flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl border text-xs font-medium ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/50 dark:border-rose-800 dark:text-rose-200'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            {feedback.text}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Resources
            </span>
            <FolderOpen className="h-4 w-4 text-[#1E45FB]" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {stats.total}
            </span>
            <Sparkline data={[2, 4, 5, 6, 8, Math.max(8, stats.total)]} color="#1E45FB" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Past Questions
            </span>
            <BookOpen className="h-4 w-4 text-[#00E96E]" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {stats.pastQuestions}
            </span>
            <Sparkline data={[1, 2, 3, 4, 5, Math.max(5, stats.pastQuestions)]} color="#00E96E" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Legal &amp; Governance
            </span>
            <Scale className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {stats.legalDocs}
            </span>
            <Sparkline data={[1, 1, 2, 2, 3, Math.max(3, stats.legalDocs)]} color="#f59e0b" />
          </div>
        </SurfaceCard>

        <SurfaceCard className="p-4">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Total Downloads
            </span>
            <Download className="h-4 w-4 text-[#1E45FB]" />
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <span className="text-2xl font-display font-bold text-slate-900 dark:text-white">
              {stats.downloads.toLocaleString()}
            </span>
            <Sparkline data={[5, 12, 18, 22, 30, Math.max(30, stats.downloads)]} color="#1E45FB" />
          </div>
        </SurfaceCard>
      </div>

      {/* Filter & Toolbar */}
      <SurfaceCard className="p-4 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          {/* Category Filter Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setCategoryFilter('all')}
              className={`h-8 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                categoryFilter === 'all'
                  ? 'bg-[#1E45FB] text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All
            </button>
            {RESOURCE_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat.id];
              const active = categoryFilter === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`h-8 px-3 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1E45FB] text-white shadow-xs'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {meta.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2.5">
            <div className="relative flex-1 sm:w-64">
              <Search className="h-3.5 w-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search title, course code, programme..."
                className="w-full h-8.5 pl-8.5 pr-3 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB]"
              />
            </div>
            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="py-16 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
            <Loader2 className="h-5 w-5 animate-spin text-[#1E45FB]" />
            <span>Loading campus resources...</span>
          </div>
        ) : resources.length === 0 ? (
          <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
              <FolderOpen className="h-6 w-6" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-white">
                No campus resources yet
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 max-w-sm">
                Upload SRC legal documents, examination past questions, timetables, or handbooks
                directly to Cloudflare R2.
              </p>
            </div>
            <PillButton variant="primary" onClick={() => openModal()}>
              <Plus className="h-4 w-4" />
              <span>Upload First Resource</span>
            </PillButton>
          </div>
        ) : viewMode === 'table' ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200/80 dark:border-slate-800">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200/80 dark:border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 px-3.5">Document</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Academic Metadata</th>
                  <th className="py-2.5 px-3">Size &amp; Downloads</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                {resources.map((item) => {
                  const meta = CATEGORY_META[item.category] || CATEGORY_META.other;
                  const fileUrl = resolveResourcePublicUrl(item.file_key);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-3.5 max-w-xs">
                        <div className="flex items-start gap-2.5">
                          <div className="h-8 w-8 rounded-lg bg-blue-50 dark:bg-blue-950/40 text-[#1E45FB] flex items-center justify-center shrink-0 mt-0.5">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 dark:text-white truncate">
                                {item.title}
                              </span>
                              {item.is_featured ? (
                                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400 shrink-0" />
                              ) : null}
                            </div>
                            <p className="text-[11px] text-slate-400 truncate">{item.file_name}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badgeClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {item.course_code ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                              {item.course_code}
                            </span>
                          ) : null}
                          {item.level ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300">
                              L{item.level}
                            </span>
                          ) : null}
                          {item.semester ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300">
                              Sem {item.semester}
                            </span>
                          ) : null}
                          {item.academic_year ? (
                            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300">
                              {item.academic_year}
                            </span>
                          ) : null}
                          {!item.course_code && !item.level && !item.academic_year ? (
                            <span className="text-slate-400">
                              {item.program_name || item.department_name || 'All Students'}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap text-slate-600 dark:text-slate-300">
                        <div>{formatFileSize(item.file_size)}</div>
                        <div className="text-[11px] text-slate-400">
                          {item.downloads.toLocaleString()} downloads
                        </div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <StatusBadge
                          status={item.status === 1 ? 'Published' : 'Draft'}
                        />
                      </td>
                      <td className="py-3 px-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {fileUrl ? (
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Preview file"
                              className="p-1.5 rounded-lg text-slate-500 hover:text-[#1E45FB] hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors"
                            >
                              <ExternalLink className="h-3.5 w-3.5" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openModal(item)}
                            title="Edit resource"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(item)}
                            title={item.status === 1 ? 'Move to Draft' : 'Publish'}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 cursor-pointer"
                          >
                            {item.status === 1 ? (
                              <EyeOff className="h-3.5 w-3.5" />
                            ) : (
                              <Eye className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            title="Delete resource"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
            {resources.map((item) => {
              const meta = CATEGORY_META[item.category] || CATEGORY_META.other;
              const CatIcon = meta.icon;
              const fileUrl = resolveResourcePublicUrl(item.file_key);
              return (
                <article
                  key={item.id}
                  className="data-card p-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/70 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${meta.badgeClass}`}
                      >
                        <CatIcon className="h-3 w-3" />
                        {meta.shortLabel}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {item.is_featured ? (
                          <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400" />
                        ) : null}
                        <StatusBadge
                          status={item.status === 1 ? 'Published' : 'Draft'}
                        />
                      </div>
                    </div>

                    <div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2">
                        {item.title}
                      </h3>
                      {item.description ? (
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                          {item.description}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {item.course_code ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                          {item.course_code}
                        </span>
                      ) : null}
                      {item.level ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300">
                          Level {item.level}
                        </span>
                      ) : null}
                      {item.academic_year ? (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300">
                          {item.academic_year}
                        </span>
                      ) : null}
                      {item.program_name ? (
                        <span className="px-2 py-0.5 rounded-md bg-blue-50/70 dark:bg-blue-950/40 text-[10px] text-[#1E45FB] dark:text-blue-300 truncate max-w-full">
                          {item.program_name}
                        </span>
                      ) : null}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span>
                      {formatFileSize(item.file_size)} · {item.downloads.toLocaleString()} dl
                    </span>
                    <div className="flex items-center gap-1">
                      {fileUrl ? (
                        <a
                          href={fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-950/40 hover:text-[#1E45FB]"
                          title="Preview"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => openModal(item)}
                        className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        title="Edit"
                      >
                        <Edit className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleToggleStatus(item)}
                        className="p-1.5 rounded-lg hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600 cursor-pointer"
                        title={item.status === 1 ? 'Move to Draft' : 'Publish'}
                      >
                        {item.status === 1 ? (
                          <EyeOff className="h-3.5 w-3.5" />
                        ) : (
                          <Eye className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item)}
                        className="p-1.5 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </SurfaceCard>

      {/* Upload / Edit Modal */}
      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white p-0 shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-xs"
      >
        <form onSubmit={handleSave} className="flex flex-col max-h-[88vh]">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
            <div>
              <h2 className="text-base font-display font-bold">
                {editingResource ? 'Edit Campus Resource' : 'Upload Campus Resource'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Files are stored on Cloudflare R2 (`kstu-src-resources`) with zero egress fees.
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
            {/* File Upload Box */}
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/40 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#1E45FB]/10 text-[#1E45FB] flex items-center justify-center shrink-0">
                    {uploadingFile ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Upload className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                      {fileName || 'Select a PDF or document file'}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      {fileKey
                        ? `${formatFileSize(fileSize)} · Ready in R2`
                        : 'Supported: PDF, DOC, DOCX, PNG, JPG, WebP'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {fileKey && resolveResourcePublicUrl(fileKey) ? (
                    <a
                      href={resolveResourcePublicUrl(fileKey) || '#'}
                      target="_blank"
                      rel="noreferrer"
                      className="h-8 px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-white dark:hover:bg-slate-800"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      Preview
                    </a>
                  ) : null}
                  <label className="h-8 px-3 rounded-lg bg-[#1E45FB] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#193AD4]">
                    <Upload className="h-3.5 w-3.5" />
                    <span>{fileKey ? 'Replace File' : 'Choose File'}</span>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.webp,application/pdf"
                      onChange={handleFileChange}
                      disabled={uploadingFile}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="sm:col-span-2">
                <FormField
                  id="res-title"
                  label="Resource Title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. KsTU SRC Constitution (Amended 2025) or CSM 251 Data Structures 2025"
                />
              </div>

              <FormSelect
                id="res-category"
                label="Category"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value as ResourceCategory)}
              >
                {RESOURCE_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {CATEGORY_META[cat.id].label}
                  </option>
                ))}
              </FormSelect>

              <FormField
                id="res-year"
                label="Academic Year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder="e.g. 2025/2026"
              />

              <div className="sm:col-span-2">
                <FormTextarea
                  id="res-desc"
                  label="Short Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief summary so students know what is inside this document..."
                />
              </div>
            </div>

            {showAcademicFields ? (
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 space-y-3.5 bg-slate-50/50 dark:bg-slate-950/30">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Academic Tagging (Powers &ldquo;My Programme&rdquo; Filter)
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <FormSelect
                    id="res-faculty"
                    label="Faculty"
                    disabled={isFacultyExec || isDeptExec}
                    value={facultyId}
                    onChange={(e) => {
                      setFacultyId(e.target.value);
                      setDepartmentId('');
                      setProgramId('');
                    }}
                  >
                    {!isFacultyExec && !isDeptExec ? (
                      <option value="">All Faculties</option>
                    ) : null}
                    {faculties.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </FormSelect>

                  <FormSelect
                    id="res-department"
                    label="Department"
                    disabled={isDeptExec}
                    value={departmentId}
                    onChange={(e) => {
                      setDepartmentId(e.target.value);
                      setProgramId('');
                    }}
                  >
                    {!isDeptExec ? <option value="">All Departments</option> : null}
                    {filteredDepartments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </FormSelect>

                  <FormSelect
                    id="res-program"
                    label="Programme"
                    value={programId}
                    onChange={(e) => setProgramId(e.target.value)}
                  >
                    <option value="">All Programmes</option>
                    {filteredPrograms.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </FormSelect>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <FormField
                    id="res-course-code"
                    label="Course Code"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="e.g. CSM 251"
                  />
                  <div className="sm:col-span-3">
                    <FormField
                      id="res-course-title"
                      label="Course Title"
                      value={courseTitle}
                      onChange={(e) => setCourseTitle(e.target.value)}
                      placeholder="e.g. Data Structures & Algorithms"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <FormSelect
                    id="res-level"
                    label="Level"
                    value={level}
                    onChange={(e) => setLevel(e.target.value)}
                  >
                    <option value="">All Levels</option>
                    {LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        Level {lvl}
                      </option>
                    ))}
                  </FormSelect>

                  <FormSelect
                    id="res-semester"
                    label="Semester"
                    value={semester}
                    onChange={(e) => setSemester(e.target.value)}
                  >
                    <option value="">Both Semesters</option>
                    <option value="1">Semester 1</option>
                    <option value="2">Semester 2</option>
                  </FormSelect>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <BooleanPillSelector
                label="Featured on Resources Home"
                value={isFeatured}
                onChange={setIsFeatured}
                yesLabel="Featured"
                noLabel="Standard"
              />
              <BooleanPillSelector
                label="Student Visibility"
                value={isPublished}
                onChange={setIsPublished}
                yesLabel="Published"
                noLabel="Draft"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/80 shrink-0">
            <PillButton type="button" variant="subtle" onClick={closeModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={saving || uploadingFile}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{editingResource ? 'Save Changes' : 'Publish Resource'}</span>
            </PillButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
