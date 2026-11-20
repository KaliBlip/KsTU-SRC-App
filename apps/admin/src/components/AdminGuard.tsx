'use client';

import { PillButton } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/context/AuthContext';
import { Loader2, LogOut, ShieldAlert } from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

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
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 text-[#1E45FB] animate-spin" />
          <p className="text-xs font-mono text-slate-500 uppercase tracking-widest">
            Verifying Session...
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!isExecutive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] dark:bg-slate-950 text-slate-900 dark:text-slate-100 p-6">
        <SurfaceCard className="max-w-md w-full space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-display text-slate-900 dark:text-white">
                Access Restricted
              </h1>
              <p className="text-xs text-slate-500">Kumasi Technical University SRC</p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p>
              You are signed in as{' '}
              <strong className="text-slate-900 dark:text-white">{user.email}</strong> with role{' '}
              <span className="px-2 py-0.5 rounded bg-[#FFE600] text-slate-900 font-mono text-[10px] font-bold uppercase">
                {role || 'student'}
              </span>
              .
            </p>
            <p>
              This console is strictly reserved for verified KsTU SRC Executives and System
              Administrators. Students should use the official KsTU SRC Mobile Application.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-end">
            <PillButton variant="danger" onClick={() => void signOut()}>
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </PillButton>
          </div>
        </SurfaceCard>
      </div>
    );
  }

  return <>{children}</>;
}
