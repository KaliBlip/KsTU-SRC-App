'use client';

import React from 'react';

interface SrcPortalLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const SrcPortalLogo: React.FC<SrcPortalLogoProps> = ({ className = '', size = 'md' }) => {
  const textSize = { sm: 'text-base', md: 'text-lg', lg: 'text-xl' }[size];

  return (
    <span className={`inline-flex items-center gap-1.5 leading-none ${textSize} ${className}`}>
      <span className="font-display text-slate-900">KsTU SRC</span>
      <span className="font-display-medium text-[#1E45FB]">Portal</span>
    </span>
  );
};

export default SrcPortalLogo;
