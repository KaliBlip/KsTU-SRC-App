import { supabase } from './supabase';
import { ANNOUNCEMENT_CATEGORIES, type Announcement } from '@kstu-src/shared';
import { dispatchAnnouncementPush } from './push-service';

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

    if (error || !data) {
      if (error) console.error('Failed to load announcements:', error.message);
      return [];
    }

    return data.map((item) => ({
      ...item,
      category_name:
        ANNOUNCEMENT_CATEGORIES.find((c) => c.id === item.category_id)?.name || 'General',
    }));
  } catch (err) {
    console.error('Failed to load announcements:', err);
    return [];
  }
}

export async function getAnnouncementById(id: number): Promise<Announcement | null> {
  try {
    const { data, error } = await supabase
      .from('announcements')
      .select('*, get_announcement_key_moments:announcement_key_moments(*)')
      .eq('id', id)
      .maybeSingle();

    if (error || !data) {
      if (error) console.error('Failed to load announcement:', error.message);
      return null;
    }

    return {
      ...data,
      category_name:
        ANNOUNCEMENT_CATEGORIES.find((c) => c.id === data.category_id)?.name || 'General',
    };
  } catch (err) {
    console.error('Failed to load announcement:', err);
    return null;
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
  target_faculty_id?: number | null;
  target_dept_id?: number | null;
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
    let id = existingId || 0;
    const isNew = !existingId;
    const nowIso = new Date().toISOString();
    const { data: authData } = await supabase.auth.getUser();

    const dbAudience =
      input.target_audience === 'faculty' || input.target_audience === 'department'
        ? input.target_audience
        : 'all';

    const dbPayload = {
      title: input.title,
      category_id: input.category_id,
      featured_image: input.featured_image || '',
      featured_image_min: input.featured_image_min || input.featured_image || '',
      status: input.status,
      target_audience: dbAudience,
      target_faculty_id: dbAudience !== 'all' ? (input.target_faculty_id ?? null) : null,
      target_dept_id: dbAudience === 'department' ? (input.target_dept_id ?? null) : null,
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

      if (error || !data?.id) {
        return {
          success: false,
          id: 0,
          error: error?.message || 'Failed to create announcement in Supabase.',
        };
      }

      id = Number(data.id);
      if (input.moments.length > 0) {
        const { error: momentsError } = await supabase.from('announcement_key_moments').insert(
          input.moments.map((m, idx) => ({
            announcement_id: id,
            sort_order: idx + 1,
            image_sub_title: m.image_sub_title,
            image_description: m.image_description,
            image: m.image || null,
          })),
        );
        if (momentsError) {
          return { success: false, id, error: momentsError.message };
        }
      }
    } else {
      const { error: updateError } = await supabase
        .from('announcements')
        .update(dbPayload)
        .eq('id', existingId);

      if (updateError) {
        return { success: false, id: existingId, error: updateError.message };
      }

      await supabase.from('announcement_key_moments').delete().eq('announcement_id', existingId);
      if (input.moments.length > 0) {
        const { error: momentsError } = await supabase.from('announcement_key_moments').insert(
          input.moments.map((m, idx) => ({
            announcement_id: existingId,
            sort_order: idx + 1,
            image_sub_title: m.image_sub_title,
            image_description: m.image_description,
            image: m.image || null,
          })),
        );
        if (momentsError) {
          return { success: false, id: existingId, error: momentsError.message };
        }
      }
    }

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
    const { error } = await supabase.from('announcements').delete().eq('id', id);
    if (error) {
      console.error('Failed to delete announcement:', error.message);
      return false;
    }
    return true;
  } catch (err) {
    console.error('Failed to delete announcement:', err);
    return false;
  }
}

export async function toggleAnnouncementPublish(id: number, currentStatus: number): Promise<number> {
  const nextStatus = currentStatus === 1 ? 0 : 1;
  const { error } = await supabase
    .from('announcements')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Failed to update announcement status:', error.message);
    return currentStatus;
  }
  return nextStatus;
}
