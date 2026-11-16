/**
 * Types derived from live production fixtures in
 * src_kstu_app/review-docs/api-fixtures/ (01-post-login.json .. 10-get-landmark-places.json).
 */

export type User = {
  id: number;
  name: string;
  email: string;
  gender: string | null;
  /** File name under /storage/user_imgs/, or null when no photo. */
  user_img: string | null;
  /** Serialised as a NUMBER by Laravel — leading zero is lost. Use formatIndexNumber(). */
  index_no: number | string;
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

/** Envelope returned by both POST /login and GET /me. */
export type AuthEnvelope = {
  state: string;
  user: User;
  authorisation: {
    /** Real JWT on /login, but ALWAYS "" on /me — never persist it from /me. */
    token: string;
    type: 'bearer' | string;
  };
};

export type MessageResponse = {
  message: string;
};

/** Standard Laravel LengthAwarePaginator. `from`/`to` are null on empty pages. */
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
  image_sub_title: string | null;
  /** Can be null for text-only key moments — never construct a storage URL when null/empty. */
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
  admin_id: number;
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
  /** May contain leading/trailing whitespace — always .trim() before parsing. */
  latitude: string;
  longitude: string;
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
