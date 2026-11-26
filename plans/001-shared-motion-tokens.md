# 001 — Introduce shared motion tokens and align FAQ accordion easing

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: MEDIUM
- **Category**: Cohesion & tokens / Easing & duration
- **Estimated scope**: 3 files (`packages/shared/styles/theme.css`, `apps/mobile/src/constants/theme.ts`, `apps/web/src/app/globals.css`), ~45 lines added/edited

## Problem

Neither the shared web stylesheet nor the mobile theme module defines shared motion curves, duration scales, or spring presets. As a result, components scatter ad-hoc built-in easings and durations (`200ms ease`, `240ms ease-in-out`, `150ms` Tailwind defaults, `Easing.out(Easing.cubic)`, `Easing.out(Easing.quad)`). In particular, the public support FAQ accordion combines weak built-in `ease` and `ease-in-out` curves on a single disclosure toggle:

```css
/* packages/shared/styles/theme.css:92-110 — current (:root has no motion tokens) */
  --surface-canvas: #F8F9FA;
  --surface-sidebar: #FAFBFB;
  --surface-card-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 8px rgba(15, 23, 42, 0.04);
}

@theme inline {
  --color-brand: var(--brand-blue);
  --color-brand-hover: var(--brand-blue-hover);
  --color-brand-subtle: var(--brand-blue-subtle);
  --color-mint: var(--brand-neon);
  --color-alert: var(--brand-yellow);
  --color-lime: var(--brand-lime);
  --color-indigo-brand: var(--brand-indigo);
  --color-canvas: var(--surface-canvas);
  --color-sidebar: var(--surface-sidebar);
  --shadow-card: var(--surface-card-shadow);
}
```

```css
/* apps/web/src/app/globals.css:55-71 — current */
@media (prefers-reduced-motion: no-preference) {
  .accordion details > summary::before {
    transition: rotate 0.2s;
  }

  .accordion details::details-content {
    transition: block-size, content-visibility, display;
    transition-duration: 0.24s;
    transition-timing-function: ease-in-out;
    transition-behavior: allow-discrete;
  }
}
```

```ts
/* apps/mobile/src/constants/theme.ts:1-21 — current (only brandPalette, no motion tokens) */
import '@/global.css';

import { Platform } from 'react-native';

export const brandPalette = {
  ultramarineBlue: '#3670FF',
  chineseBlack: '#171717',
  brightGray: '#EFEFEF',
  golden: '#F9D601',
} as const;
```

## Target

Shared motion tokens live in `packages/shared/styles/theme.css` and `apps/mobile/src/constants/theme.ts`, and the FAQ accordion uses the shared `--ease-out` token:

```css
/* packages/shared/styles/theme.css — target additions in :root and @theme inline */
:root {
  /* ...existing color/font/surface tokens... */
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);
  --ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);
  --duration-press: 160ms;
  --duration-popover: 180ms;
  --duration-modal: 220ms;
  --duration-drawer: 280ms;
}

@theme inline {
  /* ...existing @theme tokens... */
  --ease-out: var(--ease-out);
  --ease-in-out: var(--ease-in-out);
  --ease-drawer: var(--ease-drawer);
}
```

```css
/* apps/web/src/app/globals.css — target */
@media (prefers-reduced-motion: no-preference) {
  .accordion details > summary::before {
    transition: rotate 200ms var(--ease-out);
  }

  .accordion details::details-content {
    transition: block-size, content-visibility, display;
    transition-duration: 240ms;
    transition-timing-function: var(--ease-out);
    transition-behavior: allow-discrete;
  }
}
```

```ts
/* apps/mobile/src/constants/theme.ts — target export */
import { Easing } from 'react-native-reanimated';

export const roofiMotion = {
  easeOut: Easing.bezier(0.23, 1, 0.32, 1),
  easeInOut: Easing.bezier(0.77, 0, 0.175, 1),
  easeDrawer: Easing.bezier(0.32, 0.72, 0, 1),
  duration: {
    press: 160,
    popover: 180,
    modal: 220,
    drawer: 280,
  },
  // Reanimated 4.7.1 SpringConfig uses `{ duration, dampingRatio }` (mutually exclusive with `{ stiffness, damping }`)
  spring: {
    duration: 500,
    dampingRatio: 0.8,
  },
} as const;
```

## Repo conventions to follow

- Single source of truth for web/admin CSS variables lives in `packages/shared/styles/theme.css` inside `:root` paired with Tailwind v4 `@theme inline` (`packages/shared/styles/theme.css:76-110`).
- Mobile design tokens live in `apps/mobile/src/constants/theme.ts` with `roofi*` named exports (`roofiRadii`, `roofiSpacing`, `roofiTypography`) imported via `@/constants/theme`.

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/packages/shared/styles/theme.css`. Inside `:root` right after `--surface-card-shadow`, add `--ease-out: cubic-bezier(0.23, 1, 0.32, 1);`, `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1);`, `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1);`, `--duration-press: 160ms;`, `--duration-popover: 180ms;`, `--duration-modal: 220ms;`, and `--duration-drawer: 280ms;`. Inside `@theme inline`, expose `--ease-out: var(--ease-out);`, `--ease-in-out: var(--ease-in-out);`, and `--ease-drawer: var(--ease-drawer);`.
2. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/web/src/app/globals.css`. Inside the `.accordion` `@media (prefers-reduced-motion: no-preference)` block (lines 55–69), change `transition: rotate 0.2s;` to `transition: rotate 200ms var(--ease-out);` and change `transition-duration: 0.24s;` / `transition-timing-function: ease-in-out;` to `transition-duration: 240ms;` / `transition-timing-function: var(--ease-out);`.
3. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/constants/theme.ts`. Check `node_modules/react-native-reanimated/src/animation/spring/springConfigs.ts` to confirm `WithSpringConfig` accepts `{ duration, dampingRatio }` (mutually exclusive with `{ stiffness, damping }`). Import `{ Easing }` from `'react-native-reanimated'` (note: avoid importing `'@/global.css'` ordering regressions—keep `import '@/global.css';` first at line 11) and export `roofiMotion` with `easeOut`, `easeInOut`, `easeDrawer`, `duration`, and `spring`.

## Boundaries

- Do NOT modify components in `apps/admin` or other files in `apps/mobile` in this plan—subsequent plans consume these tokens.
- Do NOT mix `{ stiffness, damping }` and `{ duration, dampingRatio }` in the same Reanimated `SpringConfig` object (TypeScript enforces a `MutuallyExclusiveUnion`).
- Do NOT add new npm dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run typecheck && npm --workspace=@kstu-src/web run build` — expect exit code `0`.
- **Feel check**: Open `apps/web` `/support`, toggle FAQ `<details>` items, and inspect the `.accordion details::details-content` transition in DevTools Animations panel at 10% speed:
  - Opening and closing starts immediately with fast initial velocity (`cubic-bezier(0.23, 1, 0.32, 1)`) rather than hesitating at the start.
  - Chevron rotation (`200ms var(--ease-out)`) and panel expansion (`240ms var(--ease-out)`) settle cohesively together.
- **Done when**: `:root` and `@theme inline` define the motion tokens, `roofiMotion` typechecks cleanly in `@kstu-src/mobile`, and the FAQ accordion uses `var(--ease-out)`.
