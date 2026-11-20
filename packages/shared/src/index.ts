export type UserRole = 'student' | 'exec' | 'admin';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export const MEDIA_FOLDERS = {
  announcements: 'announcement_imgs',
  moments: 'moment_imgs',
  landmarks: 'landmark_imgs',
  avatars: 'user_imgs',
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
