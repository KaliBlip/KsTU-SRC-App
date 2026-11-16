import { apiRequest } from '@/api/client';
import type {
  CampusLandmark,
  CampusLandmarksEnvelope,
  LandmarkPlace,
  LandmarkPlacesEnvelope,
} from '@/api/types';

export type CampusType = 'main' | 'adako';

export async function fetchCampusLandmarks(
  campus: CampusType,
): Promise<CampusLandmark[]> {
  const path =
    campus === 'main'
      ? '/campus-map/main-campus-landmarks'
      : '/campus-map/adako-landmarks';
  const res = await apiRequest<CampusLandmarksEnvelope>(path);
  return res.campus_landmarks?.data ?? [];
}

export async function fetchLandmarkPlaces(
  landmarkId: number,
): Promise<LandmarkPlace[]> {
  const res = await apiRequest<LandmarkPlacesEnvelope>(
    `/campus-map/landmark/places/${landmarkId}`,
  );
  return res.data ?? [];
}
