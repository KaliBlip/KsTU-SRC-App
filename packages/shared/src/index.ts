/**
 * Canonical types for the KsTU SRC platform, shared by apps/mobile,
 * apps/admin and the Cloudflare Workers.
 *
 * These mirror the Postgres schema in supabase/migrations/. When a column
 * changes there, change it here in the same commit.
 */

// =========================================================
// ENUMS & LOOKUPS
// =========================================================

export type UserRole = 'student' | 'exec' | 'admin';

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
 * Folder prefixes inside the public Cloudflare R2 bucket. Private scholarship
 * and claim attachments do not live here — they go to Supabase Storage.
 */
export const MEDIA_FOLDERS = {
  announcements: 'announcement_imgs',
  moments: 'moment_imgs',
  landmarks: 'landmark_imgs',
  avatars: 'user_imgs',
  forms: 'forms',
} as const;

export type MediaFolder = (typeof MEDIA_FOLDERS)[keyof typeof MEDIA_FOLDERS];

/** Private Supabase Storage buckets, created by the rls_and_security migration. */
export const PRIVATE_BUCKETS = {
  scholarshipDocuments: 'scholarship_documents',
  claimDocuments: 'claim_documents',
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
/**
 * Resolve a stored media value to a URL.
 *
 * Columns such as `featured_image_min` may hold either a bare R2 object key
 * or an absolute URL, depending on whether the row was written by the admin
 * dashboard or carried over from the legacy Laravel data. Absolute values are
 * returned untouched.
 *
 * `baseUrl` is passed in rather than read from a constant so this package
 * stays environment-agnostic — each app supplies its own configured origin.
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

  // Keys are sometimes already stored folder-qualified (e.g. "forms/x.pdf").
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
// ACADEMIC HIERARCHY
// =========================================================

export interface Faculty {
  id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Department {
  id: number;
  faculty_id: number;
  name: string;
  created_at: string;
  updated_at: string;
}

export interface Program {
  id: number;
  department_id: number;
  name: string;
  created_at: string;
  updated_at: string;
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

  /**
   * VARCHAR(20), not an integer. The legacy MySQL column was numeric, which
   * silently truncated the leading zero on every index number.
   */
  index_no: string | null;
  gender: Gender | null;
  /** R2 object key under `user_imgs/`. */
  user_img: string | null;
  phone: string | null;
  current_level: string | null;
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

// =========================================================
// ANNOUNCEMENTS
// =========================================================

export interface Announcement {
  id: number;
  category_id: number;
  author_id: string | null;
  title: string;
  featured_image: string;
  /** Thumbnail kept under 300 KB so WhatsApp renders the OG card. */
  featured_image_min: string;
  status: number;
  views: number;
  push_sent_at: string | null;
  created_at: string;
  updated_at: string;
}

/**
 * Row shape returned by the `get_announcements_feed` RPC.
 *
 * `likes_count` is an aggregate over all users while `liked_by_auth_user`
 * reflects only the caller, which is what replaced the legacy `liked_users`
 * array — that array shipped every liker's email, phone and index number to
 * every client.
 *
 * `total_count` is the same on every row of a page (a window aggregate), and
 * is absent entirely when the page is empty.
 */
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

/** `get_announcement_detail` RPC — the feed row without `total_count`. */
export type AnnouncementDetailRow = Omit<AnnouncementFeedRow, 'total_count'>;

export interface AnnouncementKeyMoment {
  id: number;
  announcement_id: number;
  sort_order: number;
  image_sub_title: string;
  /** Null for text-only moments. */
  image: string | null;
  image_description: string;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementLike {
  announcement_id: number;
  user_id: string;
  created_at: string;
}

/** `get_announcement_share_preview` RPC, called by the share-router Worker. */
export interface AnnouncementSharePreview {
  id: number;
  title: string;
  featured_image_min: string;
  created_at: string;
}

// =========================================================
// CAMPUS MAP
// =========================================================

export interface CampusLandmark {
  id: number;
  campus_id: number;
  name: string;
  /** R2 object key under `landmark_imgs/`. */
  img: string | null;
  /** DOUBLE PRECISION. The legacy API returned whitespace-padded strings. */
  latitude: number;
  longitude: number;
  status: number;
  created_at: string;
  updated_at: string;
}

export interface LandmarkPlace {
  id: number;
  landmark_id: number;
  name: string;
  status: number;
  created_at: string;
  updated_at: string;
}

// =========================================================
// SCHOLARSHIPS & CLAIMS
// =========================================================

/** Shared shape of `scholarship_types` and `claim_types`. */
export interface ApplicationType {
  id: number;
  name: string;
  description: string | null;
  /** R2 object key for the blank PDF form, under `forms/`. */
  pdf_file: string | null;
  required_document_types: string[];
  optional_document_types: string[];
  status: number;
  created_at: string;
  updated_at: string;
}

export type ScholarshipType = ApplicationType;
export type ClaimType = ApplicationType;

/** Approval columns, written only by the review RPCs. */
export interface ReviewFields {
  application_status: ApplicationStatus;
  approved_by_id: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
}

export interface ScholarshipApplication extends ReviewFields {
  id: number;
  student_id: string;
  scholarship_type_id: number;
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
  status: number;
  created_at: string;
  updated_at: string;
}

export interface ClaimApplication extends ReviewFields {
  id: number;
  student_id: string;
  claim_type_id: number;
  student_full_name: string;
  student_number: string;
  contact_number: string;
  level: string;
  date_of_birth: string | null;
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
  status: number;
  created_at: string;
  updated_at: string;
}

/** Shared shape of `application_documents` and `claim_documents`. */
export interface ApplicationDocument {
  id: number;
  document_type: string;
  /** Path inside the private Supabase Storage bucket. */
  storage_path: string;
  original_filename: string;
  file_size: number;
  mime_type: string;
  created_at: string;
}

export interface ScholarshipDocument extends ApplicationDocument {
  application_id: number;
}

export interface ClaimDocument extends ApplicationDocument {
  claim_id: number;
}

// =========================================================
// AUDIT
// =========================================================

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
