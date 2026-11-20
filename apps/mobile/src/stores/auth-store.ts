import { create } from 'zustand';

import * as authApi from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import type { User } from '@/api/types';
import { queryClient } from '@/lib/query-client';
import {
  clearToken,
  getJSON,
  getToken,
  setJSON,
  setToken,
  storage,
  StorageKeys,
} from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import {
  identifyPushUser,
  requestPushPermission,
  resetPushUser,
} from '@/services/push';

export type AuthStatus =
  | 'hydrating'
  | 'signedOut'
  | 'needsProfile'
  | 'signedIn';

function resolveStatusForUser(user: User): 'needsProfile' | 'signedIn' {
  return user.profile_completed === false ? 'needsProfile' : 'signedIn';
}

type AuthState = {
  status: AuthStatus;
  token: string | null;
  user: User | null;
  /** Read persisted Supabase session + cached profile on app start. */
  hydrate: () => Promise<void>;
  /** Persist session token & profile after Microsoft SSO or Reviewer Sign-In. */
  signIn: (token: string, user: User) => Promise<void>;
  /** Update profile in store (automatically promotes needsProfile -> signedIn when completed). */
  setUser: (user: User) => void;
  signOut: (options?: { remote?: boolean }) => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'hydrating',
  token: null,
  user: null,

  hydrate: async () => {
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      const cachedUser = getJSON<User>(StorageKeys.user);
      const storedToken = session?.access_token ?? (await getToken());

      if (session?.access_token) {
        await setToken(session.access_token);
        try {
          const freshUser = await authApi.fetchMe();
          setJSON(StorageKeys.user, freshUser);
          set({
            status: resolveStatusForUser(freshUser),
            token: session.access_token,
            user: freshUser,
          });
          identifyPushUser(freshUser.id);
          return;
        } catch {
          if (cachedUser) {
            set({
              status: resolveStatusForUser(cachedUser),
              token: session.access_token,
              user: cachedUser,
            });
            identifyPushUser(cachedUser.id);
            return;
          }
        }
      }

      if (storedToken && cachedUser) {
        set({
          status: resolveStatusForUser(cachedUser),
          token: storedToken,
          user: cachedUser,
        });
        identifyPushUser(cachedUser.id);
      } else {
        set({ status: 'signedOut', token: null, user: null });
      }
    } catch {
      set({ status: 'signedOut', token: null, user: null });
    }
  },

  signIn: async (token, user) => {
    await setToken(token);
    setJSON(StorageKeys.user, user);
    set({
      status: resolveStatusForUser(user),
      token,
      user,
    });
    identifyPushUser(user.id);
    requestPushPermission();
  },

  setUser: (user) => {
    setJSON(StorageKeys.user, user);
    set((state) => ({
      user,
      status:
        state.status === 'signedOut'
          ? 'signedOut'
          : resolveStatusForUser(user),
    }));
  },

  signOut: async ({ remote = true } = {}) => {
    if (get().status === 'signedOut') return;
    if (remote) await authApi.logoutRemote();
    await clearToken();
    storage.remove(StorageKeys.user);
    resetPushUser();
    queryClient.clear();
    set({ status: 'signedOut', token: null, user: null });
  },
}));

// Keep local token synchronized when Supabase refreshes the JWT
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'TOKEN_REFRESHED' && session?.access_token) {
    void setToken(session.access_token);
    useAuthStore.setState({ token: session.access_token });
  } else if (event === 'SIGNED_OUT') {
    void useAuthStore.getState().signOut({ remote: false });
  }
});

setUnauthorizedHandler(() => {
  void useAuthStore.getState().signOut({ remote: false });
});
