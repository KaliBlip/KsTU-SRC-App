'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { AdminProfile, AuthState } from '@/types/auth';
import {
  canAccessModule,
  isStaffRole,
  type AdminModuleKey,
  type UserRole,
} from '@kstu-src/shared';

interface AuthContextType extends AuthState {
  signInWithPassword: (email: string, password: string) => Promise<{ error: Error | null }>;
  signInWithMicrosoft: () => Promise<{ error: Error | null }>;
  enterDemoExecutiveMode: (demoRole?: 'exec' | 'admin') => void;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const DEMO_STORAGE_KEY = 'kstu_src_admin_demo_exec';
const IS_DEV =
  process.env.NODE_ENV === 'development' &&
  process.env.NEXT_PUBLIC_ENABLE_DEMO_AUTH === 'true';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<AdminProfile | null>(null);
  const [role, setRole] = useState<UserRole | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async (userId: string, userEmail?: string): Promise<AdminProfile | null> => {
    try {
      const { data, error: profileError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (profileError) {
        console.warn('Error fetching profile from Supabase:', profileError.message);
      }

      if (data) {
        return {
          id: data.id,
          email: data.email || userEmail || '',
          full_name: data.full_name || data.name || null,
          role: (data.role as UserRole) || 'student',
          portfolio: data.portfolio || null,
          academic_year: data.academic_year || null,
          faculty_id: data.faculty_id ? Number(data.faculty_id) : null,
          dept_id: data.dept_id ? Number(data.dept_id) : null,
          program_id: data.program_id ? Number(data.program_id) : null,
          permissions: Array.isArray(data.permissions)
            ? (data.permissions as AdminModuleKey[])
            : null,
          department: data.department || null,
          avatar_url: data.avatar_url || null,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };
      }

      return {
        id: userId,
        email: userEmail || '',
        full_name: userEmail?.split('@')[0] || 'Executive User',
        role: 'student',
      };
    } catch (err: unknown) {
      console.error('Failed to load user profile:', err);
      return null;
    }
  }, []);

  const applyDemoSession = useCallback((demoRole: 'exec' | 'admin' = 'admin') => {
    const mockUser = {
      id: '00000000-0000-0000-0000-000000000001',
      email: 'president@src-kstu.com',
      app_metadata: { role: demoRole },
      user_metadata: { full_name: 'SRC Executive Administrator' },
      aud: 'authenticated',
      created_at: new Date().toISOString(),
    } as unknown as User;

    const mockProfile: AdminProfile = {
      id: mockUser.id,
      email: 'president@src-kstu.com',
      full_name: 'SRC Executive Administrator',
      role: demoRole,
      department: 'SRC Executive Council',
    };

    setUser(mockUser);
    setProfile(mockProfile);
    setRole(demoRole);
    setLoading(false);
  }, []);

  const handleUserChange = useCallback(
    async (currentUser: User | null) => {
      if (!currentUser) {
        if (IS_DEV && typeof window !== 'undefined') {
          const savedDemo = window.sessionStorage.getItem(DEMO_STORAGE_KEY) as 'exec' | 'admin' | null;
          if (savedDemo === 'exec' || savedDemo === 'admin') {
            applyDemoSession(savedDemo);
            return;
          }
        }
        setUser(null);
        setProfile(null);
        setRole(null);
        setLoading(false);
        return;
      }

      setUser(currentUser);
      const userProf = await fetchProfile(currentUser.id, currentUser.email);
      setProfile(userProf);
      setRole(userProf?.role || null);
      setLoading(false);
    },
    [fetchProfile, applyDemoSession],
  );

  useEffect(() => {
    let mounted = true;

    supabase.auth.getSession().then(({ data: { session }, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }
      void handleUserChange(session?.user ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (!mounted) return;
      await handleUserChange(session?.user ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [handleUserChange]);

  const signInWithPassword = async (email: string, password: string) => {
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return { error: signInError };
      }

      if (data.user) {
        await handleUserChange(data.user);
      }

      return { error: null };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'An unexpected error occurred during sign in.';
      setError(errorMsg);
      return { error: new Error(errorMsg) };
    }
  };

  const signInWithMicrosoft = async () => {
    setError(null);
    try {
      const { data, error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'azure',
        options: {
          redirectTo: `${window.location.origin}/auth/callback`,
          scopes: 'openid profile email',
        },
      });

      if (signInError) {
        setError(signInError.message);
        return { error: signInError };
      }

      // The OAuth flow will redirect to the callback page
      return { error: null };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : 'An unexpected error occurred during sign in.';
      setError(errorMsg);
      return { error: new Error(errorMsg) };
    }
  };

  const enterDemoExecutiveMode = (demoRole: 'exec' | 'admin' = 'admin') => {
    if (!IS_DEV) return;
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(DEMO_STORAGE_KEY, demoRole);
    }
    applyDemoSession(demoRole);
  };

  const signOut = async () => {
    setError(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(DEMO_STORAGE_KEY);
    }
    try {
      await supabase.auth.signOut();
    } catch {
      // ignore offline signOut error
    }
    setUser(null);
    setProfile(null);
    setRole(null);
  };

  const refreshProfile = async () => {
    if (user) {
      const refreshed = await fetchProfile(user.id, user.email);
      setProfile(refreshed);
      setRole(refreshed?.role || null);
    }
  };

  const isExecutive = isStaffRole(role);
  const canAccess = useCallback(
    (moduleKey: AdminModuleKey) => canAccessModule(role, profile?.permissions, moduleKey),
    [role, profile?.permissions],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        isExecutive,
        canAccess,
        error,
        signInWithPassword,
        signInWithMicrosoft,
        enterDemoExecutiveMode,
        signOut,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
