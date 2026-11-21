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
import { currentAcademicYear, getDepartments, getFaculties, getPrograms } from '@/lib/governance-api';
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
  Edit,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';

const CATEGORY_BADGES: Record<ResourceCategory, { label: string; className: string }> = {
  past_questions: { label: 'Past questions', className: 'bg-[#EEF2FF] text-[#1E45FB]' },
  legal: { label: 'Legal', className: 'bg-amber-50 text-amber-800' },
  timetables: { label: 'Timetable', className: 'bg-emerald-50 text-emerald-700' },
  other: { label: 'Other', className: 'bg-slate-100 text-slate-700' },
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

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [programs, setPrograms] = useState<AcademicProgram[]>([]);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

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
  const [academicYear, setAcademicYear] = useState(currentAcademicYear());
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
      setAcademicYear(existing.academic_year || currentAcademicYear());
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
      setAcademicYear(currentAcademicYear());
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
      showToast('error', res.error || 'Failed to upload file.');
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
    showToast('success', `Uploaded "${res.file_name}" (${formatFileSize(res.file_size)}).`);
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
          ? `Updated "${title.trim()}".`
          : `Published "${title.trim()}".`,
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
        : `"${item.title}" moved to draft.`,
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

  const iconButton =
    'h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer';
  const th = 'py-3.5 px-4 font-medium first:px-6';
  const td = 'py-4 px-4';

  return (
    <div className="space-y-6">
      <TopHeader
        title="Campus resources"
        badge={loading ? undefined : String(resources.length)}
        rightSlot={
          <PillButton type="button" variant="primary" onClick={() => openModal()}>
            <Plus className="h-4 w-4" />
            <span>Upload resource</span>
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

      {/* Filter Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div
          role="tablist"
          aria-label="Filter by category"
          className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100 self-start overflow-x-auto max-w-full"
        >
          <button
            type="button"
            role="tab"
            aria-selected={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              categoryFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            All
          </button>
          {RESOURCE_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={categoryFilter === cat.id}
              onClick={() => setCategoryFilter(cat.id)}
              className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                categoryFilter === cat.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {cat.shortLabel}
            </button>
          ))}
        </div>

        <div className="relative flex-1 max-w-md lg:ml-auto">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            aria-label="Search resources"
            placeholder="Search title, course code, programme"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-all"
          />
        </div>

        <ViewModeToggle value={viewMode} onChange={setViewMode} />
      </div>

      {/* Content */}
      {loading ? (
        <SurfaceCard className="py-16 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1E45FB] mx-auto mb-2" />
          <p className="text-sm text-slate-500">Loading resources...</p>
        </SurfaceCard>
      ) : resources.length === 0 ? (
        <SurfaceCard className="py-16 text-center space-y-3">
          <p className="text-base font-display text-slate-900">No resources yet</p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Upload past questions, SRC legal documents, timetables, or handbooks for students.
          </p>
          <div>
            <PillButton type="button" variant="primary" onClick={() => openModal()}>
              <Plus className="h-4 w-4" />
              <span>Upload first resource</span>
            </PillButton>
          </div>
        </SurfaceCard>
      ) : viewMode === 'table' ? (
        <SurfaceCard className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Campus resources" className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[760px]">
              <caption className="sr-only">Campus resources</caption>
              <thead className="text-slate-500 border-b border-slate-100">
                <tr>
                  <th scope="col" className={th}>Document</th>
                  <th scope="col" className={th}>Category</th>
                  <th scope="col" className={th}>Academic info</th>
                  <th scope="col" className={th}>Size &amp; downloads</th>
                  <th scope="col" className={th}>Status</th>
                  <th scope="col" className={`${th} text-right pr-6`}>Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {resources.map((item) => {
                  const badge = CATEGORY_BADGES[item.category] || CATEGORY_BADGES.other;
                  const fileUrl = resolveResourcePublicUrl(item.file_key);
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                      <th scope="row" className="py-4 px-6 font-normal text-left max-w-xs">
                        <div className="flex items-start gap-3">
                          <div className="h-9 w-9 rounded-lg bg-[#EEF2FF] text-[#1E45FB] flex items-center justify-center shrink-0">
                            <FileText className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-900 truncate">
                                {item.title}
                              </span>
                              {item.is_featured ? (
                                <Star className="h-3.5 w-3.5 text-amber-500 fill-amber-400 shrink-0" />
                              ) : null}
                            </div>
                            <p className="text-xs text-slate-500 truncate">{item.file_name}</p>
                          </div>
                        </div>
                      </th>
                      <td className={`${td} whitespace-nowrap`}>
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className={td}>
                        <div className="flex flex-wrap gap-1.5 text-xs">
                          {item.course_code ? (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                              {item.course_code}
                            </span>
                          ) : null}
                          {item.level ? (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              L{item.level}
                            </span>
                          ) : null}
                          {item.semester ? (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              Sem {item.semester}
                            </span>
                          ) : null}
                          {item.academic_year ? (
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                              {item.academic_year}
                            </span>
                          ) : null}
                          {!item.course_code && !item.level && !item.academic_year ? (
                            <span className="text-slate-500">
                              {item.program_name || item.department_name || 'All students'}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className={`${td} whitespace-nowrap text-slate-600 tabular-nums`}>
                        <div>{formatFileSize(item.file_size)}</div>
                        <div className="text-xs text-slate-500">
                          {item.downloads.toLocaleString()} downloads
                        </div>
                      </td>
                      <td className={`${td} whitespace-nowrap`}>
                        <StatusBadge status={item.status === 1 ? 'Published' : 'Draft'} />
                      </td>
                      <td className={`${td} pr-6 text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center gap-1">
                          {fileUrl ? (
                            <a
                              href={fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              title="Preview file"
                              aria-label={`Preview ${item.title}`}
                              className={iconButton}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => openModal(item)}
                            title="Edit resource"
                            aria-label={`Edit ${item.title}`}
                            className={iconButton}
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleStatus(item)}
                            title={item.status === 1 ? 'Move to draft' : 'Publish'}
                            aria-label={item.status === 1 ? `Hide ${item.title}` : `Publish ${item.title}`}
                            className={iconButton}
                          >
                            {item.status === 1 ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDelete(item)}
                            title="Delete resource"
                            aria-label={`Delete ${item.title}`}
                            className={`${iconButton} hover:text-rose-600 hover:bg-rose-50`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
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
          {resources.map((item) => {
            const badge = CATEGORY_BADGES[item.category] || CATEGORY_BADGES.other;
            const fileUrl = resolveResourcePublicUrl(item.file_key);
            return (
              <SurfaceCard key={item.id} className="flex flex-col justify-between gap-4">
                <article className="data-card space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      {item.is_featured ? (
                        <Star className="h-4 w-4 text-amber-500 fill-amber-400" />
                      ) : null}
                      <StatusBadge status={item.status === 1 ? 'Published' : 'Draft'} />
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-display text-slate-900 line-clamp-2">
                      {item.title}
                    </h3>
                    {item.description ? (
                      <p className="text-sm text-slate-500 mt-1 line-clamp-2">{item.description}</p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {item.course_code ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 font-semibold text-slate-700">
                        {item.course_code}
                      </span>
                    ) : null}
                    {item.level ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        Level {item.level}
                      </span>
                    ) : null}
                    {item.academic_year ? (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {item.academic_year}
                      </span>
                    ) : null}
                  </div>
                </article>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {formatFileSize(item.file_size)} · {item.downloads.toLocaleString()} downloads
                  </span>
                  <div className="flex items-center gap-1">
                    {fileUrl ? (
                      <a href={fileUrl} target="_blank" rel="noreferrer" className={iconButton} title="Preview">
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    ) : null}
                    <button type="button" onClick={() => openModal(item)} className={iconButton} title="Edit">
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className={`${iconButton} hover:text-rose-600 hover:bg-rose-50`}
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      )}

      {/* Upload / Edit Modal */}
      <dialog
        ref={dialogRef}
        className="m-auto w-full max-w-2xl rounded-2xl border-0 bg-white text-slate-900 p-0 shadow-2xl backdrop:bg-slate-950/45"
      >
        <form onSubmit={handleSave} className="flex flex-col max-h-[88vh]">
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 shrink-0">
            <div>
              <h2 className="text-lg font-display text-slate-900">
                {editingResource ? 'Edit resource' : 'Upload resource'}
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                PDF, Word, or image files published directly to students.
              </p>
            </div>
            <button type="button" onClick={closeModal} aria-label="Close" className={iconButton}>
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 overflow-y-auto">
            <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-10 w-10 rounded-xl bg-[#EEF2FF] text-[#1E45FB] flex items-center justify-center shrink-0">
                    {uploadingFile ? (
                      <Loader2 className="h-5 w-5 animate-spin" />
                    ) : (
                      <Upload className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {fileName || 'Select a PDF or document'}
                    </p>
                    <p className="text-xs text-slate-500">
                      {fileKey
                        ? `${formatFileSize(fileSize)} · Uploaded`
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
                      className="h-9 px-3 rounded-lg border border-slate-300 text-sm font-semibold inline-flex items-center gap-1.5 hover:bg-white"
                    >
                      <ExternalLink className="h-4 w-4" />
                      Preview
                    </a>
                  ) : null}
                  <label className="h-9 px-3.5 rounded-lg bg-[#1E45FB] text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#193AD4]">
                    <Upload className="h-4 w-4" />
                    <span>{fileKey ? 'Replace file' : 'Choose file'}</span>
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <FormField
                  id="res-title"
                  label="Title"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. SRC Constitution (Amended 2025) or CSM 251 Data Structures"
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
                    {cat.label}
                  </option>
                ))}
              </FormSelect>

              <FormField
                id="res-year"
                label="Academic year"
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                placeholder={currentAcademicYear()}
              />

              <div className="sm:col-span-2">
                <FormTextarea
                  id="res-desc"
                  label="Description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Short summary so students know what is inside..."
                />
              </div>
            </div>

            {showAcademicFields ? (
              <div className="rounded-xl bg-slate-50 p-4 space-y-4">
                <p className="text-xs font-semibold text-slate-700">
                  Academic tagging (powers &ldquo;My Programme&rdquo; filter)
                </p>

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
                      <option value="">All faculties</option>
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
                    {!isDeptExec ? <option value="">All departments</option> : null}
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
                    <option value="">All programmes</option>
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
                    label="Course code"
                    value={courseCode}
                    onChange={(e) => setCourseCode(e.target.value)}
                    placeholder="e.g. CSM 251"
                  />
                  <div className="sm:col-span-3">
                    <FormField
                      id="res-course-title"
                      label="Course title"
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
                    <option value="">All levels</option>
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
                    <option value="">Both semesters</option>
                    <option value="1">Semester 1</option>
                    <option value="2">Semester 2</option>
                  </FormSelect>
                </div>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <BooleanPillSelector
                label="Featured on Resources home"
                value={isFeatured}
                onChange={setIsFeatured}
                yesLabel="Featured"
                noLabel="Standard"
              />
              <BooleanPillSelector
                label="Visibility"
                value={isPublished}
                onChange={setIsPublished}
                yesLabel="Published"
                noLabel="Draft"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 px-6 py-4 border-t border-slate-100 bg-slate-50/70 shrink-0">
            <PillButton type="button" variant="subtle" onClick={closeModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={saving || uploadingFile}>
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
              <span>{editingResource ? 'Save changes' : 'Publish resource'}</span>
            </PillButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
