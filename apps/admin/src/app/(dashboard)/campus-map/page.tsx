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
import { ViewModeToggle, useViewMode } from '@/components/ui/ViewModeToggle';
import {
  FormField,
  FormSelect,
  BooleanPillSelector,
  PillButton,
  StatusBadge,
} from '@/components/ui/FormControls';
import {
  Plus,
  Search,
  Trash2,
  Upload,
  Loader2,
  X,
  Pencil,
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

  const iconButton =
    'h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer';
  const campusName = (id: number) => (id === 1 ? 'Main campus' : 'Adako Jachie');
  const mapsUrl = (l: CampusLandmark) =>
    `https://www.google.com/maps/search/?api=1&query=${l.latitude},${l.longitude}`;
  const roomsLabel = (n: number) => (n === 0 ? 'No rooms' : `${n} ${n === 1 ? 'room' : 'rooms'}`);

  return (
    <div className="space-y-6">
      <TopHeader
        title="Campus map"
        badge={loading ? undefined : String(landmarks.length)}
        rightSlot={
          <PillButton type="button" variant="primary" onClick={() => openLandmarkModal()}>
            <Plus className="h-4 w-4" />
            <span>Add landmark</span>
          </PillButton>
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

      <div className="flex flex-col lg:flex-row lg:items-center gap-3">
        <div role="tablist" aria-label="Filter by campus" className="inline-flex items-center h-10 p-1 rounded-lg bg-slate-100 self-start">
          {(
            [
              { id: 'all', label: 'All campuses' },
              { id: 1, label: 'Main campus' },
              { id: 2, label: 'Adako Jachie' },
            ] as const
          ).map((t) => (
            <button
              key={String(t.id)}
              type="button"
              role="tab"
              aria-selected={campusFilter === t.id}
              onClick={() => setCampusFilter(t.id)}
              className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                campusFilter === t.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 max-w-md lg:ml-auto">
          <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="search"
            aria-label="Search landmarks and rooms"
            placeholder="Search landmarks and rooms"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1E45FB] focus:ring-2 focus:ring-[#1E45FB]/20 transition-all"
          />
        </div>
        <ViewModeToggle value={viewMode} onChange={setViewMode} />
      </div>

      {loading ? (
        <SurfaceCard className="py-16 flex justify-center">
          <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
        </SurfaceCard>
      ) : landmarks.length === 0 ? (
        <SurfaceCard className="py-16 text-center">
          <p className="text-base font-semibold text-slate-900">No landmarks found</p>
          <p className="text-sm text-slate-500 mt-1">Try a different search or campus.</p>
        </SurfaceCard>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {landmarks.map((item) => (
            <SurfaceCard key={item.id} className="data-card flex flex-col gap-4 !p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-slate-900">{item.name}</p>
                  <p className="text-sm text-slate-500">{campusName(item.campus_id)}</p>
                </div>
                <StatusBadge status={item.status === 1 ? 'Visible' : 'Hidden'} />
              </div>
              {(item.places?.length ?? 0) > 0 ? (
                <p className="text-sm text-slate-600 line-clamp-2">
                  {(item.places ?? []).map((p) => p.name).join(', ')}
                </p>
              ) : null}
              <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => openPlacesModal(item)}
                  className="text-sm font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                >
                  {roomsLabel(item.places?.length ?? 0)}
                </button>
                <div className="flex items-center gap-0.5">
                  <button type="button" onClick={() => openLandmarkModal(item)} aria-label="Edit landmark" title="Edit" className={iconButton}>
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteLandmark(item)}
                    aria-label="Delete landmark"
                    title="Delete"
                    className={`${iconButton} hover:text-rose-600`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      ) : (
        <SurfaceCard className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-labelledby="landmarks-table-caption" className="overflow-x-auto">
            <table className="w-full text-left text-sm min-w-[680px]">
              <caption id="landmarks-table-caption" className="sr-only">
                Campus landmarks
              </caption>
              <thead className="text-slate-500 border-b border-slate-100">
                <tr>
                  <th scope="col" className="py-3.5 px-6 font-medium">Landmark</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Campus</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Rooms</th>
                  <th scope="col" className="py-3.5 px-4 font-medium">Status</th>
                  <th scope="col" className="py-3.5 px-6">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {landmarks.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50 transition-colors">
                    <th scope="row" className="py-4 px-6 font-normal">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <a
                        href={mapsUrl(item)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-1 inline-block text-slate-500 hover:text-[#1E45FB] hover:underline"
                      >
                        Open in Maps
                      </a>
                    </th>
                    <td className="py-4 px-4 whitespace-nowrap text-slate-700">{campusName(item.campus_id)}</td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openPlacesModal(item)}
                        className="font-semibold text-[#1E45FB] hover:underline cursor-pointer"
                      >
                        {roomsLabel(item.places?.length ?? 0)}
                      </button>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <StatusBadge status={item.status === 1 ? 'Visible' : 'Hidden'} />
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center justify-end gap-0.5">
                        <button type="button" onClick={() => openLandmarkModal(item)} aria-label="Edit landmark" title="Edit" className={iconButton}>
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteLandmark(item)}
                          aria-label="Delete landmark"
                          title="Delete"
                          className={`${iconButton} hover:text-rose-600`}
                        >
                          <Trash2 className="h-4 w-4" />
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

            <dialog
        ref={landmarkDialogRef}
        aria-labelledby="landmark-dialog-title"
        className="max-w-lg w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        <form onSubmit={handleSaveLandmark}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
            <h2
              id="landmark-dialog-title"
              className="text-lg font-display text-slate-900 dark:text-white"
            >
              {editingLandmark ? 'Edit landmark' : 'Add landmark'}
            </h2>
            <button
              type="button"
              onClick={closeLandmarkModal}
              aria-label="Close"
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
            <FormField
              id="lm-name"
              label="Name"
              required
              placeholder="e.g. Ashanti Hall"
              value={lmName}
              onChange={(e) => setLmName(e.target.value)}
            />

            <FormSelect
              id="lm-campus"
              label="Campus"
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
                label="Latitude"
                required
                placeholder="6.691185"
                value={lmLatitude}
                onChange={(e) => setLmLatitude(e.target.value)}
              />
              <FormField
                id="lm-lng"
                label="Longitude"
                required
                placeholder="-1.610891"
                value={lmLongitude}
                onChange={(e) => setLmLongitude(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <FormField
                id="lm-img"
                label="Photo"
                placeholder="Upload a photo, or paste its storage key"
                value={lmImgKey}
                onChange={(e) => setLmImgKey(e.target.value)}
              />
              <div>
                <label
                  htmlFor="lm-photo-file"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold bg-[#EEF2FF] dark:bg-blue-950/50 text-[#1E45FB] dark:text-blue-400 border border-[#1E45FB]/25 cursor-pointer hover:bg-blue-100"
                >
                  {uploadingPhoto ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload photo</span>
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
              label="Show on the app map"
              value={lmActive}
              onChange={setLmActive}
              yesLabel="Visible"
              noLabel="Hidden"
            />
          </div>

          <div className="px-6 py-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end gap-2">
            <PillButton type="button" variant="subtle" onClick={closeLandmarkModal}>
              Cancel
            </PillButton>
            <PillButton type="submit" variant="primary" disabled={savingLandmark}>
              {savingLandmark ? 'Saving…' : 'Save landmark'}
            </PillButton>
          </div>
        </form>
      </dialog>

            <dialog
        ref={placesDialogRef}
        aria-labelledby="places-dialog-title"
        onClose={() => setPlacesLandmark(null)}
        className="max-w-lg w-[calc(100%-2rem)] m-auto rounded-2xl bg-white text-slate-900 shadow-2xl p-0"
      >
        {placesLandmark ? (
          <div>
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <div>
                <h2
                  id="places-dialog-title"
                  className="text-lg font-display text-slate-900 dark:text-white"
                >
                  {placesLandmark.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePlacesModal}
                aria-label="Close"
                className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <form onSubmit={handleAddPlace} className="flex items-end gap-2">
                <div className="flex-1">
                  <FormField
                    id="new-place-name"
                    label="Add a room or office"
                    placeholder="e.g. Porter's lodge"
                    value={newPlaceName}
                    onChange={(e) => setNewPlaceName(e.target.value)}
                  />
                </div>
                <PillButton type="submit" variant="primary" disabled={addingPlace}>
                  <Plus className="h-4 w-4" />
                  <span>Add</span>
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
                        <span className="text-sm text-slate-900 block">
                          {place.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeletePlace(place.id)}
                        aria-label={`Remove ${place.name}`}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </SurfaceCard>
                  ))
                ) : (
                  <SurfaceCard subtle className="text-center py-6">
                    <p className="text-sm text-slate-500">
                      No rooms added yet.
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
