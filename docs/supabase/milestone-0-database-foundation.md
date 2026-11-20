# Milestone 0 — Database Foundation

Completed: 2026-11-20

## What was done

Replaced the legacy Laravel/MySQL backend contract with a complete PostgreSQL
schema on Supabase, including Row-Level Security, server-side RPCs, an
audit trail, and a provider-aware auth sync trigger. This is the database
contract both Track A (mobile + workers) and Track B (admin + web) build on.

## Deliverables

### 1. Database schema — 18 tables

Created in `supabase/migrations/20261120075015_initial_schema.sql`.

| Area | Tables |
|---|---|
| Academic hierarchy | `faculties`, `departments`, `programs` |
| User profiles | `profiles` (UUID PK, references `auth.users`) |
| Announcements | `categories`, `announcements`, `announcement_key_moments`, `announcement_likes` |
| Campus map | `campuses`, `campus_landmarks`, `landmark_places` |
| Scholarships | `scholarship_types`, `scholarship_applications`, `application_documents` |
| Claims | `claim_types`, `claims`, `claim_documents` |
| Audit | `audit_logs` |

Key design choices vs the legacy schema:
- `index_no` is `VARCHAR(20)`, not integer — preserves leading zeros
- `announcement_likes` stores `(announcement_id, user_id)` only — the legacy
  `liked_users` JSON array leaked every liker's email, phone and index number
- Coordinates are `DOUBLE PRECISION`, not whitespace-padded strings
- `categories` and `campuses` are seeded with fixed IDs (Notice Board=1,
  Trending News=2; Main Campus=1, Adako Jachie=2)

### 2. Row-Level Security — 56 policies + 2 storage policies

Created in `supabase/migrations/20261120075056_rls_and_security.sql`.

- Every table has RLS enabled with no exceptions
- Two helper functions: `is_staff()` (role in exec/admin), `is_admin()` (role = admin)
- Students can read published lookups, read/update their own profile, and
  read/create their own applications and likes
- Staff (exec + admin) can manage announcements, landmarks, and review applications
- A guard trigger on `profiles` prevents students from modifying `role`, `email`,
  `microsoft_oid`, or `microsoft_tid`
- Two private storage buckets: `scholarship_documents`, `claim_documents`
- `updated_at` touch triggers on every table that has that column

### 3. Server-side RPCs — 6 functions

Created in `supabase/migrations/20261120075126_rpcs_and_audit.sql`.

| Function | Purpose | Security |
|---|---|---|
| `get_announcements_feed(category, page, page_size)` | Paginated feed with likes count and total | SECURITY DEFINER |
| `get_announcement_detail(id)` | Single announcement with likes | SECURITY DEFINER |
| `increment_announcement_views(id)` | Bump view counter | SECURITY DEFINER |
| `get_announcement_share_preview(id)` | 4-field preview for WhatsApp OG cards | SECURITY DEFINER, anon-callable |
| `review_scholarship_application(id, status, reason)` | Staff approval/rejection with audit | SECURITY DEFINER |
| `review_claim(id, status, reason)` | Staff approval/rejection with audit | SECURITY DEFINER |

The feed and detail RPCs are intentionally `SECURITY DEFINER`, not `SECURITY
INVOKER` as the design doc specifies. `announcement_likes` RLS restricts reads
to the caller's own rows, so an invoker-rights aggregate would report
`likes_count` as 0 or 1 for every student instead of the real total. Both RPCs
pin the query to `status = 1` and return aggregates only, so no draft content
or liker identity escapes.

Audit triggers on `announcements`, `scholarship_applications`, `claims`, and
`profiles` automatically log INSERT/UPDATE/DELETE to `audit_logs`.

### 4. Auth sync trigger

Created in `supabase/migrations/20261120075138_auth_hooks_and_sync.sql`.

`handle_auth_user_sync()` fires on `auth.users` AFTER INSERT OR UPDATE and:
- **Azure (Microsoft Entra) provider:** enforces `@kstu.edu.gh` email domain,
  pins `role = 'student'`, copies `microsoft_oid` and `microsoft_tid`
- **Email provider (admin invite):** reads role from `raw_app_meta_data->>'role'`,
  sets `profile_completed = TRUE`
- **Any other provider:** raises an exception

### 5. Security hardening

Three migrations that close gaps the Supabase database linter surfaced:

**`harden_function_surface.sql`:**
- Pins `search_path` on `touch_updated_at`
- Revokes EXECUTE from trigger functions (they don't need it)
- Keeps `is_staff()`/`is_admin()` callable by `authenticated` only (24 policies depend on them)
- Moves `citext` extension out of `public` schema

**`revoke_anon_from_rpcs.sql`:**
- Removes the default `anon` EXECUTE grant from all RPCs except the share preview
- Supabase's `ALTER DEFAULT PRIVILEGES` grants EXECUTE directly to `anon`, so
  `REVOKE ... FROM PUBLIC` is a no-op — each function needs an explicit
  `REVOKE ALL ... FROM anon`
- Without this, `increment_announcement_views` was an unauthenticated write
  primitive (SECURITY DEFINER with no internal authz check)

**`optimize_rls_and_fk_indexes.sql`:**
- Wraps every `auth.uid()` and `is_staff()` call in policies as
  `(SELECT auth.uid())` / `(SELECT public.is_staff())` so the planner hoists
  them into a single InitPlan instead of re-evaluating per row
- Splits `FOR ALL` staff policies into separate INSERT/UPDATE/DELETE
- Adds 10 FK covering indexes for join performance

### 6. Seed data

`supabase/seed.sql` (generated by `supabase/scripts/gen_seed.py` from
`docs/api-fixtures/`):
- 1 faculty, 1 department, 1 program (only what the login fixture proves)
- 43 campus landmarks (31 main + 12 Adako Jachie) with original IDs preserved
- 3 landmark places (all under Ashanti Hall)
- 1 scholarship type, 1 claim type
- All `ON CONFLICT DO NOTHING` with identity sequence resyncs

### 7. Shared TypeScript types

`packages/shared/src/index.ts` — single source of truth for mobile, admin, and
workers. Every type mirrors the Postgres columns exactly (verified against
`information_schema.columns`). Includes:
- Enums and constants (`UserRole`, `RecordStatus`, `CATEGORY`, `CAMPUS`, `MEDIA_FOLDERS`, `PRIVATE_BUCKETS`)
- Row types for all 18 tables plus the RPC return shapes
- `mediaUrl()` — resolves R2 object keys or legacy absolute URLs
- `privateDocumentPath()` — storage path convention for private attachments

## Bugs found and fixed during implementation

1. **Wrong like counts:** feed RPC as SECURITY INVOKER would report 0 or 1 likes
   per announcement because `announcement_likes` RLS scopes reads to the caller
2. **Student lockout:** guard trigger raised on GoTrue's own sync write when
   `microsoft_oid` went NULL to UUID on a later sign-in — gated on `auth.uid() IS NOT NULL`
3. **Unauthenticated write primitive:** all RPCs were anon-callable due to
   Supabase's default privileges — needed explicit `REVOKE ALL ... FROM anon`
4. **Per-row auth.uid():** 12 policies evaluated `auth.uid()` per row instead of
   once per query — wrapped as `(SELECT auth.uid())` for InitPlan optimization

## Verified state

- 18 tables, 56 public + 2 storage RLS policies, 48 indexes
- 0 tables without RLS enabled
- 7 migrations, filenames match the database ledger exactly
- Seed data intact (43 landmarks, 3 places, 1 scholarship type, 1 claim type)
- Performance advisor clean (unused-index warnings expected on empty DB)
- Security advisor shows only intentional, documented findings
- Shared types package typechecks clean

## What comes next

| PR | Scope | Status |
|---|---|---|
| PR 1: Workers + Edge Functions | `api-proxy`, `share-router` Workers; `send-announcement-push`, `r2-presign-upload`, `manage-exec-role` Edge Functions | Blocked on Cloudflare account + R2 bucket + OneSignal REST key |
| PR 2: Mobile data migration | Install `@supabase/supabase-js`, convert all API modules from Laravel to Supabase, swap auth to Supabase email/password | Unblocked (except avatar upload needs PR 1) |
| PR 3: Microsoft SSO + Onboarding | Entra OAuth PKCE login, complete-profile screen, Universal/App Links | Blocked on ICT Entra credentials |
