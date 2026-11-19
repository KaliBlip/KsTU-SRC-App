'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { ShieldAlert, Loader2, LogOut } from 'lucide-react';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, role, loading, isExecutive, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-stone-900 text-stone-100 p-4">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
            <Loader2 className="w-8 h-8 animate-spin" />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold tracking-tight">Verifying Executive Access</h2>
            <p className="text-xs text-stone-400 mt-1">KsTU SRC Executive Administration Portal</p>
          </div>
        </div>
      </div>
    );
  }

  if (!user) {
    return null; // Will redirect via useEffect
  }

  if (!isExecutive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-stone-950 text-stone-100 p-6">
        <div className="max-w-md w-full bg-stone-900 border border-red-900/40 rounded-2xl p-6 shadow-2xl">
          <div className="flex items-center gap-3 text-red-400 mb-4">
            <div className="p-2.5 rounded-xl bg-red-950/60 border border-red-800/50">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold">Access Restricted</h1>
              <p className="text-xs text-stone-400">Kumasi Technical University SRC</p>
            </div>
          </div>

          <div className="space-y-3 text-sm text-stone-300">
            <p>
              You are signed in as <strong className="text-stone-100">{user.email}</strong> with role{' '}
              <span className="px-2 py-0.5 rounded bg-stone-800 text-amber-400 font-mono text-xs uppercase">
                {role || 'student'}
              </span>
              .
            </p>
            <p className="text-xs text-stone-400 leading-relaxed">
              This dashboard is strictly reserved for verified KsTU SRC Executives and System Administrators.
              Students should use the official KsTU SRC Mobile Application.
            </p>
            <p className="text-xs text-stone-400 leading-relaxed">
              If you are a newly appointed executive, please contact the SRC IT Directorate or submit your appointment letter for role elevation.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-stone-800 flex items-center justify-end">
            <button
              onClick={() => signOut()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium bg-stone-800 hover:bg-stone-700 text-stone-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
