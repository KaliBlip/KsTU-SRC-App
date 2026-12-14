import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as authApi from '@/api/auth';
import { useAuthStore } from '@/stores/auth-store';

export const authKeys = {
  me: ['auth', 'me'] as const,
  academicHierarchy: ['auth', 'academic-hierarchy'] as const,
};

/** Password sign-in reserved for the fixed App Store reviewer account. */
export function useReviewerLogin() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({
    mutationFn: (password: string) => authApi.loginReviewer(password),
    onSuccess: async ({ token, user }) => {
      await signIn(token, user);
    },
  });
}

/**
 * Microsoft Entra ID (`@kstu.edu.gh`) OAuth 2.0 PKCE sign-in hook.
 */
export function useMicrosoftLogin() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({
    mutationFn: () => authApi.signInWithMicrosoftEntra(),
    onSuccess: async ({ token, user }) => {
      await signIn(token, user);
    },
  });
}

/** Refreshes the profile from `public.profiles` and updates `user` in the store. */
export function useMe() {
  const status = useAuthStore((s) => s.status);
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery({
    queryKey: authKeys.me,
    enabled: status === 'signedIn' || status === 'needsProfile',
    queryFn: async () => {
      const user = await authApi.fetchMe();
      setUser(user);
      return user;
    },
  });
}

export function useAcademicHierarchy() {
  return useQuery({
    queryKey: authKeys.academicHierarchy,
    queryFn: authApi.fetchAcademicHierarchy,
    staleTime: 1000 * 60 * 30,
  });
}

export function useCompleteProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: authApi.CompleteProfileInput & { skipProgram?: boolean }) =>
      authApi.completeAcademicProfile(input),
    onSuccess: (updatedUser, variables) => {
      setUser(updatedUser, { skipProgram: Boolean(variables.skipProgram) });
      void qc.invalidateQueries({ queryKey: authKeys.me });
    },
  });
}

export function useLogout() {
  const signOut = useAuthStore((s) => s.signOut);
  return useMutation({ mutationFn: () => signOut() });
}

export function useDeleteAccount() {
  const signOut = useAuthStore((s) => s.signOut);
  return useMutation({
    mutationFn: () => authApi.deleteAccount(),
    onSuccess: async () => signOut({ remote: false }),
  });
}

export function useUpdateProfilePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (image: authApi.PickedImage) =>
      authApi.updateProfilePhoto(image),
    onSuccess: () => qc.invalidateQueries({ queryKey: authKeys.me }),
  });
}
