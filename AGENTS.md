This is a monorepo containing the KsTU SRC platform. The Expo / React Native mobile app lives in `apps/mobile/`. Prioritize mobile-first patterns, performance, and cross-platform compatibility when working in `apps/mobile/`.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `apps/mobile/package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Run mobile workspace commands from `apps/mobile/` (or via root npm workspace scripts):

```bash
cd apps/mobile
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Navigation & Routing (`apps/mobile/`)

- Use **Expo Router** for all navigation. Routes live in `apps/mobile/src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Building with EAS

Run all `eas` commands from **`apps/mobile/`** (where `eas.json` and `app.json` live), not from the monorepo root:

```bash
cd apps/mobile && npx eas-cli@latest build
```

Docs: https://docs.expo.dev/eas/index.md

## Rules

- Do not manually edit generated `apps/mobile/ios/` or `apps/mobile/android/` folders — configure native behavior in `apps/mobile/app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build (`eas build --profile development`).
- Prefer recommended Expo modules over third-party libraries. Docs: https://docs.expo.dev/versions/latest/index.md

## Git Workflow (Strict)

- **Never commit or push directly to `main`** (including hotfixes, SQL migrations, or config updates).
- Always create a dedicated branch (`feat/...`, `fix/...`, `chore/...`), push it to `origin`, and open a Pull Request targeting `main`.

## Web Apps (`apps/admin/` & `apps/web/`)

- **Official design theme:** The calm, light-only admin portal redesign is the official theme for every web app. Its single source is `packages/shared/styles/theme.css` (fonts, tokens, Tailwind `@theme` colours, base type, dialogs, scrollbars), imported right after `@import "tailwindcss";` in each app's `globals.css`. Change shared styling there, never by copying it into an app; app `globals.css` files hold only app-specific extras. A new web app imports the same file and ships the same `/public/fonts`.
- **Theme rules:** Light mode only (no theme toggle; keep the class-based `dark` variant so `dark:` stays inert). 14px (`text-sm`) body text with readable slate greys; nothing below `text-xs` outside device/phone mockups. Borderless white cards with the soft card shadow (`shadow-card`, `rounded-2xl`) instead of outlined cards. `h-10` buttons and fields, `rounded-lg`. Sentence-case status badges — no all-caps, wide tracking or monospace labels. No decorative icons, fake stats or developer jargon in user-facing copy. Pages follow one pattern: header, text tabs with counts, plain tables, quiet actions, plain-language dialogs.
- **Typography:** Use `Oceanwide` (`Oceanwide-Semibold`, `Oceanwide-SemiboldOblique`) as the dominant display and UI voice (headings, titles, nav, buttons), native system sans (`SF Pro` / system UI) for comfortable multi-line body copy, and `Spline Sans Mono` (`SplineSansMono`) strictly for monospace/technical metadata, badges, timestamps, index numbers, and tabular values.
- **Design Tokens:** Use `#1E45FB` (Brand Blue), `#1538D4` (hover), `#EEF2FF` (subtle blue), `#00E96E` (Neon Mint), `#FFE600` (Alert Yellow), `#CDF22B` (Lime), `#F8F9FA` (canvas), and `#FAFBFB` (sidebar). Never introduce unrelated template brand names.
- **Static Export:** Keep `output: 'export'` and `images: { unoptimized: true }` in both `next.config.ts` files for Cloudflare Pages (`admin.src-kstu.com` and `src-kstu.com`).

## Supabase Migrations (`supabase/migrations/`)

- On Supabase Cloud (PostgreSQL 17), RLS policies alone are not sufficient for PostgREST access: pair every new `public` table/sequence with explicit `GRANT` statements for `authenticated` (and read-only public lookup `GRANT SELECT` for `anon` only where intended), keeping `public.audit_logs` `SELECT`-only for `authenticated`.
