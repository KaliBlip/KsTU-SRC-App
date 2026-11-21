'use client';

import React from 'react';

interface SrcBrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SrcBrandLogo: React.FC<SrcBrandLogoProps> = ({
  className = '',
  size = 'md',
}) => {
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';
  const imgSize =
    size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';

  return (
    <span className={`inline-flex items-center gap-2.5 leading-none ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/src.jpg"
        alt="KsTU SRC Crest"
        className={`${imgSize} rounded-lg object-cover shrink-0 ring-1 ring-slate-200/80`}
      />
      <span className="inline-flex items-baseline gap-1.5 leading-none">
        <span className={`${textSize} font-display text-slate-900`}>
          KsTU SRC
        </span>
        <span className={`${textSize} font-display-medium text-[#1E45FB]`}>
          Connect
        </span>
      </span>
    </span>
  );
};

export default SrcBrandLogo;
