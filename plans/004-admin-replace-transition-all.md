# 004 — Replace all 19 `transition-all` occurrences in Admin

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Performance
- **Estimated scope**: 15 files in `apps/admin/src`, 19 class edits
- **Depends on**: `001-shared-motion-tokens.md`

## Problem

`apps/admin/src` contains 19 instances of Tailwind `transition-all`, which compiles to `transition-property: all` and animates unintended layout/paint properties (`width`, `height`, `padding`, `border-width`) off-GPU. On `FormTextarea` (`FormControls.tsx:92`), `transition-all` actively lags the user's native resize drag by 150ms.

Exact locations (19 total):
1. `apps/admin/src/components/ui/FormControls.tsx:28` (`FormField` input): `... focus:ring-[#1E45FB]/20 transition-all disabled:opacity-60`
2. `apps/admin/src/components/ui/FormControls.tsx:61` (`FormSelect` select): `... focus:ring-[#1E45FB]/20 transition-all cursor-pointer disabled:opacity-60`
3. `apps/admin/src/components/ui/FormControls.tsx:92` (`FormTextarea` textarea): `... focus:ring-[#1E45FB]/20 transition-all min-h-[84px] disabled:opacity-60`
4. `apps/admin/src/components/ui/FormControls.tsx:127` (`BooleanPillSelector` button): `flex-1 py-2 px-3 rounded-lg text-sm font-semibold transition-all cursor-pointer`
5. `apps/admin/src/components/ui/FormControls.tsx:192` (`PillButton` button): `inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg text-sm font-semibold transition-all cursor-pointer ...`
6. `apps/admin/src/app/(dashboard)/page.tsx:155` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
7. `apps/admin/src/app/(dashboard)/academics/page.tsx:258` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
8. `apps/admin/src/app/(dashboard)/announcements/page.tsx:263` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
9. `apps/admin/src/app/(dashboard)/audit-logs/page.tsx:115` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
10. `apps/admin/src/app/(dashboard)/campus-map/page.tsx:297` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
11. `apps/admin/src/app/(dashboard)/claims/page.tsx:387` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
12. `apps/admin/src/app/(dashboard)/handover/page.tsx:358` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
13. `apps/admin/src/app/(dashboard)/resources/page.tsx:387` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
14. `apps/admin/src/app/(dashboard)/scholarships/page.tsx:384` (search input): `... focus:ring-[#1E45FB]/20 transition-all`
15. `apps/admin/src/app/login/page.tsx:67` (`inputClass`): `... focus:ring-[#1E45FB]/20 transition-all disabled:opacity-50`
16. `apps/admin/src/app/reset-password/page.tsx:210` (`Save password` button): `... text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50`
17. `apps/admin/src/app/reset-password/page.tsx:266` (`Send reset link` button): `... text-sm flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50`
18. `apps/admin/src/components/pdf/PdfTemplateMapperModal.tsx:911` (catalog row button): `flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer`
19. `apps/admin/src/components/pdf/PdfTemplateMapperModal.tsx:1085` (placed checkbox badge): `w-5 h-5 rounded-xs border-2 flex items-center justify-center text-xs font-bold shadow-xs transition-all`

## Target

Replace every `transition-all` with explicit, intentional property transitions bound to `--ease-out`:

- **Text inputs / selects / textareas** (12 places: `FormControls.tsx:28,61,92`, `login/page.tsx:67`, and the 9 dashboard search inputs):
  `transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]`
- **Buttons** (5 places: `FormControls.tsx:127,192`, `reset-password/page.tsx:210,266`, and `PillButton`):
  `transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)]`
- **PDF mapper catalog rows & placed checkbox badges** (2 places: `PdfTemplateMapperModal.tsx:911,1085`):
  `transition-[background-color,border-color,color] duration-150 ease-[var(--ease-out)]` (note: removing `transition-all` on `:1085` also guarantees dragging/positioning `left`/`top` never lags behind the pointer).

## Repo conventions to follow

- Explicit property transitions like `transition-colors` in `apps/admin/src/components/ProfileDropdown.tsx:54` and `NotificationsDropdown.tsx:96`.
- Shared easing token `--ease-out` from `packages/shared/styles/theme.css` (added by plan `001`).

## Steps

1. Update `apps/admin/src/components/ui/FormControls.tsx`:
   - Lines `28`, `61`, `92`: replace `transition-all` with `transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]`.
   - Lines `127`, `192`: replace `transition-all` with `transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)]`.
2. Update `apps/admin/src/app/login/page.tsx:67` and the 9 search inputs (`(dashboard)/page.tsx:155`, `academics/page.tsx:258`, `announcements/page.tsx:263`, `audit-logs/page.tsx:115`, `campus-map/page.tsx:297`, `claims/page.tsx:387`, `handover/page.tsx:358`, `resources/page.tsx:387`, `scholarships/page.tsx:384`): replace `transition-all` with `transition-[border-color,box-shadow] duration-150 ease-[var(--ease-out)]`.
3. Update `apps/admin/src/app/reset-password/page.tsx` lines `210` and `266`: replace `transition-all` with `transition-[background-color,color,box-shadow,transform] duration-150 ease-[var(--ease-out)]`.
4. Update `apps/admin/src/components/pdf/PdfTemplateMapperModal.tsx` lines `911` and `1085`: replace `transition-all` with `transition-[background-color,border-color,color] duration-150 ease-[var(--ease-out)]`.

## Boundaries

- Do NOT modify focus ring colors, border widths, or spacing.
- Do NOT alter press scale classes (`active:scale-[0.97]`) here unless also executing plan `011`; this plan strictly fixes `transition-all`.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && grep -rn "transition-all" apps/admin/src || true` (must return **0 matches**) and `npm run admin:typecheck && npm --workspace=@kstu-src/admin run lint` (expect exit `0`).
- **Feel check**: Open `apps/admin` `/announcements/editor` or `/scholarships` modal:
  - Drag the bottom-right resize corner of any `FormTextarea`: height follows the cursor at native 60fps with zero rubbery lag.
  - Focus/blur inputs and search bars: border & focus ring still animate crisply over `150ms`.
- **Done when**: `grep -rn "transition-all" apps/admin/src` prints nothing and admin typecheck/lint pass.
