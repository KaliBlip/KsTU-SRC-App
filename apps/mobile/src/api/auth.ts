import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';

import type { MessageResponse, User } from '@/api/types';
import { supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

interface ProfileJoinRow {
  id: string;
  microsoft_oid: string | null;
  microsoft_tid: string | null;
  email: string;
  name: string;
  role: 'student' | 'program_exec' | 'dept_exec' | 'faculty_exec' | 'exec' | 'admin';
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

export interface FacultyOption {
  id: number;
  name: string;
}

export interface DepartmentOption {
  id: number;
  faculty_id: number;
  name: string;
}

export interface ProgramOption {
  id: number;
  department_id: number;
  name: string;
  program_type?: string | null;
  level_count?: number | null;
}

export interface AcademicHierarchy {
  faculties: FacultyOption[];
  departments: DepartmentOption[];
  programs: ProgramOption[];
}

export interface CompleteProfileInput {
  name: string;
  index_no?: string;
  gender?: 'male' | 'female';
  phone?: string;
  faculty_id: number;
  dept_id?: number | null;
  program_id?: number | null;
  current_level?: string;
  current_sem?: number;
  yr_of_admission?: string;
  yr_of_completion?: string;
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

  if (authError) {
    const status = (authError as { status?: number }).status;
    const msg = authError.message?.toLowerCase() ?? '';
    const isTransientErr =
      authError.name === 'AuthRetryableFetchError' ||
      status === 0 ||
      (typeof status === 'number' && status >= 500) ||
      msg.includes('network') ||
      msg.includes('fetch') ||
      msg.includes('timeout');
    if (isTransientErr) {
      throw authError;
    }
    const err = new Error('Session expired. Please sign in again.') as Error & {
      status?: number;
    };
    err.status = status ?? 401;
    throw err;
  }

  if (!authUser) {
    const err = new Error('Session expired. Please sign in again.') as Error & {
      status?: number;
    };
    err.status = 401;
    throw err;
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
 * Initiates Microsoft Entra ID (`@kstu.edu.gh`) OAuth 2.0 PKCE authentication.
 */
export async function signInWithMicrosoftEntra(): Promise<{
  token: string;
  user: User;
}> {
  const redirectTo = Linking.createURL('auth/callback', { scheme: 'kstusrc' });

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'azure',
    options: {
      redirectTo,
      scopes: 'openid profile email',
      skipBrowserRedirect: true,
    },
  });

  if (error || !data?.url) {
    throw new Error(
      error?.message || 'Could not start KsTU Microsoft Single Sign-On.',
    );
  }

  const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

  if (result.type !== 'success' || !result.url) {
    throw new Error('Microsoft sign-in was cancelled.');
  }

  const callbackUrl = new URL(result.url);
  const hashParams = new URLSearchParams(
    callbackUrl.hash ? callbackUrl.hash.slice(1) : '',
  );

  const errorDescription =
    callbackUrl.searchParams.get('error_description') ||
    hashParams.get('error_description');
  if (errorDescription) {
    throw new Error(decodeURIComponent(errorDescription.replace(/\+/g, ' ')));
  }

  const code = callbackUrl.searchParams.get('code');
  if (code) {
    const { data: sessionData, error: codeError } =
      await supabase.auth.exchangeCodeForSession(code);
    if (codeError || !sessionData.session) {
      throw new Error(
        codeError?.message || 'Failed to exchange Microsoft authorization code.',
      );
    }
    const user = await fetchMe();
    return { token: sessionData.session.access_token, user };
  }

  const accessToken = hashParams.get('access_token');
  const refreshToken = hashParams.get('refresh_token');
  if (accessToken && refreshToken) {
    const { data: sessionData, error: setErr } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (setErr || !sessionData.session) {
      throw new Error(
        setErr?.message || 'Failed to establish Microsoft session.',
      );
    }
    const user = await fetchMe();
    return { token: sessionData.session.access_token, user };
  }

  throw new Error('Microsoft sign-in did not return an authorization code.');
}

/**
 * Signs in with the fixed App Store reviewer account. Password sign-in is not
 * exposed for general student accounts; students use Microsoft Entra SSO.
 */
export async function loginReviewer(password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: 'appreview@src-kstu.com',
    password,
  });

  if (error || !data.session) {
    throw new Error(error?.message || 'Sign-in failed.');
  }

  const user = await fetchMe();
  if (user.email.toLowerCase() !== 'appreview@src-kstu.com') {
    await supabase.auth.signOut({ scope: 'local' });
    throw new Error('The reviewer sign-in is not available for this account.');
  }
  return { token: data.session.access_token, user };
}

/** Starts the authenticated, server-side account deletion flow. */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account', {
    body: {},
  });
  if (error) {
    throw new Error(error.message || 'Could not delete your account.');
  }
  await supabase.auth.signOut({ scope: 'local' });
}

/**
 * Fetches the full KsTU academic hierarchy (`faculties` → `departments` → `programs`)
 * for student onboarding (`complete-profile.tsx`).
 */
export async function fetchAcademicHierarchy(): Promise<AcademicHierarchy> {
  const [facRes, deptRes, progRes] = await Promise.all([
    supabase.from('faculties').select('id, name').order('name', { ascending: true }),
    supabase
      .from('departments')
      .select('id, faculty_id, name')
      .order('name', { ascending: true }),
    supabase
      .from('programs')
      .select('id, department_id, name, program_type, level_count')
      .order('name', { ascending: true }),
  ]);

  if (facRes.error) throw new Error(facRes.error.message);
  if (deptRes.error) throw new Error(deptRes.error.message);
  if (progRes.error) throw new Error(progRes.error.message);

  return {
    faculties: (facRes.data ?? []) as FacultyOption[],
    departments: (deptRes.data ?? []) as DepartmentOption[],
    programs: (progRes.data ?? []) as ProgramOption[],
  };
}

/**
 * Saves the student's academic onboarding details and marks `profile_completed = true`.
 */
export async function completeAcademicProfile(
  input: CompleteProfileInput,
): Promise<User> {
  const {
    data: { user: authUser },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    const status = (authError as { status?: number }).status;
    const msg = authError.message?.toLowerCase() ?? '';
    const isTransientErr =
      authError.name === 'AuthRetryableFetchError' ||
      status === 0 ||
      (typeof status === 'number' && status >= 500) ||
      msg.includes('network') ||
      msg.includes('fetch') ||
      msg.includes('timeout');
    if (isTransientErr) {
      throw authError;
    }
    const err = new Error('Session expired. Please sign in again.') as Error & {
      status?: number;
    };
    err.status = status ?? 401;
    throw err;
  }

  if (!authUser) {
    const err = new Error('Session expired. Please sign in again.') as Error & {
      status?: number;
    };
    err.status = 401;
    throw err;
  }

  const trimmedName = input.name.trim();
  const isFullyCompleted = Boolean(
    trimmedName && input.faculty_id && input.program_id,
  );

  const updatePayload: Record<string, unknown> = {
    name: trimmedName,
    faculty_id: input.faculty_id,
    dept_id: input.dept_id ?? null,
    program_id: input.program_id ?? null,
    profile_completed: isFullyCompleted,
    updated_at: new Date().toISOString(),
  };

  if (input.index_no?.trim()) {
    const cleanedIndex = input.index_no.trim();
    const indexDigits = cleanedIndex.replace(/\D/g, '');
    const userEmail = (authUser.email || '').trim().toLowerCase();
    const kstuMatch = userEmail.match(
      /^([a-z0-9._-]+)@([a-z0-9-]+\.)?kstu\.edu\.gh$/i,
    );
    const emailTrailingDigits = kstuMatch?.[1]?.match(/(\d{6})$/)?.[1];

    if (
      emailTrailingDigits &&
      (indexDigits.length < 8 || indexDigits.slice(-6) !== emailTrailingDigits)
    ) {
      throw new Error(
        'Your index number must match your verified @kstu.edu.gh student email.',
      );
    }
    updatePayload.index_no = cleanedIndex;
  }
  if (input.gender) updatePayload.gender = input.gender;
  if (input.phone?.trim()) updatePayload.phone = input.phone.trim();
  if (input.current_level) updatePayload.current_level = input.current_level;
  if (input.current_sem) updatePayload.current_sem = input.current_sem;
  if (input.yr_of_admission?.trim()) {
    updatePayload.yr_of_admission = input.yr_of_admission.trim();
  }
  if (input.yr_of_completion?.trim()) {
    updatePayload.yr_of_completion = input.yr_of_completion.trim();
  }

  const { error: updateErr } = await supabase
    .from('profiles')
    .update(updatePayload)
    .eq('id', authUser.id);

  if (updateErr) {
    throw new Error(
      updateErr.message || 'Could not save academic profile details.',
    );
  }

  return fetchMe();
}

/**
 * Signs out the active Supabase session.
 */
export async function logoutRemote(): Promise<void> {
  try {
    await supabase.auth.signOut({ scope: 'local' });
  } catch {
    // Ignore network errors during local sign-out
  }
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
