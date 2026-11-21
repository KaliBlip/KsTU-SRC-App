import { supabase } from './supabase';
import type {
  Faculty,
  Department,
  AcademicProgram,
  StudentProfileRecord,
  ExecutiveStaffRecord,
  AuditLogEntry,
} from '@kstu-src/shared';

function deriveShortCode(name: string): string {
  const parenMatch = name.match(/\(([A-Za-z0-9]+)\)/);
  if (parenMatch) return parenMatch[1].toUpperCase();
  const words = name
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['and', 'the', 'for', 'of', 'in'].includes(w.toLowerCase()));
  return (words.map((w) => w[0]).join('') || name.slice(0, 4)).toUpperCase().slice(0, 8);
}

function inferDegreeType(name: string): 'BTech' | 'HND' | 'MTech' | 'Diploma' {
  const lower = name.toLowerCase();
  if (lower.startsWith('mtech') || lower.includes('master')) return 'MTech';
  if (lower.startsWith('hnd')) return 'HND';
  if (lower.startsWith('diploma')) return 'Diploma';
  return 'BTech';
}

// =========================================================
// ACADEMIC REGISTRY CRUD
// =========================================================
export async function getFaculties(): Promise<Faculty[]> {
  try {
    const { data, error } = await supabase
      .from('faculties')
      .select('*')
      .order('name', { ascending: true });
    if (error || !data) {
      if (error) console.error('Failed to load faculties:', error.message);
      return [];
    }
    return data.map((row: Record<string, unknown>) => ({
      id: Number(row.id),
      name: String(row.name || ''),
      code: String(row.code || deriveShortCode(String(row.name || ''))),
      status: Number(row.status ?? 1),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
    }));
  } catch (err) {
    console.error('Failed to load faculties:', err);
    return [];
  }
}

export async function saveFaculty(input: { name: string; code: string }): Promise<Faculty> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('faculties')
    .insert({ name: input.name.trim() })
    .select('id, created_at, updated_at')
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || 'Failed to save faculty');
  }

  return {
    id: Number(data.id),
    name: input.name.trim(),
    code: input.code.trim().toUpperCase() || deriveShortCode(input.name.trim()),
    status: 1,
    created_at: String(data.created_at || now),
    updated_at: String(data.updated_at || now),
  };
}

export async function getDepartments(): Promise<Department[]> {
  try {
    const { data, error } = await supabase
      .from('departments')
      .select('*, faculty:faculties(name)')
      .order('name', { ascending: true });
    if (error || !data) {
      if (error) console.error('Failed to load departments:', error.message);
      return [];
    }
    return data.map((row: Record<string, unknown>) => ({
      id: Number(row.id),
      faculty_id: Number(row.faculty_id),
      name: String(row.name || ''),
      code: String(row.code || deriveShortCode(String(row.name || ''))),
      status: Number(row.status ?? 1),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
      faculty_name: (row.faculty as { name?: string } | null)?.name || 'KsTU Faculty',
    }));
  } catch (err) {
    console.error('Failed to load departments:', err);
    return [];
  }
}

export async function saveDepartment(input: {
  faculty_id: number;
  name: string;
  code: string;
}): Promise<Department> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('departments')
    .insert({
      faculty_id: input.faculty_id,
      name: input.name.trim(),
    })
    .select('id, created_at, updated_at, faculty:faculties(name)')
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || 'Failed to save department');
  }

  const facultyRel = data.faculty as { name?: string } | null;
  return {
    id: Number(data.id),
    faculty_id: input.faculty_id,
    faculty_name: facultyRel?.name || 'KsTU Faculty',
    name: input.name.trim(),
    code: input.code.trim().toUpperCase() || deriveShortCode(input.name.trim()),
    status: 1,
    created_at: String(data.created_at || now),
    updated_at: String(data.updated_at || now),
  };
}

export async function getPrograms(): Promise<AcademicProgram[]> {
  try {
    const { data, error } = await supabase
      .from('programs')
      .select('*, department:departments(name, faculty:faculties(name))')
      .order('name', { ascending: true });
    if (error || !data) {
      if (error) console.error('Failed to load programs:', error.message);
      return [];
    }
    return data.map((row: Record<string, unknown>) => {
      const dept = row.department as { name?: string; faculty?: { name?: string } | null } | null;
      const name = String(row.name || '');
      const degree = inferDegreeType(name);
      return {
        id: Number(row.id),
        department_id: Number(row.department_id),
        name,
        degree_type: degree,
        duration_years: degree === 'BTech' ? 4 : degree === 'HND' ? 3 : 2,
        status: Number(row.status ?? 1),
        created_at: String(row.created_at || ''),
        updated_at: String(row.updated_at || ''),
        department_name: dept?.name || 'KsTU Department',
        faculty_name: dept?.faculty?.name || 'KsTU Faculty',
      };
    });
  } catch (err) {
    console.error('Failed to load programs:', err);
    return [];
  }
}

export async function saveProgram(input: {
  department_id: number;
  name: string;
  degree_type: 'BTech' | 'HND' | 'MTech' | 'Diploma';
  duration_years: number;
}): Promise<AcademicProgram> {
  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('programs')
    .insert({
      department_id: input.department_id,
      name: input.name.trim(),
    })
    .select('id, created_at, updated_at, department:departments(name, faculty:faculties(name))')
    .single();

  if (error || !data?.id) {
    throw new Error(error?.message || 'Failed to save programme');
  }

  const dept = data.department as { name?: string; faculty?: { name?: string } | null } | null;
  return {
    id: Number(data.id),
    department_id: input.department_id,
    department_name: dept?.name || 'KsTU Department',
    faculty_name: dept?.faculty?.name || 'KsTU Faculty',
    name: input.name.trim(),
    degree_type: input.degree_type,
    duration_years: input.duration_years,
    status: 1,
    created_at: String(data.created_at || now),
    updated_at: String(data.updated_at || now),
  };
}

export async function getStudentDirectory(query?: string): Promise<StudentProfileRecord[]> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, name, email, index_no, phone, current_level, role, microsoft_oid, created_at, faculties(name), departments(name), programs(name)',
      )
      .eq('role', 'student')
      .order('created_at', { ascending: false })
      .limit(200);

    if (error || !data) {
      if (error) console.error('Failed to load student directory:', error.message);
      return [];
    }

    let result: StudentProfileRecord[] = data.map((row: Record<string, unknown>) => {
      const fac = row.faculties as { name?: string } | null;
      const dept = row.departments as { name?: string } | null;
      const prog = row.programs as { name?: string } | null;
      const lvl = String(row.current_level || '100');
      const normalizedLvl = (['100', '200', '300', '400'].includes(lvl) ? lvl : '100') as
        | '100'
        | '200'
        | '300'
        | '400';
      return {
        id: String(row.id),
        full_name: String(row.name || 'KsTU Student'),
        email: String(row.email || ''),
        index_no: String(row.index_no || '—'),
        contact: String(row.phone || '—'),
        faculty_name: fac?.name || 'Unassigned Faculty',
        department_name: dept?.name || 'Unassigned Department',
        program_name: prog?.name || 'Unassigned Programme',
        current_level: normalizedLvl,
        role: (row.role as 'student' | 'exec' | 'admin') || 'student',
        microsoft_oid: (row.microsoft_oid as string | null) ?? null,
        created_at: String(row.created_at || ''),
      };
    });

    if (query?.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        (s) =>
          s.full_name.toLowerCase().includes(q) ||
          s.index_no.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.department_name.toLowerCase().includes(q) ||
          s.program_name.toLowerCase().includes(q),
      );
    }

    return result;
  } catch (err) {
    console.error('Failed to load student directory:', err);
    return [];
  }
}

// =========================================================
// EXECUTIVE HANDOVER (manage-exec-role Edge Function)
// =========================================================
// KsTU academic years start in August.
export function currentAcademicYear(now: Date = new Date()): string {
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${start + 1}`;
}

export async function getExecutiveRoster(): Promise<ExecutiveStaffRecord[]> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, role, status, last_seen, created_at')
      .in('role', ['exec', 'admin'])
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.error('Failed to load executive roster:', error.message);
      return [];
    }

    return data.map((row: Record<string, unknown>) => ({
      id: String(row.id),
      full_name: String(row.name || 'SRC Executive'),
      email: String(row.email || ''),
      portfolio: row.role === 'admin' ? 'System Super Admin' : 'SRC Executive Officer',
      academic_year: currentAcademicYear(),
      role: row.role === 'admin' ? 'admin' : 'exec',
      status: Number(row.status ?? 1) === 0 ? 'revoked' : 'active',
      last_sign_in_at: (row.last_seen as string | null) ?? null,
      created_at: String(row.created_at || ''),
    }));
  } catch (err) {
    console.error('Failed to load executive roster:', err);
    return [];
  }
}

export async function inviteExecutiveOfficer(input: {
  full_name: string;
  email: string;
  portfolio: string;
  role: 'exec' | 'admin';
  academic_year: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      error?: string;
      message?: string;
    }>('manage-exec-role', {
      body: {
        action: 'invite_exec',
        ...input,
      },
    });
    if (error || data?.error) {
      return {
        success: false,
        message: data?.error || error?.message || 'Failed to invite executive.',
      };
    }
    return {
      success: true,
      message:
        data?.message ||
        `Invitation dispatched to ${input.email.trim().toLowerCase()} (${input.role.toUpperCase()}).`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to invite executive.',
    };
  }
}

export async function updateExecutiveRoleOrStatus(
  id: string,
  updates: { role?: 'exec' | 'admin'; status?: 'active' | 'revoked' },
): Promise<{ success: boolean; message: string }> {
  const roster = await getExecutiveRoster();
  const target = roster.find((e) => e.id === id);
  if (!target) {
    return { success: false, message: 'Executive account not found.' };
  }

  // Last-Admin Lockout Protection Guard
  const activeAdmins = roster.filter((e) => e.role === 'admin' && e.status === 'active');
  if (
    target.role === 'admin' &&
    target.status === 'active' &&
    activeAdmins.length <= 1 &&
    (updates.role === 'exec' || updates.status === 'revoked')
  ) {
    return {
      success: false,
      message:
        'LOCKOUT PROTECTION: Cannot demote or revoke the last remaining active Super Admin. Promote an incoming admin first.',
    };
  }

  try {
    const edgeAction =
      updates.status === 'revoked'
        ? 'revoke_exec'
        : updates.status === 'active'
          ? 'restore_exec'
          : 'update_role';

    const { data, error } = await supabase.functions.invoke<{
      error?: string;
      message?: string;
    }>('manage-exec-role', {
      body: {
        action: edgeAction,
        user_id: id,
        role: updates.role ?? target.role,
      },
    });

    if (error || data?.error) {
      return {
        success: false,
        message: data?.error || error?.message || 'Failed to update executive role.',
      };
    }

    return {
      success: true,
      message:
        data?.message ||
        `Updated ${target.full_name} (${(updates.role ?? target.role).toUpperCase()} • ${(updates.status ?? target.status).toUpperCase()}).`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to update executive role.',
    };
  }
}

// =========================================================
// APPEND-ONLY SECURITY AUDIT LOGS
// =========================================================
export async function getAuditLogs(filter?: {
  table?: string;
  action?: string;
  query?: string;
}): Promise<AuditLogEntry[]> {
  try {
    let query = supabase
      .from('audit_logs')
      .select('*, actor:profiles!audit_logs_actor_id_fkey(name, email)')
      .order('created_at', { ascending: false })
      .limit(100);

    if (filter?.table && filter.table !== 'all') {
      query = query.eq('table_name', filter.table);
    }
    if (filter?.action && filter.action !== 'all') {
      query = query.eq('action', filter.action);
    }

    const { data, error } = await query;
    if (error || !data) {
      if (error) console.error('Failed to load audit logs:', error.message);
      return [];
    }

    let mapped: AuditLogEntry[] = data.map((row: Record<string, unknown>) => {
      const actor = row.actor as { name?: string; email?: string } | null;
      return {
        id: Number(row.id),
        actor_id: (row.actor_id as string) || null,
        actor_name: actor?.name || (row.actor_name as string) || 'SRC Executive',
        actor_email: actor?.email || (row.actor_email as string) || 'executive@src-kstu.com',
        table_name: String(row.table_name),
        record_id: String(row.record_id),
        action: (row.action as 'INSERT' | 'UPDATE' | 'DELETE') || 'UPDATE',
        old_data: (row.old_data as Record<string, unknown>) || null,
        new_data: (row.new_data as Record<string, unknown>) || null,
        created_at: String(row.created_at),
      };
    });

    if (filter?.query?.trim()) {
      const q = filter.query.toLowerCase();
      mapped = mapped.filter(
        (l) =>
          (l.actor_name || '').toLowerCase().includes(q) ||
          (l.actor_email || '').toLowerCase().includes(q) ||
          l.table_name.toLowerCase().includes(q) ||
          l.record_id.toLowerCase().includes(q) ||
          JSON.stringify(l.new_data || {}).toLowerCase().includes(q),
      );
    }

    return mapped;
  } catch (err) {
    console.error('Failed to load audit logs:', err);
    return [];
  }
}
