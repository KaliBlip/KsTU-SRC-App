'use client';

import React, { useState, useCallback } from 'react';
import { LayoutGrid, Table2 } from 'lucide-react';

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
      className={`inline-flex items-center p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100/90 dark:bg-slate-900/90 shrink-0 ${className}`}
    >
      <button
        type="button"
        aria-pressed={value === 'table'}
        onClick={() => onChange('table')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-body-bold transition-all cursor-pointer ${
          value === 'table'
            ? 'bg-white dark:bg-slate-800 text-[#1E45FB] dark:text-blue-400 shadow-2xs border border-slate-200/70 dark:border-slate-700'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
        }`}
      >
        <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Table</span>
      </button>
      <button
        type="button"
        aria-pressed={value === 'grid'}
        onClick={() => onChange('grid')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-body-bold transition-all cursor-pointer ${
          value === 'grid'
            ? 'bg-white dark:bg-slate-800 text-[#1E45FB] dark:text-blue-400 shadow-2xs border border-slate-200/70 dark:border-slate-700'
            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 border border-transparent'
        }`}
      >
        <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Cards</span>
      </button>
    </div>
  );
};

export default ViewModeToggle;
