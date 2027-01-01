'use client';

import { PillButton } from '@/components/ui/FormControls';
import { SurfaceCard } from '@/components/ui/SurfaceCard';
import { useAuth } from '@/context/AuthContext';
import { Loader2 } from '@/components/icons';
import { useRouter } from 'next/navigation';
import React, { useEffect } from 'react';

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const { user, loading, isExecutive, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/login');
    }
  }, [loading, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA]">
        <Loader2 className="h-6 w-6 text-slate-400 animate-spin" aria-label="Loading" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  if (!isExecutive) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F9FA] p-6">
        <SurfaceCard className="max-w-sm w-full space-y-4 text-center">
          <h1 className="text-xl font-display text-slate-900">This portal is for SRC executives</h1>
          <p className="text-sm text-slate-500">
            You&apos;re signed in as {user.email}. Students should use the KsTU SRC mobile app.
          </p>
          <PillButton variant="subtle" onClick={() => void signOut()} className="w-full">
            Sign out
          </PillButton>
        </SurfaceCard>
      </div>
    );
  }

  return <>{children}</>;
}
