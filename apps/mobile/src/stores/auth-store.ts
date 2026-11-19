import { create } from 'zustand';

import * as authApi from '@/api/auth';
import { setUnauthorizedHandler } from '@/api/client';
import type { User } from '@/api/types';
import { queryClient } from '@/lib/query-client';
import { clearToken, getJSON, getToken, setJSON, setToken, storage, StorageKeys } from '@/lib/storage';
import { identifyPushUser, requestPushPermission, resetPushUser } from '@/services/push';

type AuthStatus = 'hydrating' | 'signedOut' | 'signedIn';

type AuthState = {
  status: AuthStatus;
  token: string | null;
  user: User | null;
  /** Read persisted session on app start. */
  hydrate: () => Promise<void>;
  /** Only path that writes the token — called after POST /login. */
  signIn: (token: string, user: User) => Promise<void>;
  /** Profile refresh from GET /me. NEVER touches the token (its token is ""). */
  setUser: (user: User) => void;
  signOut: (options?: { remote?: boolean }) => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'hydrating',
  token: null,
  user: null,

  hydrate: async () => {
    const token = await getToken();
    const user = getJSON<User>(StorageKeys.user);
    if (token && user) {
      set({ status: 'signedIn', token, user });
      identifyPushUser(user.id);
    } else {
      set({ status: 'signedOut', token: null, user: null });
    }
  },

  signIn: async (token, user) => {
    await setToken(token);
    setJSON(StorageKeys.user, user);
    set({ status: 'signedIn', token, user });
    identifyPushUser(user.id);
    requestPushPermission();
  },

  setUser: (user) => {
    setJSON(StorageKeys.user, user);
    set({ user });
  },

  signOut: async ({ remote = true } = {}) => {
    if (get().status === 'signedOut') return;
    if (remote) await authApi.logoutRemote();
    await clearToken();
    // Remove only auth data — keep onboarding flag & caches (Flutter wiped everything — B-07).
    storage.remove(StorageKeys.user);
    resetPushUser();
    queryClient.clear();
    set({ status: 'signedOut', token: null, user: null });
  },
}));

// Any 401 from an authenticated request → local sign-out (token already invalid, skip remote call).
setUnauthorizedHandler(() => {
  void useAuthStore.getState().signOut({ remote: false });
});
