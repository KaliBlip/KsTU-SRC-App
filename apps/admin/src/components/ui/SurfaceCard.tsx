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
          ? `bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4 ${className}`
          : `bg-white dark:bg-slate-900 rounded-2xl p-5 sm:p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_1px_8px_rgba(15,23,42,0.04)] dark:shadow-none dark:ring-1 dark:ring-slate-800 ${className}`
      }
    >
      {children}
    </div>
  );
}
