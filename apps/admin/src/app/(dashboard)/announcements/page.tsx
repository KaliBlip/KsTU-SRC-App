'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  getAnnouncements,
  toggleAnnouncementPublish,
  deleteAnnouncement,
} from '@/lib/announcements-api';
import { dispatchAnnouncementPush } from '@/lib/push-service';
import type { Announcement } from '@kstu-src/shared';
import { ANNOUNCEMENT_CATEGORIES } from '@kstu-src/shared';
import {
  Megaphone,
  Plus,
  Search,
  Pin,
  Eye,
  Edit,
  Trash2,
  BellRing,
  CheckCircle,
  Loader2,
  Smartphone,
  X,
} from 'lucide-react';

export default function AnnouncementsPage() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<number | undefined>(undefined);
  const [selectedStatus, setSelectedStatus] = useState<number | undefined>(undefined);

  // Modal Preview State
  const [previewItem, setPreviewItem] = useState<Announcement | null>(null);

  // Action loading states
  const [actionLoadingId, setActionLoadingId] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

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

    fetchData();

    return () => {
      active = false;
    };
  }, [searchQuery, selectedCategory, selectedStatus]);

  const handleTogglePublish = async (item: Announcement) => {
    setActionLoadingId(item.id);
    const newStatus = await toggleAnnouncementPublish(item.id, item.status);
    setAnnouncements((prev) =>
      prev.map((a) => (a.id === item.id ? { ...a, status: newStatus } : a)),
    );
    setActionLoadingId(null);
    setFeedbackMessage({
      type: 'success',
      text: newStatus === 1 ? 'Announcement published successfully.' : 'Announcement reverted to draft.',
    });
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this announcement? This action will remove it from student feeds.')) {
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
    if (!window.confirm(`Dispatch instant push notification for "${item.title}" to student devices?`)) {
      return;
    }

    setActionLoadingId(item.id);
    const res = await dispatchAnnouncementPush({
      announcement_id: item.id,
      title: item.title,
      body: item.get_announcement_key_moments?.[0]?.image_description || 'New official notice from KsTU SRC.',
      category_id: item.category_id,
      image_url: item.featured_image_min,
      target_audience: item.target_audience,
      target_filter: item.target_filter,
    });
    setActionLoadingId(null);

    if (res.success) {
      setAnnouncements((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, push_sent_at: new Date().toISOString() } : a)),
      );
      setFeedbackMessage({ type: 'success', text: res.message });
    } else {
      setFeedbackMessage({ type: 'error', text: res.message });
    }
    setTimeout(() => setFeedbackMessage(null), 4000);
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-stone-100">
              Announcements & Notices
            </h1>
            <span className="px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-semibold">
              {announcements.length} Total
            </span>
          </div>
          <p className="text-xs sm:text-sm text-stone-400 mt-1">
            Publish council memos, manage breaking news, and dispatch OneSignal push notifications to student phones.
          </p>
        </div>

        <Link
          href="/announcements/editor"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl font-semibold text-xs bg-amber-500 hover:bg-amber-400 text-stone-950 transition-colors shadow-sm self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>New Announcement</span>
        </Link>
      </div>

      {/* Feedback Banner */}
      {feedbackMessage && (
        <div
          role="alert"
          aria-live="polite"
          className={`p-3.5 rounded-xl border text-xs sm:text-sm flex items-center gap-2.5 ${
            feedbackMessage.type === 'success'
              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200'
              : 'bg-red-950/60 border-red-700/60 text-red-200'
          }`}
        >
          <CheckCircle className="w-4 h-4 shrink-0" />
          <span>{feedbackMessage.text}</span>
        </div>
      )}

      {/* Search & Filters */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 shadow-xs">
        {/* Search */}
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-stone-500">
            <Search className="w-4 h-4" />
          </div>
          <input
            type="search"
            placeholder="Search announcements by title..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2 rounded-xl bg-stone-950/80 border border-stone-800 text-xs text-stone-100 placeholder-stone-500 focus:border-amber-500 focus:ring-1 focus:ring-amber-500 outline-none transition-colors"
          />
        </div>

        {/* Filter Controls */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Category Dropdown */}
          <select
            value={selectedCategory ?? ''}
            onChange={(e) => setSelectedCategory(e.target.value ? Number(e.target.value) : undefined)}
            aria-label="Filter by Category"
            className="px-3 py-2 rounded-xl bg-stone-950/80 border border-stone-800 text-xs text-stone-300 focus:border-amber-500 outline-none cursor-pointer"
          >
            <option value="">All Categories</option>
            {ANNOUNCEMENT_CATEGORIES.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          {/* Status Filter */}
          <select
            value={selectedStatus !== undefined ? String(selectedStatus) : ''}
            onChange={(e) => setSelectedStatus(e.target.value !== '' ? Number(e.target.value) : undefined)}
            aria-label="Filter by Publication Status"
            className="px-3 py-2 rounded-xl bg-stone-950/80 border border-stone-800 text-xs text-stone-300 focus:border-amber-500 outline-none cursor-pointer"
          >
            <option value="">All Status</option>
            <option value="1">Published Only</option>
            <option value="0">Drafts Only</option>
          </select>
        </div>
      </div>

      {/* Announcements List */}
      {loading ? (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-12 text-center text-stone-400">
          <Loader2 className="w-8 h-8 animate-spin mx-auto text-amber-500 mb-2" />
          <p className="text-xs">Loading KsTU SRC announcements...</p>
        </div>
      ) : announcements.length === 0 ? (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl p-12 text-center text-stone-400 space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-stone-800 flex items-center justify-center mx-auto text-stone-500">
            <Megaphone className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-stone-200">No Announcements Found</h3>
          <p className="text-xs text-stone-500 max-w-sm mx-auto">
            No announcements match your search or filter criteria. Create a new notice or clear the active filters.
          </p>
          <Link
            href="/announcements/editor"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-amber-500 text-stone-950 hover:bg-amber-400"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create New Announcement</span>
          </Link>
        </div>
      ) : (
        <div className="bg-stone-900 border border-stone-800 rounded-2xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-stone-950/60 border-b border-stone-800 text-stone-400 uppercase tracking-wider font-semibold text-[10px]">
                <tr>
                  <th className="px-4 py-3.5">Announcement</th>
                  <th className="px-4 py-3.5">Category</th>
                  <th className="px-4 py-3.5">Audience</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Push Alert</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-800/80">
                {announcements.map((item) => {
                  const isPublished = item.status === 1;
                  const hasPushSent = !!item.push_sent_at;
                  const isLoading = actionLoadingId === item.id;

                  return (
                    <tr key={item.id} className="hover:bg-stone-800/40 transition-colors">
                      {/* Title & Pinned */}
                      <td className="px-4 py-4 min-w-[280px]">
                        <div className="flex items-start gap-2.5">
                          {item.pinned && (
                            <span
                              title="Pinned to top of mobile feed"
                              className="p-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0 mt-0.5"
                            >
                              <Pin className="w-3 h-3" />
                            </span>
                          )}
                          <div>
                            <p className="font-semibold text-stone-200 line-clamp-2 leading-snug">
                              {item.title}
                            </p>
                            <div className="flex items-center gap-3 mt-1.5 text-[11px] text-stone-500">
                              <span>ID: #{item.id}</span>
                              <span>•</span>
                              <span>{new Date(item.created_at).toLocaleDateString()}</span>
                              <span>•</span>
                              <span className="flex items-center gap-1">
                                <Eye className="w-3 h-3" />
                                {item.views} views
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <span className="px-2 py-0.5 rounded-md bg-stone-800 border border-stone-700/60 text-stone-300 font-medium text-[11px]">
                          {item.category_name}
                        </span>
                      </td>

                      {/* Audience */}
                      <td className="px-4 py-4 whitespace-nowrap text-stone-400">
                        {item.target_audience === 'all' || !item.target_audience ? (
                          <span className="text-emerald-400 font-medium">All KsTU</span>
                        ) : (
                          <span className="text-amber-400 font-mono text-[11px]">
                            {item.target_filter || item.target_audience}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        <button
                          onClick={() => handleTogglePublish(item)}
                          disabled={isLoading}
                          title={isPublished ? 'Click to unpublish (draft)' : 'Click to publish live'}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all cursor-pointer ${
                            isPublished
                              ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300 hover:bg-emerald-900/60'
                              : 'bg-stone-800 border-stone-700 text-stone-400 hover:bg-stone-700'
                          }`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${isPublished ? 'bg-emerald-400' : 'bg-stone-500'}`} />
                          {isPublished ? 'Published' : 'Draft'}
                        </button>
                      </td>

                      {/* Push Alert Status */}
                      <td className="px-4 py-4 whitespace-nowrap">
                        {hasPushSent ? (
                          <span className="inline-flex items-center gap-1.5 text-sky-400 font-medium text-[11px]">
                            <CheckCircle className="w-3.5 h-3.5 text-sky-400" />
                            Dispatched
                          </span>
                        ) : (
                          <button
                            onClick={() => handleDispatchPush(item)}
                            disabled={isLoading || !isPublished}
                            title={isPublished ? 'Dispatch OneSignal push notification now' : 'Publish first to enable push'}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                              isPublished
                                ? 'bg-amber-500/10 border-amber-500/20 text-amber-400 hover:bg-amber-500/20 cursor-pointer'
                                : 'bg-stone-800/40 border-stone-800 text-stone-600 cursor-not-allowed'
                            }`}
                          >
                            <BellRing className="w-3 h-3" />
                            Dispatch Push
                          </button>
                        )}
                      </td>

                      {/* Row Actions */}
                      <td className="px-4 py-4 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setPreviewItem(item)}
                            title="Preview Mobile & WhatsApp Card"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-stone-200 hover:bg-stone-800 transition-colors"
                          >
                            <Smartphone className="w-3.5 h-3.5" />
                          </button>

                          <Link
                            href={`/announcements/editor?id=${item.id}`}
                            title="Edit announcement"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-amber-400 hover:bg-stone-800 transition-colors"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Link>

                          <button
                            onClick={() => handleDelete(item.id)}
                            disabled={isLoading}
                            title="Delete announcement"
                            className="p-1.5 rounded-lg text-stone-400 hover:text-red-400 hover:bg-stone-800 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Preview Component */}
      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/80 backdrop-blur-xs">
          <div className="bg-stone-900 border border-stone-800 rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between p-4 border-b border-stone-800">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-amber-400" />
                <h3 className="text-sm font-bold text-stone-100">Mobile & Web Preview</h3>
              </div>
              <button
                onClick={() => setPreviewItem(null)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-200 hover:bg-stone-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-6">
              {/* WhatsApp / Telegram Link Card Preview */}
              <div>
                <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block mb-2">
                  1. WhatsApp / Social Share Card (`src-kstu.com/a/{previewItem.id}`)
                </span>
                <div className="rounded-xl border border-stone-700 bg-stone-950 p-3 space-y-2">
                  <div className="h-32 bg-stone-800 rounded-lg flex items-center justify-center text-stone-500 text-xs">
                    {previewItem.featured_image_min ? (
                      <span className="text-emerald-400 font-mono text-xs">{previewItem.featured_image_min}</span>
                    ) : (
                      <span>No poster image (Default KsTU Crest used)</span>
                    )}
                  </div>
                  <div>
                    <h4 className="font-bold text-xs text-stone-100">{previewItem.title}</h4>
                    <p className="text-[11px] text-stone-400 mt-0.5">
                      {previewItem.get_announcement_key_moments?.[0]?.image_description || 'Official KsTU SRC Announcement'}
                    </p>
                    <span className="text-[10px] text-stone-500 block mt-1">src-kstu.com</span>
                  </div>
                </div>
              </div>

              {/* Mobile In-App View */}
              <div>
                <span className="text-[11px] font-semibold text-stone-400 uppercase tracking-wider block mb-2">
                  2. Mobile App Notice View
                </span>
                <div className="rounded-2xl border border-stone-800 bg-stone-950 p-4 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 text-[10px] font-semibold">
                      {previewItem.category_name}
                    </span>
                    <span className="text-[10px] text-stone-500">
                      {new Date(previewItem.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-bold text-sm text-stone-100 leading-snug">{previewItem.title}</h3>

                  {previewItem.get_announcement_key_moments && previewItem.get_announcement_key_moments.length > 0 && (
                    <div className="space-y-3 pt-2 border-t border-stone-800">
                      {previewItem.get_announcement_key_moments.map((m, idx) => (
                        <div key={idx} className="space-y-1">
                          <h5 className="text-xs font-semibold text-amber-300">{m.image_sub_title}</h5>
                          <p className="text-xs text-stone-300 leading-relaxed">{m.image_description}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-stone-800 flex justify-end">
              <button
                onClick={() => setPreviewItem(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-stone-800 hover:bg-stone-700 text-stone-200"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
