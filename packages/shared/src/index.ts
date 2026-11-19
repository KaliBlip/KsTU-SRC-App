export type UserRole = 'student' | 'exec' | 'admin';

export type ApplicationStatus = 'pending' | 'approved' | 'rejected';

export const MEDIA_FOLDERS = {
  announcements: 'announcement_imgs',
  moments: 'moment_imgs',
  landmarks: 'landmark_imgs',
  avatars: 'user_imgs',
} as const;
