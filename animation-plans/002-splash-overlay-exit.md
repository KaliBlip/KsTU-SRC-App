# 002 — Fix AnimatedSplashOverlay competing entrance/exit race

- **Status**: DONE
- **Commit**: d8dd1e8
- **Severity**: HIGH
- **Category**: Cohesion & tokens / Purpose & frequency
- **Estimated scope**: 1 file, small

## Problem

In `apps/mobile/src/app/_layout.tsx:79`, `if (!ready) return null;` prevents `<AnimatedSplashOverlay ready={ready} />` from mounting until `ready` is already `true`. When it mounts in `apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx:29-55`, it simultaneously starts the entrance (`logoOpacity: 0→1` 200ms, `logoScale: 0.96→1` 240ms) AND the exit (`containerOpacity: 1→0` 220ms), unmounting at 220ms before the 240ms entrance finishes.

## Target

Start `logoOpacity` at `1` and `logoScale` at `1` (matching the native Expo splash screen seamlessly with zero flash) and run a single clean exit fade (`containerOpacity: 1→0`, `220ms`, `roofiMotion.easeOut`; instant/120ms fade under `useReducedMotion()`).

## Repo conventions to follow

- `roofiMotion.easeOut` and `roofiMotion.duration.modal` (`220ms`) from `apps/mobile/src/constants/theme.ts`.

## Steps

1. In `apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx`, initialize `logoOpacity = useSharedValue(1)` and `logoScale = useSharedValue(1)`, remove the competing entrance `useEffect`, and run a clean single exit fade when `ready` is true (`withTiming(0, { duration: reduceMotion ? 120 : roofiMotion.duration.modal, easing: roofiMotion.easeOut })`).

## Boundaries

- Do NOT modify `apps/mobile/src/app/_layout.tsx` boot/hydration logic.

## Verification

- **Mechanical**: `npm run mobile:typecheck && npm run mobile:lint` exits 0.
- **Feel check**: Cold-launch the app and confirm the splash overlay fades out smoothly from 100% opacity without a double-flash or scale jump.
- **Done when**: No competing entrance animation runs when `ready` is already `true`.
