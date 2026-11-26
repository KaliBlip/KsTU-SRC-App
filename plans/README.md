# Animation Improvement Plans (`improve-animations`)

Generated at commit `dd60c46` following Emil Kowalski's animation & design-engineering playbook (`AUDIT.md`).  
No source files have been modified yet — every plan below is self-contained and ready for execution.

## Inventory

| # | Title | Severity | App | Category | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| [001](001-shared-motion-tokens.md) | Introduce shared motion tokens and align FAQ accordion easing | MEDIUM | Shared / Web | Cohesion & tokens / Easing | DONE |
| [002](002-admin-sidebar-no-animate-on-shortcut.md) | Remove keyboard-triggered sidebar width animation in Admin | HIGH | Admin | Purpose & frequency / Performance | DONE |
| [003](003-admin-remove-lenis-smooth-scroll.md) | Remove Lenis smooth-scroll loop from Admin ScrollArea | HIGH | Admin | Purpose & frequency / Performance | DONE |
| [004](004-admin-replace-transition-all.md) | Replace all 19 `transition-all` occurrences in Admin | HIGH | Admin | Performance | DONE |
| [005](005-mobile-splash-release-fast.md) | Release mobile splash overlay immediately on `ready` | HIGH | Mobile | Purpose & frequency / Duration | DONE |
| [006](006-mobile-profile-picker-sheet.md) | Animate mobile profile picker sheet scrim independently and add drag-to-dismiss | HIGH | Mobile | Physicality & origin / Interruptibility | DONE |
| [007](007-mobile-gallery-gesture-physics.md) | Fix swipe velocity, rubber-banding, easing, and mid-tween interruption in ImageGalleryModal | HIGH | Mobile | Interruptibility / Easing | DONE |
| [008](008-reduced-motion-everywhere.md) | Honor reduced motion across Mobile, Admin, and Web | HIGH | Shared / Admin / Mobile | Accessibility | DONE |
| [009](009-web-mobile-menu-and-hero-hover.md) | Convert Web mobile header menu to composited overlay and remove static hero hover | HIGH | Web | Interruptibility / Performance / A11y | DONE |
| [010](010-mascot-easing-and-rive-rebuild.md) | Fix SrcMascot easing curves and prevent RiveMascotCanvas HTML rebuild on swipe | MEDIUM | Mobile | Easing & duration / Performance | DONE |
| [011](011-press-feedback.md) | Add crisp press feedback (`scale(0.97)`) across Admin, Web, and Mobile | MEDIUM | Admin / Web / Mobile | Physicality & origin / Interruptibility | DONE |
| [012](012-a11y-hover-reveal-and-dead-files.md) | Gate notification hover-reveal for touch/keyboard and remove dead starter icon files | LOW | Admin / Mobile | Accessibility / Purpose & frequency | DONE |
| [013](013-admin-modal-drawer-popover-entrances.md) | Animate Admin `<dialog>` modals, mobile drawer, and top-bar dropdowns with crisp entrances | MEDIUM | Shared / Admin | Missed opportunities / Physicality | DONE |
| [014](014-mobile-sliding-pill-indicator.md) | Animate sliding pill indicators on Mobile tab bar and segmented controls | LOW | Mobile | Missed opportunities / Cohesion | DONE |
| [015](015-mobile-banner-mapcard-heart.md) | Animate Mobile OfflineBanner, CampusMapView landmark card, and Announcement Like Heart | LOW | Mobile | Missed opportunities | DONE |
| [016](016-web-copy-button-and-anchor-offset.md) | Lock stateful Support button widths with blur-crossfade and fix sticky-header anchor scroll | MEDIUM | Web | Missed opportunities / Cohesion | DONE |

---

## Recommended Execution Order & Dependencies

1. **Foundation (`001`)**
   - Execute **[001](001-shared-motion-tokens.md)** first. Every subsequent CSS and Reanimated plan consumes `--ease-out`, `--ease-in-out`, `--ease-drawer`, `--duration-*`, and `roofiMotion`.
2. **Independent HIGH Fixes (`002`, `003`, `004`, `005`)**
   - **[002](002-admin-sidebar-no-animate-on-shortcut.md)**, **[003](003-admin-remove-lenis-smooth-scroll.md)**, **[004](004-admin-replace-transition-all.md)** (depends on `001`), and **[005](005-mobile-splash-release-fast.md)** (depends on `001`) can run in any order or in parallel right after `001`.
3. **Mobile Sheet & Gallery Physics (`006`, `007`)**
   - **[006](006-mobile-profile-picker-sheet.md)** and **[007](007-mobile-gallery-gesture-physics.md)** depend on `001` (`roofiMotion`).
4. **Global Accessibility Pass (`008`)**
   - Execute **[008](008-reduced-motion-everywhere.md)** after `001` and `006` (and alongside or right before `014`) so every new and existing animated component honors `prefers-reduced-motion` / `useReducedMotion()`.
5. **Web Fixes, Polish & Missed Opportunities (`009`–`016`)**
   - **[009](009-web-mobile-menu-and-hero-hover.md)** (`Web` menu & hero; depends on `001`).
   - **[010](010-mascot-easing-and-rive-rebuild.md)** (`Mobile` mascot curves + WebView fix; depends on `001`).
   - **[011](011-press-feedback.md)** (creates `<PressableScale />` reused by `014`; depends on `001`, `004`, `008`).
   - **[012](012-a11y-hover-reveal-and-dead-files.md)** (standalone touch a11y + dead code removal).
   - **[013](013-admin-modal-drawer-popover-entrances.md)** (`Admin` dialogs, drawer, dropdowns; depends on `001`, `008`).
   - **[014](014-mobile-sliding-pill-indicator.md)** (`Mobile` sliding pills; depends on `001`, `008`, and `011`'s `<PressableScale />`).
   - **[015](015-mobile-banner-mapcard-heart.md)** (`Mobile` banner, map card, heart; depends on `001`, `008`).
   - **[016](016-web-copy-button-and-anchor-offset.md)** (`Web` copy/expand crossfade & smooth anchors; depends on `001`, `008`).
