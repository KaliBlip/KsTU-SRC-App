'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  addClipByUrl,
  deleteCampusClip,
  getCampusClips,
  toggleClipPin,
  toggleClipStatus,
  type CampusClipRow,
  type ClipAccountKey,
} from '@/lib/clips-api';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import {
  Clapperboard,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Pin,
  PinOff,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';

export default function ClipsConsolePage() {
  const [clips, setClips] = useState<CampusClipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const [accountChoice, setAccountChoice] = useState<'auto' | ClipAccountKey>('auto');
  const [filter, setFilter] = useState<'all' | ClipAccountKey>('all');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    let active = true;
    getCampusClips()
      .then((rows) => {
        if (active) setClips(rows);
      })
      .catch((err) => {
        if (active) {
          setFeedback({
            type: 'error',
            text: err instanceof Error ? err.message : 'Failed to load clips.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clips.filter((c) => {
      if (filter !== 'all' && c.account_key !== filter) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.author_handle.toLowerCase().includes(q) ||
        c.author_name.toLowerCase().includes(q)
      );
    });
  }, [clips, filter, search]);

  const handleAddClip = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) return;
    setSubmitting(true);
    setFeedback(null);
    try {
      const saved = await addClipByUrl({
        url: urlInput,
        accountKey: accountChoice === 'auto' ? undefined : accountChoice,
      });
      setClips((prev) => [
        saved,
        ...prev.filter((item) => item.id !== saved.id),
      ]);
      setUrlInput('');
      setFeedback({
        type: 'success',
        text: `Published clip from ${saved.author_handle}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Could not add clip.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (clip: CampusClipRow) => {
    const next = clip.status === 1 ? 0 : 1;
    try {
      await toggleClipStatus(clip.id, next);
      setClips((prev) =>
        prev.map((c) => (c.id === clip.id ? { ...c, status: next } : c)),
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Status update failed.',
      });
    }
  };

  const handleTogglePin = async (clip: CampusClipRow) => {
    const next = !clip.is_pinned;
    try {
      await toggleClipPin(clip.id, next);
      setClips((prev) =>
        prev
          .map((c) => (c.id === clip.id ? { ...c, is_pinned: next } : c))
          .sort((a, b) => Number(b.is_pinned) - Number(a.is_pinned)),
      );
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Pin update failed.',
      });
    }
  };

  const handleDelete = async (clip: CampusClipRow) => {
    if (!window.confirm(`Delete clip "${clip.title}"?`)) return;
    try {
      await deleteCampusClip(clip.id);
      setClips((prev) => prev.filter((c) => c.id !== clip.id));
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Delete failed.',
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      <TopHeader
        title="Campus Clips"
        subtitle="Curate official TikTok videos from @src.kstu and @kstu_gh for the mobile Clips tab."
      />

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {/* Paste-a-link publisher */}
      <SurfaceCard className="p-5">
        <form onSubmit={handleAddClip} className="space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Add a TikTok clip
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste any public TikTok video link from{' '}
              <span className="font-medium text-slate-700">@src.kstu</span> or{' '}
              <span className="font-medium text-slate-700">@kstu_gh</span>. Title
              and cover thumbnail are fetched automatically via TikTok oEmbed.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="url"
              required
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://www.tiktok.com/@src.kstu/video/..."
              className="flex-1 h-10 rounded-lg border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E45FB]/30 focus:border-[#1E45FB]"
            />
            <select
              value={accountChoice}
              onChange={(e) =>
                setAccountChoice(e.target.value as 'auto' | ClipAccountKey)
              }
              className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1E45FB]/30 focus:border-[#1E45FB]"
            >
              <option value="auto">Auto-detect account</option>
              <option value="src">KsTU SRC (@src.kstu)</option>
              <option value="kstu">KsTU (@kstu_gh)</option>
            </select>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg bg-[#1E45FB] text-white text-sm font-medium hover:bg-[#1636D0] disabled:opacity-60 transition-colors cursor-pointer shrink-0"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span>Add clip</span>
            </button>
          </div>
        </form>
      </SurfaceCard>

      {/* Filter & Search bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {(
            [
              { key: 'all', label: `All (${clips.length})` },
              {
                key: 'src',
                label: `@src.kstu (${clips.filter((c) => c.account_key === 'src').length})`,
              },
              {
                key: 'kstu',
                label: `@kstu_gh (${clips.filter((c) => c.account_key === 'kstu').length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                filter === tab.key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search clips..."
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1E45FB]/30"
          />
        </div>
      </div>

      {/* Clips grid */}
      {loading ? (
        <div className="py-16 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#1E45FB]" />
        </div>
      ) : filtered.length === 0 ? (
        <SurfaceCard className="p-12 text-center">
          <Clapperboard className="h-8 w-8 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-slate-900">No clips yet</p>
          <p className="text-xs text-slate-500 mt-1">
            Paste a TikTok link from @src.kstu or @kstu_gh above to publish your
            first campus clip.
          </p>
        </SurfaceCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((clip) => (
            <SurfaceCard
              key={clip.id}
              className="overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="relative aspect-[9/12] bg-slate-900 overflow-hidden">
                  {clip.thumbnail_url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={clip.thumbnail_url}
                      alt={clip.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-500">
                      <Clapperboard className="h-8 w-8" />
                    </div>
                  )}

                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900/80 text-white backdrop-blur-sm">
                      {clip.author_handle}
                    </span>
                    {clip.is_pinned ? (
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-400 text-slate-950">
                        Pinned
                      </span>
                    ) : null}
                  </div>

                  {clip.status !== 1 ? (
                    <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-200 text-slate-800">
                      Hidden
                    </span>
                  ) : null}
                </div>

                <div className="p-3.5 space-y-1.5">
                  <p className="text-sm font-medium text-slate-900 line-clamp-2">
                    {clip.title}
                  </p>
                  <p className="text-xs text-slate-500">
                    {clip.views.toLocaleString()} views ·{' '}
                    {new Date(clip.published_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              </div>

              <div className="px-3.5 py-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <a
                  href={clip.video_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#1E45FB] hover:underline"
                >
                  <span>TikTok</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => void handleTogglePin(clip)}
                    title={clip.is_pinned ? 'Unpin clip' : 'Pin clip to top'}
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    {clip.is_pinned ? (
                      <PinOff className="h-4 w-4 text-amber-600" />
                    ) : (
                      <Pin className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleStatus(clip)}
                    title={clip.status === 1 ? 'Hide clip' : 'Publish clip'}
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
                  >
                    {clip.status === 1 ? (
                      <Eye className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(clip)}
                    title="Delete clip"
                    className="h-8 w-8 rounded-lg flex items-center justify-center text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}
