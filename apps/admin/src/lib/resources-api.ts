import { supabase } from './supabase';
import {
  MEDIA_FOLDERS,
  type CampusResource,
  type ResourceCategory,
} from '@kstu-src/shared';

const DEFAULT_RESOURCES_PUBLIC_URL =
  'https://pub-beb19c364f1b40aa883a00bf36d5ccbc.r2.dev';

export function resolveResourcePublicUrl(fileKey?: string | null): string | null {
  if (!fileKey) return null;
  if (/^https?:\/\//i.test(fileKey)) return fileKey;
  const base = (
    process.env.NEXT_PUBLIC_R2_RESOURCES_PUBLIC_URL || DEFAULT_RESOURCES_PUBLIC_URL
  ).replace(/\/+$/, '');
  const clean = fileKey.replace(/^\/+/, '');
  return clean.startsWith('resources/') ? `${base}/${clean}` : `${base}/resources/${clean}`;
}

export interface ResourcesFilter {
  category?: ResourceCategory | 'all';
  status?: number;
  query?: string;
}

export async function getCampusResources(filter?: ResourcesFilter): Promise<CampusResource[]> {
  try {
    let query = supabase
      .from('campus_resources')
      .select(
        '*, faculty:faculties(name), department:departments(name), program:programs(name)',
      )
      .order('is_featured', { ascending: false })
      .order('created_at', { ascending: false });

    if (filter?.category && filter.category !== 'all') {
      query = query.eq('category', filter.category);
    }
    if (filter?.status !== undefined) {
      query = query.eq('status', filter.status);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (error) console.error('Failed to load campus resources:', error.message);
      return [];
    }

    let mapped: CampusResource[] = data.map((row: Record<string, unknown>) => {
      const fac = row.faculty as { name?: string } | null;
      const dept = row.department as { name?: string } | null;
      const prog = row.program as { name?: string } | null;
      return {
        ...(row as unknown as CampusResource),
        id: Number(row.id),
        file_size: Number(row.file_size ?? 0),
        downloads: Number(row.downloads ?? 0),
        status: Number(row.status ?? 1),
        is_featured: Boolean(row.is_featured),
        faculty_name: fac?.name ?? null,
        department_name: dept?.name ?? null,
        program_name: prog?.name ?? null,
      };
    });

    if (filter?.query?.trim()) {
      const q = filter.query.toLowerCase();
      mapped = mapped.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          (r.description || '').toLowerCase().includes(q) ||
          (r.course_code || '').toLowerCase().includes(q) ||
          (r.course_title || '').toLowerCase().includes(q) ||
          (r.program_name || '').toLowerCase().includes(q) ||
          (r.department_name || '').toLowerCase().includes(q),
      );
    }

    return mapped;
  } catch (err) {
    console.error('Failed to load campus resources:', err);
    return [];
  }
}

export async function uploadResourceFile(file: File): Promise<{
  file_key: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  public_url: string | null;
  error?: string;
}> {
  const mimeType = file.type || 'application/pdf';
  const ext = file.name.split('.').pop()?.toLowerCase() || 'pdf';
  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/_{2,}/g, '_')
    .slice(0, 88);

  const { data: presign, error: presignErr } = await supabase.functions.invoke<{
    uploadUrl?: string;
    objectKey?: string;
    publicUrl?: string | null;
    error?: string;
  }>('r2-presign-upload', {
    body: {
      folder: MEDIA_FOLDERS.resources,
      fileName: safeName,
      contentType: mimeType,
      extension: ext,
    },
  });

  if (presignErr || !presign?.uploadUrl || !presign?.objectKey) {
    return {
      file_key: '',
      file_name: file.name,
      file_size: file.size,
      mime_type: mimeType,
      public_url: null,
      error: presign?.error || presignErr?.message || 'Failed to authorize R2 resource upload.',
    };
  }

  const putRes = await fetch(presign.uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': mimeType },
    body: file,
  });

  if (!putRes.ok) {
    return {
      file_key: '',
      file_name: file.name,
      file_size: file.size,
      mime_type: mimeType,
      public_url: null,
      error: `R2 upload failed (HTTP ${putRes.status}).`,
    };
  }

  return {
    file_key: presign.objectKey,
    file_name: file.name,
    file_size: file.size,
    mime_type: mimeType,
    public_url: presign.publicUrl ?? resolveResourcePublicUrl(presign.objectKey),
  };
}

export interface SaveResourceInput {
  title: string;
  description?: string | null;
  category: ResourceCategory;
  file_key: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  faculty_id?: number | null;
  department_id?: number | null;
  program_id?: number | null;
  course_code?: string | null;
  course_title?: string | null;
  academic_year?: string | null;
  level?: string | null;
  semester?: number | null;
  is_featured: boolean;
  status: number;
}

export async function saveCampusResource(
  input: SaveResourceInput,
  existingId?: number,
): Promise<{ success: boolean; error?: string }> {
  try {
    const now = new Date().toISOString();
    const { data: authData } = await supabase.auth.getUser();
    const payload = {
      title: input.title.trim(),
      description: input.description?.trim() || null,
      category: input.category,
      file_key: input.file_key,
      file_name: input.file_name,
      file_size: input.file_size,
      mime_type: input.mime_type || 'application/pdf',
      faculty_id: input.faculty_id || null,
      department_id: input.department_id || null,
      program_id: input.program_id || null,
      course_code: input.course_code?.trim().toUpperCase() || null,
      course_title: input.course_title?.trim() || null,
      academic_year: input.academic_year?.trim() || null,
      level: input.level || null,
      semester: input.semester || null,
      is_featured: input.is_featured,
      status: input.status,
      updated_at: now,
    };

    if (existingId) {
      const { error } = await supabase
        .from('campus_resources')
        .update(payload)
        .eq('id', existingId);
      if (error) return { success: false, error: error.message };
    } else {
      const { error } = await supabase.from('campus_resources').insert({
        ...payload,
        uploaded_by: authData?.user?.id ?? null,
        created_at: now,
      });
      if (error) return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err: unknown) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to save resource',
    };
  }
}

export async function toggleResourceStatus(id: number, currentStatus: number): Promise<number> {
  const nextStatus = currentStatus === 1 ? 0 : 1;
  const { error } = await supabase
    .from('campus_resources')
    .update({ status: nextStatus, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) {
    console.error('Failed to toggle resource status:', error.message);
    return currentStatus;
  }
  return nextStatus;
}

export async function deleteCampusResource(id: number): Promise<boolean> {
  const { error } = await supabase.from('campus_resources').delete().eq('id', id);
  if (error) {
    console.error('Failed to delete campus resource:', error.message);
    return false;
  }
  return true;
}

export function formatFileSize(bytes?: number | null): string {
  const b = Number(bytes ?? 0);
  if (!Number.isFinite(b) || b <= 0) return '—';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(1)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}
