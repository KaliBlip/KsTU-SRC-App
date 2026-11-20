export type UserRole = 'student' | 'exec' | 'admin';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export const MEDIA_FOLDERS = {
  announcements: 'announcement_imgs',
  moments: 'moment_imgs',
  landmarks: 'landmark_imgs',
  avatars: 'user_imgs',
  scholarshipDocs: 'scholarship_documents',
  claimDocs: 'claim_documents',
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

export interface ApplicationDocument {
  id: number;
  document_type: string;
  file_url?: string | null;
  file_path?: string | null;
  original_filename?: string | null;
}

export interface ScholarshipApplication {
  id: number;
  student_id: number;
  scholarship_name: string | null;
  student_full_name: string | null;
  student_number: string | null;
  contact_number: string | null;
  parent_guardian_name: string | null;
  occupation: string | null;
  needy_reason: string | null;
  application_status: ApplicationStatus;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  decision_notes?: string | null;
  disbursed_amount?: number | null;
  is_parent_alive: boolean | number | null;
  number_of_siblings: number | null;
  benefited_previously: boolean | number | null;
  department_name: string | null;
  program_name: string | null;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
}

export interface ClaimApplication {
  id: number;
  student_id: number;
  claim_name: string | null;
  student_full_name: string | null;
  student_number: string | null;
  contact_number: string | null;
  name_of_deceased: string | null;
  relation_to_deceased: string | null;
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
  application_status: ApplicationStatus;
  approved_by_name: string | null;
  approved_at: string | null;
  rejection_reason: string | null;
  decision_notes?: string | null;
  disbursed_amount?: number | null;
  department_name: string | null;
  program_name: string | null;
  documents?: ApplicationDocument[];
  created_at: string;
  updated_at: string;
}

export interface ApplicationReviewDecision {
  application_id: number;
  decision: 'approved' | 'rejected';
  rejection_reason?: string | null;
  decision_notes?: string | null;
  disbursed_amount?: number | null;
}
