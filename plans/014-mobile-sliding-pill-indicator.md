# 014 — Animate sliding pill indicators on Mobile tab bar and segmented controls

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: LOW
- **Category**: Missed opportunities / Cohesion & tokens
- **Estimated scope**: 3 files (`apps/mobile/src/components/ui/FloatingPillTabBar.tsx`, `apps/mobile/src/app/(app)/welfare/apply.tsx`, `apps/mobile/src/app/(app)/(hub)/map.tsx`), ~90 lines edited
- **Depends on**: `001-shared-motion-tokens.md`, `008-reduced-motion-everywhere.md`, `011-press-feedback.md`

## Problem

Active selection pills teleport instantaneously across navigation and segmented controls because each option toggles its own static `backgroundColor`:
1. `FloatingPillTabBar.tsx:163-239` splits into two completely separate `<Pressable>` trees (`if (isFocused) ... else ...`), causing the `#3670FF` pill to jump on tab change.
2. `welfare/apply.tsx:115-146` swaps `styles.segmentBtn` background statically between `'Scholarships'` and `'Insurance Claims'`.
3. `map.tsx:277-314` swaps `styles.campusPill` background statically between `'Main Campus'` and `'Adako Jachie'`.

```tsx
/* apps/mobile/src/app/(app)/welfare/apply.tsx:115-130 — current */
              {(
                [
                  { key: 'scholarship', label: 'Scholarships' },
                  { key: 'claim', label: 'Insurance Claims' },
                ] as const
              ).map((opt) => {
                const active = segment === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => setSegment(opt.key)}
                    style={[
                      styles.segmentBtn,
                      active && {
                        backgroundColor: isDark ? '#FFFFFF' : '#141416',
                      },
                    ]}>
```

## Target

Each segmented/tab container tracks item layouts `{ x, width, height }` via `onLayout` and renders **one** absolutely positioned `<Animated.View pointerEvents="none" />` active pill behind the buttons, driving `translateX` and `width` with `withSpring(..., roofiMotion.spring)` (or instant `duration: 0` when `useReducedMotion()` is `true`).

1. **`FloatingPillTabBar.tsx`**: Unify the active/inactive route `<PressableScale>` branch inside `visibleRoutes.map` (keep `backgroundColor: 'transparent'` on individual tab items, render one `<Animated.View>` indicator inside the dock `View` using `activePillBg`, positioning `left: 0, top: 6` with animated `{ width, transform: [{ translateX }] }`).
2. **`welfare/apply.tsx:114-147`**: Measure the two segment buttons with `onLayout` and slide one active `<Animated.View>` pill behind them when switching `segment`.
3. **`map.tsx:277-314`**: Measure `'main'` and `'adako'` campus pills inside a shared segmented wrapper and slide the active indicator pill between them (leaving `styles.countPill` outside on the right).

## Repo conventions to follow

- `roofiMotion.spring` (`{ duration: 500, dampingRatio: 0.8 }`) from `@/constants/theme` (plan `001`).
- `<PressableScale>` from `@/components/ui/PressableScale` (plan `011`) and `useReducedMotion()` (plan `008`).

## Steps

1. In `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/FloatingPillTabBar.tsx`:
   - Import `Animated`, `useAnimatedStyle`, `useReducedMotion`, `useSharedValue`, `withSpring` from `'react-native-reanimated'` and `roofiMotion` from `'@/constants/theme'`.
   - Maintain a `layoutsRef = useRef<Record<string, { x: number; width: number; height: number }>>({})` and shared values `pillX`, `pillWidth`, `pillHeight`, `pillOpacity`.
   - Whenever `state.index` (or active route's `onLayout`) updates and the focused route has a measured frame, animate `pillX` and `pillWidth` via `withSpring(frame.x, roofiMotion.spring)` (or assign directly if `!hasInitialized` or `reduceMotion`). Set `pillOpacity = 1`.
   - Render the `<Animated.View pointerEvents="none" />` pill as the first child inside the floating dock container (`zIndex: 0`), and unify the `visibleRoutes.map` render so `isFocused` only drives icon stroke/color and bold text font-family rather than mounting separate components.
2. In `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/app/(app)/welfare/apply.tsx` (around lines 113–148):
   - Extract or reuse the exact same measurement-driven `Animated.View` sliding pill behind `'Scholarships'` and `'Insurance Claims'`, removing the static `active && { backgroundColor: ... }` from the `Pressable` buttons.
3. In `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/app/(app)/(hub)/map.tsx` (around lines 277–315):
   - Wrap only the two campus buttons (`'main'` and `'adako'`) in a shared relative container with `position: 'relative', flexDirection: 'row'` (`backgroundColor: surfaceBg` + `surfaceBorder`), place the animated active dark/white indicator pill behind them, and remove per-pill background toggle so the indicator glides smoothly between Main Campus and Adako Jachie.

## Boundaries

- Note `FlatList` header re-renders in `apply.tsx`: avoid recreating functions inside `ListHeaderComponent` in ways that reset `hasInitialized` or re-trigger `pillX` back to `0`—keep `useSharedValue` refs at component top-level outside JSX.
- Account for horizontal padding of `showHomeTab` cleanly: `onLayout` on each button inside the dock flex container naturally reports exact `x` relative to the dock! Wait until active button `onLayout` fires after text changes (`bold` vs `regular` font slightly changes width) so `pillWidth` always fits cleanly.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run mobile:typecheck` — expect exit `0`.
- **Feel check**: On iOS Simulator / device:
  - Tap across Hub / Resources / Welfare / Notices tabs in `FloatingPillTabBar`: the blue `#3670FF` pill glides smoothly to each tab, and rapidly tapping back and forth interrupts and redirects cleanly.
  - Toggle Scholarships ↔ Insurance Claims and Main Campus ↔ Adako Jachie: active indicator slides effortlessly.
  - Enable OS Reduce Motion: indicator snaps directly with zero sweep.
- **Done when**: All three controls animate one indicator pill via `transform: [{ translateX }]` + `width` using `roofiMotion.spring` and respect `useReducedMotion()`.
