import { create } from 'zustand';

import * as authApi from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import type { User } from '@/api/types';
import { clearAnnouncementCache } from '@/lib/announcement-cache';
import { queryClient } from '@/lib/query-client';
import {
  clearFormDrafts,
  clearToken,
  getJSON,
  setJSON,
  setToken,
  storage,
  StorageKeys,
} from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import {
  identifyPushUser,
  resetPushUser,
} from '@/services/push';
import { useSettingsStore } from '@/stores/settings-store';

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
  /** Persist session token & profile after Microsoft SSO or reviewer sign-in. */
  signIn: (token: string, user: User) => Promise<void>;
  /** Update profile in store (automatically promotes needsProfile -> signedIn when completed). */
  setUser: (user: User, options?: { skipProgram?: boolean }) => void;
  /** Allow entering the app for this session when programme is not yet listed. */
  skipProgramForSession: () => void;
  signOut: (options?: { remote?: boolean }) => Promise<void>;
};

let isSigningOut = false;

function isDefinitiveAuthError(err: unknown): boolean {
  if (err && typeof err === 'object') {
    const status = (err as { status?: unknown }).status;
    if (status === 401 || status === 403) return true;
  }
  const msg =
    err instanceof Error
      ? err.message.toLowerCase()
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '').toLowerCase()
        : String(err).toLowerCase();
  return (
    msg.includes('unauthorized') ||
    msg.includes('session expired') ||
    msg.includes('no active session') ||
    msg.includes('account is inactive') ||
    msg.includes('not authenticated') ||
    msg.includes('invalid jwt') ||
    msg.includes('jwt expired') ||
    msg.includes('refresh token') ||
    msg.includes('user from sub claim') ||
    msg.includes('401') ||
    msg.includes('403')
  );
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'hydrating',
  token: null,
  user: null,
  skippedProgramThisSession: false,

  hydrate: async () => {
    let activeAccessToken: string | null = null;
    let activeSessionUserId: string | null = null;
    try {
      const { data } = await supabase.auth.getSession();
      let session = data.session;
      if (!session?.access_token) {
        const refreshed = await supabase.auth.refreshSession();
        session = refreshed.data.session;
      }
      if (!session?.access_token) throw new Error('No active session.');

      activeAccessToken = session.access_token;
      activeSessionUserId = session.user?.id ?? null;
      await setToken(session.access_token).catch(() => {});

      const freshUser = await authApi.fetchMe();
      if (freshUser.status !== 1) throw new Error('This account is inactive.');

      setJSON(StorageKeys.user, freshUser);
      set({
        status: resolveStatusForUser(freshUser),
        token: session.access_token,
        user: freshUser,
      });
      identifyPushUser(freshUser.id);
    } catch (err) {
      // On offline launch or transient network failure, keep a valid cached
      // session intact ONLY when the cached profile matches the persisted
      // Supabase session identity.
      const cachedUser = getJSON<User>(StorageKeys.user);
      const identityMatches = Boolean(
        activeSessionUserId &&
          cachedUser?.id != null &&
          String(cachedUser.id) === String(activeSessionUserId),
      );
      if (
        activeAccessToken &&
        cachedUser &&
        identityMatches &&
        cachedUser.status === 1 &&
        !isDefinitiveAuthError(err)
      ) {
        set({
          status: resolveStatusForUser(cachedUser),
          token: activeAccessToken,
          user: cachedUser,
        });
        identifyPushUser(cachedUser.id);
        return;
      }

      isSigningOut = true;
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch {
        // Clear local state even if the refresh-token revocation request fails.
      }
      try {
        await clearToken();
      } catch {
        // Ignore Keychain/Keystore deletion errors during hydration cleanup.
      }
      storage.remove(StorageKeys.user);
      resetPushUser({ clearPendingLink: false });
      queryClient.clear();
      set({ status: 'signedOut', token: null, user: null });
      isSigningOut = false;
    }
  },

  signIn: async (token, user) => {
    if (user.status !== 1) {
      await supabase.auth.signOut({ scope: 'local' });
      throw new Error('This account is inactive. Contact the SRC Office for help.');
    }
    await setToken(token);
    setJSON(StorageKeys.user, user);
    set({
      skippedProgramThisSession: false,
      status: resolveStatusForUser(user, false),
      token,
      user,
    });
    identifyPushUser(user.id);
  },

  setUser: (user, options) => {
    if (user.status !== 1) {
      void get().signOut();
      return;
    }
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
    if (get().status === 'signedOut' || isSigningOut) return;
    isSigningOut = true;
    try {
      if (remote) {
        try {
          await authApi.logoutRemote();
        } catch {
          // Always attempt local session teardown even if remote revocation fails.
        }
      }
      let localSignOutErr: unknown = null;
      try {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        localSignOutErr = error ?? null;
      } catch (err) {
        localSignOutErr = err;
      }
      const { data: remaining } = await supabase.auth.getSession();
      if (remaining.session) {
        throw (
          localSignOutErr ??
          new Error('Could not clear local session. Please try signing out again.')
        );
      }
      try {
        await clearToken();
      } catch {
        // Ignore Keychain/Keystore deletion errors so sign-out still completes.
      }
      storage.remove(StorageKeys.user);
      clearFormDrafts();
      clearAnnouncementCache();
      useSettingsStore.getState().setSetting('passkeyEnabled', false);
      resetPushUser({ clearPendingLink: true });
      queryClient.clear();
      set({
        status: 'signedOut',
        token: null,
        user: null,
        skippedProgramThisSession: false,
      });
    } finally {
      isSigningOut = false;
    }
  },
}));

// Keep local token synchronized when Supabase refreshes the JWT
supabase.auth.onAuthStateChange((event, session) => {
  if (event === 'TOKEN_REFRESHED' && session?.access_token) {
    void setToken(session.access_token).catch(() => {});
    useAuthStore.setState({ token: session.access_token });
  } else if (event === 'SIGNED_OUT') {
    void useAuthStore.getState().signOut({ remote: false });
  }
});

setUnauthorizedHandler(() => {
  void useAuthStore.getState().signOut({ remote: false });
});
