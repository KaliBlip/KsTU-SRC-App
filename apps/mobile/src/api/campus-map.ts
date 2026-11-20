import type { CampusLandmark, LandmarkPlace } from '@/api/types';
import { supabase } from '@/lib/supabase';

export type CampusType = 'main' | 'adako';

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

  return ((data ?? []) as Array<Omit<CampusLandmark, 'campus'> & { campus?: string }>).map(
    (row) => ({
      ...row,
      campus: row.campus || campusLabel,
    }),
  );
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
