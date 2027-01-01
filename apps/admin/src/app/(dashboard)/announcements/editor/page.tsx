'use client';

import React, { useState, useEffect, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  getAnnouncementById,
  saveAnnouncement,
  type SaveAnnouncementInput,
} from '@/lib/announcements-api';
import { getDepartments, getFaculties } from '@/lib/governance-api';
import { toast } from '@/lib/toast';
import { useAuth } from '@/context/AuthContext';
import {
  processAnnouncementImage,
  processMomentImage,
  resolveAdminMediaUrl,
  uploadAnnouncementImages,
  uploadMomentImage,
  type ProcessedImages,
  type ProcessedMomentImage,
} from '@/lib/image-processor';
import {
  ANNOUNCEMENT_CATEGORIES,
  MEDIA_FOLDERS,
  type Department,
  type Faculty,
} from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  FormField,
  FormSelect,
  FormTextarea,
  BooleanPillSelector,
  PillButton,
} from '@/components/ui/FormControls';
import {
  Upload,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
} from '@/components/icons';

function AnnouncementEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { role, profile } = useAuth();
  const editIdStr = searchParams.get('id');
  const editId = editIdStr ? Number(editIdStr) : undefined;

  const isFacultyExec = role === 'faculty_exec';
  const isDeptExec = role === 'dept_exec';

  const [loading, setLoading] = useState(!!editId);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submitAttempt, setSubmitAttempt] = useState(0);
  const errorRef = useRef<HTMLDivElement>(null);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  useEffect(() => {
    if (!errorMessage) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    errorRef.current?.scrollIntoView({
      behavior: reduce ? 'auto' : 'smooth',
      block: 'center',
    });
  }, [errorMessage, submitAttempt]);

  useEffect(() => {
    Promise.all([getFaculties(), getDepartments()]).then(([facs, depts]) => {
      setFaculties(facs);
      setDepartments(depts);
    });
  }, []);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [rawTargetAudience, setRawTargetAudience] = useState<
    'all' | 'faculty' | 'department' | 'level'
  >('all');
  const [rawTargetFacultyId, setRawTargetFacultyId] = useState<string>('');
  const [rawTargetDeptId, setRawTargetDeptId] = useState<string>('');
  const [targetFilter, setTargetFilter] = useState('');
  const [isPublished, setIsPublished] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [sendPush, setSendPush] = useState(false);

  const targetAudience: 'all' | 'faculty' | 'department' | 'level' = isDeptExec
    ? 'department'
    : isFacultyExec
      ? rawTargetAudience === 'department'
        ? 'department'
        : 'faculty'
      : rawTargetAudience;
  const targetFacultyId =
    (isFacultyExec || isDeptExec) && profile?.faculty_id
      ? String(profile.faculty_id)
      : rawTargetFacultyId;
  const targetDeptId =
    isDeptExec && profile?.dept_id ? String(profile.dept_id) : rawTargetDeptId;
  const setTargetAudience = setRawTargetAudience;
  const setTargetFacultyId = setRawTargetFacultyId;
  const setTargetDeptId = setRawTargetDeptId;

  const [processedImages, setProcessedImages] = useState<ProcessedImages | null>(null);
  const [existingFeaturedImage, setExistingFeaturedImage] = useState<string | null>(null);
  const [existingFeaturedImageMin, setExistingFeaturedImageMin] = useState<string | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);

  interface EditableMoment {
    image_sub_title: string;
    image_description: string;
    image?: string | null;
    pendingImage?: ProcessedMomentImage | null;
    processingImage?: boolean;
  }

  const [moments, setMoments] = useState<EditableMoment[]>([
    {
      image_sub_title: 'Overview',
      image_description: '',
      image: null,
      pendingImage: null,
      processingImage: false,
    },
  ]);

  useEffect(() => {
    if (typeof editId !== 'number') return;
    const currentId = editId;

    async function loadData() {
      const item = await getAnnouncementById(currentId);
      if (item) {
        setTitle(item.title);
        setCategoryId(item.category_id);
        setTargetAudience(item.target_audience || 'all');
        setTargetFilter(item.target_filter || '');
        setIsPublished(item.status === 1);
        setPinned(!!item.pinned);
        setExistingFeaturedImage(item.featured_image || null);
        setExistingFeaturedImageMin(item.featured_image_min || null);
        setSendPush(!item.push_sent_at);
        if (
          item.get_announcement_key_moments &&
          item.get_announcement_key_moments.length > 0
        ) {
          setMoments(
            item.get_announcement_key_moments.map((m) => ({
              image_sub_title: m.image_sub_title,
              image_description: m.image_description,
              image: m.image || null,
            })),
          );
        }
      }
      setLoading(false);
    }

    void loadData();
  }, [editId]);

  const handleImageSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setImageProcessing(true);
      const processed = await processAnnouncementImage(file);
      setProcessedImages(processed);
      setImageProcessing(false);
    } catch (err) {
      console.error('Image processing failed:', err);
      toast.error(
        'Invalid Image',
        'Failed to process image. Please choose a valid PNG, JPG, or WebP file.',
      );
      setImageProcessing(false);
    }
  };

  const handleAddMoment = () => {
    setMoments((prev) => [
      ...prev,
      {
        image_sub_title: '',
        image_description: '',
        image: null,
        pendingImage: null,
        processingImage: false,
      },
    ]);
  };

  const handleRemoveMoment = (index: number) => {
    if (moments.length === 1) {
      toast.warning(
        'Section Required',
        'An announcement must have at least one key section or overview.',
      );
      return;
    }
    setMoments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMomentChange = (
    index: number,
    field: 'image_sub_title' | 'image_description',
    val: string,
  ) => {
    setMoments((prev) => prev.map((m, idx) => (idx === index ? { ...m, [field]: val } : m)));
  };

  const handleMomentImageSelect = async (
    index: number,
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMoments((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, processingImage: true } : m)),
    );

    try {
      const processed = await processMomentImage(file);
      setMoments((prev) =>
        prev.map((m, idx) =>
          idx === index ? { ...m, pendingImage: processed, processingImage: false } : m,
        ),
      );
    } catch (err) {
      console.error('Moment image processing failed:', err);
      toast.error(
        'Invalid Image',
        'Failed to process moment image. Please choose a valid PNG, JPG, or WebP file.',
      );
      setMoments((prev) =>
        prev.map((m, idx) => (idx === index ? { ...m, processingImage: false } : m)),
      );
    }
  };

  const handleRemoveMomentImage = (index: number) => {
    setMoments((prev) =>
      prev.map((m, idx) =>
        idx === index ? { ...m, image: null, pendingImage: null } : m,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMessage(null);
    setSubmitAttempt((n) => n + 1);

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMessage('Please provide an announcement title.');
      return;
    }

    if (moments.some((m) => !m.image_sub_title.trim() || !m.image_description.trim())) {
      setErrorMessage('Please fill in both the subtitle and description for each section.');
      return;
    }

    if (!processedImages && !existingFeaturedImage) {
      setErrorMessage('Please select a poster image. Students see it on the feed card and share preview.');
      return;
    }

    if (
      isPublished &&
      sendPush &&
      !window.confirm(
        `Publish "${trimmedTitle}" and send a push notification to student phones now?`,
      )
    ) {
      return;
    }

    setSubmitting(true);

    try {
      let finalFeaturedImage = existingFeaturedImage;
      let finalFeaturedImageMin = existingFeaturedImageMin;

      if (processedImages) {
        const uploadRes = await uploadAnnouncementImages(processedImages);
        finalFeaturedImage = uploadRes.featured_image;
        finalFeaturedImageMin = uploadRes.featured_image_min;
      }

      const resolvedMoments = await Promise.all(
        moments.map(async (m) => {
          let finalMomentImage = m.image ?? null;
          if (m.pendingImage) {
            const uploaded = await uploadMomentImage(m.pendingImage);
            finalMomentImage = uploaded.key;
          }
          return {
            image_sub_title: m.image_sub_title,
            image_description: m.image_description,
            image: finalMomentImage,
          };
        }),
      );

      const resolvedFacId =
        targetAudience === 'faculty' || targetAudience === 'department'
          ? (targetFacultyId ? Number(targetFacultyId) : profile?.faculty_id ?? null)
          : null;
      const resolvedDeptId =
        targetAudience === 'department'
          ? (targetDeptId ? Number(targetDeptId) : profile?.dept_id ?? null)
          : null;

      if (targetAudience === 'faculty' && !resolvedFacId) {
        setErrorMessage('Please select a target faculty.');
        setSubmitAttempt((n) => n + 1);
        setSubmitting(false);
        return;
      }
      if (targetAudience === 'department' && !resolvedDeptId) {
        setErrorMessage('Please select a target department.');
        setSubmitAttempt((n) => n + 1);
        setSubmitting(false);
        return;
      }

      const input: SaveAnnouncementInput = {
        title: trimmedTitle,
        category_id: categoryId,
        featured_image: finalFeaturedImage,
        featured_image_min: finalFeaturedImageMin,
        status: isPublished ? 1 : 0,
        pinned,
        target_audience: targetAudience,
        target_faculty_id: resolvedFacId,
        target_dept_id: resolvedDeptId,
        target_filter:
          targetAudience === 'faculty' && resolvedFacId
            ? String(resolvedFacId)
            : targetAudience === 'department' && resolvedDeptId
              ? String(resolvedDeptId)
              : targetFilter.trim() || null,
        send_push: sendPush && isPublished,
        moments: resolvedMoments,
      };

      const result = await saveAnnouncement(input, editId);

      if (!result.success) {
        const errMsg = result.error || 'Failed to save announcement.';
        setErrorMessage(errMsg);
        toast.error('Save Failed', errMsg);
        setSubmitting(false);
        return;
      }

      toast.success(
        editId ? 'Announcement Updated' : 'Announcement Saved',
        isPublished ? 'Published to the student feed.' : 'Saved as draft.',
      );
      router.push('/announcements');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unexpected error saving announcement.';
      setErrorMessage(msg);
      toast.error('Save Failed', msg);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SurfaceCard className="py-16 text-center">
        <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto mb-2" />
        <p className="text-sm text-slate-500">Loading announcement data...</p>
      </SurfaceCard>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <TopHeader
        title={editId ? 'Edit announcement' : 'New announcement'}
        leftMode="back"
        backHref="/announcements"
      />

      {errorMessage ? (
        <div
          ref={errorRef}
          role="alert"
          aria-live="polite"
          className="px-4 py-3 rounded-xl bg-rose-50 text-rose-700 text-sm flex items-start gap-2.5"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium">{errorMessage}</div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-6 max-w-3xl" noValidate>
        {/* Core Metadata SurfaceCard */}
        <SurfaceCard className="space-y-5">
          <h2 className="text-lg font-display text-slate-900">Details</h2>

          <FormField
            id="title-input"
            name="title"
            label="Title"
            required
            placeholder="e.g. SRC general elections: nomination schedule"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormSelect
              id="category-select"
              label="Category"
              value={categoryId}
              onChange={(e) => setCategoryId(Number(e.target.value))}
            >
              {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </FormSelect>

            <FormSelect
              id="audience-select"
              label="Audience"
              disabled={isDeptExec}
              value={targetAudience}
              onChange={(e) =>
                setTargetAudience(
                  e.target.value as 'all' | 'faculty' | 'department' | 'level',
                )
              }
            >
              {!isFacultyExec && !isDeptExec ? (
                <option value="all">All students</option>
              ) : null}
              {!isDeptExec ? <option value="faculty">One faculty</option> : null}
              <option value="department">One department</option>
              {!isFacultyExec && !isDeptExec ? (
                <option value="level">One level</option>
              ) : null}
            </FormSelect>
          </div>

          {(targetAudience === 'faculty' || targetAudience === 'department') ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormSelect
                id="target-faculty-select"
                label="Faculty"
                required
                disabled={isFacultyExec || isDeptExec}
                value={targetFacultyId}
                onChange={(e) => {
                  setTargetFacultyId(e.target.value);
                  setTargetDeptId('');
                }}
              >
                <option value="">Select faculty...</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </FormSelect>

              {targetAudience === 'department' ? (
                <FormSelect
                  id="target-dept-select"
                  label="Department"
                  required
                  disabled={isDeptExec}
                  value={targetDeptId}
                  onChange={(e) => setTargetDeptId(e.target.value)}
                >
                  <option value="">Select department...</option>
                  {departments
                    .filter((d) => !targetFacultyId || String(d.faculty_id) === targetFacultyId)
                    .map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                </FormSelect>
              ) : null}
            </div>
          ) : targetAudience === 'level' ? (
            <FormField
              id="target-filter"
              label="Level"
              placeholder="e.g. Level 100"
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
            />
          ) : null}
        </SurfaceCard>

        <SurfaceCard className="space-y-5">
          <div>
            <h2 className="text-lg font-display text-slate-900">Poster</h2>
            <p className="text-sm text-slate-500 mt-1">Shown on the feed card and when the link is shared.</p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-full sm:w-56 h-40 rounded-xl bg-slate-100 overflow-hidden flex items-center justify-center shrink-0">
              {imageProcessing ? (
                <Loader2 className="h-6 w-6 text-[#1E45FB] animate-spin" />
              ) : processedImages ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={processedImages.previewUrl}
                  alt="Poster preview"
                  className="w-full h-full object-cover"
                />
              ) : existingFeaturedImage || existingFeaturedImageMin ? (
                (() => {
                  const posterUrl = resolveAdminMediaUrl(
                    MEDIA_FOLDERS.announcements,
                    existingFeaturedImage || existingFeaturedImageMin,
                  );
                  return posterUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={posterUrl}
                      alt="Active announcement poster"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-sm text-slate-500">Preview unavailable</span>
                  );
                })()
              ) : (
                <span className="text-sm text-slate-500">No poster yet</span>
              )}
            </div>

            <div className="flex-1 w-full space-y-3">
              <label
                htmlFor="image-file"
                className="inline-flex items-center gap-2 h-10 px-4 rounded-lg text-sm font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-800 cursor-pointer transition-colors"
              >
                <Upload className="h-4 w-4" />
                <span>
                  {processedImages || existingFeaturedImageMin
                    ? 'Replace poster'
                    : 'Choose poster'}
                </span>
              </label>
              <input
                id="image-file"
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />

              <p className="text-sm text-slate-500">PNG, JPG or WebP. Large images are resized automatically.</p>
            </div>
          </div>
        </SurfaceCard>

        <SurfaceCard className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-display text-slate-900">Sections</h2>
              <p className="text-sm text-slate-500 mt-1">Each section shows as a numbered card in the app.</p>
            </div>

            <PillButton type="button" variant="subtle" onClick={handleAddMoment}>
              <Plus className="h-4 w-4" />
              <span>Add section</span>
            </PillButton>
          </div>

          <div className="space-y-4">
            {moments.map((moment, idx) => (
              <SurfaceCard key={idx} subtle className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    Section {idx + 1}
                  </span>
                  {moments.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveMoment(idx)}
                      aria-label="Remove this section"
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>

                <FormField
                  id={`section-sub-${idx}`}
                  label="Heading"
                  required
                  placeholder="e.g. What you need to know"
                  value={moment.image_sub_title}
                  onChange={(e) =>
                    handleMomentChange(idx, 'image_sub_title', e.target.value)
                  }
                />

                <FormTextarea
                  id={`section-desc-${idx}`}
                  label="Text"
                  required
                  rows={4}
                  placeholder="Write this section"
                  value={moment.image_description}
                  onChange={(e) =>
                    handleMomentChange(idx, 'image_description', e.target.value)
                  }
                />

                {/* Key Moment Image Upload */}
                <div>
                  <span className="block text-sm font-semibold text-slate-800 mb-2">Image <span className="font-normal text-slate-500">(optional)</span></span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    {(() => {
                      const momentPreview =
                        moment.pendingImage?.previewUrl ||
                        resolveAdminMediaUrl(MEDIA_FOLDERS.moments, moment.image);
                      return momentPreview ? (
                        <div className="relative h-24 w-36 rounded-xl overflow-hidden bg-slate-100 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={momentPreview}
                            alt={`Section ${idx + 1} preview`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="h-24 w-36 rounded-xl bg-slate-100 flex items-center justify-center text-sm text-slate-400 shrink-0">No image</div>
                      );
                    })()}

                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`moment-image-${idx}`}
                        className="inline-flex items-center gap-2 h-9 px-3 rounded-lg bg-white hover:bg-slate-100 text-sm font-semibold text-slate-800 ring-1 ring-slate-200 transition-colors cursor-pointer"
                      >
                        {moment.processingImage ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4" />
                        )}
                        <span>
                          {moment.pendingImage || moment.image
                            ? 'Replace image'
                            : 'Add image'}
                        </span>
                      </label>
                      <input
                        id={`moment-image-${idx}`}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleMomentImageSelect(idx, e)}
                        className="hidden"
                      />

                      {moment.pendingImage || moment.image ? (
                        <button
                          type="button"
                          onClick={() => handleRemoveMomentImage(idx)}
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </SurfaceCard>

        <SurfaceCard className="space-y-5">
          <h2 className="text-lg font-display text-slate-900">Publishing</h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <BooleanPillSelector
              label="Status"
              value={isPublished}
              onChange={setIsPublished}
              yesLabel="Published"
              noLabel="Draft"
            />

            <BooleanPillSelector
              label="Pin to top"
              value={pinned}
              onChange={setPinned}
              yesLabel="Pinned"
              noLabel="Not pinned"
            />

            <BooleanPillSelector
              label="Push notification"
              value={sendPush && isPublished}
              onChange={setSendPush}
              yesLabel="Send"
              noLabel="Don’t send"
            />
          </div>
        </SurfaceCard>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Link
            href="/announcements"
            className="h-10 px-4 inline-flex items-center rounded-lg text-sm font-semibold bg-slate-100 hover:bg-slate-200/80 text-slate-800 transition-colors"
          >
            Cancel
          </Link>

          <PillButton type="submit" variant="primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving…</span>
              </>
            ) : (
              <span>
                {editId
                  ? 'Save changes'
                  : isPublished
                    ? 'Publish'
                    : 'Save draft'}
              </span>
            )}
          </PillButton>
        </div>
      </form>
    </div>
  );
}

export default function AnnouncementEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center">
          <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin" />
        </div>
      }
    >
      <AnnouncementEditor />
    </Suspense>
  );
}
