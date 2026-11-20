'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  getCampusLandmarks,
  saveCampusLandmark,
  deleteCampusLandmark,
  addLandmarkPlace,
  deleteLandmarkPlace,
  uploadLandmarkPhoto,
} from '@/lib/campus-map-api';
import { KSTU_CAMPUSES, type CampusLandmark } from '@kstu-src/shared';
import { TopHeader } from '@/components/ui/TopHeader';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { Sparkline } from '@/components/ui/Sparkline';
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FormField,
  FormSelect,
  BooleanPillSelector,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  MapPin,
  Plus,
  Search,
  Building2,
  Navigation,
  Edit,
  Trash2,
  Upload,
  CheckCircle2,
  ExternalLink,
  Loader2,
  X,
  Layers,
} from 'lucide-react';

export default function CampusMapConsolePage() {
  const [landmarks, setLandmarks] = useState<CampusLandmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [campusFilter, setCampusFilter] = useState<1 | 2 | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useViewMode('campus_map', 'table');

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Landmark Create/Edit Modal State
  const [editingLandmark, setEditingLandmark] = useState<CampusLandmark | null>(null);
  const [lmName, setLmName] = useState('');
  const [lmCampusId, setLmCampusId] = useState<1 | 2>(1);
  const [lmLatitude, setLmLatitude] = useState('6.691185');
  const [lmLongitude, setLmLongitude] = useState('-1.610891');
  const [lmImgKey, setLmImgKey] = useState('');
  const [lmActive, setLmActive] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savingLandmark, setSavingLandmark] = useState(false);
  const landmarkDialogRef = useRef<HTMLDialogElement>(null);

  // Nested Places Manager Modal State
  const [placesLandmark, setPlacesLandmark] = useState<CampusLandmark | null>(null);
  const [newPlaceName, setNewPlaceName] = useState('');
  const [addingPlace, setAddingPlace] = useState(false);
  const placesDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let active = true;

    async function loadData() {
      setLoading(true);
      const data = await getCampusLandmarks({
        campusId: campusFilter,
        query: searchQuery || undefined,
      });
      if (active) {
        setLandmarks(data);
        setLoading(false);
      }
    }

    void loadData();
    return () => {
      active = false;
    };
  }, [campusFilter, searchQuery]);

  const showToast = (type: 'success' | 'error', text: string) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4000);
  };

  const openLandmarkModal = (existing?: CampusLandmark) => {
    if (existing) {
      setEditingLandmark(existing);
      setLmName(existing.name);
      setLmCampusId(existing.campus_id);
      setLmLatitude(String(existing.latitude));
      setLmLongitude(String(existing.longitude));
      setLmImgKey(existing.img || '');
      setLmActive(existing.status === 1);
    } else {
      setEditingLandmark(null);
      setLmName('');
      setLmCampusId(1);
      setLmLatitude('6.691185');
      setLmLongitude('-1.610891');
      setLmImgKey('');
      setLmActive(true);
    }
    setTimeout(() => {
      landmarkDialogRef.current?.showModal();
    }, 0);
  };

  const closeLandmarkModal = () => {
    landmarkDialogRef.current?.close();
    setEditingLandmark(null);
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    const key = await uploadLandmarkPhoto(file);
    setLmImgKey(key);
    setUploadingPhoto(false);
  };

  const applyCoordinatePreset = (campusId: 1 | 2) => {
    setLmCampusId(campusId);
    if (campusId === 1) {
      setLmLatitude('6.691185');
      setLmLongitude('-1.610891');
    } else {
      setLmLatitude('6.728297');
      setLmLongitude('-1.492515');
    }
  };

  const handleSaveLandmark = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const lat = parseFloat(lmLatitude);
    const lng = parseFloat(lmLongitude);
    if (!lmName.trim() || Number.isNaN(lat) || Number.isNaN(lng)) {
      alert('Please enter a valid landmark name and numeric GPS latitude/longitude.');
      return;
    }

    setSavingLandmark(true);
    const res = await saveCampusLandmark(
      {
        campus_id: lmCampusId,
        name: lmName.trim(),
        latitude: lat,
        longitude: lng,
        img: lmImgKey.trim() || null,
        status: lmActive ? 1 : 0,
      },
      editingLandmark?.id,
    );
    const refreshed = await getCampusLandmarks({
      campusId: campusFilter,
      query: searchQuery || undefined,
    });
    setLandmarks(refreshed);
    setSavingLandmark(false);

    if (res.success) {
      closeLandmarkModal();
      showToast(
        'success',
        editingLandmark
          ? `Updated landmark "${lmName}".`
          : `Added landmark "${lmName}" to campus map.`,
      );
    } else {
      showToast('error', res.error || 'Failed to save landmark.');
    }
  };

  const handleDeleteLandmark = async (item: CampusLandmark) => {
    if (
      !window.confirm(
        `Delete landmark "${item.name}" and its ${item.places?.length || 0} nested places?`,
      )
    ) {
      return;
    }
    await deleteCampusLandmark(item.id);
    setLandmarks((prev) => prev.filter((l) => l.id !== item.id));
    showToast('success', `Deleted landmark "${item.name}".`);
  };

  const openPlacesModal = (item: CampusLandmark) => {
    setPlacesLandmark(item);
    setNewPlaceName('');
    setTimeout(() => {
      placesDialogRef.current?.showModal();
    }, 0);
  };

  const closePlacesModal = () => {
    placesDialogRef.current?.close();
    setPlacesLandmark(null);
  };

  const handleAddPlace = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!placesLandmark || !newPlaceName.trim()) return;

    setAddingPlace(true);
    const created = await addLandmarkPlace(placesLandmark.id, newPlaceName.trim());
    const updatedLandmark: CampusLandmark = {
      ...placesLandmark,
      places: [...(placesLandmark.places || []), created],
    };
    setPlacesLandmark(updatedLandmark);
    setLandmarks((prev) =>
      prev.map((l) => (l.id === placesLandmark.id ? updatedLandmark : l)),
    );
    setNewPlaceName('');
    setAddingPlace(false);
  };

  const handleDeletePlace = async (placeId: number) => {
    if (!placesLandmark) return;
    await deleteLandmarkPlace(placesLandmark.id, placeId);
    const updatedLandmark: CampusLandmark = {
      ...placesLandmark,
      places: (placesLandmark.places || []).filter((p) => p.id !== placeId),
    };
    setPlacesLandmark(updatedLandmark);
    setLandmarks((prev) =>
      prev.map((l) => (l.id === placesLandmark.id ? updatedLandmark : l)),
    );
  };

  const mainCampusCount = landmarks.filter((l) => l.campus_id === 1).length;
  const adakoCampusCount = landmarks.filter((l) => l.campus_id === 2).length;
  const totalPlacesCount = landmarks.reduce(
    (sum, l) => sum + (l.places?.length || 0),
    0,
  );

  return (
    <div className="space-y-6">
      <TopHeader
        title="Campus Map & Landmarks Console"
        badge={`${landmarks.length} Landmarks`}
        subtitle="Manage GPS coordinates, R2 landmark photos, and nested building rooms/facilities across Main Campus (Amakom) and Adako Jachie Campus."
        rightSlot={
          <PillButton type="button" variant="primary" onClick={() => openLandmarkModal()}>
            <Plus className="h-4 w-4" />
            <span>Add Landmark</span>
          </PillButton>
        }
      />

      {feedback ? (
        <div
          role="alert"
          aria-live="polite"
          className={`p-3 rounded-xl border text-xs flex items-center justify-between shadow-xs ${
            feedback.type === 'success'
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

      {/* 4-Column Divided KPI Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-100 dark:divide-slate-800">
        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Total Mapped Landmarks
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              GPS Verified
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {landmarks.length}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Wayfinding pins active
              </span>
            </div>
            <Sparkline data={[22, 26, 30, 34, 37, 39, 41, 42]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Main Campus (Amakom)
            </span>
            <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
              Campus ID #1
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {mainCampusCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Ashanti Hall, SRC Block, Gate 3
              </span>
            </div>
            <Sparkline data={[14, 16, 18, 20, 22, 24, 25, 26]} color="#1E45FB" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Adako Jachie Campus
            </span>
            <span className="text-[10px] font-semibold bg-[#CDF22B]/30 text-slate-900 dark:text-[#CDF22B] px-1.5 py-0.2 rounded border border-[#CDF22B]/60">
              Campus ID #2
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {adakoCampusCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                GETFund Hall, Workshops, Police Post
              </span>
            </div>
            <Sparkline data={[6, 8, 10, 11, 13, 14, 15, 16]} color="#00E96E" />
          </div>
        </div>

        <div className="p-3 sm:px-4 sm:py-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Nested Building Places
            </span>
            <span className="text-[10px] font-semibold text-[#1E45FB] dark:text-blue-400">
              Rooms &amp; Offices
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between">
            <div>
              <span className="text-2xl font-display tracking-tight text-slate-900 dark:text-white tabular-nums">
                {totalPlacesCount}
              </span>
              <span className="text-[11px] text-slate-400 block mt-0.5">
                Porter&apos;s Lodge, TV Room, Offices
              </span>
            </div>
            <Sparkline data={[5, 8, 11, 14, 16, 19, 21, 24]} color="#1E45FB" />
          </div>
        </div>
      </div>

      {/* Segmented Pill Tab Bar for Campuses */}
      <div className="w-full overflow-x-auto no-scrollbar py-1">
        <div
          role="tablist"
          aria-label="Campus filter tabs"
          className="inline-flex items-center p-1 sm:p-1.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 shadow-xs gap-1 min-w-max"
        >
          <button
            type="button"
            role="tab"
            aria-selected={campusFilter === 'all'}
            onClick={() => setCampusFilter('all')}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              campusFilter === 'all'
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>All Campuses</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={campusFilter === 1}
            onClick={() => setCampusFilter(1)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              campusFilter === 1
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <Building2 className="h-3.5 w-3.5" />
            <span>Main Campus (Amakom)</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={campusFilter === 2}
            onClick={() => setCampusFilter(2)}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              campusFilter === 2
                ? 'bg-[#1E45FB] text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/60'
            }`}
          >
            <Navigation className="h-3.5 w-3.5" />
            <span>Adako Jachie Campus</span>
          </button>
        </div>
      </div>

      {/* Landmarks Conceptzilla Table Card */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl overflow-hidden shadow-xs">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Search landmarks or nested rooms"
              placeholder="Search by landmark name or nested room (e.g. Ashanti Hall, Porter's Lodge)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-8.5 pl-9 pr-3 text-xs bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 rounded-lg text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] transition-all"
            />
          </div>
          <ViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>

        {loading ? (
          <div className="py-16 text-center">
            <Loader2 className="h-7 w-7 text-[#1E45FB] animate-spin mx-auto mb-2" />
            <p className="text-xs text-slate-400">Loading KsTU campus landmarks...</p>
          </div>
        ) : landmarks.length === 0 ? (
          <div className="py-14 text-center space-y-2">
            <MapPin className="h-7 w-7 text-slate-400 mx-auto" />
            <h3 className="text-base font-display text-slate-900 dark:text-white">
              No Campus Landmarks Found
            </h3>
            <p className="text-xs text-slate-500">
              No landmarks match your current search or campus filter.
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {landmarks.map((item) => (
              <article
                key={item.id}
                className="data-card rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-[#FAFBFB] dark:bg-slate-900/70 p-4 flex flex-col justify-between gap-3 hover:border-[#1E45FB]/40 dark:hover:border-blue-500/40 transition-colors"
              >
                <header className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md font-semibold text-[10px] ${
                        item.campus_id === 1
                          ? 'bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400'
                          : 'bg-[#CDF22B]/30 text-slate-900 dark:text-[#CDF22B]'
                      }`}
                    >
                      {item.campus || (item.campus_id === 1 ? 'Main Campus' : 'Adako Jachie')}
                    </span>
                    <StatusBadge status={item.status === 1 ? 'Active' : 'Hidden'} />
                  </div>
                  <h3 className="text-sm font-display text-slate-900 dark:text-white leading-snug">
                    {item.name}
                  </h3>
                </header>

                <div className="space-y-2 text-xs">
                  <div className="rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 p-2.5 flex items-center justify-between gap-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                    <span>
                      {Number(item.latitude).toFixed(6)}, {Number(item.longitude).toFixed(6)}
                    </span>
                    <span className="text-[10px] text-slate-400">#{item.id}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(item.places ?? []).slice(0, 3).map((p) => (
                      <span
                        key={p.id}
                        className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300"
                      >
                        {p.name}
                      </span>
                    ))}
                    {(item.places?.length ?? 0) === 0 ? (
                      <span className="text-[11px] text-slate-400">No sub-places listed</span>
                    ) : null}
                  </div>
                </div>

                <footer className="pt-3 border-t border-slate-200/70 dark:border-slate-800 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => openPlacesModal(item)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 text-[11px] font-semibold hover:bg-blue-100 cursor-pointer"
                  >
                    <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Places ({item.places?.length ?? 0})</span>
                  </button>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openLandmarkModal(item)}
                      aria-label="Edit landmark"
                      className="p-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 cursor-pointer"
                    >
                      <Edit className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteLandmark(item)}
                      aria-label="Delete landmark"
                      className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </footer>
              </article>
            ))}
          </div>
        ) : (
          <div
            tabIndex={0}
            role="region"
            aria-labelledby="landmarks-table-caption"
            className="overflow-x-auto max-w-full"
          >
            <table className="w-full text-left text-xs min-w-[780px]">
              <caption id="landmarks-table-caption" className="sr-only">
                KsTU Main Campus and Adako Jachie Campus Landmarks Directory
              </caption>
              <thead className="bg-[#FAFBFB] dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-800 text-[10px] font-bold text-slate-400 uppercase tracking-wider sticky top-0 z-10">
                <tr>
                  <th scope="col" className="py-3 px-4">
                    Landmark &amp; R2 Photo Key
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Campus
                  </th>
                  <th scope="col" className="py-3 px-3">
                    GPS Coordinates
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Nested Places (Rooms)
                  </th>
                  <th scope="col" className="py-3 px-3">
                    Status
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-slate-700 dark:text-slate-300">
                {landmarks.map((item) => (
                  <tr
                    key={item.id}
                    className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                  >
                    <th scope="row" className="py-3.5 px-4 font-normal min-w-[220px]">
                      <div className="flex items-center gap-2.5">
                        <div className="h-8 w-8 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 border border-[#1E45FB]/25 flex items-center justify-center text-[#1E45FB] dark:text-blue-400 shrink-0">
                          <MapPin className="h-4 w-4" />
                        </div>
                        <div>
                          <span className="font-semibold text-slate-900 dark:text-white block">
                            {item.name}
                          </span>
                          <span className="text-[11px] font-mono text-slate-400 block truncate max-w-[210px]">
                            {item.img || 'Default landmark pin'}
                          </span>
                        </div>
                      </div>
                    </th>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <span
                        className={`px-2 py-0.5 rounded-md font-semibold text-[11px] ${
                          item.campus_id === 1
                            ? 'bg-[#EEF2FF] dark:bg-blue-950/50 text-[#1E45FB] dark:text-blue-400'
                            : 'bg-[#CDF22B]/25 text-slate-900 dark:text-[#CDF22B]'
                        }`}
                      >
                        {item.campus_id === 1 ? 'Main Campus' : 'Adako Jachie'}
                      </span>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap font-mono text-[11px]">
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${item.latitude},${item.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 hover:text-[#1E45FB] dark:hover:text-blue-400"
                        title="Preview coordinates on Google Maps"
                      >
                        <span>
                          {item.latitude.toFixed(6)}, {item.longitude.toFixed(6)}
                        </span>
                        <ExternalLink className="h-3 w-3 text-slate-400" />
                      </a>
                    </td>

                    <td className="py-3.5 px-3">
                      <button
                        type="button"
                        onClick={() => openPlacesModal(item)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-[#EEF2FF] dark:hover:bg-blue-950/50 text-slate-700 dark:text-slate-300 hover:text-[#1E45FB] text-[11px] font-semibold transition-colors cursor-pointer"
                      >
                        <Layers className="h-3.5 w-3.5 text-[#1E45FB]" />
                        <span>{item.places?.length || 0} Places</span>
                      </button>
                    </td>

                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <StatusBadge status={item.status === 1 ? 'Active' : 'Inactive'} />
                    </td>

                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => openLandmarkModal(item)}
                          aria-label="Edit landmark"
                          title="Edit landmark"
                          className="p-1.5 rounded-lg bg-[#EEF2FF] dark:bg-blue-950/60 text-[#1E45FB] dark:text-blue-400 hover:bg-blue-100 transition-colors cursor-pointer"
                        >
                          <Edit className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLandmark(item)}
                          aria-label="Delete landmark"
                          title="Delete landmark"
                          className="p-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* NATIVE <dialog> MODAL 1: CREATE / EDIT LANDMARK */}
      <dialog
        ref={landmarkDialogRef}
        aria-labelledby="landmark-dialog-title"
        className="max-w-lg w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        <form onSubmit={handleSaveLandmark}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
            <h2
              id="landmark-dialog-title"
              className="text-lg font-display text-slate-900 dark:text-white"
            >
              {editingLandmark ? 'Edit Campus Landmark' : 'Add Campus Landmark'}
            </h2>
            <button
              type="button"
              onClick={closeLandmarkModal}
              aria-label="Close landmark dialog"
              className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            <FormField
              id="lm-name"
              label="Landmark Name"
              required
              placeholder="e.g. Ashanti Hall / SRC Block / GETFund Hall"
              value={lmName}
              onChange={(e) => setLmName(e.target.value)}
            />

            <FormSelect
              id="lm-campus"
              label="Campus Location"
              value={lmCampusId}
              onChange={(e) => applyCoordinatePreset(Number(e.target.value) as 1 | 2)}
            >
              {KSTU_CAMPUSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </FormSelect>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <FormField
                id="lm-lat"
                label="Latitude (Decimal Degrees)"
                required
                placeholder="6.691185"
                value={lmLatitude}
                onChange={(e) => setLmLatitude(e.target.value)}
              />
              <FormField
                id="lm-lng"
                label="Longitude (Decimal Degrees)"
                required
                placeholder="-1.610891"
                value={lmLongitude}
                onChange={(e) => setLmLongitude(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <FormField
                id="lm-img"
                label="Landmark Photo Key (R2 landmark_imgs/)"
                placeholder="landmark_img_FYKjq-1723568898.jpg"
                value={lmImgKey}
                onChange={(e) => setLmImgKey(e.target.value)}
              />
              <div>
                <label
                  htmlFor="lm-photo-file"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#EEF2FF] dark:bg-blue-950/50 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/25 cursor-pointer hover:bg-blue-100"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload Photo to R2</span>
                </label>
                <input
                  id="lm-photo-file"
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
              </div>
            </div>

            <BooleanPillSelector
              label="Visibility on Mobile Wayfinding Map"
              value={lmActive}
              onChange={setLmActive}
              yesLabel="Active Pin"
              noLabel="Hidden"
            />
          </div>

          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <PillButton type="button" variant="subtle" onClick={closeLandmarkModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={savingLandmark}>
              {savingLandmark ? 'Saving...' : 'Save Landmark'}
            </PillButton>
          </div>
        </form>
      </dialog>

      {/* NATIVE <dialog> MODAL 2: NESTED LANDMARK_PLACES MANAGER */}
      <dialog
        ref={placesDialogRef}
        aria-labelledby="places-dialog-title"
        onClose={() => setPlacesLandmark(null)}
        className="max-w-lg w-full m-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xl p-0"
      >
        {placesLandmark ? (
          <div>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90">
              <div>
                <span className="text-[11px] font-mono text-slate-400 block">
                  LANDMARK #{placesLandmark.id} • NESTED DIRECTORY
                </span>
                <h2
                  id="places-dialog-title"
                  className="text-lg font-display text-slate-900 dark:text-white"
                >
                  {placesLandmark.name} — Rooms &amp; Places
                </h2>
              </div>
              <button
                type="button"
                onClick={closePlacesModal}
                aria-label="Close places dialog"
                className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <form onSubmit={handleAddPlace} className="flex items-end gap-2">
                <div className="flex-1">
                  <FormField
                    id="new-place-name"
                    label="Add Room / Office / Facility Inside This Landmark"
                    placeholder="e.g. Porter's Lodge, TV Room, Dean's Secretariat..."
                    value={newPlaceName}
                    onChange={(e) => setNewPlaceName(e.target.value)}
                  />
                </div>
                <PillButton type="submit" variant="primary" disabled={addingPlace}>
                  <Plus className="h-4 w-4" />
                  <span>Add Place</span>
                </PillButton>
              </form>

              <div className="space-y-2 pt-2">
                {placesLandmark.places && placesLandmark.places.length > 0 ? (
                  placesLandmark.places.map((place) => (
                    <SurfaceCard
                      key={place.id}
                      subtle
                      className="flex items-center justify-between py-2.5 px-3.5"
                    >
                      <div>
                        <span className="text-xs font-bold text-slate-900 dark:text-white block">
                          {place.name}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          ID: #{place.id}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeletePlace(place.id)}
                        aria-label={`Remove ${place.name}`}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </SurfaceCard>
                  ))
                ) : (
                  <SurfaceCard subtle className="text-center py-6">
                    <p className="text-xs text-slate-400">
                      No nested places registered inside {placesLandmark.name} yet.
                    </p>
                  </SurfaceCard>
                )}
              </div>
            </div>

            <div className="px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 flex justify-end">
              <PillButton type="button" variant="subtle" onClick={closePlacesModal}>
                Done
              </PillButton>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  );
}
