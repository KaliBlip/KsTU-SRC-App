'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { ChevronLeft } from '@/components/icons';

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
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
      <div className="flex items-start gap-3">
        {leftMode === 'back' ? (
          <button
            type="button"
            aria-label="Go back"
            onClick={handleBack}
            className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0 mt-0.5"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : null}

        <div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <h1 className="text-2xl sm:text-[28px] leading-tight font-display text-slate-900 dark:text-white">
              {title}
            </h1>
            {badge ? (
              <span className="text-base text-slate-500 dark:text-slate-400 tabular-nums">
                {badge}
              </span>
            ) : null}
          </div>
          {subtitle ? (
            <p className="text-[15px] text-slate-600 dark:text-slate-400 mt-1.5 max-w-2xl">
              {subtitle}
            </p>
          ) : null}
        </div>
      </div>

      {rightSlot ? <div className="flex items-center gap-2 shrink-0">{rightSlot}</div> : null}
    </div>
  );
}
