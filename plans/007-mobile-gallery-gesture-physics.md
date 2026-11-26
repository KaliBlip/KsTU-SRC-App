# 007 — Fix swipe velocity, rubber-banding, easing, and mid-tween interruption in ImageGalleryModal

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Interruptibility / Easing & duration / Physicality & origin
- **Estimated scope**: 1 file (`apps/mobile/src/components/ui/ImageGalleryModal.tsx`), ~55 lines edited
- **Depends on**: `001-shared-motion-tokens.md`

## Problem

`ImageGalleryModal.tsx` has three interruptibility/physics flaws and omits `easing` on every `withTiming` call (defaulting to Reanimated's `Easing.inOut(Easing.quad)`):
1. **Lost flick velocity (`lines 180-188`)**: When dismissed via a fast swipe (`e.velocityY > 700`), `dismissY` switches to a fixed `withTiming(SCREEN_HEIGHT * 0.45, { duration: 140 })`, discarding gesture velocity and visibly braking fast flicks.
2. **Hard stops (`lines 115-116, 123, 175`)**: Pinch scale, zoomed pan, and upward swipe-dismiss hit brick-wall `clamp`/`Math.max` stops instead of rising rubber-band resistance.
3. **Mid-tween jump (`lines 198-224`)**: Double-tap writes `savedScale.value = targetScale` and `savedTranslateX.value = clamped.x` synchronously while `scale.value` / `translateX.value` animate over `200ms`. Pinching or panning mid-animation jumps from the target value instead of the in-flight value.

```tsx
/* apps/mobile/src/components/ui/ImageGalleryModal.tsx:110-224 — current excerpts */
  const clampPan = (tx: number, ty: number, s: number) => {
    'worklet';
    const maxX = Math.max(0, (CONTAINER_WIDTH * s - CONTAINER_WIDTH) / 2);
    const maxY = Math.max(0, (CONTAINER_HEIGHT * s - CONTAINER_HEIGHT) / 2);
    return {
      x: clamp(tx, -maxX, maxX),
      y: clamp(ty, -maxY, maxY),
    };
  };
...
  const dismissPan = Gesture.Pan()
    .enabled(!zoomed)
    .maxPointers(1)
    .activeOffsetY(18)
    .failOffsetX([-12, 12])
    .onUpdate((e) => {
      const dy = Math.max(0, e.translationY);
      dismissY.value = dy;
      dismissProgress.value = clamp(dy / 220, 0, 1);
    })
    .onEnd((e) => {
      if (e.translationY > 105 || e.velocityY > 700) {
        dismissProgress.value = withTiming(1, { duration: 140 });
        dismissY.value = withTiming(
          SCREEN_HEIGHT * 0.45,
          { duration: 140 },
          () => {
            runOnJS(onDismiss)();
          },
        );
      } else {
        dismissY.value = withSpring(0, { damping: 18, stiffness: 220 });
        dismissProgress.value = withTiming(0, { duration: 160 });
      }
    });
```

## Target

1. Apply `roofiMotion.easeOut` to every `withTiming` call (`lines 135, 137, 138, 181, 191, 200, 202, 203, 216, 218, 219, 291`).
2. Add a small worklet `rubberBand(val, min, max, factor = 0.25)` helper: returns `val` when within `[min, max]`, and `max + (val - max) * factor` or `min + (val - min) * factor` past bounds:
   - Use it in `pinch.onUpdate` (`0.85..MAX_SCALE+0.8` rubber-band, springing back into `[1, MAX_SCALE]` on `onEnd`), `zoomedPan.onUpdate` (rubber-band `clampPan`, snapping smoothly into `clampPan` via `withSpring` on `onEnd`), and `dismissPan.onUpdate` (`dy = e.translationY < 0 ? e.translationY * 0.25 : e.translationY`).
3. On dismiss in `dismissPan.onEnd`: preserve flick velocity using `withSpring(SCREEN_HEIGHT * 0.45, { velocity: e.velocityY, duration: 280, dampingRatio: 1 }, (done) => { if (done) runOnJS(onDismiss)(); })` and `dismissProgress.value = withTiming(1, { duration: 180, easing: roofiMotion.easeOut })`. Use `roofiMotion.spring` for the snap-back spring.
4. Make double-tap and pinch/pan interruptible:
   - In `pinch.onBegin` and `zoomedPan.onBegin`, call `cancelAnimation(scale); cancelAnimation(translateX); cancelAnimation(translateY);` and sync `savedScale.value = scale.value; savedTranslateX.value = translateX.value; savedTranslateY.value = translateY.value;`.
   - In `doubleTap.onEnd`, also attach `roofiMotion.easeOut` and update `saved*` after `withTiming` OR let `onBegin` capture the live in-flight values safely so interrupting a double-tap mid-flight never snaps.

## Repo conventions to follow

- Existing `clamp` worklet pattern in `ImageGalleryModal.tsx:96-99`.
- `roofiMotion` tokens from `@/constants/theme` (plan `001`).
- Never mix `{ stiffness, damping }` with `{ duration, dampingRatio }` in Reanimated 4.7.1 `withSpring`.

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/ImageGalleryModal.tsx`.
2. Import `cancelAnimation` from `'react-native-reanimated'` and `roofiMotion` from `'@/constants/theme'`. Add `rubberBand(value: number, min: number, max: number, factor = 0.25)` right under `clamp`.
3. Update `pinch` to add `.onBegin(() => { cancelAnimation(scale); cancelAnimation(translateX); cancelAnimation(translateY); savedScale.value = scale.value; savedTranslateX.value = translateX.value; savedTranslateY.value = translateY.value; })`, allow soft rubber-band past `[1, MAX_SCALE]` during `onUpdate`, and in `onEnd` clamp > `MAX_SCALE` back to `MAX_SCALE` with `withSpring` (`{ duration: 280, dampingRatio: 1 }`) or reset `<= 1.06` to `1` with `withTiming(..., { duration: 180, easing: roofiMotion.easeOut })`.
4. Update `zoomedPan` to add `.onBegin(...)` syncing live `savedTranslateX`/`Y`, use `rubberBand` around `[-maxX, maxX]` and `[-maxY, maxY]` in `onUpdate`, and in `onEnd` spring any overshoot back to `clampPan(...)` (`roofiMotion.spring` or `{ duration: 240, dampingRatio: 1 }`).
5. Update `dismissPan.onUpdate` so `e.translationY < 0` uses `e.translationY * 0.25`, and update `dismissPan.onEnd` to check `e.translationY > 105 || e.velocityY / 1000 > 0.11` (note: keep `e.velocityY > 700` OR `> 110`—`0.11 px/ms` is `110 px/s`; use `e.velocityY > 450` or `e.translationY > 105 || Math.abs(e.velocityY) > 700` carefully for downward positive flicks: `e.velocityY > 450` feels natural without accidental triggers, and check `AUDIT.md` threshold `~0.11 px/ms = 110 px/s` while ensuring `e.translationY > 24` so micro-taps don't dismiss!). Let's specify exact rule: dismiss if `e.translationY > 105 || (e.translationY > 24 && e.velocityY / 1000 > 0.11)`, and run `dismissY.value = withSpring(SCREEN_HEIGHT * 0.45, { velocity: e.velocityY, duration: 280, dampingRatio: 1 }, (done) => { if (done) runOnJS(onDismiss)(); })`. Replace `withSpring(0, { damping: 18, stiffness: 220 })` with `withSpring(0, roofiMotion.spring)` and add `easing: roofiMotion.easeOut` to `dismissProgress` `withTiming`.
6. Add `easing: roofiMotion.easeOut` to all `withTiming` calls in `doubleTap` (`lines 200-220`) and `handleToggleChrome` (`line 291`).

## Boundaries

- Do NOT modify `FlatList` horizontal paging or caption/dot layout (dots are not changed in this plan).
- Do NOT break single-tap chrome toggle or `requireExternalGestureToFail(doubleTap)`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run mobile:typecheck` — expect exit `0`.
- **Feel check**: Open any announcement image in `apps/mobile` (`ImageGalleryModal`):
  - Flick image downward quickly: it glides away at your exact flick speed rather than braking.
  - Drag slightly upward at 1x or drag past an edge while zoomed: exhibits soft rubber-band resistance and springs back on release.
  - Double-tap to zoom and immediately pinch before the 200ms zoom finishes: no jump or snap.
- **Done when**: All `withTiming` calls specify `roofiMotion.easeOut`, dismiss uses `withSpring` with `velocity: e.velocityY`, and rubber-band + mid-tween cancellation work.
