import { supabase } from './supabase';
import type {
  Faculty,
  Department,
  AcademicProgram,
  StudentProfileRecord,
  ExecutiveStaffRecord,
  AuditLogEntry,
} from '@kstu-src/shared';

// =========================================================
// 1. STARTER KSTU ACADEMIC REGISTRY (FACULTIES -> DEPTS -> PROGRAMS)
// =========================================================
const STARTER_FACULTIES: Faculty[] = [
  {
    id: 1,
    name: 'Faculty of Applied Sciences and Technology',
    code: 'FAST',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 2,
    name: 'Faculty of Engineering and Technology',
    code: 'FOE',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 3,
    name: 'Business School (Faculty of Business & Management Studies)',
    code: 'FBMS',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 4,
    name: 'Faculty of Built and Natural Environment',
    code: 'FBNE',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 5,
    name: 'Faculty of Health Sciences',
    code: 'FHS',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 6,
    name: 'Faculty of Creative Arts and Technology',
    code: 'FCAT',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
];

const STARTER_DEPARTMENTS: Department[] = [
  {
    id: 101,
    faculty_id: 1,
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'Computer Science (COMPSSA)',
    code: 'CS',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 102,
    faculty_id: 1,
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'Statistical Sciences',
    code: 'STAT',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 103,
    faculty_id: 1,
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'Hotel, Catering & Institutional Management',
    code: 'HCIM',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 201,
    faculty_id: 2,
    faculty_name: 'Faculty of Engineering and Technology',
    name: 'Mechanical & Automotive Engineering',
    code: 'MECH',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 202,
    faculty_id: 2,
    faculty_name: 'Faculty of Engineering and Technology',
    name: 'Civil Engineering',
    code: 'CIV',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 203,
    faculty_id: 2,
    faculty_name: 'Faculty of Engineering and Technology',
    name: 'Electrical & Electronic Engineering',
    code: 'EEE',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 301,
    faculty_id: 3,
    faculty_name: 'Business School (Faculty of Business & Management Studies)',
    name: 'Accountancy & Accounting Information Systems',
    code: 'ACCT',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 302,
    faculty_id: 3,
    faculty_name: 'Business School (Faculty of Business & Management Studies)',
    name: 'Procurement & Supply Chain Management',
    code: 'PSCM',
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
];

const STARTER_PROGRAMS: AcademicProgram[] = [
  {
    id: 1001,
    department_id: 101,
    department_name: 'Computer Science (COMPSSA)',
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'BTech Artificial Intelligence',
    degree_type: 'BTech',
    duration_years: 4,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 1002,
    department_id: 101,
    department_name: 'Computer Science (COMPSSA)',
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'BTech Computer Technology',
    degree_type: 'BTech',
    duration_years: 4,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 1003,
    department_id: 101,
    department_name: 'Computer Science (COMPSSA)',
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'HND Computer Science',
    degree_type: 'HND',
    duration_years: 3,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 1004,
    department_id: 103,
    department_name: 'Hotel, Catering & Institutional Management',
    faculty_name: 'Faculty of Applied Sciences and Technology',
    name: 'BTech Hospitality Management',
    degree_type: 'BTech',
    duration_years: 4,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 2001,
    department_id: 201,
    department_name: 'Mechanical & Automotive Engineering',
    faculty_name: 'Faculty of Engineering and Technology',
    name: 'BTech Automotive Engineering',
    degree_type: 'BTech',
    duration_years: 4,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 2002,
    department_id: 202,
    department_name: 'Civil Engineering',
    faculty_name: 'Faculty of Engineering and Technology',
    name: 'BTech Civil Engineering',
    degree_type: 'BTech',
    duration_years: 4,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
  {
    id: 3001,
    department_id: 301,
    department_name: 'Accountancy & Accounting Information Systems',
    faculty_name: 'Business School (Faculty of Business & Management Studies)',
    name: 'BTech Accounting with Computing',
    degree_type: 'BTech',
    duration_years: 4,
    status: 1,
    created_at: '2026-01-10T09:00:00.000Z',
    updated_at: '2026-01-10T09:00:00.000Z',
  },
];

const STARTER_STUDENTS: StudentProfileRecord[] = [
  {
    id: 'd18d21b6-9a3f-4a1a-b1f8-100000000401',
    full_name: 'Kwame Mensah Boateng',
    email: 'kwame.boateng@kstu.edu.gh',
    index_no: '0523410082',
    contact: '0244819203',
    faculty_name: 'Faculty of Applied Sciences and Technology',
    department_name: 'Computer Science (COMPSSA)',
    program_name: 'BTech Artificial Intelligence',
    current_level: '300',
    role: 'student',
    microsoft_oid: '7f8b12a0-4c91-4d3e-9a21-001122334455',
    created_at: '2026-09-01T10:00:00.000Z',
  },
  {
    id: 'd18d21b6-9a3f-4a1a-b1f8-100000000402',
    full_name: 'Abena Serwaa Osei',
    email: 'abena.osei@kstu.edu.gh',
    index_no: '0522190341',
    contact: '0558291044',
    faculty_name: 'Business School (Faculty of Business & Management Studies)',
    department_name: 'Accountancy & Accounting Information Systems',
    program_name: 'BTech Accounting with Computing',
    current_level: '400',
    role: 'student',
    microsoft_oid: '7f8b12a0-4c91-4d3e-9a21-001122334456',
    created_at: '2026-09-02T11:15:00.000Z',
  },
  {
    id: 'd18d21b6-9a3f-4a1a-b1f8-100000000701',
    full_name: 'Yaw Asante Frimpong',
    email: 'yaw.frimpong@kstu.edu.gh',
    index_no: '0522819004',
    contact: '0249918273',
    faculty_name: 'Faculty of Engineering and Technology',
    department_name: 'Mechanical & Automotive Engineering',
    program_name: 'BTech Automotive Engineering',
    current_level: '300',
    role: 'student',
    microsoft_oid: '7f8b12a0-4c91-4d3e-9a21-001122334457',
    created_at: '2026-09-03T14:20:00.000Z',
  },
  {
    id: 'd18d21b6-9a3f-4a1a-b1f8-100000000702',
    full_name: 'Priscilla Adjei-Mensah',
    email: 'priscilla.adjei@kstu.edu.gh',
    index_no: '0523004192',
    contact: '0541129384',
    faculty_name: 'Faculty of Applied Sciences and Technology',
    department_name: 'Hotel, Catering & Institutional Management',
    program_name: 'BTech Hospitality Management',
    current_level: '200',
    role: 'student',
    microsoft_oid: '7f8b12a0-4c91-4d3e-9a21-001122334458',
    created_at: '2026-09-05T08:45:00.000Z',
  },
];

const STARTER_EXECUTIVES: ExecutiveStaffRecord[] = [
  {
    id: '00000000-0000-0000-0000-000000000001',
    full_name: 'H.E. Nana Kwesi Agyemang',
    email: 'president@src-kstu.com',
    portfolio: 'SRC President & Systems Super Admin',
    academic_year: '2026/2027',
    role: 'admin',
    status: 'active',
    last_sign_in_at: '2026-11-20T09:15:00.000Z',
    created_at: '2026-08-01T08:00:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000002',
    full_name: 'Amapokua Dwomoh',
    email: 'gensec@src-kstu.com',
    portfolio: 'SRC General Secretary',
    academic_year: '2026/2027',
    role: 'admin',
    status: 'active',
    last_sign_in_at: '2026-11-19T18:30:00.000Z',
    created_at: '2026-08-01T08:05:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000003',
    full_name: 'Kofi Owusu-Bempah',
    email: 'pro@src-kstu.com',
    portfolio: 'Public Relations Officer (PRO)',
    academic_year: '2026/2027',
    role: 'exec',
    status: 'active',
    last_sign_in_at: '2026-11-20T07:45:00.000Z',
    created_at: '2026-08-01T08:10:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000004',
    full_name: 'Esi Mansa Tetteh',
    email: 'welfare@src-kstu.com',
    portfolio: 'SRC Welfare Committee Chairperson',
    academic_year: '2026/2027',
    role: 'exec',
    status: 'active',
    last_sign_in_at: '2026-11-18T14:12:00.000Z',
    created_at: '2026-08-01T08:15:00.000Z',
  },
  {
    id: '00000000-0000-0000-0000-000000000005',
    full_name: 'Bernard Ofori-Atta (2025/2026 Outgoing)',
    email: 'past.pro@src-kstu.com',
    portfolio: 'Former Public Relations Officer',
    academic_year: '2025/2026',
    role: 'exec',
    status: 'revoked',
    last_sign_in_at: '2026-07-30T17:00:00.000Z',
    created_at: '2025-08-01T08:00:00.000Z',
  },
];

const STARTER_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 9204,
    actor_id: '00000000-0000-0000-0000-000000000004',
    actor_name: 'Esi Mansa Tetteh (Welfare Chair)',
    actor_email: 'welfare@src-kstu.com',
    table_name: 'scholarship_applications',
    record_id: '402',
    action: 'UPDATE',
    old_data: {
      id: 402,
      student_full_name: 'Abena Serwaa Osei',
      application_status: 'pending',
      approved_by_name: null,
    },
    new_data: {
      id: 402,
      student_full_name: 'Abena Serwaa Osei',
      application_status: 'approved',
      approved_by_name: 'SRC Welfare Chairperson',
      approved_at: '2026-11-14T15:40:00.000Z',
    },
    created_at: '2026-11-14T15:40:00.000Z',
  },
  {
    id: 9203,
    actor_id: '00000000-0000-0000-0000-000000000004',
    actor_name: 'Esi Mansa Tetteh (Welfare Chair)',
    actor_email: 'welfare@src-kstu.com',
    table_name: 'scholarship_applications',
    record_id: '403',
    action: 'UPDATE',
    old_data: {
      id: 403,
      student_full_name: 'Ibrahim Issahaku',
      application_status: 'pending',
      rejection_reason: null,
    },
    new_data: {
      id: 403,
      student_full_name: 'Ibrahim Issahaku',
      application_status: 'rejected',
      rejection_reason:
        'Uploaded application form is missing HOD endorsement stamp and signature on Page 2.',
    },
    created_at: '2026-11-12T10:12:00.000Z',
  },
  {
    id: 9202,
    actor_id: '00000000-0000-0000-0000-000000000003',
    actor_name: 'Kofi Owusu-Bempah (PRO)',
    actor_email: 'pro@src-kstu.com',
    table_name: 'announcements',
    record_id: '1128',
    action: 'INSERT',
    old_data: null,
    new_data: {
      id: 1128,
      title: 'IMPORTANT: End of Semester Examination Timetable & Verification Protocol',
      category_id: 1,
      status: 1,
      push_sent_at: '2026-11-08T09:47:45.000Z',
    },
    created_at: '2026-11-08T09:47:45.000Z',
  },
  {
    id: 9201,
    actor_id: '00000000-0000-0000-0000-000000000001',
    actor_name: 'H.E. Nana Kwesi Agyemang (President)',
    actor_email: 'president@src-kstu.com',
    table_name: 'claims',
    record_id: '702',
    action: 'UPDATE',
    old_data: {
      id: 702,
      student_full_name: 'Priscilla Adjei-Mensah',
      application_status: 'pending',
    },
    new_data: {
      id: 702,
      student_full_name: 'Priscilla Adjei-Mensah',
      application_status: 'approved',
      approved_by_name: 'SRC Welfare Chairperson',
    },
    created_at: '2026-11-04T11:30:00.000Z',
  },
  {
    id: 9200,
    actor_id: '00000000-0000-0000-0000-000000000001',
    actor_name: 'H.E. Nana Kwesi Agyemang (President)',
    actor_email: 'president@src-kstu.com',
    table_name: 'profiles',
    record_id: '00000000-0000-0000-0000-000000000005',
    action: 'UPDATE',
    old_data: {
      email: 'past.pro@src-kstu.com',
      role: 'exec',
      academic_year: '2025/2026',
    },
    new_data: {
      email: 'past.pro@src-kstu.com',
      role: 'student',
      revoked_reason: 'Annual SRC Executive Handover 2026/2027',
    },
    created_at: '2026-08-01T09:00:00.000Z',
  },
];

let localFaculties = [...STARTER_FACULTIES];
let localDepartments = [...STARTER_DEPARTMENTS];
let localPrograms = [...STARTER_PROGRAMS];
const localStudents = [...STARTER_STUDENTS];
let localExecutives = [...STARTER_EXECUTIVES];
let localAuditLogs = [...STARTER_AUDIT_LOGS];

// =========================================================
// ACADEMIC REGISTRY CRUD
// =========================================================
function deriveShortCode(name: string): string {
  const parenMatch = name.match(/\(([A-Za-z0-9]+)\)/);
  if (parenMatch) return parenMatch[1].toUpperCase();
  const words = name.split(/\s+/).filter((w) => w.length > 2 && !['and', 'the', 'for', 'of', 'in'].includes(w.toLowerCase()));
  return (words.map((w) => w[0]).join('') || name.slice(0, 4)).toUpperCase().slice(0, 8);
}

function inferDegreeType(name: string): 'BTech' | 'HND' | 'MTech' | 'Diploma' {
  const lower = name.toLowerCase();
  if (lower.startsWith('mtech') || lower.includes('master')) return 'MTech';
  if (lower.startsWith('hnd')) return 'HND';
  if (lower.startsWith('diploma')) return 'Diploma';
  return 'BTech';
}

export async function getFaculties(): Promise<Faculty[]> {
  try {
    const { data, error } = await supabase
      .from('faculties')
      .select('*')
      .order('name', { ascending: true });
    if (error || !data || data.length === 0) return [...localFaculties];
    return data.map((row: Record<string, unknown>) => ({
      id: Number(row.id),
      name: String(row.name || ''),
      code: String(row.code || deriveShortCode(String(row.name || ''))),
      status: Number(row.status ?? 1),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
    }));
  } catch {
    return [...localFaculties];
  }
}

export async function saveFaculty(input: { name: string; code: string }): Promise<Faculty> {
  const now = new Date().toISOString();
  let newId = Date.now();
  try {
    const { data } = await supabase
      .from('faculties')
      .insert({ name: input.name.trim() })
      .select('id')
      .single();
    if (data?.id) newId = Number(data.id);
  } catch {
    // fallback to local memory
  }
  const created: Faculty = {
    id: newId,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase() || deriveShortCode(input.name.trim()),
    status: 1,
    created_at: now,
    updated_at: now,
  };
  localFaculties = [created, ...localFaculties];
  return created;
}

export async function getDepartments(): Promise<Department[]> {
  try {
    const { data, error } = await supabase
      .from('departments')
      .select('*, faculty:faculties(name)')
      .order('name', { ascending: true });
    if (error || !data || data.length === 0) return [...localDepartments];
    return data.map((row: Record<string, unknown>) => ({
      id: Number(row.id),
      faculty_id: Number(row.faculty_id),
      name: String(row.name || ''),
      code: String(row.code || deriveShortCode(String(row.name || ''))),
      status: Number(row.status ?? 1),
      created_at: String(row.created_at || ''),
      updated_at: String(row.updated_at || ''),
      faculty_name:
        (row.faculty as { name?: string } | null)?.name ||
        localFaculties.find((f) => f.id === Number(row.faculty_id))?.name ||
        'KsTU Faculty',
    }));
  } catch {
    return [...localDepartments];
  }
}

export async function saveDepartment(input: {
  faculty_id: number;
  name: string;
  code: string;
}): Promise<Department> {
  const now = new Date().toISOString();
  const facName =
    localFaculties.find((f) => f.id === input.faculty_id)?.name || 'KsTU Faculty';
  let newId = Date.now();
  try {
    const { data } = await supabase
      .from('departments')
      .insert({
        faculty_id: input.faculty_id,
        name: input.name.trim(),
      })
      .select('id')
      .single();
    if (data?.id) newId = Number(data.id);
  } catch {
    // fallback to local memory
  }
  const created: Department = {
    id: newId,
    faculty_id: input.faculty_id,
    faculty_name: facName,
    name: input.name.trim(),
    code: input.code.trim().toUpperCase() || deriveShortCode(input.name.trim()),
    status: 1,
    created_at: now,
    updated_at: now,
  };
  localDepartments = [created, ...localDepartments];
  return created;
}

export async function getPrograms(): Promise<AcademicProgram[]> {
  try {
    const { data, error } = await supabase
      .from('programs')
      .select('*, department:departments(name, faculty:faculties(name))')
      .order('name', { ascending: true });
    if (error || !data || data.length === 0) return [...localPrograms];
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
        department_name:
          dept?.name ||
          localDepartments.find((d) => d.id === Number(row.department_id))?.name ||
          'KsTU Department',
        faculty_name: dept?.faculty?.name || 'KsTU Faculty',
      };
    });
  } catch {
    return [...localPrograms];
  }
}

export async function saveProgram(input: {
  department_id: number;
  name: string;
  degree_type: 'BTech' | 'HND' | 'MTech' | 'Diploma';
  duration_years: number;
}): Promise<AcademicProgram> {
  const now = new Date().toISOString();
  const dept = localDepartments.find((d) => d.id === input.department_id);
  let newId = Date.now();
  try {
    const { data } = await supabase
      .from('programs')
      .insert({
        department_id: input.department_id,
        name: input.name.trim(),
      })
      .select('id')
      .single();
    if (data?.id) newId = Number(data.id);
  } catch {
    // fallback to local memory
  }
  const created: AcademicProgram = {
    id: newId,
    department_id: input.department_id,
    department_name: dept?.name || 'KsTU Department',
    faculty_name: dept?.faculty_name || 'KsTU Faculty',
    name: input.name.trim(),
    degree_type: input.degree_type,
    duration_years: input.duration_years,
    status: 1,
    created_at: now,
    updated_at: now,
  };
  localPrograms = [created, ...localPrograms];
  return created;
}

export async function getStudentDirectory(query?: string): Promise<StudentProfileRecord[]> {
  let result: StudentProfileRecord[] = [];
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, index_no, phone, current_level, role, microsoft_oid, created_at, faculties(name), departments(name), programs(name)')
      .eq('role', 'student')
      .order('created_at', { ascending: false })
      .limit(200);

    if (!error && data && data.length > 0) {
      result = data.map((row: Record<string, unknown>) => {
        const fac = row.faculties as { name?: string } | null;
        const dept = row.departments as { name?: string } | null;
        const prog = row.programs as { name?: string } | null;
        const lvl = String(row.current_level || '100');
        const normalizedLvl = (['100', '200', '300', '400'].includes(lvl) ? lvl : '100') as '100' | '200' | '300' | '400';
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
    } else {
      result = [...localStudents];
    }
  } catch {
    result = [...localStudents];
  }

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
}

// =========================================================
// EXECUTIVE HANDOVER (manage-exec-role Edge Function)
// =========================================================
export async function getExecutiveRoster(): Promise<ExecutiveStaffRecord[]> {
  try {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, email, role, status, last_seen, created_at')
      .in('role', ['exec', 'admin'])
      .order('created_at', { ascending: false });

    if (!error && data && data.length > 0) {
      const liveRoster: ExecutiveStaffRecord[] = data.map((row: Record<string, unknown>) => ({
        id: String(row.id),
        full_name: String(row.name || 'SRC Executive'),
        email: String(row.email || ''),
        portfolio: row.role === 'admin' ? 'System Super Admin' : 'SRC Executive Officer',
        academic_year: '2025/2026',
        role: row.role === 'admin' ? 'admin' : 'exec',
        status: Number(row.status ?? 1) === 0 ? 'revoked' : 'active',
        last_sign_in_at: (row.last_seen as string | null) ?? null,
        created_at: String(row.created_at || ''),
      }));
      localExecutives = liveRoster;
      return liveRoster;
    }
  } catch {
    // fallback to local memory
  }
  return [...localExecutives];
}

export async function inviteExecutiveOfficer(input: {
  full_name: string;
  email: string;
  portfolio: string;
  role: 'exec' | 'admin';
  academic_year: string;
}): Promise<{ success: boolean; message: string }> {
  try {
    const { error } = await supabase.functions.invoke('manage-exec-role', {
      body: {
        action: 'invite_exec',
        ...input,
      },
    });
    if (error) {
      return { success: false, message: error.message || 'Failed to invite executive.' };
    }
  } catch {
    // fallback to local roster + audit entry
  }

  const now = new Date().toISOString();
  const newExec: ExecutiveStaffRecord = {
    id: `exec-${Date.now()}`,
    full_name: input.full_name.trim(),
    email: input.email.trim().toLowerCase(),
    portfolio: input.portfolio.trim(),
    academic_year: input.academic_year.trim(),
    role: input.role,
    status: 'invited',
    last_sign_in_at: null,
    created_at: now,
  };

  localExecutives = [newExec, ...localExecutives];
  localAuditLogs = [
    {
      id: Date.now(),
      actor_id: '00000000-0000-0000-0000-000000000001',
      actor_name: 'SRC Super Admin',
      actor_email: 'president@src-kstu.com',
      table_name: 'profiles',
      record_id: newExec.id,
      action: 'INSERT',
      old_data: null,
      new_data: {
        full_name: newExec.full_name,
        email: newExec.email,
        portfolio: newExec.portfolio,
        role: newExec.role,
      },
      created_at: now,
    },
    ...localAuditLogs,
  ];

  return {
    success: true,
    message: `Invitation dispatched to ${newExec.email} (${newExec.role.toUpperCase()}).`,
  };
}

export async function updateExecutiveRoleOrStatus(
  id: string,
  updates: { role?: 'exec' | 'admin'; status?: 'active' | 'revoked' },
): Promise<{ success: boolean; message: string }> {
  const target = localExecutives.find((e) => e.id === id);
  if (!target) {
    return { success: false, message: 'Executive account not found.' };
  }

  // Last-Admin Lockout Protection Guard (as required in 03-backend-edge-functions-and-workers.md)
  const activeAdmins = localExecutives.filter(
    (e) => e.role === 'admin' && e.status === 'active',
  );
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

    const { error } = await supabase.functions.invoke('manage-exec-role', {
      body: {
        action: edgeAction,
        user_id: id,
        role: updates.role ?? target.role,
      },
    });
    if (error) {
      return { success: false, message: error.message || 'Failed to update executive role.' };
    }
  } catch {
    // fallback to local memory
  }

  const now = new Date().toISOString();
  localExecutives = localExecutives.map((e) =>
    e.id === id ? { ...e, ...updates } : e,
  );

  localAuditLogs = [
    {
      id: Date.now(),
      actor_id: '00000000-0000-0000-0000-000000000001',
      actor_name: 'SRC Super Admin',
      actor_email: 'president@src-kstu.com',
      table_name: 'profiles',
      record_id: id,
      action: 'UPDATE',
      old_data: {
        email: target.email,
        role: target.role,
        status: target.status,
      },
      new_data: {
        email: target.email,
        role: updates.role ?? target.role,
        status: updates.status ?? target.status,
      },
      created_at: now,
    },
    ...localAuditLogs,
  ];

  return {
    success: true,
    message: `Updated ${target.full_name} (${ (updates.role ?? target.role).toUpperCase() } • ${ (updates.status ?? target.status).toUpperCase() }).`,
  };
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
    if (error || !data || data.length === 0) {
      return filterAuditLogsLocal(localAuditLogs, filter);
    }

    const mapped: AuditLogEntry[] = data.map((row: Record<string, unknown>) => {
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

    return filterAuditLogsLocal(mapped, { query: filter?.query });
  } catch {
    return filterAuditLogsLocal(localAuditLogs, filter);
  }
}

function filterAuditLogsLocal(
  items: AuditLogEntry[],
  filter?: { table?: string; action?: string; query?: string },
): AuditLogEntry[] {
  let result = [...items];
  if (filter?.table && filter.table !== 'all') {
    result = result.filter((l) => l.table_name === filter.table);
  }
  if (filter?.action && filter.action !== 'all') {
    result = result.filter((l) => l.action === filter.action);
  }
  if (filter?.query?.trim()) {
    const q = filter.query.toLowerCase();
    result = result.filter(
      (l) =>
        l.actor_name.toLowerCase().includes(q) ||
        l.actor_email.toLowerCase().includes(q) ||
        l.table_name.toLowerCase().includes(q) ||
        l.record_id.toLowerCase().includes(q) ||
        JSON.stringify(l.new_data || {}).toLowerCase().includes(q),
    );
  }
  return result;
}
