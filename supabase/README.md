# Supabase Backend (`supabase/`)

PostgreSQL 17 schema, Row-Level Security (RLS) policies, security triggers, RPCs, and Deno Edge Functions for the **KsTU SRC Connect** platform.

- **Staging Project Ref:** `biuobzgfrnwnttbnaglp`
- **Production Project Ref:** `yidgbcupynucwlgpgofg`

Design docs:
- [Database Schema, RLS & Triggers](../docs/target-architecture/01-database-schema-rls-and-triggers.md)
- [Authentication & Microsoft Entra SSO](../docs/target-architecture/02-microsoft-entra-auth-guide.md)
- [Edge Functions & Cloudflare Workers](../docs/target-architecture/03-backend-edge-functions-and-workers.md)

---

## Layout

```text
supabase/
├── functions/
│   ├── _shared/                  # Origin-scoped CORS & AWS SigV4 R2 helpers
│   ├── delete-account/           # Authenticated account and user-file deletion
│   ├── manage-exec-role/         # Executive appointment, handover, revocation & restoration
│   ├── r2-presign-download/      # Presigned GET URLs for private claim & scholarship attachments
│   ├── r2-presign-upload/        # Presigned PUT URLs for public media, resources & private docs
│   ├── send-announcement-push/   # Audience-scoped OneSignal push notification dispatcher
│   ├── student-direct-login/     # Retired legacy endpoint (410); deploy to disable old clients
│   ├── deno.d.ts                 # Ambient TypeScript declarations for Deno & esm.sh imports
│   └── tsconfig.json             # TypeScript config for local IDE & tsc verification
├── migrations/                   # Declarative SQL migrations applied in timestamp order
├── scripts/                      # Seed generation scripts (gen_seed.py)
└── seed.sql                      # Reference lookup seed data
```

---

## Migrations Ledger

| Migration File | Summary |
| :--- | :--- |
| `20261120075015_initial_schema.sql` | Core tables, indexes, and base lookup rows (`categories`, `campuses`) |
| `20261120075056_rls_and_security.sql` | Base RLS policies, `is_staff()` / `is_admin()`, profile guard trigger, private storage buckets |
| `20261120075126_rpcs_and_audit.sql` | Feed/detail/view/share/review RPCs and append-only `audit_logs` triggers |
| `20261120075138_auth_hooks_and_sync.sql` | `handle_auth_user_sync()` trigger syncing `auth.users` to `public.profiles` |
| `20261120075812_harden_function_surface.sql` | Pins `search_path`, locks internal trigger functions, moves `citext` to `extensions` |
| `20261120080009_revoke_anon_from_rpcs.sql` | Revokes `anon` execute privileges from all RPCs except `get_announcement_share_preview` |
| `20261120080603_optimize_rls_and_fk_indexes.sql` | Wraps `auth.uid()` / `is_staff()` in `(SELECT ...)` InitPlans and adds FK covering indexes |
| `20261120160000_grant_table_and_sequence_privileges.sql` | Explicit PostgreSQL 17 table/sequence grants for `anon`, `authenticated`, and `service_role` |
| `20261121090000_protect_profile_status.sql` | Protects `profiles.status` against self-elevation |
| `20261121111500_campus_resources.sql` | `campus_resources` table, RLS policies, and download/view count RPCs |
| `20261121121500_rbac_scoped_executives.sql` | 4-tier RBAC (`admin`, `exec`, `faculty_exec`, `dept_exec`), scoped target columns, handover metadata |
| `20261121141500_student_direct_auth_sync.sql` | Provider-aware `handle_auth_user_sync()` supporting Student Direct Login & Microsoft Entra |
| `20261122093000_campus_clips.sql` | `campus_clips` table for official `@src.kstu` & `@kstu_gh` TikTok reels |
| `20261122095000_campus_clips_service_role_grant.sql` | Grants `service_role` privileges on `campus_clips` for automated worker sync |
| `20261123180000_auth_and_rbac_hardening.sql` | Enforces `status = 1` in `is_admin()`, `current_user_role()`, `current_user_faculty_id()`, `current_user_dept_id()`; locks `faculty_id`/`dept_id`/`index_no` after onboarding |
| `20261123190000_prevent_index_squatting_and_anon_lookups.sql` | Historical student direct-login guard; also enables public reads on static lookup tables |
| `20261214120000_require_active_profiles_for_authenticated_access.sql` | Adds a restrictive RLS gate that denies authenticated access for inactive profiles |
| `20261214230000_fix_microsoft_oid_auth_user_sync.sql` | Avoids UUID casts of opaque Microsoft OAuth subject IDs during first-time profile provisioning |
| `20261214235639_app_public_config_reviewer_sign_in.sql` | Adds an admin-controlled public switch for the footer-only reviewer sign-in |

### Reviewer Sign-In Visibility

The `public.app_public_config` table exposes only `reviewer_sign_in_enabled` to anonymous and authenticated clients. It has no client write grants. After the app is approved and live, hide the reviewer sign-in with:

```sql
UPDATE public.app_public_config
SET reviewer_sign_in_enabled = FALSE
WHERE id IS TRUE;
```

Before submitting an app update for review, set the value back to `TRUE`. The app defaults to showing reviewer sign-in if it cannot load the setting; the flag only hides the UI and does not disable the Supabase Auth account.

---

## Edge Functions Typechecking & Deployment

```bash
# Typecheck Edge Functions locally
npx tsc -p supabase/functions/tsconfig.json --noEmit

# Deploy the functions to Staging or Production; include student-direct-login once to retire the deployed endpoint
npx supabase functions deploy --remote=<project-ref> \
  delete-account \
  student-direct-login \
  manage-exec-role \
  r2-presign-upload \
  r2-presign-download \
  send-announcement-push
```
