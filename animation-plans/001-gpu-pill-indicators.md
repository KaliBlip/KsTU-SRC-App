# 001 — GPU-accelerate tab & segment pill indicators and tighten duration

- **Status**: DONE
- **Commit**: d8dd1e8
- **Severity**: HIGH
- **Category**: Performance / Purpose & frequency
- **Estimated scope**: 3 files, medium

## Problem

Three high-frequency pill indicators animate layout `width` on every frame with a 500ms spring (`roofiMotion.spring`), triggering layout + paint per frame and exceeding the `<300ms` UI duration budget on 100+ taps/day controls:

- `apps/mobile/src/components/ui/FloatingPillTabBar.tsx:98-114` — animates `width: pillWidth.value` + `translateX: pillX.value` with `withSpring(..., roofiMotion.spring)`.
- `apps/mobile/src/app/(app)/(drawer)/map.tsx:242-247, 360-361, 381-382` — animates `width: campusWidth.value` + `translateX: campusX.value` with `withSpring(..., roofiMotion.spring)`.
- `apps/mobile/src/app/(app)/(drawer)/welfare/apply.tsx:129-135, 154-155, 173-174` — animates `width: segWidth.value` + `translateX: segX.value` with `withSpring(..., roofiMotion.spring)` AND calls `useAnimatedStyle` inline inside `FlatList`'s `ListHeaderComponent` (Rules-of-Hooks violation).

## Target

- Hoist `useAnimatedStyle` in `welfare/apply.tsx` to component top level.
- Use GPU-only transforms (`translateX` + `scaleX` from a unit base width `width: 1`, `transformOrigin: 'left'` or compensated center translation `translateX: x + width / 2` with `width: 1`, `scaleX: width`) OR keep static base width with `scaleX` so layout `width` is never animated on the UI thread.
- Use `withTiming(..., { duration: 180, easing: roofiMotion.easeInOut })` (matches `AUDIT.md` rule: moving/morphing on screen → `ease-in-out`, `<300ms`).
- Preserve `useReducedMotion()` instant snap behavior.

## Repo conventions to follow

- Shared motion tokens live in `apps/mobile/src/constants/theme.ts` (`roofiMotion.easeInOut = Easing.bezier(0.77, 0, 0.175, 1)`).
- Always check `useReducedMotion()` and snap shared values directly when enabled.

## Steps

1. In `apps/mobile/src/components/ui/FloatingPillTabBar.tsx`, replace `withSpring(..., roofiMotion.spring)` with `withTiming(..., { duration: 180, easing: roofiMotion.easeInOut })`. Render the animated indicator with static `width: 1` and `transform: [{ translateX: pillX.value + pillWidth.value / 2 }, { scaleX: pillWidth.value }]` (with `borderRadius` on a wrapper or keep `borderRadius: 16` via `scaleX` — note: in React Native `scaleX` on a `width: 1` view distorts `borderRadius`! Instead, use `width: baseWidth` or `scaleX: pillWidth.value / baseWidth` ONLY if uniform, OR for rounded pills where `borderRadius` must stay crisp on equal-width tabs, set `width` once to the measured tab width on layout and ONLY animate `transform: [{ translateX }]`!).
   - Specifically: in `FloatingPillTabBar.tsx` all tabs are equal width (or near-equal), and in `map.tsx` (`Main Campus` / `Adako Jachie`) and `welfare/apply.tsx` (`Scholarships` / `Claims`) the 2 segments are `flex: 1` equal width! So animating `transform: [{ translateX }]` with `withTiming(frame.x, { duration: 180, easing: roofiMotion.easeInOut })` and setting `width` directly without animating it (only updating `width` on layout measurement) keeps `borderRadius` razor-sharp AND runs 100% on the GPU!
2. In `apps/mobile/src/app/(app)/(drawer)/map.tsx`, switch `campusX` to `withTiming(frame.x, { duration: 180, easing: roofiMotion.easeInOut })` (and set `campusWidth.value = frame.width` directly without spring animation).
3. In `apps/mobile/src/app/(app)/(drawer)/welfare/apply.tsx`, hoist `segPillStyle = useAnimatedStyle(...)` to the top level of the component, switch `segX` to `withTiming(frame.x, { duration: 180, easing: roofiMotion.easeInOut })`, and set `segWidth.value = frame.width` directly.

## Boundaries

- Do NOT change tab bar visual styling, colors, or touch targets.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run mobile:typecheck && npm run mobile:lint` exits 0.
- **Feel check**: Tap rapidly between Home/Clips/Trending/Chats tabs, Main Campus/Adako Jachie pills, and Scholarships/Claims tabs — the active pill glides crisply in 180ms with zero bounce overshoot and retargets smoothly mid-motion.
- **Done when**: All 3 indicators animate `translateX` only at 180ms `easeInOut` and `useAnimatedStyle` is top-level in `welfare/apply.tsx`.
