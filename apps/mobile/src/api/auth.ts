import type { MessageResponse, User } from '@/api/types';
import { supabase } from '@/lib/supabase';

interface ProfileJoinRow {
  id: string;
  microsoft_oid: string | null;
  microsoft_tid: string | null;
  email: string;
  name: string;
  role: 'student' | 'exec' | 'admin';
  profile_completed: boolean;
  index_no: string | null;
  gender: string | null;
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
  faculties?: { name?: string } | null;
  departments?: { name?: string } | null;
  programs?: { name?: string } | null;
}

export function mapProfileRowToUser(row: ProfileJoinRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    profile_completed: Boolean(row.profile_completed),
    microsoft_oid: row.microsoft_oid,
    microsoft_tid: row.microsoft_tid,
    gender: row.gender,
    user_img: row.user_img,
    index_no: row.index_no ?? '',
    current_level: row.current_level,
    current_sem: row.current_sem,
    faculty_id: row.faculty_id,
    dept_id: row.dept_id,
    program_id: row.program_id,
    status: row.status,
    yr_of_admission: row.yr_of_admission,
    yr_of_completion: row.yr_of_completion,
    last_seen: row.last_seen,
    phone: row.phone,
    created_at: row.created_at,
    updated_at: row.updated_at,
    faculty_name: row.faculties?.name ?? null,
    dept_name: row.departments?.name ?? null,
    program_name: row.programs?.name ?? null,
  };
}

/**
 * Fetches the authenticated student's profile row with joined faculty,
 * department, and programme names.
 */
export async function fetchMe(): Promise<User> {
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    throw new Error('Session expired. Please sign in again.');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*, faculties(name), departments(name), programs(name)')
    .eq('id', authUser.id)
    .single();

  if (error || !data) {
    throw new Error(error?.message || 'Could not load student profile.');
  }

  return mapProfileRowToUser(data as unknown as ProfileJoinRow);
}

/**
 * Signs in with Email & Password (used for App Store / Google Play Reviewer
 * account `appreview@src-kstu.com` or development testing).
 */
export async function login(identifier: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: identifier.trim(),
    password,
  });

  if (error || !data.session) {
    throw new Error(error?.message || 'Sign-in failed.');
  }

  const user = await fetchMe();
  return { token: data.session.access_token, user };
}

/**
 * Signs out the active Supabase session.
 */
export async function logoutRemote(): Promise<void> {
  try {
    await supabase.auth.signOut();
  } catch {
    // Ignore network errors during local sign-out
  }
}

export async function forgotPassword(
  identifier: string,
): Promise<MessageResponse> {
  const { error } = await supabase.auth.resetPasswordForEmail(
    identifier.trim(),
  );
  if (error) {
    throw new Error(error.message);
  }
  return {
    message:
      'Password reset instructions sent. Students using @kstu.edu.gh should reset via Microsoft Entra SSO.',
  };
}

export async function updatePassword(
  _oldPassword: string,
  password: string,
  confirmation: string,
): Promise<MessageResponse> {
  if (password !== confirmation) {
    throw new Error('New password and confirmation do not match.');
  }
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    throw new Error(error.message);
  }
  return { message: 'Password updated successfully.' };
}

export type PickedImage = { uri: string; name?: string; mimeType?: string };

/**
 * Uploads a new avatar to Cloudflare R2 (`user_imgs/`) via the
 * `r2-presign-upload` Edge Function and updates `public.profiles.user_img`.
 */
export async function updateProfilePhoto(
  image: PickedImage,
): Promise<MessageResponse> {
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !authUser) {
    throw new Error('Please sign in to update your profile photo.');
  }

  const contentType = image.mimeType || 'image/jpeg';
  const ext = contentType.includes('png')
    ? 'png'
    : contentType.includes('webp')
      ? 'webp'
      : 'jpg';

  const { data: presignData, error: presignError } =
    await supabase.functions.invoke('r2-presign-upload', {
      body: {
        folder: 'user_imgs',
        contentType,
        extension: ext,
      },
    });

  if (presignError || !presignData?.uploadUrl) {
    throw new Error(
      presignError?.message || 'Could not authorize profile photo upload.',
    );
  }

  const fileRes = await fetch(image.uri);
  const arrayBuffer = await fileRes.arrayBuffer();

  const putRes = await fetch(presignData.uploadUrl as string, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: arrayBuffer,
  });

  if (!putRes.ok) {
    throw new Error('Failed to upload profile photo to media storage.');
  }

  const savedKey =
    (presignData.key as string | undefined) ||
    String(presignData.objectKey ?? '').replace(/^user_imgs\//, '');

  const { error: updateErr } = await supabase
    .from('profiles')
    .update({
      user_img: savedKey,
      updated_at: new Date().toISOString(),
    })
    .eq('id', authUser.id);

  if (updateErr) {
    throw new Error(updateErr.message || 'Could not update profile record.');
  }

  return { message: 'Profile photo updated successfully.' };
}
