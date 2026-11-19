import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import * as authApi from '@/api/auth';
import { useAuthStore } from '@/stores/auth-store';

export const authKeys = {
  me: ['auth', 'me'] as const,
};

export function useLogin() {
  const signIn = useAuthStore((s) => s.signIn);
  return useMutation({
    mutationFn: ({ identifier, password }: { identifier: string; password: string }) =>
      authApi.login(identifier, password),
    onSuccess: async ({ token, user }) => {
      await signIn(token, user);
    },
  });
}

/** Refreshes the profile from GET /me and updates only `user` in the store. */
export function useMe() {
  const status = useAuthStore((s) => s.status);
  const setUser = useAuthStore((s) => s.setUser);
  return useQuery({
    queryKey: authKeys.me,
    enabled: status === 'signedIn',
    queryFn: async () => {
      const user = await authApi.fetchMe();
      setUser(user);
      return user;
    },
  });
}

export function useLogout() {
  const signOut = useAuthStore((s) => s.signOut);
  return useMutation({ mutationFn: () => signOut() });
}

export function useForgotPassword() {
  return useMutation({
    mutationFn: (identifier: string) => authApi.forgotPassword(identifier),
  });
}

export function useUpdatePassword() {
  return useMutation({
    mutationFn: (v: { oldPassword: string; password: string; confirmation: string }) =>
      authApi.updatePassword(v.oldPassword, v.password, v.confirmation),
  });
}

export function useUpdateProfilePhoto() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (image: authApi.PickedImage) => authApi.updateProfilePhoto(image),
    onSuccess: () => qc.invalidateQueries({ queryKey: authKeys.me }),
  });
}
