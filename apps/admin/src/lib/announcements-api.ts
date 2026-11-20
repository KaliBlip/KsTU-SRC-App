import { supabase } from './supabase';
import type { Announcement } from '@kstu-src/shared';
import { ANNOUNCEMENT_CATEGORIES } from '@kstu-src/shared';
import { dispatchAnnouncementPush } from './push-service';

// In-memory starter data for development or when database is initially blank
const STARTER_ANNOUNCEMENTS: Announcement[] = [
  {
    id: 1128,
    title: 'IMPORTANT: End of Semester Examination Timetable & Verification Protocol',
    featured_image: 'announcement_img_2JJKo-1787951648.6561_.jpg',
    featured_image_min: 'min_img_2JJKo-1787951648.6561_.jpg',
    status: 1,
    views: 342,
    category_id: 1,
    category_name: 'Notice Board',
    pinned: true,
    push_sent_at: '2026-08-28T21:16:00.000Z',
    target_audience: 'all',
    created_at: '2026-08-28T21:14:08.000Z',
    updated_at: '2026-11-08T09:47:45.000Z',
    likes_count: 58,
    get_announcement_key_moments: [
      {
        id: 6112,
        announcement_id: 1128,
        image_sub_title: 'Examination Entry Requirements',
        image_description: 'All candidates must present a valid KsTU Student ID card and proof of biometric registration before entering examination halls.',
      },
      {
        id: 6113,
        announcement_id: 1128,
        image_sub_title: 'Sanctions on Malpractice',
        image_description: 'Any unauthorized materials, smartwatches, or mobile phones found in examination centers will lead to immediate cancellation of papers and council referral.',
      },
    ],
  },
  {
    id: 1129,
    title: 'KsTU SRC Needy Student Scholarship Fund 2026/2027 — Applications Now Open',
    featured_image: null,
    featured_image_min: null,
    status: 1,
    views: 1205,
    category_id: 4,
    category_name: 'SRC Welfare',
    pinned: true,
    push_sent_at: '2026-09-01T10:00:00.000Z',
    target_audience: 'all',
    created_at: '2026-09-01T09:30:00.000Z',
    updated_at: '2026-09-01T09:30:00.000Z',
    likes_count: 142,
    get_announcement_key_moments: [
      {
        id: 6114,
        announcement_id: 1129,
        image_sub_title: 'Eligibility Criteria',
        image_description: 'Open to registered Ghanaian students with a minimum GPA of 2.50 experiencing genuine financial hardship.',
      },
    ],
  },
  {
    id: 1130,
    title: 'Ashanti Hall Water Infrastructure Maintenance & Supply Schedule',
    featured_image: null,
    featured_image_min: null,
    status: 0, // Draft
    views: 15,
    category_id: 1,
    category_name: 'Notice Board',
    pinned: false,
    push_sent_at: null,
    target_audience: 'level',
    target_filter: 'Ashanti Hall Residents',
    created_at: '2026-11-15T14:20:00.000Z',
    updated_at: '2026-11-15T14:20:00.000Z',
    likes_count: 3,
    get_announcement_key_moments: [
      {
        id: 6115,
        announcement_id: 1130,
        image_sub_title: 'Pumping Schedule',
        image_description: 'Water will be available during designated morning and evening pumping hours while tank maintenance completes.',
      },
    ],
  },
];

let localCache = [...STARTER_ANNOUNCEMENTS];

export interface AnnouncementFilter {
  query?: string;
  categoryId?: number;
  status?: number; // 0 or 1
}

export async function getAnnouncements(filter?: AnnouncementFilter): Promise<Announcement[]> {
  try {
    let query = supabase
      .from('announcements')
      .select('*, get_announcement_key_moments:announcement_key_moments(*)')
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false });

    if (filter?.categoryId) {
      query = query.eq('category_id', filter.categoryId);
    }

    if (filter?.status !== undefined) {
      query = query.eq('status', filter.status);
    }

    if (filter?.query) {
      query = query.ilike('title', `%${filter.query}%`);
    }

    const { data, error } = await query;

    if (error || !data || data.length === 0) {
      // Filter local fallback
      return filterLocalAnnouncements(localCache, filter);
    }

    return data.map((item) => ({
      ...item,
      category_name: ANNOUNCEMENT_CATEGORIES.find((c) => c.id === item.category_id)?.name || 'General',
    }));
  } catch (err) {
    console.warn('Using local fallback for announcements:', err);
    return filterLocalAnnouncements(localCache, filter);
  }
}

function filterLocalAnnouncements(items: Announcement[], filter?: AnnouncementFilter): Announcement[] {
  let result = [...items];
  if (filter?.categoryId) {
    result = result.filter((i) => i.category_id === filter.categoryId);
  }
  if (filter?.status !== undefined) {
    result = result.filter((i) => i.status === filter.status);
  }
  if (filter?.query) {
    const q = filter.query.toLowerCase();
    result = result.filter((i) => i.title.toLowerCase().includes(q));
  }
  return result;
}

export async function getAnnouncementById(id: number): Promise<Announcement | null> {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, get_announcement_key_moments:announcement_key_moments(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      const found = localCache.find((item) => item.id === id);
      return found || null;
    }

    return {
      ...data,
      category_name: ANNOUNCEMENT_CATEGORIES.find((c) => c.id === data.category_id)?.name || 'General',
    };
  } catch {
    return localCache.find((item) => item.id === id) || null;
  }
}

export interface SaveAnnouncementInput {
  title: string;
  category_id: number;
  featured_image?: string | null;
  featured_image_min?: string | null;
  status: number;
  pinned: boolean;
  target_audience: 'all' | 'faculty' | 'department' | 'level';
  target_filter?: string | null;
  send_push?: boolean;
  moments: Array<{
    image_sub_title: string;
    image_description: string;
    image?: string | null;
  }>;
}

export async function saveAnnouncement(
  input: SaveAnnouncementInput,
  existingId?: number,
): Promise<{ success: boolean; id: number; pushDispatched?: boolean; error?: string }> {
  try {
    let id = existingId || Date.now();
    const isNew = !existingId;

    const nowIso = new Date().toISOString();
    const { data: authData } = await supabase.auth.getUser();
    const dbPayload = {
      title: input.title,
      category_id: input.category_id,
      featured_image: input.featured_image || '',
      featured_image_min: input.featured_image_min || input.featured_image || '',
      status: input.status,
      updated_at: nowIso,
    };

    if (isNew) {
      const { data, error } = await supabase
        .from('announcements')
        .insert({
          ...dbPayload,
          author_id: authData?.user?.id ?? null,
          views: 0,
          created_at: nowIso,
        })
        .select('id')
        .single();

      if (!error && data?.id) {
        id = Number(data.id);
        // Insert ordered key moments
        if (input.moments.length > 0) {
          await supabase.from('announcement_key_moments').insert(
            input.moments.map((m, idx) => ({
              announcement_id: id,
              sort_order: idx + 1,
              image_sub_title: m.image_sub_title,
              image_description: m.image_description,
              image: m.image || null,
            })),
          );
        }
      }
    } else {
      await supabase.from('announcements').update(dbPayload).eq('id', existingId);

      // Re-sync ordered key moments
      await supabase.from('announcement_key_moments').delete().eq('announcement_id', existingId);
      if (input.moments.length > 0) {
        await supabase.from('announcement_key_moments').insert(
          input.moments.map((m, idx) => ({
            announcement_id: existingId,
            sort_order: idx + 1,
            image_sub_title: m.image_sub_title,
            image_description: m.image_description,
            image: m.image || null,
          })),
        );
      }
    }

    // Update local cache
    const existingIndex = localCache.findIndex((i) => i.id === id);
    const categoryName = ANNOUNCEMENT_CATEGORIES.find((c) => c.id === input.category_id)?.name || 'General';

    const cacheItem: Announcement = {
      id,
      title: input.title,
      featured_image: input.featured_image || null,
      featured_image_min: input.featured_image_min || null,
      status: input.status,
      views: existingIndex >= 0 ? localCache[existingIndex].views : 0,
      category_id: input.category_id,
      category_name: categoryName,
      pinned: input.pinned,
      target_audience: input.target_audience,
      target_filter: input.target_filter || null,
      created_at: existingIndex >= 0 ? localCache[existingIndex].created_at : new Date().toISOString(),
      updated_at: new Date().toISOString(),
      get_announcement_key_moments: input.moments.map((m, idx) => ({
        id: idx + 1000,
        announcement_id: id,
        ...m,
      })),
    };

    if (existingIndex >= 0) {
      localCache[existingIndex] = cacheItem;
    } else {
      localCache.unshift(cacheItem);
    }

    // Dispatch push if requested and published
    let pushDispatched = false;
    if (input.send_push && input.status === 1) {
      const pushRes = await dispatchAnnouncementPush({
        announcement_id: id,
        title: input.title,
        body: input.moments[0]?.image_description || 'New official announcement posted by KsTU SRC.',
        category_id: input.category_id,
        image_url: input.featured_image_min,
        target_audience: input.target_audience,
        target_filter: input.target_filter,
      });
      pushDispatched = pushRes.success;
      if (pushDispatched) {
        cacheItem.push_sent_at = new Date().toISOString();
      }
    }

    return { success: true, id, pushDispatched };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Failed to save announcement';
    return { success: false, id: 0, error: message };
  }
}

export async function deleteAnnouncement(id: number): Promise<boolean> {
  try {
    await supabase.from('announcement_key_moments').delete().eq('announcement_id', id);
    await supabase.from('announcements').delete().eq('id', id);
    localCache = localCache.filter((item) => item.id !== id);
    return true;
  } catch {
    localCache = localCache.filter((item) => item.id !== id);
    return true;
  }
}

export async function toggleAnnouncementPublish(id: number, currentStatus: number): Promise<number> {
  const nextStatus = currentStatus === 1 ? 0 : 1;
  try {
    await supabase.from('announcements').update({ status: nextStatus }).eq('id', id);
  } catch (err) {
    console.warn('Database update failed, updating memory:', err);
  }

  const item = localCache.find((i) => i.id === id);
  if (item) {
    item.status = nextStatus;
  }
  return nextStatus;
}
