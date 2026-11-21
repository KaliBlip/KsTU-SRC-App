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
import { Eye, Loader2, Pencil, Pin, Plus, Search, Trash2, X } from 'lucide-react';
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

  const [copiedId, setCopiedId] = useState<number | null>(null);

  const shareUrl = (id: number) => `https://src-kstu.com/a/${id}`;

  const copyShareLink = async (id: number) => {
    await navigator.clipboard.writeText(shareUrl(id));
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  const audienceLabel = (item: Announcement) =>
    item.target_audience === 'all' || !item.target_audience
      ? null
      : item.target_filter || item.target_audience;

  const iconButton =
    'h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-white dark:hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-40';

  const renderPush = (item: Announcement, isLoading: boolean) => {
    if (item.push_sent_at) {
      return <span className="text-sm text-slate-500 dark:text-slate-400">Sent</span>;
    }
    if (item.status !== 1) {
      return <span className="text-sm text-slate-400 dark:text-slate-500">—</span>;
    }
    return (
      <button
        type="button"
        onClick={() => void handleDispatchPush(item)}
        disabled={isLoading}
        className="text-sm font-semibold text-[#1E45FB] dark:text-blue-400 hover:underline cursor-pointer disabled:opacity-50"
      >
        Send push
      </button>
    );
  };

  const renderActions = (item: Announcement, isLoading: boolean) => (
    <div className="flex items-center justify-end gap-0.5">
      <button
        type="button"
        onClick={() => openPreviewModal(item)}
        aria-label="Preview"
        title="Preview"
        className={iconButton}
      >
        <Eye className="h-4 w-4" />
      </button>
      <Link
        href={`/announcements/editor?id=${item.id}`}
        aria-label="Edit"
        title="Edit"
        className={iconButton}
      >
        <Pencil className="h-4 w-4" />
      </Link>
      <button
        type="button"
        onClick={() => void handleDelete(item.id)}
        disabled={isLoading}
        aria-label="Delete announcement"
        title="Delete"
        className={`${iconButton} hover:text-rose-600 dark:hover:text-rose-400`}
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );

  const renderStatus = (item: Announcement, isLoading: boolean) => (
    <button
      type="button"
      onClick={() => void handleTogglePublish(item)}
      disabled={isLoading}
      title={item.status === 1 ? 'Unpublish' : 'Publish'}
      className="cursor-pointer disabled:opacity-50"
    >
      <StatusBadge status={item.status === 1 ? 'Published' : 'Draft'} />
    </button>
  );

  return (
    <div className="space-y-6">
      <TopHeader
        title="Announcements"
        badge={loading ? undefined : String(announcements.length)}
        rightSlot={
          <Link
            href="/announcements/new"
            className="h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-sm flex items-center gap-2 transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>New announcement</span>
          </Link>
        }
      />

      {feedbackMessage ? (
        <div
          role="alert"
          aria-live="polite"
          className={`px-4 py-3 rounded-xl text-sm flex items-center justify-between gap-4 ${
            feedbackMessage.type === 'success'
              ? 'bg-[#EEF2FF] dark:bg-blue-950/40 text-[#1E45FB] dark:text-blue-300'
              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
          }`}
        >
          <span className="font-medium">{feedbackMessage.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            aria-label="Dismiss"
            className="p-1 rounded-md hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      ) : null}

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            aria-label="Search announcements"
            placeholder="Search by title"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-sm bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-800 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-all"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
          <FormSelect
            id="cat-filter"
            aria-label="Filter by category"
            value={selectedCategory ?? ''}
            onChange={(e) =>
              setSelectedCategory(e.target.value ? Number(e.target.value) : undefined)
            }
          >
            <option value="">All categories</option>
            {ANNOUNCEMENT_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </FormSelect>

          <FormSelect
            id="status-filter"
            aria-label="Filter by status"
            value={selectedStatus !== undefined ? String(selectedStatus) : ''}
            onChange={(e) =>
              setSelectedStatus(e.target.value !== '' ? Number(e.target.value) : undefined)
            }
          >
            <option value="">Any status</option>
            <option value="1">Published</option>
            <option value="0">Drafts</option>
          </FormSelect>

          <ViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>
      </div>

      {loading ? (
        <SurfaceCard className="py-16 flex justify-center">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
        </SurfaceCard>
      ) : announcements.length === 0 ? (
        <SurfaceCard className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No announcements found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Try a different search or filter.
          </p>
        </SurfaceCard>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {announcements.map((item) => {
            const isLoading = actionLoadingId === item.id;
            const audience = audienceLabel(item);
            return (
              <SurfaceCard key={item.id} className="data-card flex flex-col gap-4 !p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm text-slate-500 dark:text-slate-400">
                    {item.category_name}
                  </span>
                  {renderStatus(item, isLoading)}
                </div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-white leading-snug line-clamp-3">
                  {item.pinned ? (
                    <Pin className="inline h-4 w-4 text-amber-500 mr-1.5 -mt-0.5" aria-label="Pinned" />
                  ) : null}
                  {item.title}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  {formatDate(item.created_at)} · {item.views} views
                  {audience ? ` · ${audience}` : ''}
                </p>
                <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  {renderPush(item, isLoading)}
                  {renderActions(item, isLoading)}
                </div>
              </SurfaceCard>
            );
          })}
        </div>
      ) : (
        <SurfaceCard className="!p-0 overflow-hidden">
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="announcements-table-caption"
            className="overflow-x-auto max-w-full"
          >
            <table className="w-full text-left text-sm min-w-[720px]">
              <caption id="announcements-table-caption" className="sr-only">
                Announcements
              </caption>
              <thead className="text-sm text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th scope="col" className="py-3.5 px-6 font-medium">
                    Title
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-medium">
                    Category
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-medium">
                    Status
                  </th>
                  <th scope="col" className="py-3.5 px-4 font-medium">
                    Push
                  </th>
                  <th scope="col" className="py-3.5 px-6">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {announcements.map((item) => {
                  const isLoading = actionLoadingId === item.id;
                  const audience = audienceLabel(item);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <th scope="row" className="py-4 px-6 font-normal max-w-[460px]">
                        <p className="font-semibold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                          {item.pinned ? (
                            <Pin
                              className="inline h-4 w-4 text-amber-500 mr-1.5 -mt-0.5"
                              aria-label="Pinned"
                            />
                          ) : null}
                          {item.title}
                        </p>
                        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                          {formatDate(item.created_at)} · {item.views} views
                          {audience ? ` · ${audience}` : ''}
                        </p>
                      </th>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {item.category_name}
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap">{renderStatus(item, isLoading)}</td>
                      <td className="py-4 px-4 whitespace-nowrap">{renderPush(item, isLoading)}</td>
                      <td className="py-4 px-6 whitespace-nowrap">{renderActions(item, isLoading)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="preview-dialog-title"
        onClose={() => setPreviewItem(null)}
        className="max-w-4xl w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        {previewItem ? (
          <div className="flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-100">
              <h2 id="preview-dialog-title" className="text-lg font-display truncate">
                Preview
              </h2>
              <button
                type="button"
                onClick={closePreviewModal}
                aria-label="Close preview"
                className={iconButton}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-50 p-6 grid gap-8 md:grid-cols-[minmax(0,360px)_minmax(0,1fr)] justify-center">
              <section className="space-y-3">
                <h3 className="text-sm font-semibold text-slate-500">In the app</h3>
                <div className="mx-auto w-full max-w-[360px] rounded-[2.25rem] bg-slate-900 p-2.5 shadow-lg">
                  <div className="rounded-[1.75rem] bg-white overflow-hidden h-[600px] overflow-y-auto">
                    {(() => {
                      const posterUrl = resolveAdminMediaUrl(
                        MEDIA_FOLDERS.announcements,
                        previewItem.featured_image,
                      );
                      return posterUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img src={posterUrl} alt="" className="w-full h-auto block" />
                      ) : (
                        <div className="h-48 bg-slate-100 flex items-center justify-center text-sm text-slate-400">
                          No poster image
                        </div>
                      );
                    })()}

                    <div className="px-5 py-4 space-y-3">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100 text-[13px] text-slate-500">
                        <span className="inline-flex items-center gap-1.5">
                          <Eye className="h-4 w-4" /> {previewItem.views} views
                        </span>
                        <span>{formatDate(previewItem.created_at)}</span>
                      </div>
                      <p className="font-display-medium text-[22px] leading-7 text-slate-900">
                        {previewItem.title}
                      </p>
                    </div>

                    {previewItem.get_announcement_key_moments?.length ? (
                      <div className="px-5 pb-6 space-y-3">
                        <p className="text-xs font-medium text-slate-400">Key details</p>
                        {previewItem.get_announcement_key_moments.map((m, idx) => {
                          const momentImgUrl = resolveAdminMediaUrl(MEDIA_FOLDERS.moments, m.image);
                          return (
                            <div key={idx} className="rounded-2xl bg-slate-50 overflow-hidden">
                              {momentImgUrl ? (
                                /* eslint-disable-next-line @next/next/no-img-element */
                                <img src={momentImgUrl} alt="" className="w-full h-auto block" />
                              ) : null}
                              <div className="p-4 space-y-2">
                                {m.image_sub_title ? (
                                  <div className="flex items-center gap-2.5">
                                    <span className="h-6 w-6 shrink-0 rounded-full bg-[#EEF2FF] text-[#1E45FB] text-xs font-bold flex items-center justify-center">
                                      {idx + 1}
                                    </span>
                                    <p className="font-display-medium text-base text-slate-900">
                                      {m.image_sub_title}
                                    </p>
                                  </div>
                                ) : null}
                                {m.image_description ? (
                                  <p className="text-sm leading-[22px] text-slate-600 whitespace-pre-line">
                                    {m.image_description}
                                  </p>
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                </div>
              </section>

              <section className="space-y-3 min-w-0">
                <h3 className="text-sm font-semibold text-slate-500">Shared on WhatsApp</h3>
                <div className="rounded-2xl bg-[#EFEAE2] p-5">
                  <div className="ml-auto max-w-[340px] rounded-xl rounded-tr-sm bg-[#D9FDD3] p-1.5 shadow-sm">
                    <div className="rounded-lg bg-white/70 overflow-hidden">
                      {(() => {
                        const thumbUrl = resolveAdminMediaUrl(
                          MEDIA_FOLDERS.announcements,
                          previewItem.featured_image_min || previewItem.featured_image,
                        );
                        return thumbUrl ? (
                          /* eslint-disable-next-line @next/next/no-img-element */
                          <img src={thumbUrl} alt="" className="w-full aspect-[1.91/1] object-cover block" />
                        ) : null;
                      })()}
                      <div className="px-3 py-2">
                        <p className="text-sm font-semibold text-slate-900 line-clamp-2">
                          {previewItem.title}
                        </p>
                        <p className="text-[13px] text-slate-600 line-clamp-2 mt-0.5">
                          Tap to read the full verified notice on the KsTU SRC Mobile App.
                        </p>
                        <p className="text-xs text-slate-500 mt-1">src-kstu.com</p>
                      </div>
                    </div>
                    <p className="px-1.5 pt-1.5 pb-0.5 text-sm text-[#027EB5] break-all">
                      {shareUrl(previewItem.id)}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-slate-500">
                  {previewItem.status === 1
                    ? 'This is what people see when the link is shared.'
                    : 'Drafts can’t be opened from a shared link until they’re published.'}
                </p>
              </section>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-100">
              <PillButton type="button" variant="subtle" onClick={() => void copyShareLink(previewItem.id)}>
                {copiedId === previewItem.id ? 'Link copied' : 'Copy link'}
              </PillButton>
              <Link
                href={`/announcements/editor?id=${previewItem.id}`}
                className="h-10 px-4 rounded-lg bg-[#1E45FB] hover:bg-[#1538D4] text-white font-semibold text-sm inline-flex items-center transition-colors"
              >
                Edit
              </Link>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
