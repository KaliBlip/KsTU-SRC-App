import type { CampusLandmark, LandmarkPlace } from '@/api/types';
import { supabase } from '@/lib/supabase';

export type CampusType = 'main' | 'adako';

export interface CampusMapBundle {
  main: CampusLandmark[];
  adako: CampusLandmark[];
  placesByLandmark: Record<string, LandmarkPlace[]>;
  updatedAt: string;
}

type RawLandmarkRow = Omit<CampusLandmark, 'campus'> & {
  campus?: string;
  campus_id?: number;
};

function normalizeLandmark(row: RawLandmarkRow): CampusLandmark {
  const campusLabel =
    row.campus ||
    (row.campus_id === 2 ? 'Adako Jachie Campus' : 'Main Campus');
  return {
    ...row,
    campus: campusLabel,
  };
}

/**
 * Fetch ALL active landmarks (Main + Adako Jachie) and ALL active nested places
 * in two parallel queries so the entire campus directory can be cached on-device.
 */
export async function fetchAllCampusMapData(): Promise<CampusMapBundle> {
  const [landmarksRes, placesRes] = await Promise.all([
    supabase
      .from('campus_landmarks')
      .select('*')
      .eq('status', 1)
      .order('name', { ascending: true }),
    supabase
      .from('landmark_places')
      .select('*')
      .eq('status', 1)
      .order('name', { ascending: true }),
  ]);

  if (landmarksRes.error) {
    throw new Error(
      landmarksRes.error.message || 'Could not load campus landmarks.',
    );
  }
  if (placesRes.error) {
    throw new Error(
      placesRes.error.message || 'Could not load places inside landmarks.',
    );
  }

  const main: CampusLandmark[] = [];
  const adako: CampusLandmark[] = [];

  for (const raw of (landmarksRes.data ?? []) as RawLandmarkRow[]) {
    const landmark = normalizeLandmark(raw);
    if (
      raw.campus_id === 2 ||
      landmark.campus.toLowerCase().includes('adako')
    ) {
      adako.push(landmark);
    } else {
      main.push(landmark);
    }
  }

  const placesByLandmark: Record<string, LandmarkPlace[]> = {};
  for (const place of (placesRes.data ?? []) as LandmarkPlace[]) {
    const key = String(place.landmark_id);
    if (!placesByLandmark[key]) {
      placesByLandmark[key] = [];
    }
    placesByLandmark[key].push(place);
  }

  return {
    main,
    adako,
    placesByLandmark,
    updatedAt: new Date().toISOString(),
  };
}

export async function fetchCampusLandmarks(
  campus: CampusType,
): Promise<CampusLandmark[]> {
  const campusId = campus === 'main' ? 1 : 2;
  const campusLabel = campus === 'main' ? 'Main Campus' : 'Adako Jachie Campus';

  const { data, error } = await supabase
    .from('campus_landmarks')
    .select('*')
    .eq('campus_id', campusId)
    .eq('status', 1)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Could not load campus landmarks.');
  }

  return ((data ?? []) as RawLandmarkRow[]).map((row) => ({
    ...row,
    campus: row.campus || campusLabel,
  }));
}

export async function fetchLandmarkPlaces(
  landmarkId: number,
): Promise<LandmarkPlace[]> {
  const { data, error } = await supabase
    .from('landmark_places')
    .select('*')
    .eq('landmark_id', landmarkId)
    .eq('status', 1)
    .order('name', { ascending: true });

  if (error) {
    throw new Error(error.message || 'Could not load places inside landmark.');
  }

  return (data ?? []) as LandmarkPlace[];
}
