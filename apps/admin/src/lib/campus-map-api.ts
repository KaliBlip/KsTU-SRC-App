import { supabase } from './supabase';
import { uploadLandmarkImage } from './image-processor';
import { KSTU_CAMPUSES, type CampusLandmark, type LandmarkPlace } from '@kstu-src/shared';

export interface LandmarkFilter {
  campusId?: 1 | 2 | 'all';
  query?: string;
}

export async function getCampusLandmarks(filter?: LandmarkFilter): Promise<CampusLandmark[]> {
  try {
    let query = supabase
      .from('campus_landmarks')
      .select('*, places:landmark_places(*)')
      .order('campus_id', { ascending: true })
      .order('name', { ascending: true });

    if (filter?.campusId && filter.campusId !== 'all') {
      query = query.eq('campus_id', filter.campusId);
    }

    const { data, error } = await query;

    if (error || !data) {
      if (error) console.error('Failed to load campus landmarks:', error.message);
      return [];
    }

    let mapped: CampusLandmark[] = data.map((row: Record<string, unknown>) => ({
      ...(row as unknown as CampusLandmark),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      campus:
        KSTU_CAMPUSES.find((c) => c.id === Number(row.campus_id))?.name || 'Main Campus (Amakom)',
    }));

    if (filter?.query) {
      const q = filter.query.toLowerCase();
      mapped = mapped.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.places?.some((p) => p.name.toLowerCase().includes(q)),
      );
    }

    return mapped;
  } catch (err) {
    console.error('Failed to load campus landmarks:', err);
    return [];
  }
}

export interface SaveLandmarkInput {
  campus_id: 1 | 2;
  name: string;
  latitude: number;
  longitude: number;
  img?: string | null;
  status: number;
}

export async function saveCampusLandmark(
  input: SaveLandmarkInput,
  existingId?: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    const now = new Date().toISOString();

    if (existingId) {
      const { error } = await supabase
        .from('campus_landmarks')
        .update({ ...input, updated_at: now })
        .eq('id', existingId);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from('campus_landmarks').insert({
        ...input,
        created_at: now,
        updated_at: now,
      });
      if (error) return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save campus landmark',
    };
  }
}

export async function deleteCampusLandmark(id: number): Promise<boolean> {
  try {
    await supabase.from('landmark_places').delete().eq('landmark_id', id);
    const { error } = await supabase.from('campus_landmarks').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete campus landmark:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to delete campus landmark:', err);
    return false;
  }
}

export async function addLandmarkPlace(
  landmarkId: number,
  placeName: string,
): Promise<LandmarkPlace> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('landmark_places')
    .insert({
      landmark_id: landmarkId,
      name: placeName.trim(),
      status: 1,
      created_at: now,
      updated_at: now,
    })
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Failed to add landmark place');
  }

  return data as LandmarkPlace;
}

export async function deleteLandmarkPlace(_landmarkId: number, placeId: number): Promise<void> {
  const { error } = await supabase.from('landmark_places').delete().eq('id', placeId);
  if (error) {
    console.error('Failed to delete landmark place:', error.message);
  }
}

export async function uploadLandmarkPhoto(file: File): Promise<string> {
  return uploadLandmarkImage(file);
}
