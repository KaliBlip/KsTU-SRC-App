import { apiRequest } from '@/api/client';
import type { AuthEnvelope, MessageResponse, User } from '@/api/types';

/** Accepts either the student email or index number in the `email` field. */
export async function login(identifier: string, password: string) {
  const res = await apiRequest<AuthEnvelope>('/login', {
    method: 'POST',
    auth: false,
    body: { email: identifier.trim(), password },
  });
  if (!res?.authorisation?.token) {
    throw new Error('Login succeeded but no token was returned.');
  }
  return { token: res.authorisation.token, user: res.user };
}

/** Returns the profile only. The /me token is always "" and must be ignored. */
export async function fetchMe(): Promise<User> {
  const res = await apiRequest<AuthEnvelope>('/me');
  return res.user;
}

/**
 * Revokes the token server-side (Flutter never did this — B-07).
 * Failures are swallowed: local sign-out must always succeed.
 */
export async function logoutRemote(): Promise<void> {
  try {
    await apiRequest('/logout', { method: 'POST', timeoutMs: 5_000 });
  } catch {
    // ignore
  }
}

export function forgotPassword(identifier: string) {
  return apiRequest<MessageResponse>('/forgot-password', {
    method: 'POST',
    auth: false,
    body: { email: identifier.trim() },
  });
}

export function updatePassword(oldPassword: string, password: string, confirmation: string) {
  return apiRequest<MessageResponse>('/update-password', {
    method: 'POST',
    body: { old_pass: oldPassword, password, password_confirmation: confirmation },
  });
}

export type PickedImage = { uri: string; name?: string; mimeType?: string };

export function updateProfilePhoto(image: PickedImage) {
  const form = new FormData();
  form.append('user_img', {
    uri: image.uri,
    name: image.name ?? `profile_${Date.now()}.jpg`,
    type: image.mimeType ?? 'image/jpeg',
  } as unknown as Blob);
  return apiRequest<MessageResponse>('/me/update-dp', { method: 'POST', body: form, timeoutMs: 60_000 });
}
