# 008 — Honor reduced motion across Mobile, Admin, and Web

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Accessibility
- **Estimated scope**: 7 files across `packages/shared`, `apps/admin`, and `apps/mobile`, ~45 lines edited
- **Depends on**: `001-shared-motion-tokens.md`, `006-mobile-profile-picker-sheet.md`

## Problem

1. **Mobile (`apps/mobile/src`)**: `useReducedMotion()` from `react-native-reanimated` is never called anywhere. Even though `SrcMascot.tsx:67` documents `animated` for reduced-motion, `SrcMascot` defaults `animated = true` and runs infinite `withRepeat(..., -1, false)` motion loops; `AnnouncementListScreen.tsx:67-128` translates `TopHeader` vertically on scroll; `AnimatedSplashOverlay.tsx` scales the logo; `ImageGalleryModal.tsx` runs scale transitions; and modal pickers slide regardless of OS Reduce Motion settings.
2. **Web & Admin (`packages/shared/styles/theme.css`)**: Zero global `@media (prefers-reduced-motion: reduce)` rule exists, so transform-based transitions and hover scales run unchecked under OS Reduced Motion. (Meanwhile, `sileo` in `apps/admin` and `apps/web` nukes opacity feedback to `0.01ms` instead of retaining gentle fade comprehension.)
3. **Announcement Editor (`apps/admin/src/app/(dashboard)/announcements/editor/page.tsx:65-67`)**: Forces `scrollIntoView({ behavior: 'smooth', block: 'center' })` unconditionally.

```tsx
/* apps/mobile/src/components/ui/SrcMascot.tsx:67-86 — current */
export function SrcMascot({
  state = 'idle',
  size = 'md',
  animated = true,
  hideHalo = false,
}: SrcMascotProps) {
  const theme = useTheme();
  const px = typeof size === 'number' ? size : SIZE_MAP[size];
```

```tsx
/* apps/admin/src/app/(dashboard)/announcements/editor/page.tsx:65-67 — current */
  useEffect(() => {
    if (errorMessage) errorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [errorMessage, submitAttempt]);
```

## Target

Reduced motion drops spatial movement (`transform`, `translate`, `scale`, smooth scroll loops) while preserving gentle opacity/color feedback so UI comprehension remains intact:

1. **`packages/shared/styles/theme.css`**: Add at the bottom:
   ```css
   @media (prefers-reduced-motion: reduce) {
     *,
     *::before,
     *::after {
       transition-property: opacity, color, background-color, border-color !important;
       scroll-behavior: auto !important;
     }

     /* Preserve gentle opacity fade on Sileo toasts instead of nuking all feedback */
     [data-sileo-viewport] [data-sileo-toast] {
       transition-property: opacity !important;
       transition-duration: 200ms !important;
       transition-timing-function: ease !important;
     }
   }
   ```
2. **`apps/admin/src/app/(dashboard)/announcements/editor/page.tsx:66`**:
   ```tsx
   useEffect(() => {
     if (!errorMessage) return;
     const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
     errorRef.current?.scrollIntoView({
       behavior: reduce ? 'auto' : 'smooth',
       block: 'center',
     });
   }, [errorMessage, submitAttempt]);
   ```
3. **`apps/mobile`**: Call `useReducedMotion()` from `'react-native-reanimated'`:
   - `SrcMascot.tsx`: `const reduceMotion = useReducedMotion(); const effectiveAnimated = animated && !reduceMotion;` (and pass `effectiveAnimated` into both the `useEffect` and `<RiveMascotCanvas animated={effectiveAnimated} />`).
   - `AnnouncementListScreen.tsx`: read `const reduceMotion = useReducedMotion();` and when `reduceMotion` is `true`, pass `duration: 0` (or keep header pinned at `headerProgress.value = 1`) instead of animated slide hide/show.
   - `AnimatedSplashOverlay.tsx`: read `const reduceMotion = useReducedMotion();`; if `reduceMotion`, skip `logoScale` (`logoScale.value = 1` immediately) and use opacity fade only (`duration: 200`, `roofiMotion.easeOut`).
   - `ImageGalleryModal.tsx`: read `const reduceMotion = useReducedMotion();`; when `reduceMotion` is `true`, use `duration: 0` for `scale`/`translate` snaps in `pinch`/`doubleTap`/`dismissPan` while retaining `dismissProgress` opacity fade (`160ms`).
   - `complete-profile.tsx` (sheet added in plan `006`): when `reduceMotion` is `true`, set `sheetTranslateY` directly (`0` on open) and fade `backdropOpacity` + sheet `opacity` over `180ms` with no vertical translation.

## Repo conventions to follow

- Reanimated `useReducedMotion()` is already included in `react-native-reanimated@4.7.1`.
- Shared CSS rules affecting both `apps/admin` and `apps/web` belong in `packages/shared/styles/theme.css`.

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/packages/shared/styles/theme.css` and append the `@media (prefers-reduced-motion: reduce)` block preserving opacity/color transitions and overriding Sileo's `0.01ms` nuke with a gentle `200ms ease` opacity fade.
2. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/app/(dashboard)/announcements/editor/page.tsx` and guard `errorRef.current?.scrollIntoView` at lines 65–67 with `window.matchMedia('(prefers-reduced-motion: reduce)').matches`.
3. Update `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/SrcMascot.tsx` to import `useReducedMotion` and replace `if (!animated)` / `animated` dependencies with `const reduceMotion = useReducedMotion(); const isMotionActive = animated && !reduceMotion;`.
4. Update `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/AnnouncementListScreen.tsx` to import `useReducedMotion`; inside `onScroll`, skip hiding (`headerProgress.value = 1`) when `reduceMotion` is `true`.
5. Update `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/auth/AnimatedSplashOverlay.tsx` to import `useReducedMotion`; when `reduceMotion` is `true`, keep `logoScale.value = 1` and only animate opacity.
6. Update `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/ImageGalleryModal.tsx` and `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/app/(auth)/complete-profile.tsx` (from plan `006`) so `reduceMotion` drops `scale`/`translateY` tweens (`duration: 0` or omitted) while keeping gentle opacity fades.

## Boundaries

- Do NOT suppress all animations/opacity (`opacity` and color feedback MUST remain enabled).
- Do NOT break manual `animated={false}` behavior in `SrcMascot`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run typecheck` — expect exit `0`.
- **Feel check**:
  - In Chrome DevTools Rendering panel (`apps/web` & `apps/admin`), enable `Emulate CSS media feature prefers-reduced-motion: reduce`: verify toasts/modals fade smoothly in place without scaling or translating, and submit error on Announcement Editor jumps cleanly with no smooth-scroll vertigo.
  - On iOS Simulator, toggle Accessibility → Motion → Reduce Motion ON: verify `SrcMascot` stays still (no continuous bobbing/tilting), `TopHeader` stays calm on scroll, splash fades without scaling, and picker sheet fades cleanly without vertical sweep.
- **Done when**: All cited mobile files use `useReducedMotion()`, `theme.css` has the reduced-motion block, and `typecheck` passes.
