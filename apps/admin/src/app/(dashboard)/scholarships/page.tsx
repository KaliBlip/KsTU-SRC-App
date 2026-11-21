'use client';

import {
  BooleanPillSelector,
  FormField,
  FormSelect,
  FormTextarea,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import { Sparkline } from '@/components/ui/Sparkline';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import { useAuth } from '@/context/AuthContext';
import {
  exportScholarshipsToCsv,
  getPrivateDocumentSignedUrl,
  getScholarshipApplications,
  getScholarshipTypes,
  reviewScholarshipApplication,
  saveScholarshipType,
  toggleScholarshipTypeStatus,
} from '@/lib/applications-api';
import { uploadPdfTemplate } from '@/lib/image-processor';
import { currentAcademicYear } from '@/lib/governance-api';
import {
  DOCUMENT_TYPE_CATALOG,
  type ApplicationDocument,
  type ApplicationStatus,
  type ScholarshipApplication,
  type ScholarshipType,
} from '@kstu-src/shared';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit,
  ExternalLink,
  Eye,
  FileText,
  GraduationCap,
  Layers,
  Loader2,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';

export default function ScholarshipsConsolePage() {
  const { profile, user } = useAuth();
  const reviewerName =
    profile?.full_name || user?.email?.split('@')[0] || 'SRC Welfare Executive';

  const [activeTab, setActiveTab] = useState<'queue' | 'types'>('queue');
  const [applications, setApplications] = useState<ScholarshipApplication[]>([]);
  const [types, setTypes] = useState<ScholarshipType[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<number | undefined>(undefined);
  const [viewMode, setViewMode] = useViewMode('scholarships', 'table');

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [selectedApp, setSelectedApp] = useState<ScholarshipApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [signedUrls, setSignedUrls] = useState<
    Record<number, { url: string | null; simulated: boolean; loading: boolean; expiresAt: string }>
  >({});
  const reviewDialogRef = useRef<HTMLDialogElement>(null);

  const [editingType, setEditingType] = useState<ScholarshipType | null>(null);
  const [typeName, setTypeName] = useState('');
  const [typeDescription, setTypeDescription] = useState('');
  const [typePdfFile, setTypePdfFile] = useState('');
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [requiredDocs, setRequiredDocs] = useState<string[]>(['COMPLETED_FORM', 'EXAM_RESULTS']);
  const [optionalDocs, setOptionalDocs] = useState<string[]>(['STUDENT_ID']);
  const [typeActive, setTypeActive] = useState(true);
  const [savingType, setSavingType] = useState(false);
  const typeDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;

    async function loadAll() {
      setLoading(true);
      const [appsData, typesData] = await Promise.all([
        getScholarshipApplications({
          status: statusFilter,
          typeId: typeFilter,
          query: searchQuery || undefined,
        }),
        getScholarshipTypes(),
      ]);
      if (active) {
        setApplications(appsData);
        setTypes(typesData);
        setLoading(false);
      }
    }

    void loadAll();
    return () => {
      active = false;
    };
  }, [statusFilter, typeFilter, searchQuery]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const openReviewModal = (app: ScholarshipApplication) => {
    setSelectedApp(app);
    setRejectionReason(app.rejection_reason || '');
    setSignedUrls({});
    setTimeout(() => {
      reviewDialogRef.current?.showModal();
    }, 0);
  };

  const closeReviewModal = () => {
    reviewDialogRef.current?.close();
    setSelectedApp(null);
  };

  const handleGenerateSignedUrl = async (doc: ApplicationDocument) => {
    setSignedUrls((prev) => ({
      ...prev,
      [doc.id]: { url: null, simulated: false, loading: true, expiresAt: '' },
    }));

    const res = await getPrivateDocumentSignedUrl('scholarship_documents', doc.storage_path);

    setSignedUrls((prev) => ({
      ...prev,
      [doc.id]: {
        url: res.signedUrl,
        simulated: res.isSimulated,
        loading: false,
        expiresAt: res.expiresAt,
      },
    }));
  };

  const handleReviewDecision = async (decision: ApplicationStatus) => {
    if (!selectedApp) return;

    if (decision === 'rejected' && !rejectionReason.trim()) {
      alert('Please provide a clear rejection reason so the student can see what needs correction.');
      return;
    }

    setReviewing(true);
    const res = await reviewScholarshipApplication(
      selectedApp.id,
      decision,
      decision === 'rejected' ? rejectionReason.trim() : null,
      reviewerName,
    );
    setReviewing(false);

    if (res.success) {
      const now = new Date().toISOString();
      setApplications((prev) =>
        prev.map((a) =>
          a.id === selectedApp.id
            ? {
              ...a,
              application_status: decision,
              approved_by_name: decision === 'pending' ? null : reviewerName,
              approved_at: decision === 'pending' ? null : now,
              rejection_reason: decision === 'rejected' ? rejectionReason.trim() : null,
            }
            : a,
        ),
      );
      closeReviewModal();
      showToast(
        'success',
        `Application #${selectedApp.id} (${selectedApp.student_full_name}) marked as ${decision.toUpperCase()}.`,
      );
    } else {
      showToast('error', res.error || 'Failed to record review decision.');
    }
  };

  const openTypeModal = (existing?: ScholarshipType) => {
    if (existing) {
      setEditingType(existing);
      setTypeName(existing.name);
      setTypeDescription(existing.description || '');
      setTypePdfFile(existing.pdf_file || '');
      setRequiredDocs(existing.required_document_types || []);
      setOptionalDocs(existing.optional_document_types || []);
      setTypeActive(existing.status === 1);
    } else {
      setEditingType(null);
      setTypeName('');
      setTypeDescription('');
      setTypePdfFile('');
      setRequiredDocs(['COMPLETED_FORM', 'EXAM_RESULTS']);
      setOptionalDocs(['STUDENT_ID', 'OTHER']);
      setTypeActive(true);
    }
    setTimeout(() => {
      typeDialogRef.current?.showModal();
    }, 0);
  };

  const closeTypeModal = () => {
    typeDialogRef.current?.close();
    setEditingType(null);
  };

  const toggleDocRequirement = (code: string, listType: 'required' | 'optional') => {
    if (listType === 'required') {
      if (requiredDocs.includes(code)) {
        setRequiredDocs(requiredDocs.filter((c) => c !== code));
      } else {
        setRequiredDocs([...requiredDocs, code]);
        setOptionalDocs(optionalDocs.filter((c) => c !== code));
      }
    } else {
      if (optionalDocs.includes(code)) {
        setOptionalDocs(optionalDocs.filter((c) => c !== code));
      } else {
        setOptionalDocs([...optionalDocs, code]);
        setRequiredDocs(requiredDocs.filter((c) => c !== code));
      }
    }
  };

  const handleSaveType = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!typeName.trim()) return;

    setSavingType(true);
    const res = await saveScholarshipType(
      {
        name: typeName.trim(),
        description: typeDescription.trim(),
        pdf_file: typePdfFile.trim() || null,
        required_document_types: requiredDocs,
        optional_document_types: optionalDocs,
        status: typeActive ? 1 : 0,
      },
      editingType?.id,
    );
    const updatedTypes = await getScholarshipTypes();
    setTypes(updatedTypes);
    setSavingType(false);

    if (res.success) {
      closeTypeModal();
      showToast(
        'success',
        editingType ? 'Scholarship scheme updated.' : 'New scholarship scheme created.',
      );
    } else {
      showToast('error', res.error || 'Failed to save scholarship scheme.');
    }
  };

  const handleToggleTypeStatus = async (item: ScholarshipType) => {
    const next = await toggleScholarshipTypeStatus(item.id, item.status);
    setTypes((prev) => prev.map((t) => (t.id === item.id ? { ...t, status: next } : t)));
    showToast(
      'success',
      `${item.name} is now ${next === 1 ? 'Active on Mobile' : 'Archived'}.`,
    );
  };

  const pendingCount = applications.filter((a) => a.application_status === 'pending').length;
  const approvedCount = applications.filter((a) => a.application_status === 'approved').length;
  const rejectedCount = applications.filter((a) => a.application_status === 'rejected').length;

  return (
    <div className="space-y-6">
      <TopHeader
        title="Scholarships Console"
        badge={`${applications.length} Dossiers`}
        subtitle="Evaluate student financial aid applications, verify private PDF transcripts via 120-second signed URLs, and record committee decisions."
        rightSlot={
          <div className="flex items-center gap-2">
            <PillButton
              type="button"
              variant="subtle"
              onClick={() => exportScholarshipsToCsv(applications)}
              disabled={applications.length === 0}
            >
              <Download className="h-4 w-4 text-slate-400" />
              <span>Export CSV</span>
            </PillButton>
            <PillButton type="button" variant="primary" onClick={() => openTypeModal()}>
              <Plus className="h-4 w-4" />
              <span>New Scheme</span>
            </PillButton>
          </div>
        }
      />

      {feedback ? (
        <div
          role="alert"
          aria-live="polite"
          className={`p-3 rounded-xl border text-xs flex items-center justify-between shadow-xs ${feedback.type === 'success'
            ? 'bg-[#EEF2FF] dark:bg-blue-950/40 border-[#1E45FB]/30 text-[#1E45FB] dark:text-blue-300'
            : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#00E96E]" />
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

      {/* Inline 4-Column Divided KPI Metrics Strip with Sparklines (Conceptzilla Style) */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Applications
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              {currentAcademicYear()} Cohort
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {applications.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Across {types.filter((t) => t.status === 1).length} active schemes
              </span>
            </div>
            <Sparkline data={[12, 18, 22, 29, 34, 41, 48, 56]} color="#1E45FB" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Pending Committee Review
            </span>
            <span className="text-[10px] font-semibold bg-[#FFE600] text-slate-900 px-1.5 py-0.2 rounded-full border border-[#FFE600]/80">
              Action Required
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {pendingCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Awaiting verification
              </span>
            </div>
            <Sparkline data={[5, 8, 6, 9, 7, 11, 8, 6]} color="#FFE600" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Approved Beneficiaries
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Verified HOD Stamp
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {approvedCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Ready for disbursement
              </span>
            </div>
            <Sparkline data={[4, 7, 11, 14, 18, 21, 25, 29]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Returned / Rejected
            </span>
            <span className="text-[10px] font-semibold text-rose-600 dark:text-rose-400">
              Incomplete Docs
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {rejectedCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Feedback sent to student
              </span>
            </div>
            <Sparkline data={[1, 1, 2, 2, 1, 3, 2, 2]} color="#1E45FB" />
          </div>
        </div>
      </div>

      {/* Segmented Pill Tab Bar */}
      <div className="w-full overflow-x-auto no-scrollbar py-1">
        <div
          role="tablist"
          aria-label="Scholarships Console Sections"
          className="inline-flex items-center p-1 sm:p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-1 min-w-max"
        >
          <button
            type="button"
            role="tab"
            id="tab-scholarship-queue"
            aria-selected={activeTab === 'queue'}
            onClick={() => setActiveTab('queue')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'queue'
              ? 'bg-[#1E45FB] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
              }`}
          >
            <GraduationCap
              className={`h-3.5 w-3.5 ${activeTab === 'queue' ? 'text-white' : 'text-[#1E45FB]'
                }`}
            />
            <span>Applications Review Queue</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${activeTab === 'queue'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
            >
              {applications.length}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            id="tab-scholarship-types"
            aria-selected={activeTab === 'types'}
            onClick={() => setActiveTab('types')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${activeTab === 'types'
              ? 'bg-[#1E45FB] text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
              }`}
          >
            <Layers
              className={`h-3.5 w-3.5 ${activeTab === 'types' ? 'text-white' : 'text-slate-400'
                }`}
            />
            <span>Scholarship Schemes &amp; PDF Forms</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${activeTab === 'types'
                ? 'bg-white/20 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
            >
              {types.length}
            </span>
          </button>
        </div>
      </div>

      {/* TAB 1: APPLICATIONS REVIEW QUEUE */}
      <div
        role="tabpanel"
        aria-labelledby="tab-scholarship-queue"
        hidden={activeTab !== 'queue'}
      >
        <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Search applicants by name, index number, or department"
                placeholder="Search by student name, index number, department, or programme..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-8.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] transition-all"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <FormSelect
                id="sch-status-filter"
                aria-label="Filter by Application Status"
                value={statusFilter}
                onChange={(e) =>
                  setStatusFilter(e.target.value as ApplicationStatus | 'all')
                }
              >
                <option value="all">All Statuses</option>
                <option value="pending">Pending Review</option>
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
              </FormSelect>

              <FormSelect
                id="sch-type-filter"
                aria-label="Filter by Scholarship Scheme"
                value={typeFilter ?? ''}
                onChange={(e) =>
                  setTypeFilter(e.target.value ? Number(e.target.value) : undefined)
                }
              >
                <option value="">All Schemes</option>
                {types.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </FormSelect>

              <ViewModeToggle value={viewMode} onChange={setViewMode} />
            </div>
          </div>

          {loading ? (
            <div className="py-16 text-center">
              <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto mb-2" />
              <p className="text-xs text-slate-400">Loading scholarship applications...</p>
            </div>
          ) : applications.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <GraduationCap className="h-7 w-7 text-slate-400 mx-auto" />
              <h3 className="text-base font-display text-slate-900 dark:text-white">
                No Scholarship Applications Found
              </h3>
              <p className="text-xs text-slate-500">
                No applications match your current filter selection.
              </p>
            </div>
          ) : viewMode === 'grid' ? (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {applications.map((app) => (
                <article
                  key={app.id}
                  className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3 hover:border-[#1E45FB]/40 dark:hover:border-blue-500/40 transition-colors"
                >
                  <header className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 border border-[#1E45FB]/25 text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px]">
                        #{app.id}
                      </span>
                      <StatusBadge
                        status={
                          app.application_status === 'approved'
                            ? 'Approved'
                            : app.application_status === 'rejected'
                              ? 'Rejected'
                              : 'Pending Review'
                        }
                      />
                    </div>
                    <div>
                      <h3 className="text-sm font-display text-slate-900 dark:text-white leading-snug">
                        {app.student_full_name}
                      </h3>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                        ID: {app.student_number} • {app.contact_number}
                      </p>
                    </div>
                  </header>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
                    <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 space-y-0.5">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {app.student_programme}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {app.student_department}
                      </p>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                      Guardian: <strong className="text-slate-700 dark:text-slate-200">{app.parent_guardian_name}</strong> ({app.occupation}) · {app.needy_reason}
                    </p>
                  </div>

                  <footer className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      <Lock className="h-3 w-3 text-[#1E45FB]" aria-hidden="true" />
                      {app.documents?.length ?? 0} private doc{(app.documents?.length ?? 0) === 1 ? '' : 's'}
                    </span>
                    <PillButton
                      type="button"
                      variant="primary"
                      onClick={() => openReviewModal(app)}
                      className="py-1.5 px-3 text-[11px]"
                    >
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Review Dossier</span>
                    </PillButton>
                  </footer>
                </article>
              ))}
            </div>
          ) : (
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="scholarships-table-caption"
              className="overflow-x-auto max-w-full"
            >
              <table className="w-full text-left text-xs min-w-[780px]">
                <caption id="scholarships-table-caption" className="sr-only">
                  KsTU SRC Scholarship Applications Review Queue
                </caption>
                <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 z-10">
                  <tr>
                    <th scope="col" className="py-3 px-4">
                      Applicant Student
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Department &amp; Programme
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Household &amp; Need
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Private Docs
                    </th>
                    <th scope="col" className="py-3 px-3">
                      Status
                    </th>
                    <th scope="col" className="py-3 px-4 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                  {applications.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <th scope="row" className="py-3.5 px-4 font-normal min-w-[220px]">
                        <div className="flex items-center gap-2.5">
                          <div className="h-7 w-7 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 border border-[#1E45FB]/25 flex items-center justify-center text-[#1E45FB] dark:text-blue-400 font-mono font-bold text-[10px] shrink-0">
                            #{app.id}
                          </div>
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block">
                              {app.student_full_name}
                            </span>
                            <span className="text-[11px] font-mono text-slate-400 block">
                              ID: {app.student_number} • {app.contact_number}
                            </span>
                          </div>
                        </div>
                      </th>

                      <td className="py-3.5 px-3 min-w-[200px]">
                        <span className="font-semibold text-slate-900 dark:text-white block">
                          {app.student_programme}
                        </span>
                        <span className="text-[11px] text-slate-400 block">
                          {app.student_department}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 max-w-[260px]">
                        <p className="text-slate-700 dark:text-slate-300 line-clamp-2">
                          {app.needy_reason}
                        </p>
                        <span className="text-[11px] font-mono text-slate-400 block mt-0.5">
                          Guardian: {app.parent_guardian_name} ({app.number_of_siblings} siblings)
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-[#EEF2FF] dark:bg-blue-950/50 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/25">
                          <Lock className="h-3 w-3" />
                          <span>{app.documents?.length || 0} PDFs</span>
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <StatusBadge status={app.application_status} />
                        {app.approved_by_name ? (
                          <span className="text-[10px] text-slate-400 block mt-0.5">
                            by {app.approved_by_name}
                          </span>
                        ) : null}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <PillButton
                          type="button"
                          variant={
                            app.application_status === 'pending' ? 'primary' : 'subtle'
                          }
                          onClick={() => openReviewModal(app)}
                          className="py-1.5 px-3"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Inspect &amp; Review</span>
                        </PillButton>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* TAB 2: SCHOLARSHIP SCHEMES & PDF FORMS */}
      <div
        role="tabpanel"
        aria-labelledby="tab-scholarship-types"
        hidden={activeTab !== 'types'}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {types.map((item) => (
            <SurfaceCard key={item.id} className="flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-display text-slate-900 dark:text-white">
                      {item.name}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                      {item.description}
                    </p>
                  </div>
                  <StatusBadge status={item.status === 1 ? 'Active' : 'Inactive'} />
                </div>

                {item.pdf_file ? (
                  <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700/60 font-mono text-[11px] text-[#1E45FB] dark:text-blue-400 flex items-center gap-2 truncate">
                    <FileText className="h-4 w-4 shrink-0" />
                    <span className="truncate">{item.pdf_file}</span>
                  </div>
                ) : null}

                <div className="space-y-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Required Uploads
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {item.required_document_types.map((code) => (
                      <span
                        key={code}
                        className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/25"
                      >
                        {code} *
                      </span>
                    ))}
                  </div>
                </div>

                {item.optional_document_types.length > 0 ? (
                  <div className="space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Optional Uploads
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.optional_document_types.map((code) => (
                        <span
                          key={code}
                          className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <PillButton
                  type="button"
                  variant="subtle"
                  onClick={() => void handleToggleTypeStatus(item)}
                >
                  {item.status === 1 ? 'Pause Scheme' : 'Activate Scheme'}
                </PillButton>

                <PillButton
                  type="button"
                  variant="primary"
                  onClick={() => openTypeModal(item)}
                >
                  <Edit className="h-3.5 w-3.5" />
                  <span>Configure Scheme</span>
                </PillButton>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </div>

      {/* NATIVE <dialog> MODAL 1: APPLICATION INSPECTION, SIGNED URL VIEWER & RPC DECISION */}
      <dialog
        ref={reviewDialogRef}
        aria-labelledby="review-scholarship-title"
        onClose={() => setSelectedApp(null)}
        className="max-w-2xl w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        {selectedApp ? (
          <div>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
              <div>
                <span className="text-[11px] font-mono text-slate-400 block">
                  APPLICATION #{selectedApp.id} • {selectedApp.scholarship_name}
                </span>
                <h2
                  id="review-scholarship-title"
                  className="text-xl font-display text-slate-900 dark:text-white"
                >
                  {selectedApp.student_full_name}
                </h2>
              </div>
              <div className="flex items-center gap-2.5">
                <StatusBadge status={selectedApp.application_status} />
                <button
                  type="button"
                  onClick={closeReviewModal}
                  aria-label="Close review dialog"
                  className="p-2 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <SurfaceCard subtle className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Student Academic Profile
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Index No: {selectedApp.student_number}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    {selectedApp.student_programme}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {selectedApp.student_department}
                  </p>
                  <p className="text-[11px] font-mono text-[#1E45FB] dark:text-blue-400">
                    Tel: {selectedApp.contact_number}
                  </p>
                </SurfaceCard>

                <SurfaceCard subtle className="space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                    Guardian &amp; Household Background
                  </span>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    {selectedApp.parent_guardian_name}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">
                    Occupation: {selectedApp.occupation}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Parent Alive: {selectedApp.is_parent_alive ? 'Yes' : 'No (Deceased)'} •
                    Siblings: {selectedApp.number_of_siblings}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Previous SRC Beneficiary: {selectedApp.benefited_previously ? 'Yes' : 'No'}
                  </p>
                </SurfaceCard>
              </div>

              <SurfaceCard subtle className="space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Applicant Statement of Financial Need
                </span>
                <p className="text-xs text-slate-800 dark:text-slate-200 leading-relaxed">
                  {selectedApp.needy_reason}
                </p>
              </SurfaceCard>

              {/* Private Documents Signed URL Viewer */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-display text-slate-900 dark:text-white">
                    Private Supporting Documents (scholarship_documents)
                  </span>
                  <span className="text-[10px] font-mono text-[#1E45FB] dark:text-blue-400 font-semibold">
                    120-SECOND SIGNED URL TTL
                  </span>
                </div>

                {selectedApp.documents && selectedApp.documents.length > 0 ? (
                  <div className="space-y-2.5">
                    {selectedApp.documents.map((doc) => {
                      const signed = signedUrls[doc.id];
                      return (
                        <SurfaceCard key={doc.id} subtle className="space-y-2">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <FileText className="h-4.5 w-4.5 text-[#1E45FB] shrink-0" />
                              <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-900 dark:text-white truncate">
                                  {doc.original_filename}
                                </p>
                                <p className="text-[11px] font-mono text-slate-400">
                                  {doc.document_type} •{' '}
                                  {doc.file_size
                                    ? `${Math.round(doc.file_size / 1024)} KB`
                                    : 'PDF/Image'}
                                </p>
                              </div>
                            </div>

                            <PillButton
                              type="button"
                              variant="primary"
                              onClick={() => void handleGenerateSignedUrl(doc)}
                              disabled={signed?.loading}
                              className="py-1.5 px-3"
                            >
                              {signed?.loading ? (
                                <>
                                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  <span>Signing...</span>
                                </>
                              ) : (
                                <>
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Generate 120s Signed URL</span>
                                </>
                              )}
                            </PillButton>
                          </div>

                          {signed && !signed.loading ? (
                            <div className="p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs flex items-center justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <span className="text-[#00E96E] font-semibold block">
                                  Signed Access Token Active (Expires at {signed.expiresAt})
                                </span>
                                <span className="text-[11px] font-mono text-slate-400 block truncate">
                                  Path: {doc.storage_path}
                                </span>
                              </div>
                              {signed.url ? (
                                <a
                                  href={signed.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center gap-1 text-[#1E45FB] dark:text-blue-400 font-semibold shrink-0 hover:underline"
                                >
                                  <span>Open Document</span>
                                  <ExternalLink className="h-3.5 w-3.5" />
                                </a>
                              ) : null}
                            </div>
                          ) : null}
                        </SurfaceCard>
                      );
                    })}
                  </div>
                ) : (
                  <SurfaceCard subtle className="text-center py-6">
                    <p className="text-xs text-slate-400">
                      No supporting documents attached to this application.
                    </p>
                  </SurfaceCard>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                <FormTextarea
                  id="rejection-reason-input"
                  label="Executive Decision / Rejection Reason (Sent to Student on Rejection)"
                  rows={3}
                  placeholder="If rejecting, specify which document or requirement was incomplete (e.g., Missing HOD stamp on Page 2)..."
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                />

                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2">
                  <PillButton
                    type="button"
                    variant="subtle"
                    disabled={reviewing}
                    onClick={() => void handleReviewDecision('pending')}
                  >
                    <Clock className="h-4 w-4" />
                    <span>Reset to Pending</span>
                  </PillButton>

                  <div className="flex items-center gap-2">
                    <PillButton
                      type="button"
                      variant="danger"
                      disabled={reviewing}
                      onClick={() => void handleReviewDecision('rejected')}
                    >
                      <XCircle className="h-4 w-4" />
                      <span>Reject Application</span>
                    </PillButton>

                    <PillButton
                      type="button"
                      variant="success"
                      disabled={reviewing}
                      onClick={() => void handleReviewDecision('approved')}
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Approve Scholarship</span>
                    </PillButton>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>

      {/* NATIVE <dialog> MODAL 2: SCHOLARSHIP SCHEME & DOCUMENT PICKER CRUD */}
      <dialog
        ref={typeDialogRef}
        aria-labelledby="scholarship-type-dialog-title"
        className="max-w-xl w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        <form onSubmit={handleSaveType}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
            <h2
              id="scholarship-type-dialog-title"
              className="text-lg font-display text-slate-900 dark:text-white"
            >
              {editingType ? 'Configure Scholarship Scheme' : 'New Scholarship Scheme'}
            </h2>
            <button
              type="button"
              onClick={closeTypeModal}
              aria-label="Close scheme dialog"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            <FormField
              id="scheme-name"
              label="Scholarship Scheme Name"
              required
              placeholder="e.g. SRC Needy Scholarship"
              value={typeName}
              onChange={(e) => setTypeName(e.target.value)}
            />

            <FormTextarea
              id="scheme-desc"
              label="Applicant Instructions"
              required
              rows={3}
              placeholder="Instructions displayed on the mobile app..."
              value={typeDescription}
              onChange={(e) => setTypeDescription(e.target.value)}
            />

            <div className="space-y-2">
              <FormField
                id="scheme-pdf"
                label="Downloadable PDF Application Form Key (R2 scholarship_pdfs/)"
                placeholder="scholarship_pdfs/src_needy_scholarship_form.pdf"
                value={typePdfFile}
                onChange={(e) => setTypePdfFile(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <label
                  htmlFor="scheme-pdf-upload"
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#1E45FB] hover:text-[#1E45FB] transition-colors cursor-pointer"
                >
                  {uploadingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E45FB]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#1E45FB]" />
                  )}
                  <span>{uploadingPdf ? 'Uploading PDF to R2...' : 'Upload PDF Form to R2'}</span>
                </label>
                <input
                  id="scheme-pdf-upload"
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploadingPdf}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingPdf(true);
                    const res = await uploadPdfTemplate('scholarship_pdfs', file);
                    setUploadingPdf(false);
                    if (res.error) {
                      setFeedback({ type: 'error', text: res.error });
                    } else {
                      setTypePdfFile(res.objectKey);
                      setFeedback({
                        type: 'success',
                        text: `Uploaded ${file.name} to R2 (${res.objectKey}).`,
                      });
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Required Document Uploads (Mandatory on Mobile)
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPE_CATALOG.map((doc) => {
                  const active = requiredDocs.includes(doc.code);
                  return (
                    <button
                      key={doc.code}
                      type="button"
                      onClick={() => toggleDocRequirement(doc.code, 'required')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer transition-all ${active
                        ? 'bg-[#1E45FB] text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                    >
                      {doc.code}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 block">
                Optional Document Uploads
              </span>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPE_CATALOG.map((doc) => {
                  const active = optionalDocs.includes(doc.code);
                  return (
                    <button
                      key={doc.code}
                      type="button"
                      onClick={() => toggleDocRequirement(doc.code, 'optional')}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold cursor-pointer transition-all ${active
                        ? 'bg-[#FFE600] text-slate-900'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                    >
                      {doc.code}
                    </button>
                  );
                })}
              </div>
            </div>

            <BooleanPillSelector
              label="Scheme Availability on Mobile App"
              value={typeActive}
              onChange={setTypeActive}
              yesLabel="Active (Open)"
              noLabel="Closed"
            />
          </div>

          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <PillButton type="button" variant="subtle" onClick={closeTypeModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={savingType}>
              {savingType ? 'Saving...' : 'Save Scholarship Scheme'}
            </PillButton>
          </div>
        </form>
      </dialog>
    </div>
  );
}
