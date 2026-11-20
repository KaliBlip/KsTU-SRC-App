'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';

type TopHeaderProps = {
  title: string;
  subtitle?: string;
  badge?: string;
  leftMode?: 'menu' | 'back' | 'none';
  backHref?: string;
  rightSlot?: React.ReactNode;
};

export function TopHeader({
  title,
  subtitle,
  badge,
  leftMode = 'none',
  backHref,
  rightSlot,
}: TopHeaderProps) {
  const router = useRouter();

  const handleBack = () => {
    if (backHref) {
      router.push(backHref);
    } else {
      router.back();
    }
  };

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-start gap-2.5">
        {leftMode === 'back' ? (
          <button
            type="button"
            aria-label="Go back"
            onClick={handleBack}
            className="h-8.5 w-8.5 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shadow-2xs transition-colors cursor-pointer shrink-0 mt-0.5"
          >
            <ChevronLeft className="h-4.5 w-4.5" />
          </button>
        ) : null}

        <div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-xl font-display text-slate-900 dark:text-white tracking-tight">
              {title}
            </h1>
            {badge ? (
              <span className="px-2 py-0.5 rounded-full text-xs font-mono font-medium bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 shadow-2xs">
                {badge}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{subtitle}</p>
          ) : null}
        </div>
      </div>

      {rightSlot ? <div className="flex items-center gap-2 shrink-0">{rightSlot}</div> : null}
    </div>
  );
}
