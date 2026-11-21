'use client';

import React from 'react';

interface SrcPortalLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SrcPortalLogo: React.FC<SrcPortalLogoProps> = ({ className = '', size = 'md' }) => {
  const textSize = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' }[size];
  const imgSize = { sm: 'h-7 w-7', md: 'h-8 w-8', lg: 'h-10 w-10' }[size];

  return (
    <span className={`inline-flex items-center gap-2.5 leading-none ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/src.jpg"
        alt="KsTU SRC Crest"
        className={`${imgSize} rounded-lg object-cover shrink-0 ring-1 ring-slate-200/80`}
      />
      <span className={`inline-flex items-baseline gap-1.5 leading-none ${textSize}`}>
        <span className="font-display text-slate-900">KsTU SRC</span>
        <span className="font-display-medium text-[#1E45FB]">Portal</span>
      </span>
    </span>
  );
};

export default SrcPortalLogo;
