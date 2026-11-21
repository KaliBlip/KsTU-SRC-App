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

  return (
    <span className={`inline-flex items-baseline gap-1.5 leading-none ${className}`}>
      <span className={`${textSize} font-display text-slate-900`}>
        KsTU SRC
      </span>
      <span className={`${textSize} font-display-medium text-[#1E45FB]`}>
        Connect
      </span>
    </span>
  );
};

export default SrcBrandLogo;
