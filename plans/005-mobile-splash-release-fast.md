# 005 — Release mobile splash overlay immediately on `ready`

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Purpose & frequency / Easing & duration
- **Estimated scope**: 1 file (`apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx`), ~15 lines edited
- **Depends on**: `001-shared-motion-tokens.md`

## Problem

`apps/mobile/src/app/_layout.tsx:55` returns `null` until `ready` is already `true` (fonts loaded + auth session hydrated), and hides the native splash screen at lines 49–53. Only *after* `ready` flips `true` does `AnimatedSplashOverlay` mount (`_layout.tsx:84-89`), run a `480ms + 240ms` overshoot scale sequence, and then wait an artificial `withDelay(650, ...)` before fading out over `360ms`. That blocks an already-loaded student utility app behind an opaque `#002147` curtain for **`1,010ms`** on every launch.

```tsx
/* apps/mobile/src/app/_layout.tsx:47-55, 84-89 — context (do not edit) */
  const ready = status !== 'hydrating' && (fontsLoaded || Boolean(fontError));

  useEffect(() => {
    if (ready) {
      void SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) return null;
  ...
          {!splashDone ? (
            <AnimatedSplashOverlay
              ready={ready}
              onFinish={() => setSplashDone(true)}
            />
          ) : null}
```

```tsx
/* apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx:28-53 — current */
export function AnimatedSplashOverlay({ ready, onFinish }: Props) {
  const containerOpacity = useSharedValue(1);
  const logoScale = useSharedValue(0.88);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, {
      duration: 420,
      easing: Easing.out(Easing.cubic),
    });
    logoScale.value = withSequence(
      withTiming(1.03, { duration: 480, easing: Easing.out(Easing.cubic) }),
      withTiming(1, { duration: 240, easing: Easing.inOut(Easing.ease) }),
    );
  }, [logoOpacity, logoScale]);

  useEffect(() => {
    if (!ready) return;
    containerOpacity.value = withDelay(
      650,
      withTiming(0, { duration: 360, easing: Easing.out(Easing.quad) }, (done) => {
        if (done) runOnJS(onFinish)();
      }),
    );
  }, [ready, containerOpacity, onFinish]);
```

## Target

Keep a quick, clean crest reveal (`<= 240ms`, no overshoot sequence) and begin releasing the overlay **immediately** once `ready` is `true` with no `650ms` hold:

```tsx
/* apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx — target */
import { roofiMotion } from '@/constants/theme';
// Remove unused `withDelay` and `withSequence` imports

export function AnimatedSplashOverlay({ ready, onFinish }: Props) {
  const containerOpacity = useSharedValue(1);
  const logoScale = useSharedValue(0.96);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, {
      duration: 200,
      easing: roofiMotion.easeOut,
    });
    logoScale.value = withTiming(1, {
      duration: 240,
      easing: roofiMotion.easeOut,
    });
  }, [logoOpacity, logoScale]);

  useEffect(() => {
    if (!ready) return;
    containerOpacity.value = withTiming(
      0,
      { duration: 220, easing: roofiMotion.easeOut },
      (done) => {
        if (done) runOnJS(onFinish)();
      },
    );
  }, [ready, containerOpacity, onFinish]);
```

## Repo conventions to follow

- Easing tokens come from `roofiMotion` in `apps/mobile/src/constants/theme.ts` (plan `001`).
- Reanimated completion callbacks call `runOnJS(onFinish)()` inside a `(done) => { if (done) ... }` guard.

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx`.
2. Remove `Easing`, `withDelay`, and `withSequence` from the `react-native-reanimated` import; import `roofiMotion` from `@/constants/theme`.
3. Update `logoScale` initial value from `0.88` to `0.96`.
4. Replace the first `useEffect` (lines 33–42) so `logoOpacity` animates to `1` over `200ms` (`roofiMotion.easeOut`) and `logoScale` animates to `1` over `240ms` (`roofiMotion.easeOut`) with no sequence overshoot.
5. Replace the second `useEffect` (lines 44–52) so `containerOpacity` animates directly to `0` over `220ms` (`roofiMotion.easeOut`) without `withDelay(650, ...)`, keeping `(done) => { if (done) runOnJS(onFinish)(); }`.

## Boundaries

- Do NOT modify `apps/mobile/src/app/_layout.tsx` or `BiometricLockOverlay`.
- Do NOT alter styles (`overlay`, `center`, `crestPill`, `tagPill`, `headline`, `sub`).
- Note: reduced-motion handling (`useReducedMotion()`) on `AnimatedSplashOverlay` is specified in plan `008`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run mobile:typecheck` — expect exit `0`.
- **Feel check**: Cold-launch `apps/mobile` on iOS Simulator and Android Emulator:
  - As soon as fonts and auth finish loading, the splash fades away immediately in ~220ms instead of hanging for 1 second.
  - No `1.03` scale overshoot jitter before fade-out.
- **Done when**: `withDelay(650, ...)` is gone, total overlay exit is `220ms` using `roofiMotion.easeOut`, and mobile typecheck passes.
