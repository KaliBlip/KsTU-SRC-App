# 009 — Convert Web mobile header menu to composited overlay and remove static hero hover

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Interruptibility / Performance / Accessibility
- **Estimated scope**: 2 files (`apps/web/src/components/SiteHeader.tsx`, `apps/web/src/app/page.tsx`), ~35 lines edited
- **Depends on**: `001-shared-motion-tokens.md`

## Problem

1. **`SiteHeader.tsx:78-127`**: `#mobile-primary-menu` conditionally mounts (`{mobileOpen ? (...) : null}`) in normal document flow inside `<header className="sticky top-0 z-40 ...">`. Tapping the menu button immediately shifts `<main id="main-content">` down/up by ~220px (full-page layout + paint) with zero transition or spatial origin, and swaps `<Menu />` / `<X />` in 1 frame.
2. **`page.tsx:222-234`**: Three non-interactive static `<OnboardingScreenCard />` mockups carry `transition-transform duration-500 hover:-translate-y-*`, which exceeds the `<300ms` UI budget, lacks `(pointer: fine)` and `prefers-reduced-motion` gating, creates false interactive affordances on `select-none` art, and shifts Column 2 *downward* (`md:translate-y-6` inactive below `md`, so `hover:translate-y-4` moves `+16px` down) on mobile viewports.

```tsx
/* apps/web/src/components/SiteHeader.tsx:72-95 — current */
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-primary-menu"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </nav>
      </div>

      {mobileOpen ? (
        <div
          id="mobile-primary-menu"
          className="md:hidden border-t border-slate-200/70 bg-white px-4 py-3 space-y-1 shadow-lg"
        >
```

```tsx
/* apps/web/src/app/page.tsx:220-235 — current */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-7 max-w-4xl mx-auto items-center">
              {/* Column 1: Raised Yellow Notices Screen */}
              <div className="md:-translate-y-4 transition-transform duration-500 hover:-translate-y-6">
                <OnboardingScreenCard variant="notices" />
              </div>

              {/* Column 2: Centered Lavender Resources Screen */}
              <div className="md:translate-y-6 transition-transform duration-500 hover:translate-y-4">
                <OnboardingScreenCard variant="resources" />
              </div>

              {/* Column 3: Warm Coral Campus Map Screen */}
              <div className="md:-translate-y-1 transition-transform duration-500 hover:-translate-y-3">
                <OnboardingScreenCard variant="campus" />
              </div>
            </div>
```

## Target

1. Always render `#mobile-primary-menu` positioned `absolute left-0 right-0 top-full` below `<header>` so `<main>` never shifts, driven by `data-open={mobileOpen}` and `inert={!mobileOpen}`:
   - Closed state: `opacity-0 -translate-y-2 pointer-events-none invisible`
   - Open state: `opacity-100 translate-y-0 visible`
   - Transition: `transition-[opacity,transform,visibility] duration-200 ease-[var(--ease-out)] origin-top`
   - Stack `<Menu />` and `<X />` absolutely inside the toggle `<button>` and crossfade + rotate (`opacity` + `rotate-90` / `rotate-0`) over `160ms ease-[var(--ease-out)]`.
2. In `apps/web/src/app/page.tsx:222-234`, delete `transition-transform duration-500 hover:-translate-y-6`, `transition-transform duration-500 hover:translate-y-4`, and `transition-transform duration-500 hover:-translate-y-3`, keeping only the responsive static editorial offsets (`md:-translate-y-4`, `md:translate-y-6`, `md:-translate-y-1`).

## Repo conventions to follow

- Explicit property transitions + `--ease-out` token defined in `packages/shared/styles/theme.css` (plan `001`).

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/web/src/components/SiteHeader.tsx`.
2. Replace the `<Menu />` / `<X />` ternary inside the toggle `<button>` (lines 78–85) with `relative inline-flex items-center justify-center h-9 w-9 ... transition-colors duration-150` containing two absolutely positioned `<span>` wrappers that crossfade and rotate (`transition-[opacity,transform] duration-[160ms] ease-[var(--ease-out)]`).
3. Replace `{mobileOpen ? (<div id="mobile-primary-menu" ...>...) : null}` (lines 89–127) with an always-mounted `<div id="mobile-primary-menu" data-open={mobileOpen} inert={!mobileOpen || undefined} ...>` using `md:hidden absolute left-0 right-0 top-full border-t border-slate-200/70 bg-white px-4 py-3 space-y-1 shadow-lg origin-top transition-[opacity,transform,visibility] duration-200 ease-[var(--ease-out)]` and conditional classes `${mobileOpen ? 'opacity-100 translate-y-0 visible' : 'opacity-0 -translate-y-2 pointer-events-none invisible'}`. Also add `transition-colors duration-150` on the mobile link rows (`lines 103, 120`).
4. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/web/src/app/page.tsx` lines 222–234 and strip `transition-transform duration-500 hover:*` from the three `<OnboardingScreenCard>` wrapper `<div>`s while retaining `md:-translate-y-4`, `md:translate-y-6`, and `md:-translate-y-1`.

## Boundaries

- Note TypeScript/React 19 handles boolean `inert={...}` natively (`@types/react` ^19); pass `inert={!mobileOpen}` or `inert={!mobileOpen ? true : undefined}` depending on `tsc --noEmit`.
- Do NOT alter `PRIMARY_LINKS` URLs, desktop nav markup, or `OnboardingScreenCard` component internals.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run web:typecheck && npm --workspace=@kstu-src/web run build` — expect exit `0`.
- **Feel check**: In Chrome DevTools mobile viewport (`375px`):
  - Open and close the hamburger menu rapidly 5 times: `<main>` stays completely still (0px jump), and the dropdown reverses smoothly mid-flight from its current position.
  - Tab through the page when the mobile menu is closed: keyboard focus never lands inside hidden `#mobile-primary-menu` links (`inert` works).
  - Hover the 3 hero phone cards on desktop & mobile: static editorial stagger stays crisp with zero misleading hover motion.
- **Done when**: `#mobile-primary-menu` overlays smoothly via `transform`/`opacity`/`visibility` + `inert`, icons crossfade, and hero mockup wrappers no longer have hover transforms.
