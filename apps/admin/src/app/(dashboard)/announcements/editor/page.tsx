'use client';

import {
  BooleanPillSelector,
  FormField,
  FormSelect,
  FormTextarea,
  PillButton,
} from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { useAuth } from '@/context/AuthContext';
import {
  getAnnouncementById,
  saveAnnouncement,
  type SaveAnnouncementInput,
} from '@/lib/announcements-api';
import { getDepartments, getFaculties } from '@/lib/governance-api';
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
import {
  AlertCircle,
  Image as ImageIcon,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import React, { Suspense, useEffect, useState } from 'react';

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

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);

  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [targetAudience, setTargetAudience] = useState<
    'all' | 'faculty' | 'department' | 'level'
  >(isDeptExec ? 'department' : isFacultyExec ? 'faculty' : 'all');
  const [targetFacultyId, setTargetFacultyId] = useState<string>(
    profile?.faculty_id ? String(profile.faculty_id) : '',
  );
  const [targetDeptId, setTargetDeptId] = useState<string>(
    profile?.dept_id ? String(profile.dept_id) : '',
  );
  const [targetFilter, setTargetFilter] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [sendPush, setSendPush] = useState(true);

  useEffect(() => {
    Promise.all([getFaculties(), getDepartments()]).then(([facs, depts]) => {
      setFaculties(facs);
      setDepartments(depts);
    });
  }, []);

  useEffect(() => {
    if (isDeptExec) {
      setTargetAudience('department');
      if (profile?.faculty_id) setTargetFacultyId(String(profile.faculty_id));
      if (profile?.dept_id) setTargetDeptId(String(profile.dept_id));
    } else if (isFacultyExec) {
      setTargetAudience((prev) => (prev === 'department' ? 'department' : 'faculty'));
      if (profile?.faculty_id) setTargetFacultyId(String(profile.faculty_id));
    }
  }, [isDeptExec, isFacultyExec, profile?.faculty_id, profile?.dept_id]);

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
      alert('Failed to process image. Please choose a valid PNG, JPG, or WebP file.');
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
      alert('An announcement must have at least one key section or overview.');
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
      alert('Failed to process moment image. Please choose a valid PNG, JPG, or WebP file.');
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

    const trimmedTitle = title.trim();
    if (!trimmedTitle) {
      setErrorMessage('Please provide an announcement title.');
      return;
    }

    if (moments.some((m) => !m.image_sub_title.trim() || !m.image_description.trim())) {
      setErrorMessage('Please fill in both the subtitle and description for each section.');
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
        setErrorMessage('Please select a target Faculty.');
        setSubmitting(false);
        return;
      }
      if (targetAudience === 'department' && !resolvedDeptId) {
        setErrorMessage('Please select a target Department.');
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
        setErrorMessage(result.error || 'Failed to save announcement.');
        setSubmitting(false);
        return;
      }

      router.push('/announcements');
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Unexpected error saving announcement.';
      setErrorMessage(msg);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <SurfaceCard className="py-16 text-center">
        <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto mb-2" />
        <p className="text-xs text-slate-400">Loading announcement data...</p>
      </SurfaceCard>
    );
  }

  return (
    <div className="space-y-6 pb-10">
      <TopHeader
        title={editId ? 'Edit Announcement' : 'Publish New Announcement'}
        badge="Notice Studio"
        subtitle="Draft structured communiqués with automatic <300 KB WhatsApp OG thumbnails and OneSignal push broadcast."
        leftMode="back"
        backHref="/announcements"
      />

      {errorMessage ? (
        <div
          role="alert"
          aria-live="polite"
          className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5 shadow-xs"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium">{errorMessage}</div>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Core Metadata SurfaceCard */}
        <SurfaceCard className="space-y-4">
          <h2 className="text-base font-display text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            Announcement Details
          </h2>

          <FormField
            id="title-input"
            name="title"
            label="Announcement Title"
            required
            placeholder="e.g. Schedule for 2026/2027 SRC General Elections & Nomination Vetting"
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
              label="Target Audience"
              disabled={isDeptExec}
              value={targetAudience}
              onChange={(e) =>
                setTargetAudience(
                  e.target.value as 'all' | 'faculty' | 'department' | 'level',
                )
              }
            >
              {!isFacultyExec && !isDeptExec ? (
                <option value="all">Entire Student Body (All KsTU)</option>
              ) : null}
              {!isDeptExec ? <option value="faculty">Specific Faculty</option> : null}
              <option value="department">Specific Department</option>
              {!isFacultyExec && !isDeptExec ? (
                <option value="level">Specific Academic Level</option>
              ) : null}
            </FormSelect>
          </div>

          {(targetAudience === 'faculty' || targetAudience === 'department') ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormSelect
                id="target-faculty-select"
                label="Target Faculty"
                required
                disabled={isFacultyExec || isDeptExec}
                value={targetFacultyId}
                onChange={(e) => {
                  setTargetFacultyId(e.target.value);
                  setTargetDeptId('');
                }}
              >
                <option value="">Select Faculty...</option>
                {faculties.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </FormSelect>

              {targetAudience === 'department' ? (
                <FormSelect
                  id="target-dept-select"
                  label="Target Department"
                  required
                  disabled={isDeptExec}
                  value={targetDeptId}
                  onChange={(e) => setTargetDeptId(e.target.value)}
                >
                  <option value="">Select Department...</option>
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
              label="Target Academic Level"
              placeholder="e.g. 100, 200"
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
            />
          ) : null}
        </SurfaceCard>

        {/* Poster Upload & <300 KB Thumbnail Generator */}
        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-display text-slate-900 dark:text-white">
                Official Poster / Featured Image
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Browser &lt;canvas&gt; resizes into dual WebP files (&lt;300 KB thumbnail for fast
                WhatsApp OG previews).
              </p>
            </div>
            {processedImages ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 font-mono text-[11px] font-bold">
                {processedImages.thumbnailSizeKb} KB WebP
              </span>
            ) : null}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="w-full sm:w-52 h-40 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 overflow-hidden flex items-center justify-center shrink-0">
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
                    <div className="p-3 text-center">
                      <span className="text-[#1E45FB] dark:text-blue-400 font-mono text-[11px] block truncate">
                        {existingFeaturedImage || existingFeaturedImageMin}
                      </span>
                      <span className="text-slate-400 text-[11px] mt-1 block">
                        Active Poster
                      </span>
                    </div>
                  );
                })()
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-slate-400">
                  <ImageIcon className="h-6 w-6" />
                  <span className="text-xs">No image selected</span>
                </div>
              )}
            </div>

            <div className="flex-1 w-full space-y-3">
              <label
                htmlFor="image-file"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#EEF2FF] dark:bg-blue-950/50 text-[#1E45FB] dark:text-blue-300 border border-[#1E45FB]/25 hover:bg-blue-100 cursor-pointer transition-colors"
              >
                <Upload className="h-4 w-4 text-[#1E45FB]" />
                <span>
                  {processedImages || existingFeaturedImageMin
                    ? 'Replace Poster Image'
                    : 'Select Poster Image'}
                </span>
              </label>
              <input
                id="image-file"
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Accepted formats: PNG, JPG, WEBP. Automatically produces both the 1200px full poster
                and the &lt;300 KB 600px thumbnail for mobile offline caching.
              </p>
            </div>
          </div>
        </SurfaceCard>

        {/* Key Moments Editor */}
        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-display text-slate-900 dark:text-white">
                Key Moments &amp; Ordered Sections
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Structure executive communiqués into scannable cards for the mobile app.
              </p>
            </div>

            <PillButton type="button" variant="subtle" onClick={handleAddMoment}>
              <Plus className="h-3.5 w-3.5 text-[#1E45FB]" />
              <span>Add Section</span>
            </PillButton>
          </div>

          <div className="space-y-4">
            {moments.map((moment, idx) => (
              <SurfaceCard key={idx} subtle className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1E45FB] dark:text-blue-400">
                    Section {idx + 1}
                  </span>
                  {moments.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => handleRemoveMoment(idx)}
                      aria-label="Remove this section"
                      className="text-rose-500 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  ) : null}
                </div>

                <FormField
                  id={`section-sub-${idx}`}
                  label="Section Subtitle"
                  required
                  placeholder="e.g. Schedule of Activities / Important Instructions"
                  value={moment.image_sub_title}
                  onChange={(e) =>
                    handleMomentChange(idx, 'image_sub_title', e.target.value)
                  }
                />

                <FormTextarea
                  id={`section-desc-${idx}`}
                  label="Section Content / Communiqué Body"
                  required
                  rows={4}
                  placeholder="Write the full paragraph content for this section..."
                  value={moment.image_description}
                  onChange={(e) =>
                    handleMomentChange(idx, 'image_description', e.target.value)
                  }
                />

                {/* Key Moment Image Upload */}
                <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/70">
                  <span className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2">
                    Moment Image (Optional — displayed above this section in the mobile app)
                  </span>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    {(() => {
                      const momentPreview =
                        moment.pendingImage?.previewUrl ||
                        resolveAdminMediaUrl(MEDIA_FOLDERS.moments, moment.image);
                      return momentPreview ? (
                        <div className="relative h-24 w-36 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={momentPreview}
                            alt={`Section ${idx + 1} preview`}
                            className="h-full w-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="h-24 w-36 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white/60 dark:bg-slate-900/50 flex flex-col items-center justify-center text-slate-400 shrink-0">
                          <ImageIcon className="h-5 w-5 opacity-50 mb-1" />
                          <span className="text-[11px]">No image</span>
                        </div>
                      );
                    })()}

                    <div className="flex flex-wrap items-center gap-2">
                      <label
                        htmlFor={`moment-image-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 px-3.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-[#1E45FB] hover:text-[#1E45FB] transition-colors cursor-pointer"
                      >
                        {moment.processingImage ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1E45FB]" />
                        ) : (
                          <Upload className="h-3.5 w-3.5 text-[#1E45FB]" />
                        )}
                        <span>
                          {moment.pendingImage || moment.image
                            ? 'Replace Moment Image'
                            : 'Attach Moment Image'}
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
                          className="inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      ) : null}

                      {moment.pendingImage ? (
                        <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                          Ready ({moment.pendingImage.sizeKb} KB WebP)
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </SurfaceCard>

        {/* Publishing & Notification Controls */}
        <SurfaceCard className="space-y-4">
          <h2 className="text-base font-display text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
            Publishing &amp; Notification Controls
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <BooleanPillSelector
              label="Publication Status"
              value={isPublished}
              onChange={setIsPublished}
              yesLabel="Published"
              noLabel="Draft"
            />

            <BooleanPillSelector
              label="Pin to Top of Notice Board"
              value={pinned}
              onChange={setPinned}
              yesLabel="Pinned"
              noLabel="Standard"
            />

            <BooleanPillSelector
              label="OneSignal Push Broadcast"
              value={sendPush && isPublished}
              onChange={setSendPush}
              yesLabel="Send Push"
              noLabel="Silent"
            />
          </div>
        </SurfaceCard>

        {/* Submit Actions */}
        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Link
            href="/announcements"
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-800 shadow-2xs transition-colors"
          >
            Cancel
          </Link>

          <PillButton type="submit" variant="primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Saving Communiqué...</span>
              </>
            ) : (
              <span>
                {editId
                  ? 'Save Changes'
                  : isPublished
                    ? 'Publish Announcement'
                    : 'Save as Draft'}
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
