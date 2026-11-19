# KsTU SRC Platform — Full Development & Work Split Plan

> **Confirmed Decisions:**
> - **Backend:** Supabase Free (Dev/Beta) → Supabase Pro (`$25/mo` at launch) · Cloudflare R2 (`$0` egress) · Cloudflare Workers
> - **Auth:** Split Auth — **Microsoft Entra (`kstu.edu.gh`)** on Mobile + **Invite-Only Supabase Email/Password + TOTP MFA** on Admin
> - **Data:** Clean start using fixture seed data (landmarks, Ashanti Hall places, scholarship & claim types) + scraped/seeded `kstu.edu.gh` faculties/departments/programs + fresh announcements & media
> - **Web Apps:** Next.js (`output: 'export'`) + Tailwind + shadcn/ui for `apps/admin` (`admin.src-kstu.com`) & Phase 1 `apps/web` (`src-kstu.com`, `/privacy`, `/terms`, `/support` with `support@src-kstu.com`)
> - **Team Split:** **Track B = `@KaliBlip`** (`apps/admin` + `apps/web`) · **Track A = `@upperm0on`** (`supabase/functions`, `workers/`, `apps/mobile`)

---

## 1. Pre-Coding Setup (Account & ICT Parallel Prep)

*Done alongside Milestone 0 so nobody is blocked waiting on approvals:*
- [ ] **Push Monorepo:** `git push origin main` in `src_kstu_rn` and verify `@upperm0on` has repo + Branch Protection (`Workspace Checks` required) access.
- [ ] **ICT Letter:** Attach [ict-directorate-entra-request.md](./target-architecture/ict-directorate-entra-request.md) to the SRC President's letter to the KsTU ICT Directorate.
- [ ] **Supabase & Cloudflare Setup (`@KaliBlip`):**
  - Create dedicated `kstu-src` Supabase project (Free tier, EU region) and invite `@upperm0on`.
  - Under Supabase Auth: keep **Allow new users to sign up = ON**, enable **Email** with **Enable Email Signup = OFF**, and create your first admin user (`role = 'admin'`).
  - Create Cloudflare account, R2 bucket (`kstu-src-media`), and invite `@upperm0on`.
  - Grab `ONESIGNAL_REST_API_KEY` from your OneSignal dashboard (`a8a3a92a-86cd-41b5-8efe-2e5badaf01d0`).

---

## 2. Milestone 0 — Shared Foundation *(Done Together / Merged First on `main`)*

> **Goal:** Lock the database contract, seed lookups, and shared TypeScript types before Track A and Track B branch off.

| Task | Workspace | Deliverable |
|---|---|---|
| **M0.1** | `supabase/migrations/` | Apply `0001_initial_schema.sql`, `0002_rls_and_security.sql`, `0003_rpcs_and_audit.sql`, `0004_auth_hooks_and_sync.sql` (provider-aware sync supporting both `azure` and `email`). |
| **M0.2** | `supabase/seed.sql` | Scrape `kstu.edu.gh` faculties/departments/programs + extract campuses, landmarks, places, categories, `scholarship_types`, and `claim_types` from `docs/api-fixtures/` into `supabase/seed.sql`. |
| **M0.3** | `packages/shared/` | Define canonical TypeScript types (`Profile`, `Announcement`, `AnnouncementKeyMoment`, `CampusLandmark`, `LandmarkPlace`, `ScholarshipType`, `ScholarshipApplication`, `ClaimType`, `ClaimApplication`, `AuditLog`) + R2 URL builders. |

---

## 3. Parallel Build Tracks (After Milestone 0 Merges)

```mermaid
flowchart LR
    M0["Milestone 0 (Days 1-3)<br/>SQL Migrations, Seed & packages/shared"]
    B["Track B: @KaliBlip (Days 4-15)<br/>Admin Dashboard + Landing Page"]
    A["Track A: @upperm0on (Days 4-15)<br/>Workers, Edge Functions & Mobile"]
    INT["Integration & Cutover (Days 16-18)<br/>E2E QA, DNS & Pro Upgrade"]

    M0 --> B --> INT
    M0 --> A --> INT
```

### Track B — `@KaliBlip` (`apps/admin` + `apps/web`)

1. **PR 1 (`feat/admin-scaffold-auth`):**
   - Initialize Next.js (`output: 'export'`, `images: { unoptimized: true }`) + Tailwind + shadcn/ui in `apps/admin`.
   - Build `/login`, `/reset-password`, `/auth/callback`, optional TOTP MFA setup, and role guard (`role IN ('exec', 'admin')`).
   - Connect `apps/admin` to Cloudflare Pages (`admin.src-kstu.com` / `.pages.dev` preview).
2. **PR 2 (`feat/admin-announcements`):**
   - Announcements list, Draft/Publish/Archive controls, `<canvas>` browser-side `<300 KB` thumbnail generator (`featured_image_min`), R2 upload via `r2-presign-upload`, ordered Key Moments editor, and Push dispatch status.
3. **PR 3 (`feat/admin-applications`):**
   - **Scholarships Console:** `scholarship_types` CRUD + required/optional doc picker + PDF form upload; Applications Review Queue with signed URL viewer for `application_documents`, Approve/Reject (`review_scholarship_application` RPC), and CSV export.
   - **Claims Console:** `claim_types` CRUD + Claims Review Queue with `claim_documents` signed URLs, `review_claim` RPC, and CSV export.
4. **PR 4 (`feat/admin-campus-handover`):**
   - Campus Map Landmarks & Places CRUD (interactive coordinate picker + R2 photo upload).
   - Academics CRUD (`faculties` / `departments` / `programs`) + Student Directory.
   - `admin`-only Executive Handover (`/handover` calling `manage-exec-role`) & Read-Only Audit Logs (`/audit-logs`).
5. **PR 5 (`feat/web-landing-legal`):**
   - Initialize Next.js (`output: 'export'`) in `apps/web` for `src-kstu.com` with App Showcase landing page, Store links, `/privacy`, `/terms`, and `/support` (`support@src-kstu.com`) ready for Apple App Store Review.

---

### Track A — `@upperm0on` (`supabase/functions`, `workers/`, `apps/mobile`)

1. **PR 1 (`feat/workers-and-edge-functions`):**
   - Deploy Cloudflare Workers: `api-proxy` (`api.src-kstu.com` → Supabase) and `share-router` (`src-kstu.com/a/:id` WhatsApp OG + `apple-app-site-association` + `assetlinks.json`).
   - Deploy Supabase Edge Functions: `r2-presign-upload`, `send-announcement-push` (OneSignal REST API + `push_sent_at` guard), and `manage-exec-role` (`inviteUserByEmail` + role update/revoke).
2. **PR 2 (`feat/mobile-supabase-data`):** *(Can run immediately without waiting on ICT Entra creds!)*
   - Install `@supabase/supabase-js`, create `src/lib/supabase.ts` (`expo-secure-store` adapter), update `src/config/env.ts` & `src/api/types.ts` (`UUID` IDs).
   - Migrate feeds, details, likes, campus map, private storage uploads/signed URLs, and avatar R2 upload (`r2-presign-upload`), keeping [announcement-cache.ts](../apps/mobile/src/lib/announcement-cache.ts) 20-item offline cache intact.
3. **PR 3 (`feat/mobile-microsoft-sso-onboarding`):**
   - Replace password login / `/user/register` in `login.tsx` with Microsoft Entra OAuth PKCE (`provider: 'azure'`), keeping biometric app-lock + subtle Reviewer Sign-In (`signInWithPassword`).
   - Remove `forgot-password.tsx` & `update-password.tsx`.
   - Build `complete-profile.tsx` onboarding gate (`faculties` → `departments` → `programs`, `index_no`, `current_level`).
   - Add Universal Links / App Links (`app.json` + `/a/[id]` redirect) and update WhatsApp `handleShare` URL.

---

## 4. Cutover & Launch Checklist

- [ ] Wire `src-kstu.com` DNS to Cloudflare (`api`, `media`, `admin`, root + Worker routes `/a/*`, `/.well-known/*`).
- [ ] Add ICT's `KSTU_TENANT_ID`, `AZURE_CLIENT_ID`, and `AZURE_CLIENT_SECRET` to Supabase Auth → Azure provider and test live `@kstu.edu.gh` login on EAS Dev Client.
- [ ] Verify WhatsApp OG card preview + deep link tap on both iOS and Android.
- [ ] Verify OneSignal push opens `/announcement/[id]`.
- [ ] Upgrade Supabase project from Free → **Pro (`$25/mo`)** before opening to 15,000 students.
- [ ] Submit replacement `apps/mobile` build (`com.kstu.src`) to Apple App Store (with `appreview@src-kstu.com` + Guideline 4.8 notes) and Google Play.
