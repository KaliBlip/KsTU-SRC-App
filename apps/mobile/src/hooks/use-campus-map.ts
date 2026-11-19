import { useQuery } from '@tanstack/react-query';

import * as campusMapApi from '@/api/campus-map';
import type { CampusType } from '@/api/campus-map';

export const campusMapKeys = {
  landmarks: (campus: CampusType) => ['campus-map', 'landmarks', campus] as const,
  places: (landmarkId: number) => ['campus-map', 'places', landmarkId] as const,
};

export function useCampusLandmarks(campus: CampusType) {
  return useQuery({
    queryKey: campusMapKeys.landmarks(campus),
    queryFn: () => campusMapApi.fetchCampusLandmarks(campus),
  });
}

export function useLandmarkPlaces(landmarkId: number | null) {
  return useQuery({
    queryKey: campusMapKeys.places(landmarkId ?? 0),
    enabled: landmarkId !== null && landmarkId > 0,
    queryFn: () => campusMapApi.fetchLandmarkPlaces(landmarkId!),
  });
}
