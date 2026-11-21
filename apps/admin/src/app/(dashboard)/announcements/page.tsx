'use client';

import { FormSelect, PillButton, StatusBadge } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { TopHeader } from '@/components/ui/TopHeader';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  deleteAnnouncement,
  getAnnouncements,
  toggleAnnouncementPublish,
} from '@/lib/announcements-api';
import { resolveAdminMediaUrl } from '@/lib/image-processor';
import { dispatchAnnouncementPush } from '@/lib/push-service';
import type { Announcement } from '@kstu-src/shared';
import { ANNOUNCEMENT_CATEGORIES, MEDIA_FOLDERS } from '@kstu-src/shared';
import {
  BellRing,
  CheckCircle,
  Edit,
  Eye,
  Loader2,
  Megaphone,
  Pin,
  Plus,
  Search,
  Smartphone,
  Trash2,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<number | undefined>(undefined);
  const [viewMode, setViewMode] = useViewMode('announcements', 'table');

  const [previewItem, setPreviewItem] = useState<Announcement | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function fetchData() {
      setLoading(true);
      const data = await getAnnouncements({
        query: searchQuery || undefined,
        categoryId: selectedCategory,
        status: selectedStatus,
      });
      if (active) {
        setAnnouncements(data);
        setLoading(false);
      }
    }

    void fetchData();

    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, selectedStatus]);

  const openPreviewModal = (item: Announcement) => {
    setPreviewItem(item);
    setTimeout(() => {
      dialogRef.current?.showModal();
    }, 0);
  };

  const closePreviewModal = () => {
    dialogRef.current?.close();
    setPreviewItem(null);
  };

  const handleTogglePublish = async (item: Announcement) => {
    if (item.status !== 1) {
      if (!item.featured_image) {
        alert('Add a poster image in the editor before publishing this announcement.');
        return;
      }
      if (!window.confirm(`Publish "${item.title}" to the student feed now?`)) {
        return;
      }
    }
    setActionLoadingId(item.id);
    const newStatus = await toggleAnnouncementPublish(item.id, item.status);
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === item.id ? { ...a, status: newStatus } : a)),
    );
    setActionLoadingId(null);
    setFeedbackMessage({
      type: 'success',
      text:
        newStatus === 1
          ? 'Announcement published successfully.'
          : 'Announcement reverted to draft.',
    });
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  const handleDelete = async (id: number) => {
    if (
      !window.confirm(
        'Are you sure you want to delete this announcement? This action will remove it from student feeds.',
      )
    ) {
      return;
    }
    setActionLoadingId(id);
    await deleteAnnouncement(id);
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    setActionLoadingId(null);
    setFeedbackMessage({ type: 'success', text: 'Announcement deleted.' });
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  const handleDispatchPush = async (item: Announcement) => {
    if (item.status !== 1) {
      alert('Only published announcements can be dispatched as push alerts to student devices.');
      return;
    }
    if (
      !window.confirm(
        `Dispatch instant push notification for "${item.title}" to student devices?`,
      )
    ) {
      return;
    }

    setActionLoadingId(item.id);
    const res = await dispatchAnnouncementPush({
      announcement_id: item.id,
      title: item.title,
      body:
        item.get_announcement_key_moments?.[0]?.image_description ||
        'New official notice from KsTU SRC.',
      category_id: item.category_id,
      image_url: item.featured_image_min,
      target_audience: item.target_audience,
      target_filter: item.target_filter,
    });
    setActionLoadingId(null);

    if (res.success) {
      setAnnouncements((prev) =>
        prev.map((a) =>
          a.id === item.id ? { ...a, push_sent_at: new Date().toISOString() } : a,
        ),
      );
      setFeedbackMessage({ type: 'success', text: res.message });
    } else {
      setFeedbackMessage({ type: 'error', text: res.message });
    }
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  return (
    <div className="space-y-6">
      <TopHeader
        title="Announcements & Notices"
        badge={`${announcements.length} Total`}
        subtitle="Publish official council memos, manage breaking news, and dispatch OneSignal push notifications to student phones."
        rightSlot={
          <Link
            href="/announcements/new"
            className="px-3.5 py-2 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-xs shadow-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Announcement</span>
          </Link>
        }
      />

      {feedbackMessage ? (
        <div
          role="alert"
          aria-live="polite"
          className={`p-3 rounded-xl border text-xs flex items-center justify-between shadow-xs ${feedbackMessage.type === 'success'
            ? 'bg-[#EEF2FF] dark:bg-blue-950/40 border-[#1E45FB]/30 text-[#1E45FB] dark:text-blue-300'
            : 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
            }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle className="h-4 w-4 shrink-0 text-[#00E96E]" />
            <span className="font-medium">{feedbackMessage.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-xs font-semibold hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {/* Conceptzilla Data Table Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        {/* Toolbar: Search & Filter Controls */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search announcements by title"
              placeholder="Search announcements by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <FormSelect
              id="cat-filter"
              aria-label="Filter by Category"
              value={selectedCategory ?? ''}
              onChange={(e) =>
                setSelectedCategory(e.target.value ? Number(e.target.value) : undefined)
              }
            >
              <option value="">All Categories</option>
              {ANNOUNCEMENT_CATEGORIES.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </FormSelect>

            <FormSelect
              id="status-filter"
              aria-label="Filter by Publication Status"
              value={selectedStatus !== undefined ? String(selectedStatus) : ''}
              onChange={(e) =>
                setSelectedStatus(e.target.value !== '' ? Number(e.target.value) : undefined)
              }
            >
              <option value="">All Status</option>
              <option value="1">Published Only</option>
              <option value="0">Drafts Only</option>
            </FormSelect>

            <ViewModeToggle value={viewMode} onChange={setViewMode} />
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-400">Loading KsTU SRC announcements...</p>
          </div>
        ) : announcements.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <Megaphone className="h-7 w-7 text-slate-400 mx-auto" />
            <h3 className="text-base font-display text-slate-900 dark:text-white">
              No Announcements Found
            </h3>
            <p className="text-xs text-slate-500">
              No announcements match your search or filter criteria.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {announcements.map((item) => {
              const isPublished = item.status === 1;
              const hasPushSent = !!item.push_sent_at;
              const isLoading = actionLoadingId === item.id;

              return (
                <article
                  key={item.id}
                  className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3 hover:border-[#1E45FB]/40 dark:hover:border-blue-500/40 transition-colors"
                >
                  <header className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                        {item.category_name}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleTogglePublish(item)}
                        disabled={isLoading}
                        className="cursor-pointer"
                      >
                        <StatusBadge status={isPublished ? 'Published' : 'Pending Draft'} />
                      </button>
                    </div>
                    <h3 className="text-sm font-display text-slate-900 dark:text-white leading-snug line-clamp-2 flex items-start gap-1.5">
                      {item.pinned ? (
                        <Pin className="h-3.5 w-3.5 text-amber-500 shrink-0 mt-0.5" aria-hidden="true" />
                      ) : null}
                      <span>{item.title}</span>
                    </h3>
                  </header>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    <span>#{item.id}</span>
                    <span>•</span>
                    <span>{item.created_at.slice(0, 10)}</span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="h-3 w-3" aria-hidden="true" />
                      {item.views}
                    </span>
                    <span>•</span>
                    <span className="text-[#1E45FB] dark:text-blue-400 font-sans font-semibold">
                      {item.target_audience === 'all' || !item.target_audience
                        ? 'All KsTU'
                        : item.target_filter || item.target_audience}
                    </span>
                  </div>

                  <footer className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                    {hasPushSent ? (
                      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                        <CheckCircle className="h-3.5 w-3.5 text-[#00E96E]" aria-hidden="true" />
                        Dispatched
                      </span>
                    ) : (
                      <PillButton
                        type="button"
                        variant={isPublished ? 'gold' : 'subtle'}
                        onClick={() => void handleDispatchPush(item)}
                        disabled={isLoading || !isPublished}
                        className="py-1 px-2.5 text-[11px]"
                      >
                        <BellRing className="h-3 w-3" aria-hidden="true" />
                        <span>Send Push</span>
                      </PillButton>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openPreviewModal(item)}
                        aria-label="Preview Mobile & WhatsApp Card"
                        className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                      >
                        <Smartphone className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <Link
                        href={`/announcements/editor?id=${item.id}`}
                        aria-label="Edit announcement"
                        className="p-1.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 hover:bg-blue-100"
                      >
                        <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        disabled={isLoading}
                        aria-label="Delete announcement"
                        className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </footer>
                </article>
              );
            })}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="announcements-table-caption"
            className="overflow-x-auto max-w-full"
          >
            <table className="w-full text-left text-xs min-w-[760px]">
              <caption id="announcements-table-caption" className="sr-only">
                KsTU SRC Announcements and Push Broadcast Status
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 z-10">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Announcement
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Category
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Audience
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Status
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Push Alert
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {announcements.map((item) => {
                  const isPublished = item.status === 1;
                  const hasPushSent = !!item.push_sent_at;
                  const isLoading = actionLoadingId === item.id;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <th scope="row" className="py-3.5 px-4 min-w-[280px] font-normal">
                        <div className="flex items-start gap-2.5">
                          {item.pinned ? (
                            <span
                              title="Pinned to top of mobile feed"
                              className="p-1.5 rounded-lg bg-[#FFE600] text-slate-900 shrink-0 mt-0.5"
                            >
                              <Pin className="h-3 w-3" />
                            </span>
                          ) : null}
                          <div>
                            <p className="font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                              {item.title}
                            </p>
                            <div className="flex items-center gap-2.5 mt-1 text-[11px] font-mono text-slate-400">
                              <span>#{item.id}</span>
                              <span>•</span>
                              <span>{item.created_at.slice(0, 10)}</span>
                              <span>•</span>
                              <span className="inline-flex items-center gap-1">
                                <Eye className="h-3 w-3" />
                                {item.views}
                              </span>
                            </div>
                          </div>
                        </div>
                      </th>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-semibold text-[11px]">
                          {item.category_name}
                        </span>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {item.target_audience === 'all' || !item.target_audience ? (
                          <span className="text-[#1E45FB] dark:text-blue-400 font-semibold text-xs">
                            All KsTU
                          </span>
                        ) : (
                          <span className="text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                            {item.target_filter || item.target_audience}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => void handleTogglePublish(item)}
                          disabled={isLoading}
                          title={
                            isPublished ? 'Click to unpublish (draft)' : 'Click to publish live'
                          }
                          className="cursor-pointer"
                        >
                          <StatusBadge status={isPublished ? 'Published' : 'Pending Draft'} />
                        </button>
                      </td>

                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {hasPushSent ? (
                          <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold text-xs">
                            <CheckCircle className="h-3.5 w-3.5 text-[#00E96E]" />
                            Dispatched
                          </span>
                        ) : (
                          <PillButton
                            type="button"
                            variant={isPublished ? 'gold' : 'subtle'}
                            onClick={() => void handleDispatchPush(item)}
                            disabled={isLoading || !isPublished}
                            className="py-1 px-2.5 text-[11px]"
                          >
                            <BellRing className="h-3 w-3" />
                            <span>Send Push</span>
                          </PillButton>
                        )}
                      </td>

                      <td className="py-3.5 px-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPreviewModal(item)}
                            aria-label="Preview Mobile & WhatsApp Card"
                            title="Preview Mobile & WhatsApp Card"
                            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            <Smartphone className="h-3.5 w-3.5" />
                          </button>

                          <Link
                            href={`/announcements/editor?id=${item.id}`}
                            aria-label="Edit announcement"
                            title="Edit announcement"
                            className="p-1.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 hover:bg-blue-100 transition-colors"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </Link>

                          <button
                            type="button"
                            onClick={() => void handleDelete(item.id)}
                            disabled={isLoading}
                            aria-label="Delete announcement"
                            title="Delete announcement"
                            className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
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
        )}
      </div>

      {/* Native <dialog> Modal for Mobile & WhatsApp Card Preview */}
      <dialog
        ref={dialogRef}
        aria-labelledby="preview-dialog-title"
        onClose={() => setPreviewItem(null)}
        className="max-w-lg w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        {previewItem ? (
          <div>
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
              <div className="flex items-center gap-2">
                <Smartphone className="h-4.5 w-4.5 text-[#1E45FB]" />
                <h2
                  id="preview-dialog-title"
                  className="text-lg font-display text-slate-900 dark:text-white"
                >
                  Mobile &amp; WhatsApp OG Preview
                </h2>
              </div>
              <button
                type="button"
                onClick={closePreviewModal}
                aria-label="Close preview dialog"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-5 space-y-5 max-h-[75vh] overflow-y-auto">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  1. WhatsApp Link Card (src-kstu.com/a/{previewItem.id})
                </span>
                <SurfaceCard subtle className="space-y-2.5">
                  <div className="h-44 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 flex items-center justify-center text-xs">
                    {(() => {
                      const posterUrl = resolveAdminMediaUrl(
                        MEDIA_FOLDERS.announcements,
                        previewItem.featured_image_min || previewItem.featured_image,
                      );
                      return posterUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={posterUrl}
                          alt={previewItem.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-slate-400">Default KsTU SRC Crest Thumbnail</span>
                      );
                    })()}
                  </div>
                  <div>
                    <h4 className="text-sm font-display text-slate-900 dark:text-white">
                      {previewItem.title}
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {previewItem.get_announcement_key_moments?.[0]?.image_description ||
                        'Tap to read the full notice on the KsTU SRC Mobile App.'}
                    </p>
                    <span className="text-[11px] font-mono text-slate-400 block mt-1">
                      src-kstu.com
                    </span>
                  </div>
                </SurfaceCard>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                  2. Mobile App Notice Screen
                </span>
                <SurfaceCard subtle className="space-y-3">
                  <div className="flex items-center justify-between">
                    <StatusBadge status={previewItem.category_name || 'Notice'} />
                    <span className="text-[11px] font-mono text-slate-400">
                      {previewItem.created_at.slice(0, 10)}
                    </span>
                  </div>
                  <h3 className="text-base font-display text-slate-900 dark:text-white">
                    {previewItem.title}
                  </h3>

                  {previewItem.get_announcement_key_moments &&
                    previewItem.get_announcement_key_moments.length > 0 ? (
                    <div className="space-y-3 pt-3 border-t border-slate-200/70 dark:border-slate-700">
                      {previewItem.get_announcement_key_moments.map((m, idx) => {
                        const momentImgUrl = resolveAdminMediaUrl(
                          MEDIA_FOLDERS.moments,
                          m.image,
                        );
                        return (
                          <div key={idx} className="space-y-1.5">
                            {momentImgUrl ? (
                              <div className="rounded-xl overflow-hidden border border-slate-200/80 dark:border-slate-700 bg-slate-100 dark:bg-slate-900">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                  src={momentImgUrl}
                                  alt={m.image_sub_title || `Section ${idx + 1}`}
                                  className="w-full max-h-48 object-cover"
                                />
                              </div>
                            ) : null}
                            <h5 className="text-xs font-bold text-[#1E45FB] dark:text-blue-400">
                              {m.image_sub_title}
                            </h5>
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                              {m.image_description}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </SurfaceCard>
              </div>
            </div>

            <div className="px-5 py-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <PillButton type="button" variant="subtle" onClick={closePreviewModal} autoFocus>
                Close Preview
              </PillButton>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
