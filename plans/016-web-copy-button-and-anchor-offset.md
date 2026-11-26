# 016 — Lock stateful Support button widths with blur-crossfade and fix sticky-header anchor scroll

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: MEDIUM
- **Category**: Missed opportunities / Cohesion & tokens
- **Estimated scope**: 2 files (`apps/web/src/app/support/page.tsx`, `apps/web/src/app/globals.css`), ~35 lines edited
- **Depends on**: `001-shared-motion-tokens.md`, `008-reduced-motion-everywhere.md`

## Problem

1. **`apps/web/src/app/support/page.tsx:318-323` & `:343-349`**: Toggling `"Copy"` → `"Copied"` changes the button's text width and resizes its sibling `flex-1` `"Send inquiry"` CTA twice (once on click and again 2.5s later). Likewise, toggling `"Expand all"` ↔ `"Collapse all"` changes button width on click. Both label swaps cut in 1 frame with no crossfade.
2. **`apps/web/src/app/page.tsx:198` (plus in-page `#anchor` links in `privacy/page.tsx` and `terms/page.tsx`)**: Clicking `"Download the app"` (`href="#download-stores"`) or privacy/terms TOC anchors teleports the page with no smooth scroll (`prefers-reduced-motion: no-preference`) and lands partially underneath the `h-16` (`4rem`) sticky `SiteHeader` (`SiteHeader.tsx:31-32`).

```tsx
/* apps/web/src/app/support/page.tsx:315-324 & 339-349 — current */
              <button
                type="button"
                onClick={handleCopyTicket}
                className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-sm font-medium text-slate-700 transition-colors cursor-pointer"
              >
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
...
            <button
              type="button"
              onClick={handleToggleAllFaqs}
              aria-expanded={allExpanded}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              <span>{allExpanded ? 'Collapse all' : 'Expand all'}</span>
            </button>
```

## Target

1. **Zero-shift stateful button label swaps (`support/page.tsx`)**: Stack both labels inside the same CSS grid cell (`inline-grid [grid-template-areas:'stack'] place-items-center`) so the button always occupies the width of its wider label (`"Copied"` / `"Collapse all"`), and crossfade active/inactive spans using `opacity` + `filter: blur(2px)` + `scale(0.96)` over `160ms var(--ease-out)`:
   ```tsx
   <span className="inline-grid [grid-template-areas:'stack'] place-items-center">
     <span
       aria-hidden={copied}
       className={`[grid-area:stack] transition-[opacity,filter,transform] duration-[160ms] ease-[var(--ease-out)] ${
         copied ? 'opacity-0 blur-[2px] scale-95' : 'opacity-100 blur-none scale-100'
       }`}
     >
       Copy
     </span>
     <span
       aria-hidden={!copied}
       className={`[grid-area:stack] transition-[opacity,filter,transform] duration-[160ms] ease-[var(--ease-out)] ${
         copied ? 'opacity-100 blur-none scale-100' : 'opacity-0 blur-[2px] scale-95'
       }`}
     >
       Copied
     </span>
   </span>
   ```
   Apply the identical pattern to `"Expand all"` / `"Collapse all"`.
2. **Smooth anchor scroll + sticky-header clearance (`apps/web/src/app/globals.css`)**:
   ```css
   html {
     scroll-padding-top: 5rem;
   }

   @media (prefers-reduced-motion: no-preference) {
     html {
       scroll-behavior: smooth;
     }
   }
   ```

## Repo conventions to follow

- Existing `@media (prefers-reduced-motion: no-preference)` pattern in `apps/web/src/app/globals.css:55`.
- Shared `--ease-out` token in `packages/shared/styles/theme.css` (plan `001`).

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/web/src/app/globals.css` and add `html { scroll-padding-top: 5rem; }` plus `@media (prefers-reduced-motion: no-preference) { html { scroll-behavior: smooth; } }` at the end of the file.
2. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/web/src/app/support/page.tsx` and update the `"Copy"` / `"Copied"` `<button>` (lines 315–323) and `"Expand all"` / `"Collapse all"` `<button>` (lines 339–349) to stack both spans in a shared grid cell (`[grid-area:stack]`) with the `160ms var(--ease-out)` opacity + `blur-[2px]` crossfade shown in Target.

## Boundaries

- Note `filter: blur(2px)` stays well under `AUDIT.md`'s 20px ceiling (`< 20px` rule for Safari compositing safety).
- Ensure screen readers only hear the active label (`aria-hidden` on the hidden span, and if desired `aria-live="polite"` is NOT required since `toast.success` already announces copy).
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run web:typecheck && npm --workspace=@kstu-src/web run build` — expect exit `0`.
- **Feel check**:
  - On `/support`, click `"Copy"` repeatedly: `"Send inquiry"` button beside it never shifts width by even 1px, and `"Copy"` ↔ `"Copied"` crossfades cleanly in place; test `"Expand all"` / `"Collapse all"` the same way.
  - On `/` landing page, click `"Download the app"`: page glides down smoothly and `#download-stores` clears the 64px sticky header cleanly (and jumps without smooth-scroll when `prefers-reduced-motion: reduce` is enabled).
- **Done when**: Support buttons maintain locked geometry with blur-masked crossfade and `globals.css` sets `scroll-padding-top` + motion-safe smooth scrolling.
