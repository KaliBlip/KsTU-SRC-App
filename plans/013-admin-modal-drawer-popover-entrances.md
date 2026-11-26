# 013 — Animate Admin `<dialog>` modals, mobile drawer, and top-bar dropdowns with crisp entrances

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: MEDIUM
- **Category**: Missed opportunities / Physicality & origin / Interruptibility
- **Estimated scope**: 6 files (`packages/shared/styles/theme.css`, `Sidebar.tsx`, `NotificationsDropdown.tsx`, `ProfileDropdown.tsx`, `handover/page.tsx`, `resources/page.tsx`), ~65 lines edited
- **Depends on**: `001-shared-motion-tokens.md`, `008-reduced-motion-everywhere.md`

## Problem

1. **`packages/shared/styles/theme.css:150-160`** (plus `handover/page.tsx:574` and `resources/page.tsx:631` overriding the backdrop): All 10 `<dialog>` modals across `apps/admin` pop onto the screen in `0ms` with instant dark blurred backdrops, and two pages override the backdrop color (`backdrop:bg-slate-950/45`).
2. **`Sidebar.tsx:261-268`**: The mobile drawer (`fixed inset-0 z-50 md:hidden flex`) mounts and snaps into place with zero left-edge slide or backdrop fade.
3. **`NotificationsDropdown.tsx:106-107` & `ProfileDropdown.tsx:69-70`**: Trigger-anchored top-right popovers mount/unmount via `{isOpen ? ... : null}` in 0ms with no `transform-origin: top right` (`origin-top-right`) and no subtle `scale(0.96)` + `opacity` entrance.

```css
/* packages/shared/styles/theme.css:150-160 — current */
dialog:modal {
  overscroll-behavior: contain;
}

dialog::backdrop {
  overflow: hidden;
  overscroll-behavior: contain;
  background: rgba(2, 6, 23, 0.55);
  backdrop-filter: blur(4px);
}
```

```tsx
/* apps/admin/src/components/Sidebar.tsx:261-268 — current */
      {isMobileOpen ? (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-slate-950/40" onClick={onCloseMobile} />
          <div className="relative w-64 max-w-[85%] h-full z-10 shadow-xl">
            {renderNavContent(false)}
          </div>
        </div>
      ) : null}
```

## Target

1. **`packages/shared/styles/theme.css`**: Add modern `@starting-style` + `allow-discrete` transitions on `dialog:modal` and `dialog::backdrop`:
   ```css
   dialog:modal {
     overscroll-behavior: contain;
     opacity: 0;
     transform: scale(0.96);
     transition:
       opacity var(--duration-modal) var(--ease-out),
       transform var(--duration-modal) var(--ease-out),
       overlay var(--duration-modal) allow-discrete,
       display var(--duration-modal) allow-discrete;
   }

   dialog[open]:modal {
     opacity: 1;
     transform: scale(1);
   }

   @starting-style {
     dialog[open]:modal {
       opacity: 0;
       transform: scale(0.96);
     }
   }

   dialog::backdrop {
     overflow: hidden;
     overscroll-behavior: contain;
     background: rgba(2, 6, 23, 0);
     backdrop-filter: blur(0px);
     transition:
       background var(--duration-modal) var(--ease-out),
       backdrop-filter var(--duration-modal) var(--ease-out),
       overlay var(--duration-modal) allow-discrete,
       display var(--duration-modal) allow-discrete;
   }

   dialog[open]::backdrop {
     background: rgba(2, 6, 23, 0.55);
     backdrop-filter: blur(4px);
   }

   @starting-style {
     dialog[open]::backdrop {
       background: rgba(2, 6, 23, 0);
       backdrop-filter: blur(0px);
     }
   }
   ```
   Remove `backdrop:bg-slate-950/45` from `apps/admin/src/app/(dashboard)/handover/page.tsx:574` and `apps/admin/src/app/(dashboard)/resources/page.tsx:631` so all dialogs share this animated backdrop. *(Note: `onClose` handlers that immediately null out `selectedClaim`/`selectedApp`/`selectedLog`/`previewItem`/`modalMode` should NOT block `dialog.close()`; let the `<dialog>` wrapper scale/fade cleanly—if inner state clears visually early on exit, guard only inside `transitionend` or focus primarily on crisp `@starting-style` entrance + uniform modal open animation).* Wait—let's tell the executor explicitly: keep `onClose={() => ...}` intact on `<dialog>` OR guard conditional `{selectedClaim ? ... : null}` only if desired, because `<dialog>` exit animation only stays populated if content remains during the `220ms` close fade; or better yet, keep the conditional content mounted for `@starting-style` entry and fade nicely, and if pages pass `onClose={() => setSelectedClaim(null)}`, clearing state on native `close` event clears it *after* `.close()` finishes OR if immediate, entrance still works cleanly (`@starting-style`)! State clearly in Steps to add a small `closing` / `onTransitionEnd` check only on pages if needed, or apply `@starting-style` cleanly in `theme.css` first so every `<dialog>` enters smoothly without risking stuck state. Let's inspect `academics/page.tsx`, `claims/page.tsx`, etc.: when `closeModal()` calls `dialogRef.current?.close()`, native `<dialog>` fires `close` event synchronously unless deferred—so `@starting-style` in `theme.css` animates **every modal entrance** instantaneously with zero risk of breaking close state, and exits cleanly when `dialog` has no React unmount condition! Let's specify that accurately so it's bulletproof.

2. **`apps/admin/src/components/Sidebar.tsx:261-268`**: Always keep the mobile drawer wrapper rendered (`md:hidden`), toggle with `isMobileOpen`:
   - Root container: `fixed inset-0 z-50 md:hidden flex ${isMobileOpen ? 'pointer-events-auto visible' : 'pointer-events-none invisible'} transition-[visibility] duration-[280ms]` + `inert={!isMobileOpen}`
   - Backdrop: `fixed inset-0 bg-slate-950/40 transition-opacity duration-[280ms] ease-[var(--ease-drawer)] ${isMobileOpen ? 'opacity-100' : 'opacity-0'}`
   - Drawer panel: `relative w-64 max-w-[85%] h-full z-10 shadow-xl transition-transform duration-[280ms] ease-[var(--ease-drawer)] ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`
3. **`NotificationsDropdown.tsx:106` & `ProfileDropdown.tsx:69`**: Always render the menu panel with `origin-top-right transition-[opacity,transform,visibility] duration-[160ms] ease-[var(--ease-out)]`, `inert={!isOpen}`, and `${isOpen ? 'opacity-100 scale-100 visible' : 'opacity-0 scale-[0.96] pointer-events-none invisible'}`.

## Repo conventions to follow

- Tokens `--duration-modal` (`220ms`), `--duration-drawer` (`280ms`), `--ease-out`, and `--ease-drawer` from `packages/shared/styles/theme.css` (plan `001`).

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/packages/shared/styles/theme.css` and replace lines `151-160` (`dialog:modal` and `dialog::backdrop`) with the `@starting-style` + `allow-discrete` block above. Also check how `PdfTemplateMapperModal.tsx:603` mounts—it uses `if (!open) return null;` (`line 364`), keep it full-screen crisp or add a CSS `animate` mount fade only if clean; keep scope focused on `<dialog>`, drawer, and dropdowns.
2. Remove `backdrop:bg-slate-950/45` from `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/app/(dashboard)/handover/page.tsx:574` and `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/app/(dashboard)/resources/page.tsx:631`.
3. Update `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/components/Sidebar.tsx:261-268` so the mobile drawer is always mounted with `translate-x-0` / `-translate-x-full` (`280ms var(--ease-drawer)`), backdrop fade, and `inert={!isMobileOpen}`.
4. Update `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/components/NotificationsDropdown.tsx:106-171` and `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/admin/src/components/ProfileDropdown.tsx:69-101` so both menus stay mounted with `origin-top-right`, `scale-[0.96] opacity-0` closed state, `160ms var(--ease-out)` transition, and `inert={!isOpen}`.

## Boundaries

- Do NOT alter modal form submission logic or `showModal()` / `.close()` React state clearing.
- Do NOT break click-outside closing in `NotificationsDropdown` or `ProfileDropdown`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run admin:typecheck && npm --workspace=@kstu-src/admin run build` — expect exit `0`.
- **Feel check**: Open `apps/admin`:
  - Open any `<dialog>` (e.g. Scholarships "New scheme", Users & roles "Add executive"): modal scales smoothly from `0.96 -> 1` while blurred dark backdrop fades in (`220ms --ease-out`).
  - Open Notifications and Profile dropdowns: both scale crisply from `origin-top-right` (`160ms --ease-out`), matching the chevron rotation.
  - On `< 768px` viewport, open/close mobile drawer rapidly: slides smoothly in from `-100%` along `--ease-drawer` and retargets mid-flight without teleporting.
- **Done when**: Modals, mobile sidebar drawer, and header dropdowns all use composited spatial transitions backed by shared tokens.
