# 003 — Remove Lenis smooth-scroll loop from Admin ScrollArea

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Purpose & frequency / Performance / Cohesion & tokens
- **Estimated scope**: 2 files (`apps/admin/src/components/ScrollArea.tsx`, delete `apps/admin/src/lib/use-smooth-scroll.ts`), ~25 lines removed

## Problem

Every dashboard route in `apps/admin` wraps its operational queues, student directories, claims, and audit logs inside `<ScrollArea>`, which initializes `Lenis` with `autoRaf: true`. This runs a permanent main-thread `requestAnimationFrame` loop and adds inertial lag to high-frequency wheel/trackpad scrolling in a data-table dashboard where crisp, immediate native scrolling is expected.

```tsx
/* apps/admin/src/components/ScrollArea.tsx:1-21 — current */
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
```

```ts
/* apps/admin/src/lib/use-smooth-scroll.ts:14-42 — current */
  useEffect(() => {
    const wrapper = wrapperRef.current;
    const content = contentRef.current;
    if (!wrapper || !content) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const lenis = new Lenis({
      wrapper,
      content,
      eventsTarget: wrapper,
      autoRaf: true,
      allowNestedScroll: true,
      anchors: true,
    });
    lenisRef.current = lenis;

    return () => {
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [wrapperRef, contentRef]);

  useEffect(() => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      wrapperRef.current?.scrollTo({ top: 0 });
    }
  }, [pathname, wrapperRef]);
```

## Target

`<ScrollArea>` uses pure native browser scrolling (`overflow-y-auto`) with zero `rAF` loop, retaining only a `useEffect` on `pathname` to reset scroll position to `top: 0` on route transitions:

```tsx
/* apps/admin/src/components/ScrollArea.tsx — target */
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
```

And `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/lib/use-smooth-scroll.ts` is removed if unreferenced elsewhere.

## Repo conventions to follow

- Standard native overflow containers (`overflow-y-auto`, `overflow-x-auto`) are used throughout `apps/admin` data tables without JS scroll hijacking.

## Steps

1. Run `grep -rn "useSmoothScroll\|use-smooth-scroll" apps/admin/src` to confirm `ScrollArea.tsx` is the only importer.
2. Replace `apps/admin/src/components/ScrollArea.tsx` with the native scroll version above (`usePathname` + `useEffect` calling `wrapperRef.current?.scrollTo({ top: 0 })`).
3. If step 1 confirmed no other file imports `use-smooth-scroll`, delete `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/lib/use-smooth-scroll.ts`.
4. Note in PR/handoff notes (optional follow-up outside this plan): `lenis` in `apps/admin/package.json` and `import 'lenis/dist/lenis.css';` in `apps/admin/src/app/layout.tsx:2` can be cleaned up later; do NOT uninstall dependencies in this plan.

## Boundaries

- Do NOT run `npm uninstall` or modify `package.json` / `package-lock.json`.
- Do NOT remove `import 'lenis/dist/lenis.css';` unless explicitly handled in a dependency-cleanup follow-up, OR verify it is inert. Leaving `layout.tsx` untouched keeps scope tight.
- Do NOT change `ScrollArea` padding or max-width layout classes.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && grep -rn "useSmoothScroll\|use-smooth-scroll" apps/admin/src || true` (expect 0 hits) and `npm run admin:typecheck && npm --workspace=@kstu-src/admin run build` (expect exit 0).
- **Feel check**: Open `apps/admin` `/scholarships` or `/audit-logs`, scroll rapidly with a trackpad or mouse wheel, and switch routes in the sidebar:
  - Wheel/trackpad momentum feels instant and 1:1 with the OS instead of rubbery/delayed.
  - Navigating between dashboard routes still resets scroll to the top.
- **Done when**: `ScrollArea.tsx` scrolls natively without `Lenis`, `use-smooth-scroll.ts` is removed, and admin typecheck + build pass.
