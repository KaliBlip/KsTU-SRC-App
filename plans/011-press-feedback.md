# 011 — Add crisp press feedback (`scale(0.97)`) across Admin, Web, and Mobile

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: MEDIUM
- **Category**: Physicality & origin / Interruptibility
- **Estimated scope**: 1 new mobile UI component (`apps/mobile/src/components/ui/PressableScale.tsx`) + edits across Admin (4 files), Web (4 files), and Mobile (5 files)
- **Depends on**: `001-shared-motion-tokens.md`, `004-admin-replace-transition-all.md`, `008-reduced-motion-everywhere.md`

## Problem

Buttons and primary pressables across the monorepo either have zero press feedback or use an abrupt 0ms `opacity` swap, lacking the subtle `scale(0.97)` tactile compression (`160ms --ease-out`, `motion-reduce` safe) required for responsive UI:

```tsx
/* apps/admin/src/components/ui/FormControls.tsx:123-132 & 190-195 — current */
<button
  {...btnProps}
  className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-sm font-semibold transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
>
```

```tsx
/* apps/web/src/app/support/page.tsx:310-321 — current */
className="flex-1 inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1E45FB] hover:bg-[#1737D6] text-white text-sm font-medium transition-colors"
```

```tsx
/* apps/mobile/src/components/ui/FormControls.tsx:81-90 — current (zero press feedback) */
<Pressable
  key={opt.text}
  onPress={() => onChange(opt.val)}
  style={[
    styles.pill,
    {
      backgroundColor: active ? theme.primary : theme.surfaceSubtle,
      borderColor: active ? theme.primary : theme.border,
    },
  ]}>
```

## Target

1. **Web & Admin CSS press compression**: Add `active:scale-[0.97] disabled:active:scale-100 motion-reduce:active:scale-100 transition-[background-color,color,border-color,box-shadow,transform] duration-[160ms] ease-[var(--ease-out)]` (preserving each element's existing color classes) to:
   - **Admin**:
     - `apps/admin/src/components/ui/FormControls.tsx:192` (`PillButton`)
     - `apps/admin/src/components/ui/FormControls.tsx:127` (`BooleanPillSelector`)
     - `apps/admin/src/app/login/page.tsx:141` (`Sign in`)
     - `apps/admin/src/app/reset-password/page.tsx:210, 266` (`Save password`, `Send reset link`)
     - `apps/admin/src/app/(dashboard)/page.tsx:105` & `apps/admin/src/app/(dashboard)/announcements/page.tsx:246` (`New announcement` CTA)
     - `apps/admin/src/app/(dashboard)/clips/page.tsx:197` (`Add clip`)
   - **Web**:
     - `apps/web/src/components/SiteHeader.tsx:66` (`Executive portal`), `:120` (mobile `Executive portal`), `:78` (menu button)
     - `apps/web/src/app/page.tsx:199` (`Download the app`), `:205` (`Helpdesk`), `:505` (`Apple App Store`), `:514` (`Google Play Store`)
     - `apps/web/src/app/support/page.tsx:310` (`Send inquiry`), `:318` (`Copy`), `:343` (`Expand all / Collapse all`)
     - `apps/web/src/app/privacy/page.tsx:149` (`Email privacy team`), `:155` (`Open helpdesk`)
     - `apps/web/src/app/terms/page.tsx:137` (`Contact support`)
2. **Mobile `PressableScale` component (`apps/mobile/src/components/ui/PressableScale.tsx`)**:
   - Uses `Animated.createAnimatedComponent(Pressable)` + `useSharedValue(1)` + `useReducedMotion()`.
   - Asymmetric timing: `onPressIn` scales down to `pressedScale` (default `0.97`) quickly with `withTiming(pressedScale, { duration: 100, easing: roofiMotion.easeOut })`; `onPressOut` releases slightly gentler with `withTiming(1, { duration: roofiMotion.duration.press, easing: roofiMotion.easeOut })` (160ms). When `reduceMotion` is `true`, skips scaling and keeps subtle opacity feedback (`0.8`).
   - Adopt `<PressableScale>` in:
     - `apps/mobile/src/components/ui/FloatingPillTabBar.tsx` (lines `93`, `165`, `204`, `243` — dock Home link, active/inactive tab pills, and circular Menu trigger)
     - `apps/mobile/src/components/ui/FormControls.tsx:81` (`BooleanPillSelector` Yes/No pills)
     - `apps/mobile/src/components/ScholarshipApplyModal.tsx:275` & `apps/mobile/src/components/ClaimApplyModal.tsx:342` (modal close `X` buttons)
     - `apps/mobile/src/app/(auth)/index.tsx:254` (onboarding `ctaBtn`)

## Repo conventions to follow

- Admin/Web tokens `--ease-out` (`packages/shared/styles/theme.css`).
- Mobile tokens `roofiMotion` (`apps/mobile/src/constants/theme.ts`).

## Steps

1. Apply the Tailwind `active:scale-[0.97] ... duration-[160ms] ease-[var(--ease-out)]` classes to the exact Admin and Web lines listed in **Target** above (replace `transition-colors` on those specific CTA buttons/links with `transition-[background-color,color,border-color,transform] duration-[160ms] ease-[var(--ease-out)]`, keeping `disabled:active:scale-100 motion-reduce:active:scale-100`).
2. Create `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/PressableScale.tsx` accepting standard `PressableProps` plus optional `pressedScale?: number` (default `0.97`) and `activeOpacity?: number` (default `0.92`), honoring `useReducedMotion()`. Forward `onPressIn` and `onPressOut` handlers safely if passed by callers.
3. Update `apps/mobile/src/components/ui/FloatingPillTabBar.tsx`, `apps/mobile/src/components/ui/FormControls.tsx`, `apps/mobile/src/components/ScholarshipApplyModal.tsx`, `apps/mobile/src/components/ClaimApplyModal.tsx`, and `apps/mobile/src/app/(auth)/index.tsx` to replace `<Pressable>` on those primary buttons with `<PressableScale>`.

## Boundaries

- Do NOT apply `active:scale-[0.97]` to full-width data cards, table rows, or navigation text links in sidebars/footers (only action buttons, segmented pills, CTAs, and tab bar controls).
- Note `Pressable` inside `FloatingPillTabBar.tsx` uses function-child / function-style (`style={({ pressed }) => ...}`): make `PressableScale` support either standard `StyleProp<ViewStyle>` OR `PressableProps['style']` cleanly without losing array style merging!
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run typecheck` — expect exit `0`.
- **Feel check**:
  - Click and hold primary buttons in Admin (`PillButton`, Sign in), Web (`Download the app`, `Copy`), and Mobile (`FloatingPillTabBar`, `BooleanPillSelector`, Onboarding CTA): each compresses cleanly to `0.97` on press and springs/releases crisply over `160ms`.
  - Release before moving pointer off disabled buttons: disabled controls stay at `scale(1)`.
- **Done when**: Web/Admin buttons compress on `:active` (`160ms var(--ease-out)`), `PressableScale.tsx` exists and is used across all 5 mobile files, and full monorepo typecheck passes.
