# Collaborating on the KsTU SRC Monorepo

This repository uses a **trunk-based Pull Request workflow** sized for 2 collaborators sharing `main`. Do **not** keep long-lived per-app branches (`mobile`, `admin`, `web`)—they cause `package-lock.json`, `packages/shared`, and `supabase/migrations/` merge conflicts.

---

## 1. Branch Naming & Workflow

1. Pull the latest `main`:
   ```bash
   git checkout main && git pull origin main
   ```
2. Create a short-lived branch scoped to the workspace and task:
   ```text
   <type>/<scope>-<short-description>
   ```
   - **Types:** `feat`, `fix`, `chore`, `docs`, `refactor`
   - **Scopes:** `mobile`, `admin`, `web`, `supabase`, `workers`, `shared`
   - **Examples:**
     - `feat/mobile-microsoft-sso`
     - `feat/admin-scholarships-queue`
     - `feat/web-landing-page`
     - `feat/supabase-rls-policies`
     - `fix/mobile-offline-cache`
3. Open a PR into `main`:
   - CI runs **`Workspace Checks`** automatically for whichever workspaces changed.
   - Have the other collaborator review & **Squash and merge** to `main`, then delete the feature branch.

---

## 2. Keeping a 2-Person Team Unblocked

- **Lockfile (`package-lock.json`):** Only one root `package-lock.json` exists. Always run `npm install` from the repo root (or `npx expo install` inside `apps/mobile/`) and pull `main` before installing new packages.
- **Database Migrations (`supabase/migrations/`):** If both collaborators need schema changes at the same time, pull `main` before generating a migration timestamp (`supabase migration new ...`) to avoid conflicting SQL edits.
- **Secrets:** Never commit `.env*`, service role keys, R2 secret keys, or Azure client secrets. Store them in Cloudflare Dashboard, Supabase Secrets, or EAS Secrets (`eas secret:create`).

---

## 3. Recommended GitHub & Cloudflare Settings

- **GitHub Branch Protection (`main`):**
  - Require a pull request before merging (`1` approval)
  - Require status check: **`Workspace Checks`**
  - Enable **"Automatically delete head branches"** after merge
- **Cloudflare Pages Build Watch Paths:**
  - `admin.src-kstu.com` project → Build watch paths: `apps/admin/**`, `packages/shared/**`
  - `src-kstu.com` project → Build watch paths: `apps/web/**`
  - Every PR branch still gets an automatic preview URL (`<branch>.pages.dev`) without blocking on mobile-only changes.
