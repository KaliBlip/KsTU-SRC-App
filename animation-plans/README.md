# Mobile Animation Improvement Plans

Audited against Emil Kowalski's animation philosophy (`AUDIT.md`) at commit `d8dd1e8`.

| # | Plan | Severity | Category | Status |
|---|---|---|---|---|
| 001 | [GPU-accelerate tab & segment pill indicators](./001-gpu-pill-indicators.md) | HIGH | Performance / Purpose & frequency | DONE |
| 002 | [Fix AnimatedSplashOverlay competing entrance/exit race](./002-splash-overlay-exit.md) | HIGH | Cohesion & tokens | DONE |
| 003 | [GPU pagination dots, <300ms like heart, and remove dead scroll worklet](./003-feed-dots-hearts-and-scroll-header.md) | MEDIUM | Performance / Accessibility / Easing | DONE |
| 004 | [Sheet gesture interruptibility, reduced-motion, and collapsible search bar polish](./004-sheet-interruptibility-and-polish.md) | MEDIUM | Interruptibility / Accessibility / Polish | DONE |

## Recommended Execution Order

1. `001` — Highest-frequency surfaces (bottom tab bar, campus switcher, welfare tabs) + fixes inline `useAnimatedStyle` Rules-of-Hooks bug in `welfare/apply.tsx`.
2. `002` — Cold-launch splash screen smoothness.
3. `003` — Feed scroll performance & pagination dot / heart timing.
4. `004` — Picker sheet gesture interruptibility & collapsible search bar transition.
