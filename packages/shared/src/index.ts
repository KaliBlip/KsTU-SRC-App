/**
 * Canonical types for the KsTU SRC platform, shared by apps/mobile,
 * apps/admin, apps/web, and the Cloudflare Workers.
 *
 * These mirror the Postgres schema in supabase/migrations/. When a column
 * changes there, change it here in the same commit.
 */

// =========================================================
// ENUMS & LOOKUPS
// =========================================================

export type UserRole =
  | 'student'
  | 'program_exec'
  | 'dept_exec'
  | 'faculty_exec'
  | 'exec'
  | 'admin';

export type StaffRole = Exclude<UserRole, 'student'>;

export const STAFF_ROLES: StaffRole[] = [
  'admin',
  'exec',
  'faculty_exec',
  'dept_exec',
  'program_exec',
];

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: 'Super Admin',
  exec: 'SRC Central Exec',
  faculty_exec: 'Faculty Executive',
  dept_exec: 'Department Executive',
  program_exec: 'Program Executive',
  student: 'Student',
};

export type AdminModuleKey =
  | 'overview'
  | 'announcements'
  | 'resources'
  | 'scholarships'
  | 'claims'
  | 'campus_map'
  | 'academics'
  | 'chat_moderation'
  | 'handover'
  | 'audit_logs';

export const EXEC_TOGGLEABLE_MODULES: Array<{
  key: AdminModuleKey;
  label: string;
  description: string;
}> = [
    {
      key: 'announcements',
      label: 'Announcements & Push',
      description: 'Publish communiqués and dispatch OneSignal broadcasts.',
    },
    {
      key: 'resources',
      label: 'Campus Resources',
      description: 'Upload past questions, legal documents, and timetables.',
    },
    {
      key: 'scholarships',
      label: 'Scholarships Console',
      description: 'Review and approve student scholarship applications.',
    },
    {
      key: 'claims',
      label: 'Insurance Claims',
      description: 'Process SIC student welfare & bereavement claims.',
    },
    {
      key: 'campus_map',
      label: 'Campus Landmarks',
      description: 'Manage GPS landmarks and nested building places.',
    },
    {
      key: 'academics',
      label: 'Academic Registry',
      description: 'Manage faculties, departments, programmes, and student directory.',
    },
    {
      key: 'chat_moderation',
      label: 'Chat Moderation',
      description: 'Moderate scoped group chats, channel modes, mutes, and student reports.',
    },
  ];

export const DEFAULT_EXEC_MODULES: AdminModuleKey[] = EXEC_TOGGLEABLE_MODULES.map(
  (m) => m.key,
);

export function isStaffRole(role?: UserRole | string | null): role is StaffRole {
  return (
    role === 'admin' ||
    role === 'exec' ||
    role === 'faculty_exec' ||
    role === 'dept_exec' ||
    role === 'program_exec'
  );
}

export function canAccessModule(
  role: UserRole | null | undefined,
  permissions: AdminModuleKey[] | null | undefined,
  moduleKey: AdminModuleKey,
): boolean {
  if (!role || role === 'student') return false;
  if (role === 'admin') return true;
  if (moduleKey === 'handover' || moduleKey === 'audit_logs') return false;

  // Program Executives get web login strictly for Chat Moderation only
  if (role === 'program_exec') {
    return moduleKey === 'chat_moderation';
  }

  if (moduleKey === 'overview') return true;

  if (role === 'faculty_exec' || role === 'dept_exec') {
    return (
      moduleKey === 'announcements' ||
      moduleKey === 'resources' ||
      moduleKey === 'academics' ||
      moduleKey === 'chat_moderation'
    );
  }

  // SRC Central Exec (`exec`): all operational modules by default when permissions is null/undefined
  if (role === 'exec') {
    if (!permissions || permissions.length === 0) return true;
    return permissions.includes(moduleKey);
  }

  return false;
}

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export type Gender = 'male' | 'female';

/** `announcements.status` / `*_types.status` / `campus_landmarks.status`. */
export const RecordStatus = {
  draft: 0,
  published: 1,
  archived: 2,
} as const;

export type RecordStatusValue = (typeof RecordStatus)[keyof typeof RecordStatus];

/** Fixed `categories` rows, inserted by the initial_schema migration. */
export const CATEGORY = {
  noticeBoard: 1,
  trendingNews: 2,
} as const;

/** Fixed `campuses` rows, inserted by the initial_schema migration. */
export const CAMPUS = {
  main: 1,
  adakoJachie: 2,
} as const;

// =========================================================
// MEDIA
// =========================================================

/**
 * Folder prefixes inside the public Cloudflare R2 bucket and private storage buckets.
 */
export const MEDIA_FOLDERS = {
  announcements: 'announcement_imgs',
  moments: 'moment_imgs',
  landmarks: 'landmark_imgs',
  avatars: 'user_imgs',
  forms: 'forms',
  resources: 'resources',
  chatMedia: 'chat_media',
  scholarshipDocs: 'scholarship_documents',
  claimDocs: 'claim_documents',
  scholarshipPdfs: 'scholarship_pdfs',
  claimPdfs: 'claim_pdfs',
} as const;

export type MediaFolder = (typeof MEDIA_FOLDERS)[keyof typeof MEDIA_FOLDERS];

/** Private Supabase Storage buckets, created by the rls_and_security migration. */
export const PRIVATE_BUCKETS = {
  scholarshipDocuments: 'scholarship_documents',
  claimDocuments: 'claim_documents',
} as const;

/**
 * Resolve a stored media value to a URL.
 *
 * Columns such as `featured_image_min` may hold either a bare R2 object key
 * or an absolute URL, depending on whether the row was written by the admin
 * dashboard or carried over from the legacy Laravel data. Absolute values are
 * returned untouched.
 */
export function mediaUrl(
  baseUrl: string,
  folder: MediaFolder,
  key: string | null | undefined,
): string | null {
  if (!key) return null;
  if (/^https?:\/\//i.test(key)) return key;

  const base = baseUrl.replace(/\/+$/, '');
  const path = key.replace(/^\/+/, '');

  return path.startsWith(`${folder}/`)
    ? `${base}/${path}`
    : `${base}/${folder}/${path}`;
}

/** Storage path convention for private attachments: `<uid>/<app_id>/<file>`. */
export function privateDocumentPath(
  userId: string,
  applicationId: number | string,
  filename: string,
): string {
  return `${userId}/${applicationId}/${filename}`;
}

// =========================================================
// ACADEMIC HIERARCHY & STUDENT DIRECTORY
// =========================================================

export interface Faculty {
  id: number;
  name: string;
  code: string;
  status: number;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: number;
  faculty_id: number;
  faculty_name?: string;
  name: string;
  code: string;
  status: number;
  created_at: string;
  updated_at: string;
}

export type ProgramType = 'HND' | 'DIPLOMA' | 'B.TECH' | 'B.ENG' | 'PRE-ENGINEERING';
export type AcademicLevel = '100' | '200' | '300' | '400';

export const PROGRAM_TYPE_OPTIONS: {
  value: ProgramType;
  label: string;
  levelCount: 1 | 3 | 4;
}[] = [
  { value: 'B.TECH', label: 'B.Tech (4 Levels)', levelCount: 4 },
  { value: 'B.ENG', label: 'B.Eng (4 Levels)', levelCount: 4 },
  { value: 'HND', label: 'HND (3 Levels)', levelCount: 3 },
  { value: 'DIPLOMA', label: 'Diploma (1 Level)', levelCount: 1 },
  { value: 'PRE-ENGINEERING', label: 'Pre-Engineering (1 Level)', levelCount: 1 },
];

export function levelCountForProgramType(type?: string | null): 1 | 3 | 4 {
  switch ((type || '').toUpperCase().trim()) {
    case 'HND':
      return 3;
    case 'DIPLOMA':
    case 'PRE-ENGINEERING':
      return 1;
    case 'B.ENG':
    case 'B.TECH':
    default:
      return 4;
  }
}

export function levelsForProgram(
  programType?: string | null,
  levelCount?: number | null,
): AcademicLevel[] {
  const count =
    levelCount && [1, 3, 4].includes(levelCount)
      ? levelCount
      : levelCountForProgramType(programType);
  const all: AcademicLevel[] = ['100', '200', '300', '400'];
  return all.slice(0, count);
}

export interface Program {
  id: number;
  department_id: number;
  name: string;
  program_type: ProgramType;
  level_count: 1 | 3 | 4;
  created_at: string;
  updated_at: string;
}

export interface AcademicProgram extends Program {
  department_name?: string;
  faculty_name?: string;
  status: number;
}

// =========================================================
// PROFILES
// =========================================================

export interface Profile {
  id: string;
  microsoft_oid: string | null;
  microsoft_tid: string | null;
  email: string;
  name: string;
  role: UserRole;
  profile_completed: boolean;
  index_no: string | null;
  gender: Gender | null;
  user_img: string | null;
  phone: string | null;
  current_level: string | null;
  exec_level?: string | null;
  current_sem: number | null;
  faculty_id: number | null;
  dept_id: number | null;
  program_id: number | null;
  yr_of_admission: string | null;
  yr_of_completion: string | null;
  status: number;
  last_seen: string | null;
  created_at: string;
  updated_at: string;
}

/** Fields a student may set during complete-profile onboarding. */
export type ProfileOnboardingInput = Pick<
  Profile,
  | 'index_no'
  | 'gender'
  | 'phone'
  | 'current_level'
  | 'current_sem'
  | 'faculty_id'
  | 'dept_id'
  | 'program_id'
  | 'yr_of_admission'
  | 'yr_of_completion'
>;

export interface StudentProfileRecord {
  id: string;
  full_name: string;
  email: string;
  index_no: string;
  contact: string;
  faculty_name: string;
  department_name: string;
  program_id?: number | null;
  program_name: string;
  current_level: '100' | '200' | '300' | '400';
  role: UserRole;
  microsoft_oid?: string | null;
  created_at: string;
}

// =========================================================
// ANNOUNCEMENTS
// =========================================================

export interface AnnouncementCategory {
  id: number;
  name: string;
  slug: string;
}

export const ANNOUNCEMENT_CATEGORIES: AnnouncementCategory[] = [
  { id: 1, name: 'Notice Board', slug: 'notice-board' },
  { id: 2, name: 'Trending News', slug: 'trending-news' },
  { id: 3, name: 'Academic & Exams', slug: 'academic' },
  { id: 4, name: 'SRC Welfare', slug: 'welfare' },
  { id: 5, name: 'Events & Sports', slug: 'events' },
];

export interface AnnouncementMoment {
  id?: number;
  announcement_id?: number;
  sort_order?: number;
  image_sub_title: string;
  image?: string | null;
  image_description: string;
  created_at?: string;
  updated_at?: string;
}

export interface AnnouncementKeyMoment {
  id: number;
  announcement_id: number;
  sort_order: number;
  image_sub_title: string;
  image: string | null;
  image_description: string;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: number;
  category_id: number;
  category_name?: string;
  author_id?: string | null;
  admin_id?: number | string | null;
  title: string;
  featured_image: string | null;
  featured_image_min: string | null;
  status: number;
  views: number;
  pinned?: boolean;
  push_sent_at?: string | null;
  target_audience?: 'all' | 'faculty' | 'department' | 'level';
  target_filter?: string | null;
  created_at: string;
  updated_at: string;
  liked_by_auth_user?: boolean;
  likes_count?: number;
  get_announcement_key_moments?: AnnouncementMoment[];
}

export interface AnnouncementFeedRow {
  id: number;
  category_id: number;
  title: string;
  featured_image: string;
  featured_image_min: string;
  views: number;
  likes_count: number;
  liked_by_auth_user: boolean;
  created_at: string;
  updated_at: string;
  total_count: number;
}

export type AnnouncementDetailRow = Omit<AnnouncementFeedRow, 'total_count'>;

export interface AnnouncementLike {
  announcement_id: number;
  user_id: string;
  created_at: string;
}

export interface AnnouncementSharePreview {
  id: number;
  title: string;
  featured_image_min: string;
  created_at: string;
}

export interface PushNotificationPayload {
  announcement_id: number;
  title: string;
  body: string;
  category_id: number;
  image_url?: string | null;
  target_audience?: 'all' | 'faculty' | 'department' | 'level';
  target_filter?: string | null;
}

// =========================================================
// CAMPUS MAP & LANDMARKS
// =========================================================

export interface Campus {
  id: 1 | 2;
  name: string;
}

export const KSTU_CAMPUSES: Campus[] = [
  { id: 1, name: 'Main Campus (Amakom)' },
  { id: 2, name: 'Adako Jachie Campus' },
];

export interface LandmarkPlace {
  id: number;
  landmark_id: number;
  name: string;
  status: number;
  created_at: string;
  updated_at: string;
}

export interface CampusLandmark {
  id: number;
  campus_id: 1 | 2;
  campus?: string;
  name: string;
  img: string | null;
  latitude: number;
  longitude: number;
  status: number;
  places?: LandmarkPlace[];
  created_at: string;
  updated_at: string;
}

// =========================================================
// SCHOLARSHIPS & CLAIMS
// =========================================================

export const DOCUMENT_TYPE_CATALOG = [
  { code: 'GENERATED_APPLICATION_PDF', label: 'Official Filled Application Form (PDF)' },
  { code: 'COMPLETED_FORM', label: 'Completed & Signed Application Form' },
  { code: 'EXAM_RESULTS', label: 'Official Semester Exam Results / Transcript' },
  { code: 'STUDENT_ID', label: 'KsTU Student ID Card' },
  { code: 'FEE_RECEIPT', label: 'Academic Fee Payment Receipt' },
  { code: 'ADMISSION_LETTER', label: 'University Admission Letter' },
  { code: 'DEATH_CERTIFICATE', label: 'Medical Certificate of Cause of Death' },
  { code: 'BURIAL_PERMIT', label: 'Burial Permit / Mortuary Receipt' },
  { code: 'MEDICAL_REPORT', label: 'Hospital / Physician Medical Report' },
  { code: 'POLICE_REPORT', label: 'Police / Incident Extract' },
  { code: 'OTHER', label: 'Other Supporting Evidence' },
] as const;

export type DocumentTypeCode = (typeof DOCUMENT_TYPE_CATALOG)[number]['code'];

/**
 * Single mapped field placement on a scheme's PDF template.
 * Coordinates (`xPercent`, `yPercent`, `maxWidthPercent`) are stored as
 * percentages (0–100) from the top-left of the target `page` (0-indexed)
 * so they remain resolution-independent across screen preview and PDF points.
 * Also compatible with AcroForm field names (`acroFieldName`) and `pdfme` schemas.
 */
export interface PdfMappedFieldPlacement {
  fieldKey: string;
  label: string;
  page: number;
  xPercent: number;
  yPercent: number;
  fontSize: number;
  maxWidthPercent: number;
  fieldType?: 'text' | 'checkbox';
  checkSymbol?: 'tick' | 'x';
  acroFieldName?: string | null;
}

export interface PdfTemplateSchema {
  version: 1;
  pageCount?: number;
  pageDimensions?: Array<{ width: number; height: number }>;
  appendOfficialEndorsementPage?: boolean;
  placements: PdfMappedFieldPlacement[];
}

export interface MappableFieldDefinition {
  key: string;
  label: string;
  sample: string;
  fieldType?: 'text' | 'checkbox';
}

export const SCHOLARSHIP_MAPPABLE_FIELDS: MappableFieldDefinition[] = [
  { key: 'student_full_name', label: 'Student Full Name', sample: 'Kwame Mensah Boateng', fieldType: 'text' },
  { key: 'student_department', label: 'Department', sample: 'Computer Science', fieldType: 'text' },
  { key: 'student_programme', label: 'Academic Programme', sample: 'BTech Computer Technology', fieldType: 'text' },
  { key: 'student_number', label: 'Student Index Number', sample: '052141360042', fieldType: 'text' },
  { key: 'contact_number', label: 'Contact Phone Number', sample: '024 123 4567', fieldType: 'text' },
  { key: 'parent_guardian_name', label: 'Parent / Guardian Name', sample: 'Grace Mensah', fieldType: 'text' },
  { key: 'is_parent_alive_text', label: 'Parent Alive / Deceased (Text)', sample: 'Alive', fieldType: 'text' },
  { key: 'is_parent_alive_yes_check', label: 'Parent Alive — YES Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'is_parent_alive_no_check', label: 'Parent Alive — NO Checkbox [✓]', sample: 'false', fieldType: 'checkbox' },
  { key: 'occupation', label: 'Parent / Guardian Occupation', sample: 'Petty Trader', fieldType: 'text' },
  { key: 'number_of_siblings', label: 'Number of Siblings', sample: '4', fieldType: 'text' },
  { key: 'needy_reason', label: 'Reason for Financial Assistance', sample: 'Single-parent household unable to cover full sessional academic fees.', fieldType: 'text' },
  { key: 'benefited_previously_yes_check', label: 'Benefited Previously — YES Checkbox [✓]', sample: 'false', fieldType: 'checkbox' },
  { key: 'benefited_previously_no_check', label: 'Benefited Previously — NO Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'benefited_previously_text', label: 'Benefited Previously (Yes/No Text)', sample: 'No', fieldType: 'text' },
  { key: 'submitted_date', label: 'Submission Date', sample: '2026-11-24', fieldType: 'text' },
  { key: 'reference_number', label: 'Application Reference No.', sample: 'SRC-SCH-2026-0042', fieldType: 'text' },
  { key: 'scheme_name', label: 'Scholarship Scheme Name', sample: 'KsTU SRC Needy Scholarship', fieldType: 'text' },
  { key: 'application_status_upper', label: 'Review Status', sample: 'PENDING', fieldType: 'text' },
  { key: 'approved_by_name', label: 'Reviewed / Approved By', sample: 'SRC Welfare Chairperson', fieldType: 'text' },
];

export const CLAIM_MAPPABLE_FIELDS: MappableFieldDefinition[] = [
  { key: 'institution_name', label: '1. Name of Group / Institution', sample: 'Kumasi Technical University SRC', fieldType: 'text' },
  { key: 'name_of_deceased', label: '2. Name of Deceased', sample: 'Kofi Mensah', fieldType: 'text' },
  { key: 'date_of_birth', label: '2. Date of Birth', sample: '2003-05-14', fieldType: 'text' },
  { key: 'student_number', label: '2. Student Index / Staff ID', sample: '052141360042', fieldType: 'text' },
  { key: 'student_department', label: '2. Department / Branch', sample: 'Computer Science', fieldType: 'text' },
  { key: 'relation_to_deceased', label: 'Relation to Deceased', sample: 'Father', fieldType: 'text' },
  { key: 'date_of_death', label: '3. Date of Death', sample: '2026-10-12', fieldType: 'text' },
  { key: 'place_of_death_home_check', label: '3. Place of Death: Home — Checkbox [✓]', sample: 'false', fieldType: 'checkbox' },
  { key: 'place_of_death_hospital_check', label: '3. Place of Death: Hospital — Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'place_of_death', label: '3. Place of Death (Text / Others)', sample: 'KATH, Kumasi', fieldType: 'text' },
  { key: 'hospital_name', label: '3. Hospital Name', sample: 'Komfo Anokye Teaching Hospital', fieldType: 'text' },
  { key: 'doctor_name', label: '3. Name of Doctor', sample: 'Dr. A. Osei', fieldType: 'text' },
  { key: 'mortuary_deposited_yes_check', label: '4. Body Deposited at Mortuary: YES — Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'mortuary_deposited_no_check', label: '4. Body Deposited at Mortuary: NO — Checkbox [✓]', sample: 'false', fieldType: 'checkbox' },
  { key: 'mortuary_name', label: '4. Name of Mortuary', sample: 'KATH Mortuary', fieldType: 'text' },
  { key: 'has_body_been_buried_yes_check', label: '4. Has Deceased Been Buried: YES — Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'has_body_been_buried_no_check', label: '4. Has Deceased Been Buried: NO — Checkbox [✓]', sample: 'false', fieldType: 'checkbox' },
  { key: 'has_body_been_buried_text', label: '4. Has Body Been Buried (Yes/No Text)', sample: 'Yes', fieldType: 'text' },
  { key: 'burial_date', label: '4. Date of Burial', sample: '2026-11-02', fieldType: 'text' },
  { key: 'burial_location', label: '4. Name of Cemetery / Burial Location', sample: 'Tafo Cemetery, Kumasi', fieldType: 'text' },
  { key: 'religious_body_name', label: '4. Religious Body That Conducted Burial', sample: 'Methodist Church Ghana', fieldType: 'text' },
  { key: 'doc_medical_report_check', label: '5(i) Doc Checklist: Medical Certificate — Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'doc_death_certificate_check', label: '5(ii) Doc Checklist: Death Certificate — Checkbox [✓]', sample: 'true', fieldType: 'checkbox' },
  { key: 'doc_police_report_check', label: '5(iii) Doc Checklist: Police Report — Checkbox [✓]', sample: 'false', fieldType: 'checkbox' },
  { key: 'student_full_name', label: '6. Claim Lodged By (Student Full Name)', sample: 'Kwame Mensah Boateng', fieldType: 'text' },
  { key: 'submitted_date', label: '6. Date Lodged', sample: '2026-11-24', fieldType: 'text' },
  { key: 'contact_number', label: '6. Mobile Number', sample: '024 123 4567', fieldType: 'text' },
  { key: 'level', label: 'Academic Level', sample: '300', fieldType: 'text' },
  { key: 'student_programme', label: 'Academic Programme', sample: 'BTech Computer Technology', fieldType: 'text' },
  { key: 'reference_number', label: 'Claim Reference No.', sample: 'SRC-CLM-2026-0042', fieldType: 'text' },
  { key: 'scheme_name', label: 'Insurance Policy Name', sample: 'SIC Life Student Welfare Claim', fieldType: 'text' },
  { key: 'application_status_upper', label: 'Review Status', sample: 'PENDING', fieldType: 'text' },
  { key: 'approved_by_name', label: 'Reviewed / Approved By', sample: 'SRC Welfare Chairperson', fieldType: 'text' },
];

export interface ApplicationType {
  id: number;
  name: string;
  description: string | null;
  pdf_file: string | null;
  pdf_template_schema?: PdfTemplateSchema | null;
  required_document_types: string[];
  optional_document_types: string[];
  status: number;
  created_at: string;
  updated_at: string;
}

export type ScholarshipType = ApplicationType;
export type ClaimType = ApplicationType;

export interface ReviewFields {
  application_status: ApplicationStatus;
  approved_by_id?: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
}

export interface ApplicationDocument {
  id: number;
  application_id?: number;
  claim_id?: number;
  document_type: string;
  storage_path: string;
  file_url?: string | null;
  file_path?: string | null;
  original_filename: string;
  file_size?: number;
  mime_type?: string;
  created_at?: string;
}

export interface ScholarshipDocument extends ApplicationDocument {
  application_id: number;
}

export interface ClaimDocument extends ApplicationDocument {
  claim_id: number;
}

export interface ScholarshipApplication extends ReviewFields {
  id: number;
  student_id: string | number;
  scholarship_type_id?: number;
  scholarship_name: string | null;
  student_full_name: string;
  student_number: string;
  contact_number: string;
  parent_guardian_name: string;
  occupation: string;
  needy_reason: string;
  is_parent_alive: boolean;
  number_of_siblings: number;
  benefited_previously: boolean;
  student_department: string;
  student_programme: string;
  department_name?: string | null;
  program_name?: string | null;
  generated_pdf_path?: string | null;
  status?: number;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
}

export interface ClaimApplication extends ReviewFields {
  id: number;
  student_id: string | number;
  claim_type_id?: number;
  claim_name: string | null;
  student_full_name: string;
  student_number: string;
  contact_number: string;
  level: string;
  date_of_birth?: string | null;
  name_of_deceased: string;
  relation_to_deceased: string;
  date_of_death: string | null;
  place_of_death: string;
  hospital_name: string;
  doctor_name: string;
  mortuary_name: string;
  religious_body_name: string;
  has_body_been_buried: boolean;
  burial_location: string;
  burial_date: string | null;
  student_department: string;
  student_programme: string;
  department_name?: string | null;
  program_name?: string | null;
  generated_pdf_path?: string | null;
  status?: number;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
}

export interface ApplicationReviewDecision {
  id: number;
  status: ApplicationStatus;
  reason?: string | null;
}

// =========================================================
// EXECUTIVE HANDOVER & AUDIT LOGS
// =========================================================

export interface ExecutiveStaffRecord {
  id: string;
  full_name: string;
  email: string;
  portfolio: string;
  academic_year: string;
  role: StaffRole;
  previous_role?: StaffRole | null;
  faculty_id?: number | null;
  faculty_name?: string | null;
  dept_id?: number | null;
  dept_name?: string | null;
  program_id?: number | null;
  program_name?: string | null;
  exec_level?: string | null;
  permissions?: AdminModuleKey[] | null;
  status: 'active' | 'invited' | 'revoked';
  revoked_at?: string | null;
  last_sign_in_at: string | null;
  created_at: string;
}

export interface ExecRoleRequest {
  id: number;
  target_user_id: string;
  target_name: string;
  target_email: string;
  target_index_no: string | null;
  requested_role: 'program_exec';
  faculty_id: number;
  faculty_name: string;
  dept_id: number;
  dept_name: string;
  program_id: number;
  program_name: string;
  exec_level: string | null;
  portfolio: string;
  academic_year: string;
  notes: string | null;
  requested_by: string;
  requested_by_name: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewed_at: string | null;
  rejection_reason: string | null;
  created_at: string;
}

export interface AuditLog {
  id: number;
  actor_id: string | null;
  table_name: string;
  record_id: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}

export interface AuditLogEntry extends AuditLog {
  actor_name: string;
  actor_email: string;
}

// =========================================================
// CAMPUS RESOURCES (LEGAL DOCS, PAST QUESTIONS, TIMETABLES)
// =========================================================

export type ResourceCategory = 'legal' | 'past_questions' | 'timetables' | 'other';

export const RESOURCE_CATEGORIES: Array<{
  id: ResourceCategory;
  label: string;
  shortLabel: string;
  description: string;
}> = [
    {
      id: 'past_questions',
      label: 'Examination Past Questions',
      shortLabel: 'Past Questions',
      description: 'Verified past examination papers organized by programme, level, and semester.',
    },
    {
      id: 'legal',
      label: 'Legal & Governance Documents',
      shortLabel: 'Legal Docs',
      description: 'KsTU SRC Constitution, Student Handbook, Electoral Laws, and university policies.',
    },
    {
      id: 'timetables',
      label: 'Timetables & Academic Calendars',
      shortLabel: 'Timetables',
      description: 'Semester lecture timetables, examination schedules, and academic calendars.',
    },
    {
      id: 'other',
      label: 'Campus Library & Guides',
      shortLabel: 'Other',
      description: 'Orientation guides, student welfare handbooks, and general campus publications.',
    },
  ];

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
  faculty_name?: string | null;
  department_name?: string | null;
  program_name?: string | null;
  course_code: string | null;
  course_title: string | null;
  academic_year: string | null;
  level: string | null;
  semester: number | null;
  downloads: number;
  is_featured: boolean;
  status: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

// =========================================================
// SCOPED GROUP MESSAGING & MODERATION
// =========================================================

export type ChatScope = 'general' | 'faculty' | 'department' | 'program' | 'program_level';
export type ChatPostingMode = 'open' | 'executives_only' | 'locked';
export type ChatNotificationLevel = 'all' | 'mentions_and_execs' | 'muted';
export type ChatInviteRole = 'speaker' | 'co_moderator';
export type ChatMessageType =
  | 'text'
  | 'image'
  | 'video'
  | 'audio'
  | 'file'
  | 'poll'
  | 'announcement_share';

export interface ChatChannel {
  id: string;
  scope: ChatScope;
  faculty_id: number | null;
  dept_id: number | null;
  program_id: number | null;
  level: string | null;
  name: string;
  description: string;
  posting_mode: ChatPostingMode;
  slow_mode_seconds: number;
  is_archived: boolean;
  last_message_at: string | null;
  last_message_preview: string | null;
  unread_count: number;
  notification_level: ChatNotificationLevel;
  is_manager: boolean;
  is_native_manager: boolean;
  my_invite_role: ChatInviteRole | null;
  is_muted: boolean;
  mute_expires_at: string | null;
  member_count: number;
}

export interface ChatAttachment {
  id?: number;
  r2_key: string;
  mime_type: string;
  file_name: string;
  file_size: number;
  duration_ms?: number | null;
  width?: number | null;
  height?: number | null;
  thumbnail_r2_key?: string | null;
}

export interface ChatPollOption {
  id: string;
  label: string;
}

export interface ChatPoll {
  id: number;
  question: string;
  options: ChatPollOption[];
  allow_multiple: boolean;
  is_anonymous: boolean;
  closes_at: string | null;
  total_votes: number;
  counts: Record<string, number>;
  my_votes: string[];
}

export interface ChatReactionSummary {
  emoji: string;
  count: number;
  reacted_by_me: boolean;
}

export interface ChatReplyPreview {
  id: number;
  sender_name: string;
  message_type: ChatMessageType;
  body: string;
  deleted: boolean;
}

export interface ChatSharedAnnouncement {
  id: number;
  title: string;
  category_id: number;
  featured_image_min: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: number;
  channel_id: string;
  sender_id: string;
  sender_name: string;
  sender_avatar: string | null;
  sender_role: UserRole;
  sender_portfolio: string | null;
  sender_invite_role: ChatInviteRole | null;
  message_type: ChatMessageType;
  body: string;
  reply_to_id: number | null;
  reply_to_preview: ChatReplyPreview | null;
  mentioned_user_ids: string[];
  shared_announcement_id: number | null;
  shared_announcement: ChatSharedAnnouncement | null;
  is_pinned: boolean;
  pinned_at: string | null;
  deleted_at: string | null;
  delete_reason: string | null;
  created_at: string;
  attachments: ChatAttachment[];
  poll: ChatPoll | null;
  reactions: ChatReactionSummary[];
}

export interface ChatChannelMember {
  user_id: string;
  name: string;
  user_img: string | null;
  role: UserRole;
  portfolio: string | null;
  current_level: string | null;
  exec_level?: string | null;
  is_native_manager: boolean;
  invite_role: ChatInviteRole | null;
  is_muted: boolean;
}

export interface ChatChannelInvite {
  id: number;
  channel_id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  portfolio: string | null;
  user_img: string | null;
  invite_role: ChatInviteRole;
  invited_by: string | null;
  invited_by_name: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface ChatChannelMute {
  id: number;
  channel_id: string;
  user_id: string;
  user_name: string;
  user_role: UserRole;
  user_img: string | null;
  reason: string;
  muted_by: string | null;
  muted_by_name: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface ModerationChannelSummary {
  id: string;
  scope: ChatScope;
  faculty_id: number | null;
  dept_id: number | null;
  program_id: number | null;
  level: string | null;
  name: string;
  description: string;
  posting_mode: ChatPostingMode;
  slow_mode_seconds: number;
  is_archived: boolean;
  last_message_at: string | null;
  member_count: number;
  pending_reports: number;
  active_mutes: number;
  active_invites: number;
  is_native_manager: boolean;
}

export interface ChatModerationReport {
  id: number;
  channel_id: string;
  channel_name: string;
  channel_scope: ChatScope;
  message_id: number;
  message_body: string;
  message_type: ChatMessageType;
  message_deleted: boolean;
  sender_id: string;
  sender_name: string;
  reporter_id: string;
  reporter_name: string;
  reason: string;
  details: string | null;
  status: 'pending' | 'actioned' | 'dismissed';
  resolution_note: string | null;
  reviewed_at: string | null;
  created_at: string;
}

export interface InvitableExecOption {
  user_id: string;
  name: string;
  user_img: string | null;
  role: UserRole;
  portfolio: string | null;
  faculty_id: number | null;
  dept_id: number | null;
  already_invited: boolean;
  invite_role: ChatInviteRole | null;
}

