# 015 — Animate Mobile OfflineBanner, CampusMapView landmark card, and Announcement Like Heart

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: LOW
- **Category**: Missed opportunities
- **Estimated scope**: 4 files (`apps/mobile/src/components/ui/OfflineBanner.tsx`, `apps/mobile/src/components/CampusMapView.tsx`, `apps/mobile/src/components/AnnouncementCard.tsx`, `apps/mobile/src/app/(app)/announcement/[id].tsx`), ~65 lines edited
- **Depends on**: `001-shared-motion-tokens.md`, `008-reduced-motion-everywhere.md`

## Problem

Three high-visibility state transitions in `apps/mobile` snap in a single frame:
1. **`OfflineBanner.tsx:24-54`**: `if (!isOffline) return null;` pops the error pill directly over `TopHeader` and vanishes instantaneously on reconnect.
2. **`CampusMapView.tsx:364-385`**: `{selected ? <View style={styles.floatingCard}> : null}` teleports the bottom landmark sheet into view and shoves the `LocateFixed` recenter row upward by ~160px in 1 frame.
3. **`AnnouncementCard.tsx:31-39, 136-141` & `announcement/[id].tsx:82-90, 223-228`**: Tapping Like triggers `hapticLight()` tactile feedback, while the `<Heart>` icon swaps `fill` statically with zero visual spring bounce.

```tsx
/* apps/mobile/src/components/ui/OfflineBanner.tsx:24-33 — current */
  if (!isOffline) return null;

  return (
    <View
      pointerEvents="none"
      style={[
        styles.wrapper,
        { top: Math.max(insets.top, roofiSpacing[2]) + 4 },
      ]}>
```

```tsx
/* apps/mobile/src/components/CampusMapView.tsx:364-386 — current */
        <View style={styles.recenterRow} pointerEvents="box-none">
          <Pressable
            onPress={handleRecenter}
            ...
          </Pressable>
        </View>

        {selected ? (
          <View
            style={[
              styles.floatingCard,
```

## Target

1. **`OfflineBanner.tsx`**: Keep mounted inside `<Animated.View pointerEvents="none" style={[styles.wrapper, { top }, bannerAnimStyle]}>`, driving `translateY` (`-60 <-> 0`) and `opacity` (`0 <-> 1`) via `withTiming(..., { duration: 220, easing: roofiMotion.easeOut })` (dropping `translateY` to `0` when `useReducedMotion()` is `true`).
2. **`CampusMapView.tsx`**: Use Reanimated `Animated.View`:
   - On `recenterRow`: `layout={reduceMotion ? undefined : LinearTransition.duration(220).easing(roofiMotion.easeOut)}` (verify Reanimated `LinearTransition.duration(220).easing(...)` type signature before finalizing).
   - On `floatingCard`: `entering={reduceMotion ? FadeIn.duration(160) : FadeInDown.duration(220).easing(roofiMotion.easeOut)}` and `exiting={reduceMotion ? FadeOut.duration(140) : FadeOutDown.duration(160)}`.
3. **Like `<Heart>` spring pop (`AnnouncementCard.tsx` & `announcement/[id].tsx`)**: Wrap `<Heart>` inside `<Animated.View style={heartAnimStyle}>`. When `!isLiked` transitions to liked inside `handleLike`, trigger `heartScale.value = reduceMotion ? 1 : withSequence(withTiming(1.18, { duration: 120, easing: roofiMotion.easeOut }), withSpring(1, roofiMotion.spring))` right alongside `hapticLight()`.

## Repo conventions to follow

- `roofiMotion` tokens (`easeOut`, `spring`) from `@/constants/theme` (plan `001`).
- `useReducedMotion()` from `'react-native-reanimated'` (plan `008`).

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/OfflineBanner.tsx`, remove `if (!isOffline) return null;`, add `progress` (`useSharedValue(isOffline ? 1 : 0)`), animate with `withTiming(isOffline ? 1 : 0, { duration: isOffline ? 220 : 180, easing: roofiMotion.easeOut })`, and derive `opacity: progress.value` + `transform: [{ translateY: reduceMotion ? 0 : interpolate(progress.value, [0, 1], [-60, 0]) }]`. Keep `pointerEvents="none"` and use `accessibilityElementsHidden={!isOffline}` so VoiceOver skips it while hidden.
2. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/CampusMapView.tsx`:
   - Import `Animated`, `FadeIn`, `FadeInDown`, `FadeOut`, `FadeOutDown`, `LinearTransition`, `useReducedMotion` from `'react-native-reanimated'` and `roofiMotion` from `'@/constants/theme'`.
   - Convert `styles.recenterRow` `View` (line 364) and `styles.floatingCard` `View` (line 380) to `<Animated.View>` with the `entering`, `exiting`, and `layout` transitions above (NOTE: Reanimated layout animations take standard `Easing` or factory functions—check `LinearTransition.duration(220)` in `tsc --noEmit`).
3. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/AnnouncementCard.tsx` and `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/app/(app)/announcement/[id].tsx`. Add `heartScale = useSharedValue(1)` + `useReducedMotion()` and wrap `<Heart>` (`Card:136`, `[id]:223`) in `<Animated.View style={heartStyle}>`; in `handleLike` when `!isLiked`, run the `1 -> 1.18 -> 1` spring sequence.

## Boundaries

- Do NOT modify `MapView` native markers/polylines or `useToggleLike` React Query mutation state.
- Do NOT break Android `pointerEvents="box-none"` on `CampusMapView`'s `floatingWrap`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run mobile:typecheck` — expect exit `0`.
- **Feel check**: On iOS Simulator / device:
  - Toggle Airplane Mode on/off: `OfflineBanner` glides down cleanly from top edge and tucks away smoothly instead of flashing.
  - Tap a building pin on Campus Map and close it: landmark card enters/exits smoothly from below while the recenter button glides smoothly upward to make room.
  - Tap Heart on an announcement feed card or detail screen: tactile `hapticLight()` aligns with a subtle `1.18 -> 1` spring pop (does *not* bounce excessively, and stays still under Reduce Motion).
- **Done when**: All three surfaces animate cleanly with `roofiMotion` and respect `useReducedMotion()`.
