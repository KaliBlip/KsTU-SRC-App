'use client';

import React from 'react';

export function SurfaceCard({
  children,
  className = '',
  subtle = false,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  subtle?: boolean;
  style?: React.CSSProperties;
}) {
  return (
    <div
      style={style}
      className={
        subtle
          ? `bg-slate-50/80 dark:bg-slate-800/50 border border-slate-200/70 dark:border-slate-700/60 rounded-xl p-4 ${className}`
          : `bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-xl p-4 sm:p-5 shadow-xs ${className}`
      }
    >
      {children}
    </div>
  );
}
