import { Image } from 'expo-image';

import type { CampusMapBundle, CampusType } from '@/api/campus-map';
import type { CampusLandmark, LandmarkPlace } from '@/api/types';
import { landmarkImageUrl } from '@/lib/format';
import { getJSON, setJSON, storage } from '@/lib/storage';

const MAP_CACHE_KEY = 'cache_campus_map_v1';

export function getCachedCampusMap(): CampusMapBundle | null {
  return getJSON<CampusMapBundle>(MAP_CACHE_KEY);
}

export function getCachedLandmarks(campus: CampusType): CampusLandmark[] {
  const cached = getCachedCampusMap();
  if (!cached) return [];
  return campus === 'adako' ? cached.adako : cached.main;
}

export function getCachedLandmarkPlaces(landmarkId: number): LandmarkPlace[] {
  const cached = getCachedCampusMap();
  if (!cached) return [];
  return cached.placesByLandmark[String(landmarkId)] ?? [];
}

export function saveCampusMapCache(bundle: CampusMapBundle): void {
  setJSON(MAP_CACHE_KEY, bundle);

  const urls = [...bundle.main, ...bundle.adako]
    .map((l) => landmarkImageUrl(l.img))
    .filter((u): u is string => Boolean(u));

  if (urls.length > 0) {
    void Image.prefetch(urls, 'disk').catch(() => {});
  }
}

export function clearCampusMapCache(): void {
  storage.remove(MAP_CACHE_KEY);
}
