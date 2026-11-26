# 012 — Gate notification hover-reveal for touch/keyboard and remove dead starter icon files

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: LOW
- **Category**: Accessibility / Purpose & frequency
- **Estimated scope**: 1 edit (`apps/admin/src/components/NotificationsDropdown.tsx:161`) + delete 3 unused files in `apps/mobile/src/components/`

## Problem

1. **`NotificationsDropdown.tsx:158-165`**: The dismiss (`X`) button uses unconditional `opacity-0 group-hover:opacity-100`. On touch screens (where `:hover` does not reliably reveal actions before tap) and for keyboard users (`Tab` focus), the button stays invisible.
2. **Dead starter-template files (`apps/mobile/src/components/animated-icon.tsx`, `animated-icon.web.tsx`, `animated-icon.module.css`)**: Unimported Expo template leftovers containing a 4-minute (`240,000ms`) `7200deg` spin loop, `scale: 0` keyframe (`animated-icon.web.tsx:14`), and `Easing.elastic(1.2)`.

```tsx
/* apps/admin/src/components/NotificationsDropdown.tsx:158-165 — current */
                  <button
                    type="button"
                    onClick={(e) => clearNotification(notif.id, e)}
                    className="opacity-0 group-hover:opacity-100 text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 transition-opacity p-0.5 cursor-pointer"
                    aria-label="Dismiss notification"
                  >
                    <X className="h-3 w-3" />
                  </button>
```

```tsx
/* apps/mobile/src/components/animated-icon.web.tsx:12-15 — unused starter file */
const keyframe = new Keyframe({
  0: {
    transform: [{ scale: 0 }],
  },
```

## Target

1. Gate hover-hiding behind `@media (hover: hover) and (pointer: fine)` and always reveal on `:focus-visible`:
   ```tsx
   /* apps/admin/src/components/NotificationsDropdown.tsx:161 — target */
   className="opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 focus-visible:opacity-100 text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 transition-opacity duration-150 p-0.5 cursor-pointer"
   ```
2. Delete the three unused starter-template files:
   - `apps/mobile/src/components/animated-icon.tsx`
   - `apps/mobile/src/components/animated-icon.web.tsx`
   - `apps/mobile/src/components/animated-icon.module.css`

## Repo conventions to follow

- Dead starter assets (such as `onboarding-1..5.png` previously removed in PR #58) are cleaned out cleanly after verifying zero imports.

## Steps

1. Verify zero references outside those 3 files by running `grep -rn "animated-icon" apps/` (expect hits only inside `animated-icon.web.tsx` importing `./animated-icon.module.css`).
2. Delete `apps/mobile/src/components/animated-icon.tsx`, `apps/mobile/src/components/animated-icon.web.tsx`, and `apps/mobile/src/components/animated-icon.module.css`.
3. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/components/NotificationsDropdown.tsx` and update line 161 to `opacity-100 [@media(hover:hover)_and_(pointer:fine)]:opacity-0 [@media(hover:hover)_and_(pointer:fine)]:group-hover:opacity-100 focus-visible:opacity-100 text-slate-500 hover:text-slate-600 dark:hover:text-slate-200 transition-opacity duration-150 p-0.5 cursor-pointer`.

## Boundaries

- Do NOT delete `@/components/auth/AnimatedSplashOverlay.tsx` (that is the active app splash overlay!).
- Do NOT change notification read/clear logic in `NotificationsDropdown.tsx`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && grep -rn "animated-icon" apps/ || true` (expect 0 matches) and `npm run typecheck` (expect exit `0`).
- **Feel check**: Open `apps/admin` Notifications dropdown:
  - On desktop mouse pointer, dismiss `X` stays quiet until row hover or `Tab` keyboard focus (`focus-visible`), when it fades in cleanly.
  - Emulating touch device in DevTools (`pointer: coarse`), dismiss `X` is immediately visible without needing a hover.
- **Done when**: Unused `animated-icon*` files are removed and `NotificationsDropdown` dismiss button passes desktop/touch/keyboard visibility checks.
