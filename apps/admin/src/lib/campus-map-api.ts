import { supabase } from './supabase';
import { KSTU_CAMPUSES, MEDIA_FOLDERS, type CampusLandmark, type LandmarkPlace } from '@kstu-src/shared';

const STARTER_LANDMARKS: CampusLandmark[] = [
  {
    id: 48,
    campus_id: 1,
    campus: 'Main Campus (Amakom)',
    name: 'Ashanti Hall',
    img: 'landmark_img_FYKjq-1723568898.7117_.jpg',
    latitude: 6.691185,
    longitude: -1.610891,
    status: 1,
    places: [
      {
        id: 154,
        landmark_id: 48,
        name: "Porter's Lodge",
        status: 1,
        created_at: '2026-08-13T17:09:11.000Z',
        updated_at: '2026-08-13T17:09:11.000Z',
      },
      {
        id: 155,
        landmark_id: 48,
        name: 'TV Room',
        status: 1,
        created_at: '2026-08-13T17:09:11.000Z',
        updated_at: '2026-08-13T17:09:11.000Z',
      },
      {
        id: 156,
        landmark_id: 48,
        name: 'Store Room',
        status: 1,
        created_at: '2026-08-13T17:09:11.000Z',
        updated_at: '2026-08-13T17:09:11.000Z',
      },
      {
        id: 157,
        landmark_id: 48,
        name: 'JCR Common Hall',
        status: 1,
        created_at: '2026-08-13T17:09:11.000Z',
        updated_at: '2026-08-13T17:09:11.000Z',
      },
    ],
    created_at: '2026-08-13T17:08:18.000Z',
    updated_at: '2026-08-13T17:09:14.000Z',
  },
  {
    id: 45,
    campus_id: 1,
    campus: 'Main Campus (Amakom)',
    name: 'SRC BLOCK',
    img: 'landmark_img_H3aG9-1722947860.5763_.jpg',
    latitude: 6.691022,
    longitude: -1.611271,
    status: 1,
    places: [
      {
        id: 201,
        landmark_id: 45,
        name: 'SRC President Office',
        status: 1,
        created_at: '2026-08-06T12:37:40.000Z',
        updated_at: '2026-08-06T12:37:40.000Z',
      },
      {
        id: 202,
        landmark_id: 45,
        name: 'General Secretary & Secretariat',
        status: 1,
        created_at: '2026-08-06T12:37:40.000Z',
        updated_at: '2026-08-06T12:37:40.000Z',
      },
      {
        id: 203,
        landmark_id: 45,
        name: 'Welfare & Financial Aid Desk',
        status: 1,
        created_at: '2026-08-06T12:37:40.000Z',
        updated_at: '2026-08-06T12:37:40.000Z',
      },
    ],
    created_at: '2026-08-06T12:37:40.000Z',
    updated_at: '2026-08-06T12:42:08.000Z',
  },
  {
    id: 47,
    campus_id: 1,
    campus: 'Main Campus (Amakom)',
    name: 'GATE 3',
    img: 'landmark_img_EUhjK-1722949573.8632_.jpg',
    latitude: 6.691704,
    longitude: -1.610891,
    status: 1,
    places: [],
    created_at: '2026-08-06T13:06:13.000Z',
    updated_at: '2026-08-06T13:06:28.000Z',
  },
  {
    id: 46,
    campus_id: 1,
    campus: 'Main Campus (Amakom)',
    name: 'GYM & FITNESS CENTER',
    img: 'landmark_img_17XCs-1722949028.7616_.jpg',
    latitude: 6.690925,
    longitude: -1.611453,
    status: 1,
    places: [],
    created_at: '2026-08-06T12:57:08.000Z',
    updated_at: '2026-08-06T12:58:12.000Z',
  },
  {
    id: 43,
    campus_id: 1,
    campus: 'Main Campus (Amakom)',
    name: 'OLD GREAT HALL',
    img: 'landmark_img_3g7L9-1722947323.5866_.jpg',
    latitude: 6.691364,
    longitude: -1.611035,
    status: 1,
    places: [
      {
        id: 210,
        landmark_id: 43,
        name: 'Main Auditorium',
        status: 1,
        created_at: '2026-08-06T12:28:43.000Z',
        updated_at: '2026-08-06T12:28:43.000Z',
      },
    ],
    created_at: '2026-08-06T12:28:43.000Z',
    updated_at: '2026-08-06T12:29:12.000Z',
  },
  {
    id: 42,
    campus_id: 1,
    campus: 'Main Campus (Amakom)',
    name: 'LIBERTY HALL',
    img: 'landmark_img_fPXN4-1722947216.7194_.jpg',
    latitude: 6.691549,
    longitude: -1.610948,
    status: 1,
    places: [],
    created_at: '2026-08-06T12:26:56.000Z',
    updated_at: '2026-08-06T12:27:38.000Z',
  },
  {
    id: 16,
    campus_id: 2,
    campus: 'Adako Jachie Campus',
    name: 'GETFUND HALL',
    img: 'landmark_img_SyCu5-1722011725.4355_.jpg',
    latitude: 6.728297,
    longitude: -1.492515,
    status: 1,
    places: [
      {
        id: 301,
        landmark_id: 16,
        name: 'Lecture Hall A1',
        status: 1,
        created_at: '2026-07-26T16:35:25.000Z',
        updated_at: '2026-07-26T16:35:25.000Z',
      },
      {
        id: 302,
        landmark_id: 16,
        name: 'Adako Student Study Lounge',
        status: 1,
        created_at: '2026-07-26T16:35:25.000Z',
        updated_at: '2026-07-26T16:35:25.000Z',
      },
    ],
    created_at: '2026-07-26T16:35:25.000Z',
    updated_at: '2026-07-26T16:37:30.000Z',
  },
  {
    id: 15,
    campus_id: 2,
    campus: 'Adako Jachie Campus',
    name: 'POLICE POST',
    img: 'landmark_img_elE1V-1722011245.678_.jpg',
    latitude: 6.726807,
    longitude: -1.491108,
    status: 1,
    places: [],
    created_at: '2026-07-26T16:27:25.000Z',
    updated_at: '2026-07-26T19:14:35.000Z',
  },
  {
    id: 13,
    campus_id: 2,
    campus: 'Adako Jachie Campus',
    name: 'ENGINEERING WORKSHOP',
    img: 'landmark_img_LxUJF-1722009636.2715_.jpg',
    latitude: 6.728021,
    longitude: -1.49137,
    status: 1,
    places: [],
    created_at: '2026-07-26T16:00:36.000Z',
    updated_at: '2026-07-26T16:04:23.000Z',
  },
  {
    id: 11,
    campus_id: 2,
    campus: 'Adako Jachie Campus',
    name: 'FABNET BLOCK',
    img: 'landmark_img_cKGCs-1722008257.0262_.jpg',
    latitude: 6.728541,
    longitude: -1.491953,
    status: 1,
    places: [],
    created_at: '2026-07-26T15:37:37.000Z',
    updated_at: '2026-07-26T15:46:21.000Z',
  },
];

let localLandmarks = [...STARTER_LANDMARKS];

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

    if (error || !data || data.length === 0) {
      return filterLandmarksLocal(localLandmarks, filter);
    }

    const mapped: CampusLandmark[] = data.map((row: Record<string, unknown>) => ({
      ...(row as unknown as CampusLandmark),
      latitude: Number(row.latitude),
      longitude: Number(row.longitude),
      campus:
        KSTU_CAMPUSES.find((c) => c.id === Number(row.campus_id))?.name || 'Main Campus (Amakom)',
    }));

    return filterLandmarksLocal(mapped, { query: filter?.query });
  } catch {
    return filterLandmarksLocal(localLandmarks, filter);
  }
}

function filterLandmarksLocal(
  items: CampusLandmark[],
  filter?: LandmarkFilter,
): CampusLandmark[] {
  let result = [...items];
  if (filter?.campusId && filter.campusId !== 'all') {
    result = result.filter((l) => l.campus_id === filter.campusId);
  }
  if (filter?.query) {
    const q = filter.query.toLowerCase();
    result = result.filter(
      (l) =>
        l.name.toLowerCase().includes(q) ||
        l.places?.some((p) => p.name.toLowerCase().includes(q)),
    );
  }
  return result;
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
    const campusName =
      KSTU_CAMPUSES.find((c) => c.id === input.campus_id)?.name || 'Main Campus (Amakom)';

    if (existingId) {
      await supabase
        .from('campus_landmarks')
        .update({ ...input, updated_at: now })
        .eq('id', existingId);

      localLandmarks = localLandmarks.map((l) =>
        l.id === existingId
          ? {
              ...l,
              ...input,
              campus: campusName,
              img: input.img ?? l.img,
              updated_at: now,
            }
          : l,
      );
    } else {
      const newId = Date.now();
      await supabase.from('campus_landmarks').insert({
        ...input,
        created_at: now,
        updated_at: now,
      });

      localLandmarks.unshift({
        id: newId,
        ...input,
        img: input.img || null,
        campus: campusName,
        places: [],
        created_at: now,
        updated_at: now,
      });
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
    await supabase.from('campus_landmarks').delete().eq('id', id);
  } catch {
    // fallback to local memory
  }
  localLandmarks = localLandmarks.filter((l) => l.id !== id);
  return true;
}

export async function addLandmarkPlace(
  landmarkId: number,
  placeName: string,
): Promise<LandmarkPlace> {
  const now = new Date().toISOString();
  const newPlace: LandmarkPlace = {
    id: Date.now(),
    landmark_id: landmarkId,
    name: placeName.trim(),
    status: 1,
    created_at: now,
    updated_at: now,
  };

  try {
    await supabase.from('landmark_places').insert({
      landmark_id: landmarkId,
      name: newPlace.name,
      status: 1,
      created_at: now,
      updated_at: now,
    });
  } catch {
    // fallback to local memory
  }

  localLandmarks = localLandmarks.map((l) =>
    l.id === landmarkId
      ? { ...l, places: [...(l.places || []), newPlace], updated_at: now }
      : l,
  );

  return newPlace;
}

export async function deleteLandmarkPlace(landmarkId: number, placeId: number): Promise<void> {
  try {
    await supabase.from('landmark_places').delete().eq('id', placeId);
  } catch {
    // fallback to local memory
  }

  localLandmarks = localLandmarks.map((l) =>
    l.id === landmarkId
      ? { ...l, places: (l.places || []).filter((p) => p.id !== placeId) }
      : l,
  );
}

export async function uploadLandmarkPhoto(file: File): Promise<string> {
  const ext = file.name.split('.').pop() || 'webp';
  const objectKey = `landmark_img_${Math.random().toString(36).slice(2, 8)}-${Date.now()}.${ext}`;
  try {
    await supabase.storage
      .from(MEDIA_FOLDERS.landmarks)
      .upload(objectKey, file, { upsert: true });
  } catch {
    // fallback to generated object key
  }
  return objectKey;
}
