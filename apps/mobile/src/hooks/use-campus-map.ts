import { useQuery } from '@tanstack/react-query';

import * as campusMapApi from '@/api/campus-map';
import type { CampusMapBundle, CampusType } from '@/api/campus-map';
import { isDeviceOffline } from '@/lib/announcement-cache';
import {
  getCachedCampusMap,
  saveCampusMapCache,
} from '@/lib/campus-map-cache';

export const campusMapKeys = {
  all: ['campus-map', 'bundle'] as const,
  landmarks: (campus: CampusType) =>
    ['campus-map', 'landmarks', campus] as const,
  places: (landmarkId: number) =>
    ['campus-map', 'places', landmarkId] as const,
};

async function loadCampusMapBundle(): Promise<CampusMapBundle> {
  const cached = getCachedCampusMap();
  if (await isDeviceOffline()) {
    if (cached) return cached;
  }

  try {
    const fresh = await campusMapApi.fetchAllCampusMapData();
    saveCampusMapCache(fresh);
    return fresh;
  } catch (err) {
    if (cached) return cached;
    throw err;
  }
}

/**
 * Fetches & persists all Main + Adako landmarks and all nested landmark places
 * on-device in MMKV, serving cached data instantaneously and refreshing silently.
 */
export function useCampusMapBundle() {
  return useQuery({
    queryKey: campusMapKeys.all,
    queryFn: loadCampusMapBundle,
    networkMode: 'always',
    initialData: () => getCachedCampusMap() ?? undefined,
    initialDataUpdatedAt: () => {
      const cached = getCachedCampusMap();
      return cached?.updatedAt ? Date.parse(cached.updatedAt) : undefined;
    },
    staleTime: 1000 * 60 * 30, // 30 minutes
    gcTime: 1000 * 60 * 60 * 24, // 24 hours
  });
}

export function useCampusLandmarks(campus: CampusType) {
  const bundleQuery = useCampusMapBundle();
  return {
    ...bundleQuery,
    data:
      campus === 'adako'
        ? (bundleQuery.data?.adako ?? [])
        : (bundleQuery.data?.main ?? []),
  };
}

export function useLandmarkPlaces(landmarkId: number | null) {
  const bundleQuery = useCampusMapBundle();
  const enabled = landmarkId !== null && landmarkId > 0;
  return {
    ...bundleQuery,
    data: enabled
      ? (bundleQuery.data?.placesByLandmark[String(landmarkId)] ?? [])
      : [],
  };
}
