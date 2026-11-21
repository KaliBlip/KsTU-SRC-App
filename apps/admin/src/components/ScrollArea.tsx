'use client';

import { useSmoothScroll } from '@/lib/use-smooth-scroll';
import React, { useRef } from 'react';

export function ScrollArea({ children }: { children: React.ReactNode }) {
  const wrapperRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  useSmoothScroll(wrapperRef, contentRef);

  return (
    <main
      ref={wrapperRef}
      className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-8 sm:py-8 lg:px-10"
    >
      <div ref={contentRef} className="max-w-6xl mx-auto space-y-8">
        {children}
      </div>
    </main>
  );
}
