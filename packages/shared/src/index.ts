export type UserRole = 'student' | 'exec' | 'admin';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export const MEDIA_FOLDERS = {
  announcements: 'announcement_imgs',
  moments: 'moment_imgs',
  landmarks: 'landmark_imgs',
  avatars: 'user_imgs',
  scholarshipDocs: 'scholarship_documents',
  claimDocs: 'claim_documents',
  scholarshipPdfs: 'scholarship_pdfs',
  claimPdfs: 'claim_pdfs',
} as const;

export type MediaFolder = (typeof MEDIA_FOLDERS)[keyof typeof MEDIA_FOLDERS];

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
  image_sub_title: string;
  image?: string | null;
  image_description: string;
  created_at?: string;
  updated_at?: string;
}

export interface Announcement {
  id: number;
  title: string;
  featured_image: string | null;
  featured_image_min: string | null;
  status: number; // 0 = draft, 1 = published
  views: number;
  admin_id?: number | string | null;
  category_id: number;
  category_name?: string;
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

export interface PushNotificationPayload {
  announcement_id: number;
  title: string;
  body: string;
  category_id: number;
  image_url?: string | null;
  target_audience?: 'all' | 'faculty' | 'department' | 'level';
  target_filter?: string | null;
}

export const DOCUMENT_TYPE_CATALOG = [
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

export interface ScholarshipType {
  id: number;
  name: string;
  description: string | null;
  pdf_file: string | null;
  required_document_types: string[];
  optional_document_types: string[];
  status: number; // 1 = active, 0 = inactive
  created_at: string;
  updated_at: string;
}

export interface ClaimType {
  id: number;
  name: string;
  description: string | null;
  pdf_file: string | null;
  required_document_types: string[];
  optional_document_types: string[];
  status: number; // 1 = active, 0 = inactive
  created_at: string;
  updated_at: string;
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

export interface ScholarshipApplication {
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
  application_status: ApplicationStatus;
  approved_by_id?: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  is_parent_alive: boolean;
  number_of_siblings: number;
  benefited_previously: boolean;
  student_department: string;
  student_programme: string;
  department_name?: string | null;
  program_name?: string | null;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
}

export interface ClaimApplication {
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
  application_status: ApplicationStatus;
  approved_by_id?: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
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
  status: number; // 1 = active, 0 = hidden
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
  status: number; // 1 = active, 0 = hidden
  places?: LandmarkPlace[];
  created_at: string;
  updated_at: string;
}

// =========================================================
// ACADEMIC REGISTRY & STUDENT DIRECTORY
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

export interface AcademicProgram {
  id: number;
  department_id: number;
  department_name?: string;
  faculty_name?: string;
  name: string;
  degree_type: 'BTech' | 'HND' | 'MTech' | 'Diploma';
  duration_years: number;
  status: number;
  created_at: string;
  updated_at: string;
}

export interface StudentProfileRecord {
  id: string;
  full_name: string;
  email: string;
  index_no: string;
  contact: string;
  faculty_name: string;
  department_name: string;
  program_name: string;
  current_level: '100' | '200' | '300' | '400';
  role: UserRole;
  microsoft_oid?: string | null;
  created_at: string;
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
  role: 'exec' | 'admin';
  status: 'active' | 'invited' | 'revoked';
  last_sign_in_at: string | null;
  created_at: string;
}

export interface AuditLogEntry {
  id: number;
  actor_id: string | null;
  actor_name: string;
  actor_email: string;
  table_name: string;
  record_id: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE';
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
  created_at: string;
}
