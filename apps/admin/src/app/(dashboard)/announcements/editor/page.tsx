'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import {
  getAnnouncementById,
  saveAnnouncement,
  type SaveAnnouncementInput,
} from '@/lib/announcements-api';
import { processAnnouncementImage, uploadAnnouncementImages, type ProcessedImages } from '@/lib/image-processor';
import { ANNOUNCEMENT_CATEGORIES } from '@kstu-src/shared';
import {
  ArrowLeft,
  Upload,
  Plus,
  Trash2,
  AlertCircle,
  Loader2,
  BellRing,
  Image as ImageIcon,
} from 'lucide-react';

function AnnouncementEditor() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editIdStr = searchParams.get('id');
  const editId = editIdStr ? Number(editIdStr) : undefined;

  const [loading, setLoading] = useState(!!editId);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState<number>(1);
  const [targetAudience, setTargetAudience] = useState<'all' | 'faculty' | 'department' | 'level'>('all');
  const [targetFilter, setTargetFilter] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [pinned, setPinned] = useState(false);
  const [sendPush, setSendPush] = useState(true);

  // Image Upload State
  const [processedImages, setProcessedImages] = useState<ProcessedImages | null>(null);
  const [existingFeaturedImage, setExistingFeaturedImage] = useState<string | null>(null);
  const [existingFeaturedImageMin, setExistingFeaturedImageMin] = useState<string | null>(null);
  const [imageProcessing, setImageProcessing] = useState(false);

  // Key Moments Sections
  const [moments, setMoments] = useState<
    Array<{ image_sub_title: string; image_description: string; image?: string | null }>
  >([
    {
      image_sub_title: 'Overview',
      image_description: '',
    },
  ]);

  // Load existing announcement if editing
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
        setSendPush(!item.push_sent_at); // Default uncheck if already pushed
        if (item.get_announcement_key_moments && item.get_announcement_key_moments.length > 0) {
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

    loadData();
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
    setMoments((prev) => [...prev, { image_sub_title: '', image_description: '' }]);
  };

  const handleRemoveMoment = (index: number) => {
    if (moments.length === 1) {
      alert('An announcement must have at least one key section or overview.');
      return;
    }
    setMoments((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleMomentChange = (index: number, field: 'image_sub_title' | 'image_description', val: string) => {
    setMoments((prev) =>
      prev.map((m, idx) => (idx === index ? { ...m, [field]: val } : m)),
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

      // Upload newly processed image if selected
      if (processedImages) {
        const uploadRes = await uploadAnnouncementImages(processedImages);
        finalFeaturedImage = uploadRes.featured_image;
        finalFeaturedImageMin = uploadRes.featured_image_min;
      }

      const input: SaveAnnouncementInput = {
        title: trimmedTitle,
        category_id: categoryId,
        featured_image: finalFeaturedImage,
        featured_image_min: finalFeaturedImageMin,
        status: isPublished ? 1 : 0,
        pinned,
        target_audience: targetAudience,
        target_filter: targetFilter.trim() || null,
        send_push: sendPush && isPublished,
        moments,
      };

      const result = await saveAnnouncement(input, editId);

      if (!result.success) {
        setErrorMessage(result.error || 'Failed to save announcement.');
        setSubmitting(false);
        return;
      }

      router.push('/announcements');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected error saving announcement.';
      setErrorMessage(msg);
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-stone-400">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500 mb-2" />
        <p className="text-xs">Loading announcement data...</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/announcements"
            className="p-2 rounded-xl bg-stone-900 border border-stone-800 text-stone-400 hover:text-stone-100 hover:bg-stone-800 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-100">
              {editId ? 'Edit Announcement' : 'Publish New Announcement'}
            </h1>
            <p className="text-xs text-stone-400 mt-0.5">
              KsTU SRC Executive Notice Studio
            </p>
          </div>
        </div>
      </div>

      {/* Error alert */}
      {errorMessage && (
        <div
          role="alert"
          aria-live="polite"
          className="p-4 rounded-xl bg-red-950/60 border border-red-800/60 flex items-start gap-3 text-red-200 text-sm"
        >
          <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div className="flex-1 text-xs sm:text-sm">{errorMessage}</div>
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSubmit} className="space-y-6" noValidate>
        {/* Core Metadata Card */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-5">
          <h2 className="text-sm font-bold text-stone-100 uppercase tracking-wider border-b border-stone-800 pb-3">
            Announcement Details
          </h2>

          {/* Title */}
          <div className="space-y-1.5">
            <label htmlFor="title-input" className="block text-xs font-semibold uppercase tracking-wider text-stone-300">
              Announcement Title <span className="text-red-400">*</span>
            </label>
            <input
              id="title-input"
              name="title"
              type="text"
              required
              placeholder="e.g. Schedule for 2026/2027 SRC General Elections & Nomination Vetting"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-stone-950/60 border border-stone-800 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 text-stone-100 placeholder-stone-600 text-sm outline-none transition-colors"
            />
          </div>

          {/* Category & Audience Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="category-select" className="block text-xs font-semibold uppercase tracking-wider text-stone-300">
                Category
              </label>
              <select
                id="category-select"
                value={categoryId}
                onChange={(e) => setCategoryId(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-950/60 border border-stone-800 text-stone-100 text-sm focus:border-amber-500 outline-none cursor-pointer"
              >
                {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="audience-select" className="block text-xs font-semibold uppercase tracking-wider text-stone-300">
                Target Audience
              </label>
              <select
                id="audience-select"
                value={targetAudience}
                onChange={(e) => setTargetAudience(e.target.value as 'all' | 'faculty' | 'department' | 'level')}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-950/60 border border-stone-800 text-stone-100 text-sm focus:border-amber-500 outline-none cursor-pointer"
              >
                <option value="all">Entire Student Body (All KsTU)</option>
                <option value="faculty">Specific Faculty</option>
                <option value="department">Specific Department</option>
                <option value="level">Specific Academic Level</option>
              </select>
            </div>
          </div>

          {/* Conditional Target Filter */}
          {targetAudience !== 'all' && (
            <div className="space-y-1.5 pt-1">
              <label htmlFor="target-filter" className="block text-xs font-semibold uppercase tracking-wider text-amber-400">
                Target Specific Filter ({targetAudience.toUpperCase()})
              </label>
              <input
                id="target-filter"
                type="text"
                placeholder={
                  targetAudience === 'faculty'
                    ? 'e.g. Faculty of Applied Sciences and Technology (FAST)'
                    : targetAudience === 'department'
                    ? 'e.g. Computer Science'
                    : 'e.g. Level 100 & Level 200'
                }
                value={targetFilter}
                onChange={(e) => setTargetFilter(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-stone-950/60 border border-stone-800 focus:border-amber-500 text-stone-100 placeholder-stone-600 text-sm outline-none"
              />
            </div>
          )}
        </div>

        {/* Poster Image Upload & Client Thumbnail Generator */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-stone-100 uppercase tracking-wider">
                Official Poster / Featured Image
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                Automatically converted to WebP with dual resolutions (&lt;300 KB for fast WhatsApp and mobile card previews).
              </p>
            </div>
            {processedImages && (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-800/60 text-emerald-300 text-[11px] font-mono">
                {processedImages.thumbnailSizeKb} KB WebP
              </span>
            )}
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            {/* Preview Box */}
            <div className="w-full sm:w-48 h-40 rounded-xl border border-stone-700 bg-stone-950 overflow-hidden flex items-center justify-center shrink-0 relative">
              {imageProcessing ? (
                <Loader2 className="w-6 h-6 animate-spin text-amber-500" />
              ) : processedImages ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={processedImages.previewUrl}
                  alt="Poster preview"
                  className="w-full h-full object-cover"
                />
              ) : existingFeaturedImageMin ? (
                <div className="p-3 text-center">
                  <span className="text-[10px] text-emerald-400 font-mono block truncate">
                    {existingFeaturedImageMin}
                  </span>
                  <span className="text-[10px] text-stone-500 mt-1 block">Active Poster</span>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1.5 text-stone-500">
                  <ImageIcon className="w-6 h-6" />
                  <span className="text-[11px]">No image selected</span>
                </div>
              )}
            </div>

            {/* Upload Controls */}
            <div className="flex-1 w-full space-y-3">
              <label
                htmlFor="image-file"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4 text-amber-400" />
                <span>{processedImages || existingFeaturedImageMin ? 'Replace Poster Image' : 'Select Poster Image'}</span>
              </label>
              <input
                id="image-file"
                type="file"
                accept="image/*"
                onChange={handleImageSelect}
                className="hidden"
              />

              <p className="text-xs text-stone-400 leading-relaxed">
                Accepted formats: PNG, JPG, WEBP. The browser automatically compresses and resizes the image before upload to maintain zero server load.
              </p>
            </div>
          </div>
        </div>

        {/* Key Moments & Structured Notice Content */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-stone-800 pb-3">
            <div>
              <h2 className="text-sm font-bold text-stone-100 uppercase tracking-wider">
                Key Moments & Sections
              </h2>
              <p className="text-xs text-stone-400 mt-0.5">
                Break lengthy executive communiqués into clean, readable sections for student phones.
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddMoment}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200 border border-stone-700 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-amber-400" />
              <span>Add Section</span>
            </button>
          </div>

          <div className="space-y-4">
            {moments.map((moment, idx) => (
              <div key={idx} className="p-4 rounded-xl bg-stone-950/70 border border-stone-800 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-400 uppercase tracking-wider">
                    Section {idx + 1}
                  </span>
                  {moments.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMoment(idx)}
                      aria-label="Remove this section"
                      className="text-stone-500 hover:text-red-400 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="space-y-1">
                  <label htmlFor={`section-sub-${idx}`} className="block text-[11px] font-medium text-stone-400">
                    Section Subtitle
                  </label>
                  <input
                    id={`section-sub-${idx}`}
                    type="text"
                    required
                    placeholder="e.g. Schedule of Activities / Important Instructions"
                    value={moment.image_sub_title}
                    onChange={(e) => handleMomentChange(idx, 'image_sub_title', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-800 focus:border-amber-500 text-stone-100 text-xs outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor={`section-desc-${idx}`} className="block text-[11px] font-medium text-stone-400">
                    Section Content / Communiqué Body
                  </label>
                  <textarea
                    id={`section-desc-${idx}`}
                    required
                    rows={4}
                    placeholder="Write the full paragraph content for this section..."
                    value={moment.image_description}
                    onChange={(e) => handleMomentChange(idx, 'image_description', e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-800 focus:border-amber-500 text-stone-100 text-xs outline-none leading-relaxed"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Publishing & Push Controls */}
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-6 space-y-4">
          <h2 className="text-sm font-bold text-stone-100 uppercase tracking-wider border-b border-stone-800 pb-3">
            Publishing & Notification Controls
          </h2>

          <div className="space-y-4">
            {/* Published vs Draft */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isPublished}
                onChange={(e) => setIsPublished(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-amber-500 focus:ring-amber-500 accent-amber-500"
              />
              <div>
                <span className="text-xs font-semibold text-stone-200 block">
                  Publish Immediately (Visible to Students)
                </span>
                <span className="text-[11px] text-stone-400 block mt-0.5">
                  If unchecked, this announcement will be saved as an internal executive draft.
                </span>
              </div>
            </label>

            {/* Pinned */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={pinned}
                onChange={(e) => setPinned(e.target.checked)}
                className="mt-1 w-4 h-4 rounded text-amber-500 focus:ring-amber-500 accent-amber-500"
              />
              <div>
                <span className="text-xs font-semibold text-stone-200 block">
                  Pin to Top of Notice Board
                </span>
                <span className="text-[11px] text-stone-400 block mt-0.5">
                  Featured prominently at the top of the mobile home screen.
                </span>
              </div>
            </label>

            {/* Push Notification */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={sendPush}
                onChange={(e) => setSendPush(e.target.checked)}
                disabled={!isPublished}
                className="mt-1 w-4 h-4 rounded text-amber-500 focus:ring-amber-500 accent-amber-500 disabled:opacity-50"
              />
              <div>
                <span className="text-xs font-semibold text-amber-400 flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5" />
                  Dispatch Instant Push Notification via OneSignal
                </span>
                <span className="text-[11px] text-stone-400 block mt-0.5">
                  Sends an immediate high-priority banner to all iOS and Android devices in the target audience.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Submit Bar */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            href="/announcements"
            className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-stone-900 hover:bg-stone-800 text-stone-300 border border-stone-800 transition-colors"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-stone-950 shadow-md shadow-amber-500/10 cursor-pointer disabled:opacity-50"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving Communiqué...</span>
              </>
            ) : (
              <span>{editId ? 'Save Changes' : isPublished ? 'Publish Announcement' : 'Save as Draft'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}

export default function AnnouncementEditorPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[50vh] flex items-center justify-center text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
        </div>
      }
    >
      <AnnouncementEditor />
    </Suspense>
  );
}
