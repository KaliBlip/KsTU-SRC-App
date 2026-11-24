import { create } from 'zustand';

import * as authApi from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import type { User } from '@/api/types';
import { queryClient } from '@/lib/query-client';
import {
  clearFormDrafts,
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

function resolveStatusForUser(
  user: User,
  skippedProgramThisSession = false,
): 'needsProfile' | 'signedIn' {
  // Staff & app-reviewer accounts bypass student academic onboarding
  if (
    (user.role && user.role !== 'student') ||
    user.email?.toLowerCase() === 'appreview@src-kstu.com'
  ) {
    return 'signedIn';
  }
  // Compulsory fields: Full Name + Faculty
  const hasCompulsory = Boolean(user.name?.trim() && user.faculty_id);
  if (!hasCompulsory) return 'needsProfile';

  // Programme is skippable on first login, but demanded again on next login until recorded
  if (!user.program_id && !skippedProgramThisSession) {
    return 'needsProfile';
  }

  return 'signedIn';
}

type AuthState = {
  status: AuthStatus;
  token: string | null;
  user: User | null;
  /** In-memory only: resets on every new login / restart so missing programme is requested again. */
  skippedProgramThisSession: boolean;
  /** Read persisted Supabase session + cached profile on app start. */
  hydrate: () => Promise<void>;
  /** Persist session token & profile after Student Direct Login, Microsoft SSO, or Reviewer Sign-In. */
  signIn: (token: string, user: User) => Promise<void>;
  /** Update profile in store (automatically promotes needsProfile -> signedIn when completed). */
  setUser: (user: User, options?: { skipProgram?: boolean }) => void;
  /** Allow entering the app for this session when programme is not yet listed. */
  skipProgramForSession: () => void;
  signOut: (options?: { remote?: boolean }) => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'hydrating',
  token: null,
  user: null,
  skippedProgramThisSession: false,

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

      // If there is no active Supabase session, try to refresh once before giving up
      const { data: refreshData } = await supabase.auth.refreshSession();
      if (refreshData.session?.access_token) {
        await setToken(refreshData.session.access_token);
        try {
          const freshUser = await authApi.fetchMe();
          setJSON(StorageKeys.user, freshUser);
          set({
            status: resolveStatusForUser(freshUser),
            token: refreshData.session.access_token,
            user: freshUser,
          });
          identifyPushUser(freshUser.id);
          return;
        } catch {
          if (cachedUser) {
            set({
              status: resolveStatusForUser(cachedUser),
              token: refreshData.session.access_token,
              user: cachedUser,
            });
            identifyPushUser(cachedUser.id);
            return;
          }
        }
      }

      // No active or refreshable session: purge stale stored credentials
      await clearToken();
      storage.remove(StorageKeys.user);
      set({ status: 'signedOut', token: null, user: null });
    } catch {
      await clearToken();
      storage.remove(StorageKeys.user);
      set({ status: 'signedOut', token: null, user: null });
    }
  },

  signIn: async (token, user) => {
    await setToken(token);
    setJSON(StorageKeys.user, user);
    set({
      skippedProgramThisSession: false,
      status: resolveStatusForUser(user, false),
      token,
      user,
    });
    identifyPushUser(user.id);
    requestPushPermission();
  },

  setUser: (user, options) => {
    setJSON(StorageKeys.user, user);
    set((state) => {
      const skipped = options?.skipProgram ?? state.skippedProgramThisSession;
      return {
        user,
        skippedProgramThisSession: skipped,
        status:
          state.status === 'signedOut'
            ? 'signedOut'
            : resolveStatusForUser(user, skipped),
      };
    });
  },

  skipProgramForSession: () => {
    set((state) => {
      if (!state.user) return state;
      return {
        skippedProgramThisSession: true,
        status: resolveStatusForUser(state.user, true),
      };
    });
  },

  signOut: async ({ remote = true } = {}) => {
    if (get().status === 'signedOut') return;
    if (remote) await authApi.logoutRemote();
    await clearToken();
    storage.remove(StorageKeys.user);
    clearFormDrafts();
    resetPushUser();
    queryClient.clear();
    set({
      status: 'signedOut',
      token: null,
      user: null,
      skippedProgramThisSession: false,
    });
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
