'use client';

import React from 'react';

interface SrcPortalLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const SrcPortalLogo: React.FC<SrcPortalLogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
}) => {
  const iconSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-11 w-11',
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Brand Mark Emblem */}
      <div
        className={`${iconSizes[size]} relative rounded-xl bg-gradient-to-br from-[#1E45FB] via-blue-600 to-[#1538D4] p-0.5 shadow-sm shadow-[#1E45FB]/25 flex items-center justify-center shrink-0 group`}
      >
        <div className="w-full h-full rounded-[10px] bg-slate-950/20 backdrop-blur-xs flex items-center justify-center p-1.5 text-white">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-full h-full drop-shadow-xs"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" fill="currentColor" fillOpacity="0.2" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </div>
        {/* Ambient pulse indicator with Neon Green (#00E96E) */}
        <span className="absolute -top-0.5 -right-0.5 flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00E96E] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00E96E]" />
        </span>
      </div>

      {/* Brand Typography */}
      {showText ? (
        <div className="flex flex-col leading-none">
          <div className="flex items-center gap-1.5">
            <span className="text-base sm:text-lg font-display tracking-tight text-slate-900 dark:text-white">
              KsTU SRC
            </span>
            <span className="text-base sm:text-lg font-display-medium text-[#1E45FB] dark:text-blue-400">
              Portal
            </span>
            <span className="hidden sm:inline-block text-[10px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#CDF22B]/20 text-slate-900 dark:text-[#CDF22B] border border-[#CDF22B]/60 ml-0.5">
              EXEC
            </span>
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default SrcPortalLogo;
