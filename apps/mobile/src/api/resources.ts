import { RESOURCES_BASE_URL } from '@/config/env';
import { supabase } from '@/lib/supabase';

export type ResourceCategory = 'past_questions' | 'legal' | 'timetables' | 'other';

export interface CampusResource {
  id: number;
  title: string;
  description: string | null;
  category: ResourceCategory;
  file_key: string;
  file_name: string;
  file_size: number;
  mime_type: string;
  faculty_id: number | null;
  department_id: number | null;
  program_id: number | null;
  course_code: string | null;
  course_title: string | null;
  academic_year: string | null;
  level: string | null;
  semester: number | null;
  is_featured: boolean;
  downloads: number;
  status: number;
  created_at: string;
  updated_at: string;
  faculty_name?: string | null;
  department_name?: string | null;
  program_name?: string | null;
}

export interface ResourcesQueryParams {
  category?: ResourceCategory | 'all';
  categories?: ResourceCategory[];
  featuredOnly?: boolean;
  programId?: number | null;
  level?: string | null;
  semester?: number | null;
  search?: string;
}

export function resolveResourceFileUrl(fileKey?: string | null): string {
  if (!fileKey) return '';
  if (/^https?:\/\//i.test(fileKey)) return fileKey;
  const clean = fileKey.replace(/^\/+/, '');
  return clean.startsWith('resources/')
    ? `${RESOURCES_BASE_URL}/${clean}`
    : `${RESOURCES_BASE_URL}/resources/${clean}`;
}

export function formatResourceSize(bytes?: number | null): string {
  const b = Number(bytes ?? 0);
  if (!Number.isFinite(b) || b <= 0) return 'PDF';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export async function fetchCampusResources(
  params?: ResourcesQueryParams,
): Promise<CampusResource[]> {
  let query = supabase
    .from('campus_resources')
    .select(
      '*, faculty:faculties(name), department:departments(name), program:programs(name)',
    )
    .eq('status', 1)
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false });

  if (params?.categories && params.categories.length > 0) {
    query = query.in('category', params.categories);
  } else if (params?.category && params.category !== 'all') {
    query = query.eq('category', params.category);
  }

  if (params?.featuredOnly) {
    query = query.eq('is_featured', true);
  }
  if (params?.programId) {
    query = query.eq('program_id', params.programId);
  }
  if (params?.level) {
    query = query.eq('level', params.level);
  }
  if (params?.semester) {
    query = query.eq('semester', params.semester);
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(error.message || 'Failed to load campus resources');
  }

  let rows: CampusResource[] = (data ?? []).map((row: Record<string, unknown>) => {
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

  if (params?.search?.trim()) {
    const q = params.search.trim().toLowerCase();
    rows = rows.filter(
      (r) =>
        r.title.toLowerCase().includes(q) ||
        (r.description ?? '').toLowerCase().includes(q) ||
        (r.course_code ?? '').toLowerCase().includes(q) ||
        (r.course_title ?? '').toLowerCase().includes(q) ||
        (r.program_name ?? '').toLowerCase().includes(q) ||
        (r.department_name ?? '').toLowerCase().includes(q) ||
        (r.academic_year ?? '').toLowerCase().includes(q),
    );
  }

  return rows;
}

export async function incrementResourceDownloads(id: number): Promise<void> {
  await supabase.rpc('increment_resource_downloads', { p_id: id });
}
