'use client';

import React from 'react';

export const Sparkline: React.FC<{
  data: number[];
  color?: string;
  className?: string;
}> = ({ data, color = '#00E96E', className = 'w-24 h-8' }) => {
  const min = Math.min(...data);
  const max = Math.max(...data);
  const range = max - min || 1;
  const width = 100;
  const height = 32;

  const points = data
    .map((val, i) => {
      const x = (i / (data.length - 1)) * width;
      const y = height - ((val - min) / range) * (height - 6) - 3;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} fill="none">
      <polyline
        points={points}
        stroke={color}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export const SegmentedProgressMeter: React.FC<{ percent: number }> = ({ percent }) => {
  const segments = 5;
  const filled = Math.round((percent / 100) * segments);

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: segments }).map((_, idx) => {
        const isFilled = idx < filled;
        const isLow = percent < 40;
        let bgClass = 'bg-slate-200 dark:bg-slate-700';
        if (isFilled) {
          bgClass = isLow
            ? 'bg-[#FFE600]'
            : percent >= 75
              ? 'bg-[#00E96E]'
              : 'bg-[#1E45FB]';
        }
        return <span key={idx} className={`h-3 w-1.5 rounded-xs ${bgClass}`} />;
      })}
      <span className="ml-1 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300">
        {percent}%
      </span>
    </div>
  );
};
