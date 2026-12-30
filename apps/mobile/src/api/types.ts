/**
 * Canonical mobile client types for the KsTU SRC platform (`@kstu-src/mobile`),
 * compatible with the Supabase PostgreSQL schema and offline MMKV cache.
 */

export type UserRole =
  | 'student'
  | 'program_exec'
  | 'dept_exec'
  | 'faculty_exec'
  | 'exec'
  | 'admin';

export type User = {
  id: string | number;
  name: string;
  email: string;
  role?: UserRole;
  profile_completed?: boolean;
  microsoft_oid?: string | null;
  microsoft_tid?: string | null;
  gender: string | null;
  /** R2 object key under `user_imgs/`, or null when no photo. */
  user_img: string | null;
  /** Stored as VARCHAR(20) in Postgres, preserving leading zeroes. */
  index_no: string | number | null;
  current_level: string | null;
  current_sem: number | null;
  faculty_id: number | null;
  dept_id: number | null;
  program_id: number | null;
  status: number;
  yr_of_admission: string | null;
  yr_of_completion: string | null;
  last_seen: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
  faculty_name: string | null;
  dept_name: string | null;
  program_name: string | null;
};

/** Envelope retained for legacy auth compatibility. */
export type AuthEnvelope = {
  state: string;
  user: User;
  authorisation: {
    token: string;
    type: 'bearer' | string;
  };
};

export type MessageResponse = {
  message: string;
  applicationId?: number;
  generatedPdfUrl?: string | null;
  generatedPdfFileName?: string | null;
};

/** Standard paginated response shape used by TanStack Query infinite lists & offline cache. */
export type Paginator<T> = {
  current_page: number;
  data: T[];
  first_page_url: string;
  from: number | null;
  last_page: number;
  last_page_url: string;
  links: { url: string | null; label: string; active: boolean }[];
  next_page_url: string | null;
  path: string;
  per_page: number;
  prev_page_url: string | null;
  to: number | null;
  total: number;
};

export type AnnouncementKeyMoment = {
  id: number;
  announcement_id: number;
  sort_order?: number;
  image_sub_title: string | null;
  /** Null for text-only key moments. */
  image: string | null;
  image_description: string | null;
  created_at: string;
  updated_at: string;
};

export type Announcement = {
  id: number;
  featured_image: string | null;
  featured_image_min: string | null;
  title: string;
  status: number;
  views: number;
  admin_id?: number | string | null;
  author_id?: string | null;
  category_id: number;
  created_at: string;
  updated_at: string;
  likes_count: number;
  likes_count_formatted: string;
  views_count_formatted: string;
  liked_by_auth_user: boolean | number;
  created_at_formatted: string;
  get_announcement_key_moments?: AnnouncementKeyMoment[];
};

export type AnnouncementsPageEnvelope = {
  success: boolean;
  announcements: Paginator<Announcement>;
};

export type AnnouncementDetailEnvelope = {
  status: string;
  message: string;
  data: Announcement;
};

export type CampusLandmark = {
  id: number;
  img: string | null;
  /** DOUBLE PRECISION in Supabase Postgres (or string in cached legacy items). */
  latitude: number | string;
  longitude: number | string;
  name: string;
  campus_id: number;
  status: number;
  created_at: string;
  updated_at: string;
  campus: string;
};

export type CampusLandmarksEnvelope = {
  success: boolean;
  campus_landmarks: Paginator<CampusLandmark>;
};

export type LandmarkPlace = {
  id: number;
  name: string;
  landmark_id: string | number;
  status: number;
  created_at: string;
  updated_at: string;
};

export type LandmarkPlacesEnvelope = {
  status: string;
  message: string;
  data: LandmarkPlace[];
};

/** Shared by `scholarship_types` and `claim_types`. */
export type ApplicationType = {
  id: number;
  name: string;
  description: string | null;
  pdf_file: string | null;
  pdf_file_url: string | null;
  pdf_template_schema?: unknown;
  status: number;
  required_document_types: string[];
  optional_document_types: string[];
  created_at: string;
  updated_at: string;
};

export type ApplicationTypesEnvelope = {
  success: boolean;
  data: Paginator<ApplicationType>;
};

export type ApplicationDocument = {
  id: number;
  document_type: string;
  storage_path?: string | null;
  file_url?: string | null;
  file_path?: string | null;
  original_filename?: string | null;
  file_size?: number | null;
  mime_type?: string | null;
};

export type ScholarshipApplication = {
  id: number;
  student_id: string | number;
  scholarship_type_id?: number;
  scholarship_name: string | null;
  student_full_name: string | null;
  student_number: string | null;
  contact_number: string | null;
  parent_guardian_name: string | null;
  occupation: string | null;
  needy_reason: string | null;
  application_status: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  is_parent_alive: boolean | number | null;
  number_of_siblings: number | null;
  benefited_previously: boolean | number | null;
  student_department?: string | null;
  student_programme?: string | null;
  department_name: string | null;
  program_name: string | null;
  generated_pdf_path?: string | null;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
};

export type ClaimApplication = {
  id: number;
  student_id: string | number;
  claim_type_id?: number;
  claim_name: string | null;
  student_full_name: string | null;
  student_number: string | null;
  contact_number: string | null;
  name_of_deceased: string | null;
  relation_to_deceased: string | null;
  date_of_birth?: string | null;
  date_of_death: string | null;
  place_of_death: string | null;
  hospital_name: string | null;
  doctor_name: string | null;
  mortuary_name: string | null;
  religious_body_name: string | null;
  has_body_been_buried: boolean | number | null;
  burial_location: string | null;
  burial_date: string | null;
  level: string | null;
  application_status: string | null;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  student_department?: string | null;
  student_programme?: string | null;
  department_name: string | null;
  program_name: string | null;
  generated_pdf_path?: string | null;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
};

export type ApplicationsEnvelope<T> = {
  success: boolean;
  data: Paginator<T>;
};
