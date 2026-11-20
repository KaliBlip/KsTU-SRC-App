'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import type { AdminProfile, AuthState } from '@/types/auth';
import type { UserRole } from '@kstu-src/shared';

interface AuthContextType extends AuthState {
  signInWithPassword: (email: string, password: string) => Promise<{ error: Error | null }>;
  signOut: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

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
          department: data.department || null,
          avatar_url: data.avatar_url || null,
          created_at: data.created_at,
          updated_at: data.updated_at,
        };
      }

      // Fallback if profile row is not yet created
      return {
        id: userId,
        email: userEmail || '',
        full_name: userEmail?.split('@')[0] || 'Executive User',
        role: 'student', // default until verified in database
      };
    } catch (err: unknown) {
      console.error('Failed to load user profile:', err);
      return null;
    }
  }, []);

  const handleUserChange = useCallback(async (currentUser: User | null) => {
    if (!currentUser) {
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
  }, [fetchProfile]);

  useEffect(() => {
    let mounted = true;

    // Check active session on initial mount
    supabase.auth.getSession().then(({ data: { session }, error: sessionError }) => {
      if (!mounted) return;
      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }
      handleUserChange(session?.user ?? null);
    });

    // Listen to Supabase auth events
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

  const signOut = async () => {
    setError(null);
    await supabase.auth.signOut();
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

  const isExecutive = role === 'exec' || role === 'admin';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        role,
        loading,
        isExecutive,
        error,
        signInWithPassword,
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
