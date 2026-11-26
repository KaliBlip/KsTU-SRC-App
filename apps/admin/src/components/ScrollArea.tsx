'use client';

import { usePathname } from 'next/navigation';
import React, { useEffect, useRef } from 'react';

export function ScrollArea({ children }: { children: React.ReactNode }) {
  const wrapperRef = useRef<HTMLElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    wrapperRef.current?.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <main
      ref={wrapperRef}
      className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden px-4 py-6 sm:px-8 sm:py-8 lg:px-10"
    >
      <div className="max-w-6xl mx-auto space-y-8">{children}</div>
    </main>
  );
}
