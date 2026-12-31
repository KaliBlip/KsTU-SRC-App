import { supabase } from './supabase';
import {
  levelCountForProgramType,
  type AdminModuleKey,
  type Faculty,
  type Department,
  type AcademicProgram,
  type ProgramType,
  type StaffRole,
  type StudentProfileRecord,
  type ExecutiveStaffRecord,
  type ExecRoleRequest,
  type AuditLogEntry,
} from '@kstu-src/shared';

function deriveShortCode(name: string): string {
  const parenMatch = name.match(/\(([A-Za-z0-9]+)\)/);
  if (parenMatch) return parenMatch[1].toUpperCase();
  const words = name
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['and', 'the', 'for', 'of', 'in'].includes(w.toLowerCase()));
  return (words.map((w) => w[0]).join('') || name.slice(0, 4)).toUpperCase().slice(0, 8);
}

function inferProgramType(name: string): ProgramType {
  const lower = name.toLowerCase();
  if (/(^|\s)pre[-\s]?eng/.test(lower)) return 'PRE-ENGINEERING';
  if (/(^|\s)diploma\b/.test(lower)) return 'DIPLOMA';
  if (/(^|\s)hnd\b/.test(lower)) return 'HND';
  if (/(^|\s)b\.?\s*eng\b/.test(lower)) return 'B.ENG';
  return 'B.TECH';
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
      const rawType = typeof row.program_type === 'string' && row.program_type.trim()
        ? (row.program_type.trim().toUpperCase() as ProgramType)
        : inferProgramType(name);
      const rawCount = Number(row.level_count);
      const levelCount = ([1, 3, 4].includes(rawCount)
        ? rawCount
        : levelCountForProgramType(rawType)) as 1 | 3 | 4;
      return {
        id: Number(row.id),
        department_id: Number(row.department_id),
        name,
        program_type: rawType,
        level_count: levelCount,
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
  program_type: ProgramType;
}): Promise<AcademicProgram> {
  const now = new Date().toISOString();
  const levelCount = levelCountForProgramType(input.program_type);
  const { data, error } = await supabase
    .from('programs')
    .insert({
      department_id: input.department_id,
      name: input.name.trim(),
      program_type: input.program_type,
      level_count: levelCount,
    })
    .select(
      'id, program_type, level_count, created_at, updated_at, department:departments(name, faculty:faculties(name))',
    )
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
    program_type: (data.program_type as ProgramType) || input.program_type,
    level_count: (Number(data.level_count) || levelCount) as 1 | 3 | 4,
    status: 1,
    created_at: String(data.created_at || now),
    updated_at: String(data.updated_at || now),
  };
}

export async function getStudentDirectory(query?: string): Promise<StudentProfileRecord[]> {
  try {
    let builder = supabase
      .from('profiles')
      .select(
        'id, name, email, index_no, phone, current_level, role, microsoft_oid, program_id, created_at, faculties(name), departments(name), programs(name)',
      )
      .eq('role', 'student')
      .order('created_at', { ascending: false })
      .limit(200);

    const trimmed = query?.trim();
    if (trimmed) {
      const escaped = trimmed.replace(/[%_,]/g, '');
      if (escaped) {
        builder = builder.or(
          `name.ilike.%${escaped}%,index_no.ilike.%${escaped}%,email.ilike.%${escaped}%`,
        );
      }
    }

    const { data, error } = await builder;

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
        program_id: row.program_id ? Number(row.program_id) : null,
        program_name: prog?.name || 'Unassigned Programme',
        current_level: normalizedLvl,
        role: (row.role as StudentProfileRecord['role']) || 'student',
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
// EXECUTIVE HANDOVER & ROLE MANAGEMENT (manage-exec-role)
// =========================================================
const VALID_STAFF_ROLES = new Set<StaffRole>([
  'admin',
  'exec',
  'faculty_exec',
  'dept_exec',
  'program_exec',
]);

// KsTU academic years start in August.
export function currentAcademicYear(now: Date = new Date()): string {
  const start = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1;
  return `${start}/${start + 1}`;
}

export async function getExecutiveRoster(): Promise<ExecutiveStaffRecord[]> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select(
        'id, name, email, role, previous_role, portfolio, academic_year, faculty_id, dept_id, program_id, exec_level, current_level, permissions, status, revoked_at, last_seen, created_at, faculty:faculties(name), department:departments(name), program:programs(name)',
      )
      .or('role.in.(admin,exec,faculty_exec,dept_exec,program_exec),revoked_at.not.is.null')
      .order('created_at', { ascending: false });

    if (error || !data) {
      if (error) console.error('Failed to load executive roster:', error.message);
      return [];
    }

    return data.map((row: Record<string, unknown>) => {
      const fac = row.faculty as { name?: string } | null;
      const dept = row.department as { name?: string } | null;
      const prog = row.program as { name?: string } | null;
      const rawRole = String(row.role || 'exec');
      const prevRole = row.previous_role ? String(row.previous_role) : null;
      const isRevoked =
        Boolean(row.revoked_at) ||
        Number(row.status ?? 1) === 0 ||
        !VALID_STAFF_ROLES.has(rawRole as StaffRole);

      const displayRole: StaffRole = VALID_STAFF_ROLES.has(rawRole as StaffRole)
        ? (rawRole as StaffRole)
        : prevRole && VALID_STAFF_ROLES.has(prevRole as StaffRole)
          ? (prevRole as StaffRole)
          : 'exec';

      return {
        id: String(row.id),
        full_name: String(row.name || 'SRC Executive'),
        email: String(row.email || ''),
        portfolio:
          String(row.portfolio || '').trim() ||
          (displayRole === 'admin'
            ? 'System Super Admin'
            : displayRole === 'faculty_exec'
              ? 'Faculty Executive'
              : displayRole === 'dept_exec'
                ? 'Department Executive'
                : displayRole === 'program_exec'
                  ? 'Program Executive'
                  : 'SRC Executive Officer'),
        academic_year: String(row.academic_year || currentAcademicYear()),
        role: displayRole,
        previous_role:
          prevRole && VALID_STAFF_ROLES.has(prevRole as StaffRole)
            ? (prevRole as StaffRole)
            : null,
        faculty_id: row.faculty_id ? Number(row.faculty_id) : null,
        faculty_name: fac?.name ?? null,
        dept_id: row.dept_id ? Number(row.dept_id) : null,
        dept_name: dept?.name ?? null,
        program_id: row.program_id ? Number(row.program_id) : null,
        program_name: prog?.name ?? null,
        exec_level:
          (row.exec_level as string | null) ??
          (displayRole === 'program_exec' ? ((row.current_level as string | null) ?? null) : null),
        permissions: Array.isArray(row.permissions)
          ? (row.permissions as AdminModuleKey[])
          : null,
        status: isRevoked ? 'revoked' : 'active',
        revoked_at: (row.revoked_at as string | null) ?? null,
        last_sign_in_at: (row.last_seen as string | null) ?? null,
        created_at: String(row.created_at || ''),
      };
    });
  } catch (err) {
    console.error('Failed to load executive roster:', err);
    return [];
  }
}

export interface SaveExecutiveInput {
  full_name: string;
  email: string;
  portfolio: string;
  role: StaffRole;
  academic_year: string;
  faculty_id?: number | null;
  dept_id?: number | null;
  program_id?: number | null;
  exec_level?: string | null;
  permissions?: AdminModuleKey[] | null;
}

export async function inviteExecutiveOfficer(
  input: SaveExecutiveInput,
): Promise<{ success: boolean; message: string }> {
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

export async function updateExecutiveOfficer(
  id: string,
  input: Partial<Omit<SaveExecutiveInput, 'email'>>,
): Promise<{ success: boolean; message: string }> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      error?: string;
      message?: string;
    }>('manage-exec-role', {
      body: {
        action: 'update_exec',
        user_id: id,
        ...input,
      },
    });
    if (error || data?.error) {
      return {
        success: false,
        message: data?.error || error?.message || 'Failed to update executive.',
      };
    }
    return {
      success: true,
      message: data?.message || 'Executive role and permissions updated.',
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to update executive.',
    };
  }
}

export async function updateExecutiveRoleOrStatus(
  id: string,
  updates: { role?: StaffRole; status?: 'active' | 'revoked' },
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
    ((updates.role && updates.role !== 'admin') || updates.status === 'revoked')
  ) {
    return {
      success: false,
      message:
        'Cannot demote or revoke the last remaining active Super Admin. Promote an incoming admin first.',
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
        `Updated ${target.full_name}.`,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to update executive role.',
    };
  }
}

export async function sendExecutivePasswordReset(
  id: string,
): Promise<{ success: boolean; message: string }> {
  try {
    const { data, error } = await supabase.functions.invoke<{
      error?: string;
      message?: string;
    }>('manage-exec-role', {
      body: {
        action: 'send_password_reset',
        user_id: id,
      },
    });
    if (error || data?.error) {
      return {
        success: false,
        message: data?.error || error?.message || 'Failed to send password reset email.',
      };
    }
    return {
      success: true,
      message: data?.message || 'Password reset email dispatched.',
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to send password reset email.',
    };
  }
}

export async function getExecRoleRequests(
  status: 'all' | 'pending' | 'approved' | 'rejected' | 'cancelled' = 'all',
): Promise<ExecRoleRequest[]> {
  try {
    const { data, error } = await supabase.rpc('get_exec_role_requests', {
      p_status: status,
    });
    if (error || !data) {
      if (error) console.error('Failed to load program exec requests:', error.message);
      return [];
    }
    return data as ExecRoleRequest[];
  } catch (err) {
    console.error('Failed to load program exec requests:', err);
    return [];
  }
}

export async function submitProgramExecNomination(input: {
  target_user_id: string;
  program_id: number;
  exec_level?: string | null;
  portfolio?: string;
  academic_year?: string;
  notes?: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const { error } = await supabase.rpc('submit_program_exec_nomination', {
      p_target_user_id: input.target_user_id,
      p_program_id: input.program_id,
      p_portfolio: input.portfolio?.trim() || 'Program Executive',
      p_academic_year: input.academic_year?.trim() || currentAcademicYear(),
      p_notes: input.notes?.trim() || null,
      p_exec_level: input.exec_level?.trim() || null,
    });
    if (error) {
      return { success: false, message: error.message };
    }
    return {
      success: true,
      message: 'Nomination submitted for Super Admin approval.',
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to submit nomination.',
    };
  }
}

export async function reviewProgramExecRequest(input: {
  request_id: number;
  decision: 'approve' | 'reject';
  rejection_reason?: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const action =
      input.decision === 'approve'
        ? 'approve_program_exec_request'
        : 'reject_program_exec_request';
    const { data, error } = await supabase.functions.invoke<{
      error?: string;
      message?: string;
    }>('manage-exec-role', {
      body: {
        action,
        request_id: input.request_id,
        rejection_reason: input.rejection_reason,
      },
    });
    if (error || data?.error) {
      return {
        success: false,
        message: data?.error || error?.message || 'Failed to process request.',
      };
    }
    return {
      success: true,
      message: data?.message || 'Program executive nomination updated.',
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Failed to process request.',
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
        actor_name: actor?.name || (row.actor_name as string) || 'System',
        actor_email: actor?.email || (row.actor_email as string) || '',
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
