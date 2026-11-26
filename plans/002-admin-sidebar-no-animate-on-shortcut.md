# 002 — Remove keyboard-triggered sidebar width animation in Admin

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Purpose & frequency / Performance
- **Estimated scope**: 1 file (`apps/admin/src/components/Sidebar.tsx`), 1 class string edited

## Problem

In `apps/admin`, collapsing/expanding the desktop sidebar is bound to a keyboard shortcut (`⌘B` / `Ctrl+B` in `apps/admin/src/app/(dashboard)/layout.tsx:80-89`) and clicked frequently across dashboard sessions. Currently `<aside>` animates `width` with `transition-[width] duration-200 ease-in-out`, which:
1. Animates a 100+/day keyboard shortcut where motion adds lag with zero spatial value.
2. Tweens a layout property (`width`), forcing full-dashboard flex and container-query (`.data-card`) recalculation on every frame while inner text labels and notification badges mount/unmount immediately on frame 0.

```tsx
/* apps/admin/src/components/Sidebar.tsx:253-259 — current */
      <aside
        className={`hidden md:flex flex-col shrink-0 min-h-0 overflow-hidden border-r border-slate-200/70 dark:border-slate-800 transition-[width] duration-200 ease-in-out ${
          isCollapsed ? 'w-[4.5rem]' : 'w-60'
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>
```

## Target

The desktop `<aside>` snaps cleanly between `w-[4.5rem]` and `w-60` with zero width transition:

```tsx
/* apps/admin/src/components/Sidebar.tsx:253-259 — target */
      <aside
        className={`hidden md:flex flex-col shrink-0 min-h-0 overflow-hidden border-r border-slate-200/70 dark:border-slate-800 ${
          isCollapsed ? 'w-[4.5rem]' : 'w-60'
        }`}
      >
        {renderNavContent(isCollapsed)}
      </aside>
```

## Repo conventions to follow

- High-frequency structural chrome toggles should be crisp and immediate; conditional content inside `renderNavContent(collapsed)` (`apps/admin/src/components/Sidebar.tsx:162-175, 215-245`) already switches synchronously with `collapsed`.

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/components/Sidebar.tsx`.
2. At line 254, remove `transition-[width] duration-200 ease-in-out` from the `<aside>` `className`.

## Boundaries

- Do NOT modify `apps/admin/src/app/(dashboard)/layout.tsx` or `renderNavContent` markup.
- Do NOT touch the mobile overlay drawer in `Sidebar.tsx:261-268` (that is handled separately in plan `013`).
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run admin:typecheck && npm --workspace=@kstu-src/admin run lint` — expect exit code `0`. Also run `grep -rn "transition-\[width\]" apps/admin/src` and expect 0 matches.
- **Feel check**: Open `apps/admin` on desktop (`>= 768px`) and press `⌘B` (or `Ctrl+B`) repeatedly and rapidly:
  - Sidebar toggles cleanly in a single frame with zero text clipping or delayed table reflow.
- **Done when**: `<aside>` has no width transition and `⌘B` / collapse button toggles instantaneously.
