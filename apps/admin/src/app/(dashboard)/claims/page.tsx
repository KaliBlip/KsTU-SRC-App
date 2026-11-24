'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  getClaimApplications,
  getClaimTypes,
  reviewClaimApplication,
  saveClaimType,
  toggleClaimTypeStatus,
  getPrivateDocumentSignedUrl,
  generateAndGetFilledApplicationPdf,
  exportClaimsToCsv,
} from '@/lib/applications-api';
import { PdfTemplateMapperModal } from '@/components/pdf/PdfTemplateMapperModal';
import { uploadPdfTemplate } from '@/lib/image-processor';
import { docCount, docLabel, statusLabel } from '@/lib/labels';
import { useAuth } from '@/context/AuthContext';
import {
  DOCUMENT_TYPE_CATALOG,
  type ApplicationStatus,
  type ClaimApplication,
  type ClaimType,
  type ApplicationDocument,
  type PdfTemplateSchema,
} from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FormField,
  FormSelect,
  FormTextarea,
  BooleanPillSelector,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  Search,
  Plus,
  Printer,
  SlidersHorizontal,
  Loader2,
  X,
  Upload,
} from 'lucide-react';

export default function ClaimsConsolePage() {
  const { profile, user } = useAuth();
  const reviewerName =
    profile?.full_name || user?.email?.split('@')[0] || 'SRC Welfare Executive';

  const [activeTab, setActiveTab] = useState<'queue' | 'types'>('queue');
  const [claims, setClaims] = useState<ClaimApplication[]>([]);
  const [types, setTypes] = useState<ClaimType[]>([]);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<ApplicationStatus | 'all'>('all');
  const [typeFilter, setTypeFilter] = useState<number | undefined>(undefined);
  const [viewMode, setViewMode] = useViewMode('claims', 'table');

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [selectedClaim, setSelectedClaim] = useState<ClaimApplication | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [signedUrls, setSignedUrls] = useState<
    Record<number, { url: string | null; simulated: boolean; loading: boolean; expiresAt: string }>
  >({});
  const reviewDialogRef = useRef<HTMLDialogElement>(null);

  const [editingType, setEditingType] = useState<ClaimType | null>(null);
  const [typeName, setTypeName] = useState('');
  const [typeDescription, setTypeDescription] = useState('');
  const [typePdfFile, setTypePdfFile] = useState('');
  const [typePdfSchema, setTypePdfSchema] = useState<PdfTemplateSchema | null>(null);
  const [mapperOpen, setMapperOpen] = useState(false);
  const [mapperDirectType, setMapperDirectType] = useState<ClaimType | null>(null);
  const [generatingPdfId, setGeneratingPdfId] = useState<number | null>(null);
  const [uploadingPdf, setUploadingPdf] = useState(false);
  const [requiredDocs, setRequiredDocs] = useState<string[]>([
    'COMPLETED_FORM',
    'DEATH_CERTIFICATE',
    'STUDENT_ID',
  ]);
  const [optionalDocs, setOptionalDocs] = useState<string[]>(['BURIAL_PERMIT']);
  const [typeActive, setTypeActive] = useState(true);
  const [savingType, setSavingType] = useState(false);
  const typeDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;

    async function loadAll() {
      setLoading(true);
      const [claimsData, typesData] = await Promise.all([
        getClaimApplications({
          status: statusFilter,
          typeId: typeFilter,
          query: searchQuery || undefined,
        }),
        getClaimTypes(),
      ]);
      if (active) {
        setClaims(claimsData);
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

  const openReviewModal = (claim: ClaimApplication) => {
    setSelectedClaim(claim);
    setRejectionReason(claim.rejection_reason || '');
    setSignedUrls({});
    setTimeout(() => {
      reviewDialogRef.current?.showModal();
    }, 0);
  };

  const closeReviewModal = () => {
    reviewDialogRef.current?.close();
    setSelectedClaim(null);
  };

  const handleGenerateSignedUrl = async (doc: ApplicationDocument) => {
    setSignedUrls((prev) => ({
      ...prev,
      [doc.id]: { url: null, simulated: false, loading: true, expiresAt: '' },
    }));

    const res = await getPrivateDocumentSignedUrl('claim_documents', doc.storage_path);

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
    if (!selectedClaim) return;

    if (decision === 'rejected' && !rejectionReason.trim()) {
      alert(
        'Please specify the rejection reason so the student knows which document or certificate needs updating.',
      );
      return;
    }

    setReviewing(true);
    const res = await reviewClaimApplication(
      selectedClaim.id,
      decision,
      decision === 'rejected' ? rejectionReason.trim() : null,
      reviewerName,
    );
    setReviewing(false);

    if (res.success) {
      const now = new Date().toISOString();
      setClaims((prev) =>
        prev.map((c) =>
          c.id === selectedClaim.id
            ? {
                ...c,
                application_status: decision,
                approved_by_name: decision === 'pending' ? null : reviewerName,
                approved_at: decision === 'pending' ? null : now,
                rejection_reason: decision === 'rejected' ? rejectionReason.trim() : null,
              }
            : c,
        ),
      );
      closeReviewModal();
      showToast(
        'success',
        `Claim #${selectedClaim.id} (${selectedClaim.student_full_name}) marked as ${decision.toUpperCase()}.`,
      );
    } else {
      showToast('error', res.error || 'Failed to record claim decision.');
    }
  };

  const handlePrintFilledPdf = async (claimId: number) => {
    setGeneratingPdfId(claimId);
    const res = await generateAndGetFilledApplicationPdf('claim', claimId);
    setGeneratingPdfId(null);
    if (res.signedUrl) {
      window.open(res.signedUrl, '_blank', 'noopener,noreferrer');
      showToast('success', `Generated filled claim PDF (${res.fileName || 'PDF'}).`);
    } else {
      showToast('error', res.error || 'Could not generate filled claim PDF.');
    }
  };

  const openTypeModal = (existing?: ClaimType) => {
    if (existing) {
      setEditingType(existing);
      setTypeName(existing.name);
      setTypeDescription(existing.description || '');
      setTypePdfFile(existing.pdf_file || '');
      setTypePdfSchema(existing.pdf_template_schema || null);
      setRequiredDocs(existing.required_document_types || []);
      setOptionalDocs(existing.optional_document_types || []);
      setTypeActive(existing.status === 1);
    } else {
      setEditingType(null);
      setTypeName('');
      setTypeDescription('');
      setTypePdfFile('');
      setTypePdfSchema(null);
      setRequiredDocs(['COMPLETED_FORM', 'DEATH_CERTIFICATE', 'STUDENT_ID']);
      setOptionalDocs(['BURIAL_PERMIT', 'MEDICAL_REPORT']);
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
    const res = await saveClaimType(
      {
        name: typeName.trim(),
        description: typeDescription.trim(),
        pdf_file: typePdfFile.trim() || null,
        pdf_template_schema: typePdfSchema,
        required_document_types: requiredDocs,
        optional_document_types: optionalDocs,
        status: typeActive ? 1 : 0,
      },
      editingType?.id,
    );
    const updatedTypes = await getClaimTypes();
    setTypes(updatedTypes);
    setSavingType(false);

    if (res.success) {
      closeTypeModal();
      showToast(
        'success',
        editingType ? 'Insurance claim policy updated.' : 'New claim policy created.',
      );
    } else {
      showToast('error', res.error || 'Failed to save claim policy.');
    }
  };

  const handleToggleTypeStatus = async (item: ClaimType) => {
    const next = await toggleClaimTypeStatus(item.id, item.status);
    setTypes((prev) => prev.map((t) => (t.id === item.id ? { ...t, status: next } : t)));
    showToast(
      'success',
      `${item.name} is now ${next === 1 ? 'Active on Mobile' : 'Archived'}.`,
    );
  };

  const pendingCount = claims.filter((c) => c.application_status === 'pending').length;
  const approvedCount = claims.filter((c) => c.application_status === 'approved').length;
  const rejectedCount = claims.filter((c) => c.application_status === 'rejected').length;

  return (
    <div className="space-y-8">
      <TopHeader
        title="Claims"
        badge={loading ? undefined : String(claims.length)}
        rightSlot={
          <div className="flex items-center gap-2">
            <PillButton
              type="button"
              variant="subtle"
              onClick={() => exportClaimsToCsv(claims)}
              disabled={claims.length === 0}
            >
              Export CSV
            </PillButton>
            <PillButton type="button" variant="primary" onClick={() => openTypeModal()}>
              <Plus className="h-4 w-4" />
              <span>New policy</span>
            </PillButton>
          </div>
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

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
        {[
          {
            label: 'Claims',
            value: claims.length,
            note: `${types.filter((t) => t.status === 1).length} open ${
              types.filter((t) => t.status === 1).length === 1 ? 'policy' : 'policies'
            }`,
          },
          { label: 'Waiting for review', value: pendingCount, note: 'Need a decision' },
          { label: 'Approved', value: approvedCount, note: 'Sent for settlement' },
          { label: 'Rejected', value: rejectedCount, note: 'Student was notified' },
        ].map((s) => (
          <SurfaceCard key={s.label}>
            <p className="text-sm text-slate-500">{s.label}</p>
            <p className="mt-2 text-3xl font-display text-slate-900 tabular-nums">
              {loading ? '—' : s.value}
            </p>
            <p className="mt-1 text-sm text-slate-500">{s.note}</p>
          </SurfaceCard>
        ))}
      </div>

      <div role="tablist" aria-label="Claim sections" className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100">
        {(
          [
            { id: 'queue', label: 'Claims', count: claims.length, tabId: 'tab-claims-queue' },
            { id: 'types', label: 'Policies', count: types.length, tabId: 'tab-claim-types' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            id={t.tabId}
            aria-selected={activeTab === t.id}
            onClick={() => setActiveTab(t.id)}
            className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
            }`}
          >
            {t.label}
            <span className="ml-1.5 text-slate-400 tabular-nums">{t.count}</span>
          </button>
        ))}
      </div>

      <div role="tabpanel" aria-labelledby="tab-claims-queue" hidden={activeTab !== 'queue'} className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="search"
              aria-label="Search claims"
              placeholder="Search by name, index number or department"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-all"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <FormSelect
              id="clm-status-filter"
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as ApplicationStatus | 'all')}
            >
              <option value="all">Any status</option>
              <option value="pending">Waiting for review</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </FormSelect>
            <FormSelect
              id="clm-type-filter"
              aria-label="Filter by policy"
              value={typeFilter ?? ''}
              onChange={(e) => setTypeFilter(e.target.value ? Number(e.target.value) : undefined)}
            >
              <option value="">All policies</option>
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
          <SurfaceCard className="py-16 flex justify-center">
            <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
          </SurfaceCard>
        ) : claims.length === 0 ? (
          <SurfaceCard className="py-16 text-center">
            <p className="text-base font-semibold text-slate-900">No claims yet</p>
            <p className="text-sm text-slate-500 mt-1">
              Claims students file from the app will appear here.
            </p>
          </SurfaceCard>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {claims.map((claim) => (
              <SurfaceCard key={claim.id} className="data-card flex flex-col gap-4 !p-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{claim.student_full_name}</p>
                    <p className="text-sm text-slate-500">{claim.student_number}</p>
                  </div>
                  <StatusBadge status={statusLabel(claim.application_status)} />
                </div>
                <div className="text-sm space-y-1">
                  <p className="text-slate-700">
                    For {claim.name_of_deceased}
                    {claim.relation_to_deceased ? ` (${claim.relation_to_deceased})` : ''}
                  </p>
                  <p className="text-slate-500">{claim.claim_name}</p>
                </div>
                <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-sm text-slate-500">{docCount(claim.documents?.length ?? 0)}</span>
                  <button
                    type="button"
                    onClick={() => openReviewModal(claim)}
                    className="text-sm font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                  >
                    Review
                  </button>
                </div>
              </SurfaceCard>
            ))}
          </div>
        ) : (
          <SurfaceCard className="!p-0 overflow-hidden">
            <div tabIndex={0} role="region" aria-labelledby="claims-table-caption" className="overflow-x-auto">
              <table className="w-full text-left text-sm min-w-[760px]">
                <caption id="claims-table-caption" className="sr-only">
                  Insurance claims
                </caption>
                <thead className="text-slate-500 border-b border-slate-100">
                  <tr>
                    <th scope="col" className="py-3.5 px-6 font-medium">Student</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Claim for</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Programme</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Documents</th>
                    <th scope="col" className="py-3.5 px-4 font-medium">Status</th>
                    <th scope="col" className="py-3.5 px-6">
                      <span className="sr-only">Review</span>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {claims.map((claim) => (
                    <tr key={claim.id} className="hover:bg-slate-50 transition-colors">
                      <th scope="row" className="py-4 px-6 font-normal">
                        <p className="font-semibold text-slate-900">{claim.student_full_name}</p>
                        <p className="mt-1 text-slate-500">
                          {claim.student_number}
                          {claim.level ? ` · Level ${claim.level}` : ''}
                        </p>
                      </th>
                      <td className="py-4 px-4 max-w-[240px]">
                        <p className="text-slate-700 truncate">{claim.name_of_deceased}</p>
                        <p className="mt-1 text-slate-500 truncate">{claim.relation_to_deceased}</p>
                      </td>
                      <td className="py-4 px-4 max-w-[220px]">
                        <p className="text-slate-700 truncate">{claim.student_programme}</p>
                        <p className="mt-1 text-slate-500 truncate">{claim.student_department}</p>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-500">
                        {docCount(claim.documents?.length ?? 0)}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">
                        <StatusBadge status={statusLabel(claim.application_status)} />
                        {claim.approved_by_name ? (
                          <p className="mt-1 text-slate-500">by {claim.approved_by_name}</p>
                        ) : null}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-3">
                          <button
                            type="button"
                            disabled={generatingPdfId === claim.id}
                            onClick={() => void handlePrintFilledPdf(claim.id)}
                            className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900 cursor-pointer disabled:opacity-50"
                            title="Generate and print official filled PDF form for Dean of Students / SIC"
                          >
                            {generatingPdfId === claim.id ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Printer className="h-3.5 w-3.5" />
                            )}
                            <span>{generatingPdfId === claim.id ? 'PDF…' : 'Print PDF'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => openReviewModal(claim)}
                            className="font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                          >
                            Review
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        )}
      </div>

      <div role="tabpanel" aria-labelledby="tab-claim-types" hidden={activeTab !== 'types'}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {types.map((item) => (
            <SurfaceCard key={item.id} className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h3 className="text-lg font-display text-slate-900">{item.name}</h3>
                  {item.description ? (
                    <p className="text-sm text-slate-500 mt-1 line-clamp-3">{item.description}</p>
                  ) : null}
                </div>
                <StatusBadge status={item.status === 1 ? 'Open' : 'Closed'} />
              </div>

              <dl className="text-sm space-y-2">
                <div>
                  <dt className="text-slate-500">Required documents</dt>
                  <dd className="text-slate-800 mt-0.5">
                    {item.required_document_types.map(docLabel).join(', ') || 'None'}
                  </dd>
                </div>
                {item.optional_document_types.length > 0 ? (
                  <div>
                    <dt className="text-slate-500">Optional</dt>
                    <dd className="text-slate-800 mt-0.5">
                      {item.optional_document_types.map(docLabel).join(', ')}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="text-slate-500">Claim form &amp; PDF field mapping</dt>
                  <dd className="text-slate-800 mt-0.5">
                    {item.pdf_file ? 'Custom PDF template attached' : 'Official KsTU SRC Dossier auto-generated'}
                    {' · '}
                    <span className="font-semibold text-[#1E45FB]">
                      {item.pdf_template_schema?.placements?.length
                        ? `${item.pdf_template_schema.placements.length} fields mapped`
                        : 'Auto-layout'}
                    </span>
                  </dd>
                </div>
              </dl>

              <div className="mt-auto pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2">
                <PillButton
                  type="button"
                  variant="subtle"
                  onClick={() => {
                    setMapperDirectType(item);
                    setMapperOpen(true);
                  }}
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  <span>Map PDF Fields</span>
                </PillButton>
                <PillButton type="button" variant="subtle" onClick={() => void handleToggleTypeStatus(item)}>
                  {item.status === 1 ? 'Close policy' : 'Open policy'}
                </PillButton>
                <PillButton type="button" variant="primary" onClick={() => openTypeModal(item)}>
                  Edit
                </PillButton>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </div>

      <dialog
        ref={reviewDialogRef}
        aria-labelledby="review-claim-title"
        onClose={() => setSelectedClaim(null)}
        className="max-w-2xl w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        {selectedClaim ? (
          <div className="flex flex-col max-h-[90vh]">
            <div className="flex items-start justify-between gap-4 px-6 py-5 border-b border-slate-100">
              <div className="min-w-0">
                <h2 id="review-claim-title" className="text-xl font-display text-slate-900">
                  {selectedClaim.student_full_name}
                </h2>
                <p className="text-sm text-slate-500 mt-1">{selectedClaim.claim_name}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <PillButton
                  type="button"
                  variant="subtle"
                  disabled={generatingPdfId === selectedClaim.id}
                  onClick={() => void handlePrintFilledPdf(selectedClaim.id)}
                >
                  {generatingPdfId === selectedClaim.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Printer className="h-4 w-4" />
                  )}
                  <span>
                    {generatingPdfId === selectedClaim.id
                      ? 'Generating PDF…'
                      : 'Print / Download Filled PDF'}
                  </span>
                </PillButton>
                <StatusBadge status={statusLabel(selectedClaim.application_status)} />
                <button
                  type="button"
                  onClick={closeReviewModal}
                  aria-label="Close"
                  className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {(
                [
                  [
                    'Student',
                    [
                      ['Index number', selectedClaim.student_number],
                      ['Level', selectedClaim.level],
                      ['Phone', selectedClaim.contact_number],
                      ['Date of birth', selectedClaim.date_of_birth],
                      ['Programme', selectedClaim.student_programme],
                      ['Department', selectedClaim.student_department],
                    ],
                  ],
                  [
                    'Deceased',
                    [
                      ['Name', selectedClaim.name_of_deceased],
                      ['Relationship', selectedClaim.relation_to_deceased],
                      ['Date of death', selectedClaim.date_of_death],
                      ['Place of death', selectedClaim.place_of_death],
                      ['Hospital', selectedClaim.hospital_name],
                      ['Doctor', selectedClaim.doctor_name],
                      ['Mortuary', selectedClaim.mortuary_name],
                      ['Religious body', selectedClaim.religious_body_name],
                      [
                        'Burial',
                        selectedClaim.has_body_been_buried
                          ? [selectedClaim.burial_location, selectedClaim.burial_date].filter(Boolean).join(', ') || 'Yes'
                          : 'Not yet buried',
                      ],
                    ],
                  ],
                ] as const
              ).map(([section, rows]) => (
                <section key={section}>
                  <h3 className="text-sm font-semibold text-slate-900">{section}</h3>
                  <dl className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 text-sm">
                    {rows.map(([label, val]) => (
                      <div key={label}>
                        <dt className="text-slate-500">{label}</dt>
                        <dd className="mt-0.5 text-slate-900">{val || '—'}</dd>
                      </div>
                    ))}
                  </dl>
                </section>
              ))}

              <section>
                <h3 className="text-sm font-semibold text-slate-900">Documents</h3>
                {selectedClaim.documents && selectedClaim.documents.length > 0 ? (
                  <ul className="mt-2 divide-y divide-slate-100 rounded-xl bg-slate-50">
                    {selectedClaim.documents.map((doc) => {
                      const signed = signedUrls[doc.id];
                      return (
                        <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-slate-900 truncate">
                              {docLabel(doc.document_type)}
                            </p>
                            <p className="text-sm text-slate-500 truncate">
                              {doc.original_filename}
                              {doc.file_size ? ` · ${Math.round(doc.file_size / 1024)} KB` : ''}
                            </p>
                          </div>
                          {signed?.url && !signed.loading ? (
                            <a
                              href={signed.url}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm font-semibold text-[#1E45FB] hover:underline shrink-0"
                            >
                              Open
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleGenerateSignedUrl(doc)}
                              disabled={signed?.loading}
                              className="text-sm font-semibold text-[#1E45FB] hover:underline shrink-0 cursor-pointer disabled:opacity-50"
                            >
                              {signed?.loading ? 'Loading…' : 'View'}
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="mt-1 text-sm text-slate-500">No documents attached.</p>
                )}
              </section>

              <FormTextarea
                id="claim-rejection-reason"
                label="Note to student"
                rows={3}
                placeholder="Required if you reject. Say what is missing or wrong."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-slate-100">
              {selectedClaim.application_status !== 'pending' ? (
                <button
                  type="button"
                  disabled={reviewing}
                  onClick={() => void handleReviewDecision('pending')}
                  className="text-sm font-semibold text-slate-500 hover:text-slate-900 cursor-pointer disabled:opacity-50"
                >
                  Move back to review
                </button>
              ) : (
                <span />
              )}
              <div className="flex items-center gap-2">
                <PillButton
                  type="button"
                  variant="danger"
                  disabled={reviewing}
                  onClick={() => void handleReviewDecision('rejected')}
                >
                  Reject
                </PillButton>
                <PillButton
                  type="button"
                  variant="primary"
                  disabled={reviewing}
                  onClick={() => void handleReviewDecision('approved')}
                >
                  Approve
                </PillButton>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>

      <dialog
        ref={typeDialogRef}
        aria-labelledby="claim-type-dialog-title"
        className="max-w-xl w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        <form onSubmit={handleSaveType}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2
              id="claim-type-dialog-title"
              className="text-lg font-display text-slate-900 dark:text-white"
            >
              {editingType ? 'Edit policy' : 'New policy'}
            </h2>
            <button
              type="button"
              onClick={closeTypeModal}
              aria-label="Close"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
            <FormField
              id="policy-name"
              label="Name"
              required
              placeholder="e.g. SIC Life insurance claim"
              value={typeName}
              onChange={(e) => setTypeName(e.target.value)}
            />

            <FormTextarea
              id="policy-desc"
              label="Instructions for students"
              required
              rows={3}
              placeholder="Shown to students in the app before they file"
              value={typeDescription}
              onChange={(e) => setTypeDescription(e.target.value)}
            />

            <div className="space-y-2">
              <FormField
                id="policy-pdf"
                label="Claim form (PDF)"
                placeholder="Upload a PDF, or paste its storage key"
                value={typePdfFile}
                onChange={(e) => setTypePdfFile(e.target.value)}
              />
              <div className="flex items-center gap-2">
                <label
                  htmlFor="policy-pdf-upload"
                  className="inline-flex items-center gap-2 h-9 rounded-lg bg-slate-100 hover:bg-slate-200/80 px-3 text-sm font-semibold text-slate-800 transition-colors cursor-pointer"
                >
                  {uploadingPdf ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E45FB]" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[#1E45FB]" />
                  )}
                  <span>{uploadingPdf ? 'Uploading…' : 'Upload PDF'}</span>
                </label>
                <input
                  id="policy-pdf-upload"
                  type="file"
                  accept="application/pdf,.pdf"
                  disabled={uploadingPdf}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingPdf(true);
                    const res = await uploadPdfTemplate('claim_pdfs', file);
                    setUploadingPdf(false);
                    if (res.error) {
                      setFeedback({ type: 'error', text: res.error });
                    } else {
                      setTypePdfFile(res.objectKey);
                      setFeedback({
                        type: 'success',
                        text: `Uploaded ${file.name}.`,
                      });
                    }
                    e.target.value = '';
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    setMapperDirectType(null);
                    setMapperOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 h-9 rounded-lg bg-[#EEF2FF] hover:bg-[#E0E7FF] px-3 text-sm font-semibold text-[#1E45FB] transition-colors cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  <span>
                    Map PDF Fields ({typePdfSchema?.placements?.length ?? 0})
                  </span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-semibold text-slate-800 block">Required documents</span>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPE_CATALOG.map((doc) => {
                  const active = requiredDocs.includes(doc.code);
                  return (
                    <button
                      key={docLabel(doc.code)}
                      type="button"
                      onClick={() => toggleDocRequirement(doc.code, 'required')}
                      className={`h-8 px-3 rounded-full text-sm font-medium cursor-pointer transition-colors ${active ? 'bg-[#1E45FB] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80' }`}
                    >
                      {docLabel(doc.code)}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-sm font-semibold text-slate-800 block">Optional documents</span>
              <div className="flex flex-wrap gap-1.5">
                {DOCUMENT_TYPE_CATALOG.map((doc) => {
                  const active = optionalDocs.includes(doc.code);
                  return (
                    <button
                      key={docLabel(doc.code)}
                      type="button"
                      onClick={() => toggleDocRequirement(doc.code, 'optional')}
                      className={`h-8 px-3 rounded-full text-sm font-medium cursor-pointer transition-colors ${active ? 'bg-[#EEF2FF] text-[#1E45FB]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80' }`}
                    >
                      {docLabel(doc.code)}
                    </button>
                  );
                })}
              </div>
            </div>

            <BooleanPillSelector
              label="Status"
              value={typeActive}
              onChange={setTypeActive}
              yesLabel="Open"
              noLabel="Closed"
            />
          </div>

          <div className="px-6 py-4 border-t border-slate-100 flex items-center justify-end gap-2">
            <PillButton type="button" variant="subtle" onClick={closeTypeModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={savingType}>
              {savingType ? 'Saving…' : 'Save policy'}
            </PillButton>
          </div>
        </form>
      </dialog>

      <PdfTemplateMapperModal
        open={mapperOpen}
        kind="claim"
        schemeName={mapperDirectType ? mapperDirectType.name : typeName}
        pdfFileKey={mapperDirectType ? mapperDirectType.pdf_file : typePdfFile || null}
        initialSchema={
          mapperDirectType
            ? mapperDirectType.pdf_template_schema
            : typePdfSchema
        }
        onClose={() => {
          setMapperOpen(false);
          setMapperDirectType(null);
        }}
        onSave={async (schema, newPdfKey) => {
          if (mapperDirectType) {
            const res = await saveClaimType(
              {
                name: mapperDirectType.name,
                description: mapperDirectType.description || '',
                pdf_file: newPdfKey !== undefined ? newPdfKey : mapperDirectType.pdf_file,
                pdf_template_schema: schema,
                required_document_types: mapperDirectType.required_document_types,
                optional_document_types: mapperDirectType.optional_document_types,
                status: mapperDirectType.status,
              },
              mapperDirectType.id,
            );
            if (res.success) {
              const updatedTypes = await getClaimTypes();
              setTypes(updatedTypes);
              showToast(
                'success',
                `Saved ${schema.placements.length} PDF field placements for ${mapperDirectType.name}.`,
              );
            } else {
              showToast('error', res.error || 'Could not save PDF field mapping.');
            }
          } else {
            if (newPdfKey) setTypePdfFile(newPdfKey);
            setTypePdfSchema(schema);
            showToast(
              'success',
              `Mapped ${schema.placements.length} fields. Click "Save policy" to persist.`,
            );
          }
        }}
      />
    </div>
  );
}
