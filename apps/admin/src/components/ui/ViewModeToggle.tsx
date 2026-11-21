'use client';

import React, { useState, useCallback } from 'react';

export type ViewMode = 'table' | 'grid';

export function useViewMode(
  storageKey: string,
  defaultMode: ViewMode = 'table',
): [ViewMode, (mode: ViewMode) => void] {
  const [mode, setModeState] = useState<ViewMode>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = window.localStorage.getItem(`kstu_src_view_${storageKey}`);
        if (stored === 'table' || stored === 'grid') {
          return stored;
        }
      } catch {
        // ignore storage errors
      }
    }
    return defaultMode;
  });

  const setMode = useCallback(
    (next: ViewMode) => {
      setModeState(next);
      if (typeof window !== 'undefined') {
        try {
          window.localStorage.setItem(`kstu_src_view_${storageKey}`, next);
        } catch {
          // ignore
        }
      }
    },
    [storageKey],
  );

  return [mode, setMode];
}

interface ViewModeToggleProps {
  value: ViewMode;
  onChange: (mode: ViewMode) => void;
  className?: string;
}

export const ViewModeToggle: React.FC<ViewModeToggleProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div
      role="group"
      aria-label="Switch between Table and Grid Card layout"
      className={`inline-flex items-center h-10 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 shrink-0 ${className}`}
    >
      <button
        type="button"
        aria-pressed={value === 'table'}
        onClick={() => onChange('table')}
        className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
          value === 'table'
            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        Table
      </button>
      <button
        type="button"
        aria-pressed={value === 'grid'}
        onClick={() => onChange('grid')}
        className={`h-8 px-3 rounded-md text-sm font-semibold transition-colors cursor-pointer ${
          value === 'grid'
            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
            : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
        }`}
      >
        Cards
      </button>
    </div>
  );
};

export default ViewModeToggle;
