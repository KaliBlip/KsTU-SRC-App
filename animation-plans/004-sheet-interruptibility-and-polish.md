# 004 — Sheet gesture interruptibility, reduced-motion, and collapsible search bar polish

- **Status**: DONE
- **Commit**: d8dd1e8
- **Severity**: MEDIUM
- **Category**: Interruptibility / Accessibility / Missed opportunities
- **Estimated scope**: 5 files, small

## Problem

1. `apps/mobile/src/app/(app)/edit-profile.tsx:318-365` & `apps/mobile/src/app/(auth)/complete-profile.tsx:286-335` — `sheetPan` does not call `cancelAnimation(sheetTranslateY)` / `cancelAnimation(backdropOpacity)` on `.onBegin`, and `.onEnd` ignores `reduceMotion` (still runs `withSpring`).
2. `apps/mobile/src/components/CampusMapView.tsx:499` — `FadeOutDown.duration(160)` omits `.easing(roofiMotion.easeOut)`.
3. `apps/mobile/src/app/(app)/(drawer)/(hub)/chats.tsx:396-434` — collapsible search bar mounts/unmounts in 1 frame with no transition.
4. `apps/mobile/src/components/ui/collapsible.tsx:35-38` — `FadeIn.duration(200)` lacks `.easing(roofiMotion.easeOut)`, drops all opacity feedback under `reduceMotion`, and has no `exiting` transition.

## Target

1. In `edit-profile.tsx` and `complete-profile.tsx`: add `.onBegin(() => { cancelAnimation(sheetTranslateY); cancelAnimation(backdropOpacity); })` and branch `.onEnd` snap-back on `reduceMotion` (`withTiming(0, { duration: 140, easing: EASE_OUT })` instead of `withSpring`).
2. In `CampusMapView.tsx`: add `.easing(roofiMotion.easeOut)` to `FadeOutDown.duration(160)`.
3. In `chats.tsx`: wrap the collapsible search bar in `<Animated.View>` with `entering={reduceMotion ? FadeIn.duration(140) : FadeInUp.duration(180).easing(roofiMotion.easeOut)}` and `exiting={reduceMotion ? FadeOut.duration(120) : FadeOutUp.duration(140).easing(roofiMotion.easeOut)}`.
4. In `collapsible.tsx`: use `entering={FadeIn.duration(180).easing(roofiMotion.easeOut)}` and `exiting={FadeOut.duration(140).easing(roofiMotion.easeOut)}` (opacity-only is already safe & helpful under `reduceMotion`).

## Repo conventions to follow

- `roofiMotion.easeOut` from `apps/mobile/src/constants/theme.ts`.

## Steps

1. Update `sheetPan` in `apps/mobile/src/app/(app)/edit-profile.tsx` and `apps/mobile/src/app/(auth)/complete-profile.tsx` (import `cancelAnimation` from `react-native-reanimated`).
2. Add `.easing(roofiMotion.easeOut)` to `FadeOutDown` in `apps/mobile/src/components/CampusMapView.tsx`.
3. Animate collapsible search bar in `apps/mobile/src/app/(app)/(drawer)/(hub)/chats.tsx` using `Animated.View`, `FadeIn`, `FadeOut`, `FadeInUp`, `FadeOutUp`, and `useReducedMotion`.
4. Update `entering`/`exiting` in `apps/mobile/src/components/ui/collapsible.tsx`.

## Boundaries

- Do NOT rewrite `edit-profile.tsx` or `complete-profile.tsx` modal markup.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: `npm run mobile:typecheck && npm run mobile:lint` exits 0.
- **Feel check**: Tap the search icon on Chats — search bar slides & fades in smoothly in 180ms; grab the profile picker sheet mid-open — gesture interrupts cleanly without fighting.
- **Done when**: All 5 files match the target specs cleanly.
