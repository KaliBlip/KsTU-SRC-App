'use client';

import React from 'react';
import { useAuth } from '@/context/AuthContext';
import type { AdminModuleKey } from '@kstu-src/shared';
import { SurfaceCard } from './SurfaceCard';
import { ShieldAlert } from '@/components/icons';

export function ModuleAccessGuard({
  moduleKey,
  title,
  children,
}: {
  moduleKey: AdminModuleKey;
  title?: string;
  children: React.ReactNode;
}) {
  const { canAccess, loading } = useAuth();

  if (loading) return null;

  if (!canAccess(moduleKey)) {
    return (
      <SurfaceCard className="p-8 text-center space-y-3 my-6">
        <ShieldAlert className="h-8 w-8 text-rose-500 mx-auto" />
        <h2 className="text-lg font-display text-slate-900 dark:text-white">
          {title || 'Access Restricted'}
        </h2>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Your current role or module permissions do not include access to this section. Contact a
          Super Administrator if you need this module enabled.
        </p>
      </SurfaceCard>
    );
  }

  return <>{children}</>;
}
