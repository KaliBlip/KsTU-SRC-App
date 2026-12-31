# 003 — GPU pagination dots, <300ms like heart, and remove dead scroll worklet

- **Status**: DONE
- **Commit**: d8dd1e8
- **Severity**: MEDIUM
- **Category**: Performance / Accessibility / Easing & duration
- **Estimated scope**: 3 files, small

## Problem

1. `apps/mobile/src/components/AnnouncementCard.tsx:41-55` — `ImagePaginationDot` animates layout `width` (`14` vs `6`) with default easing and no `useReducedMotion()`.
2. `apps/mobile/src/components/AnnouncementCard.tsx:90-94` & `apps/mobile/src/app/(app)/announcement/[id].tsx:108-112` — Like heart uses `120ms` up + `500ms` spring return (`620ms` total on a high-frequency like button; budget is `<300ms`).
3. `apps/mobile/src/hooks/use-scroll-header.ts:18-29` — `useAnimatedScrollHandler` writes `scrollY.value` on every scroll frame even though `animatedStyle` returns static `{ transform: [{ translateY: 0 }], opacity: 1 }` and never reads `scrollY`.

## Target

1. `ImagePaginationDot`: animate GPU-only `transform: [{ scale }]` (`1.25` active vs `1` inactive) + `opacity` (`1` active vs `0.45` inactive) with `{ duration: 160, easing: roofiMotion.easeOut }`, snapping immediately when `useReducedMotion()` is true.
2. Like heart (`AnnouncementCard.tsx` and `announcement/[id].tsx`): `withTiming(1.18, { duration: 100, easing: roofiMotion.easeOut })` followed by `withTiming(1, { duration: 160, easing: roofiMotion.easeOut })` (total `260ms`, well under `300ms`).
3. `use-scroll-header.ts`: remove unused `scrollY` shared value and `useAnimatedScrollHandler` so scroll views don't run a no-op worklet every frame (keep the `onScroll` return field as `undefined` for API compatibility).

## Repo conventions to follow

- `roofiMotion.easeOut` from `apps/mobile/src/constants/theme.ts`.

## Steps

1. Update `ImagePaginationDot` and `handleLike` in `apps/mobile/src/components/AnnouncementCard.tsx`.
2. Update `handleLike` in `apps/mobile/src/app/(app)/announcement/[id].tsx`.
3. Simplify `apps/mobile/src/hooks/use-scroll-header.ts` to remove dead `scrollY` / `useAnimatedScrollHandler`.

## Boundaries

- Keep the return shape of `useScrollHeader()` (`{ topInset, onScroll, animatedStyle }`) backward-compatible so callers don't break.

## Verification

- **Mechanical**: `npm run mobile:typecheck && npm run mobile:lint` exits 0.
- **Feel check**: Swipe through announcement carousels and tap Like — dots transition cleanly without layout jitter and heart pop settles within 260ms.
- **Done when**: Zero layout `width` animation in `ImagePaginationDot`, like heart <= 260ms, and no dead scroll worklet in `use-scroll-header.ts`.
