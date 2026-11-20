# Supabase Backend

PostgreSQL schema, Row-Level Security policies, triggers, RPCs and (still to
come) Deno Edge Functions for the KsTU SRC platform.

Design docs: [database schema & RLS](../docs/target-architecture/01-database-schema-rls-and-triggers.md),
[auth](../docs/target-architecture/02-microsoft-entra-auth-guide.md),
[edge functions & workers](../docs/target-architecture/03-backend-edge-functions-and-workers.md).

## Layout

```
migrations/   applied in timestamp order; filenames match the migration ledger
seed.sql      development lookup data, generated from docs/api-fixtures/
scripts/      gen_seed.py — regenerates seed.sql from the fixtures
```

## Status

**Done — Milestone 0:** 18 tables, 56 RLS policies, 2 private storage buckets,
6 RPCs, and the provider-aware `auth.users` → `public.profiles` sync trigger.
Both database linters are clean apart from findings that are intentional (see
below) or that only an empty database reports.

**Done — Track A PR 1:** All three Deno Edge Functions in `supabase/functions/` (`send-announcement-push`, `r2-presign-upload`, `manage-exec-role`) and both Cloudflare Workers in `workers/` (`api-proxy`, `share-router`).

## Migrations

| Migration | Contents |
|---|---|
| `initial_schema` | All 18 tables, indexes, and the fixed `categories` / `campuses` rows |
| `rls_and_security` | `is_staff()` / `is_admin()`, RLS on every table, the profile guard trigger, `updated_at` touch triggers, private buckets |
| `rpcs_and_audit` | Feed/detail/view/share/review RPCs and the audit-log triggers |
| `auth_hooks_and_sync` | `handle_auth_user_sync()` — enforces `@kstu.edu.gh` for Azure, reads role from `app_metadata` for email |
| `harden_function_surface` | Linter follow-up: `search_path`, closes internal functions to PostgREST, moves `citext` out of `public` |
| `revoke_anon_from_rpcs` | Removes the default `anon` EXECUTE grant from every RPC except the share preview |
| `optimize_rls_and_fk_indexes` | Wraps `auth.uid()` / `is_staff()` as `(SELECT …)` so they run once per query instead of per row; splits `FOR ALL` staff policies into write-only ones; adds 10 FK covering indexes |

Filenames use the standard `<timestamp>_<name>.sql` form and match the versions
recorded in the database one-to-one, so the ledger and this directory agree.
The design docs refer to these same migrations as `0001`–`0004`.

## Two things to know before changing this

**`get_announcements_feed` and `get_announcement_detail` must stay
`SECURITY DEFINER`.** `announcement_likes` is restricted to the caller's own
rows, so an invoker-rights version of either aggregate reports `likes_count`
as 0 or 1 for every student instead of the real total. Both functions pin the
query to `status = 1` and return aggregates only, so no draft or liker
identity escapes. (The design doc specifies `SECURITY INVOKER` for the feed;
that is the one place the implementation deliberately differs.)

**New functions are granted to `anon` automatically.** Supabase's default
privileges grant `EXECUTE` on every new function to `anon`, `authenticated`
and `service_role`. `REVOKE ... FROM PUBLIC` does not undo that. Any RPC added
from here needs an explicit `REVOKE ALL ... FROM anon` unless it is genuinely
meant to be callable with no session. As it stands `anon` can reach exactly
one function, `get_announcement_share_preview`.

**Write `auth.uid()` as `(SELECT auth.uid())` in policies.** Bare, it is
re-evaluated for every candidate row; wrapped, the planner hoists it into a
single InitPlan. Same for `is_staff()` and `is_admin()`. Every existing policy
follows this; new ones should too.

## Working with it

The development stack is a **self-hosted Supabase on `http://localhost:8000`**
(Docker), not `supabase start` — which would be `:54321`. There is no
`config.toml` in this directory and the Supabase CLI is not wired up, so
migrations are applied through the Supabase MCP server or `psql` directly, and
`supabase db reset` / `db push` do not apply here.

Point the mobile client at `http://localhost:8000` for local development, and
at `https://api.src-kstu.com` (the `api-proxy` Worker) in production.

Regenerate the seed file after editing anything in `docs/api-fixtures/`:

```bash
python3 supabase/scripts/gen_seed.py
```

Seed coverage: 43 campus landmarks, 3 landmark places, 1 scholarship type,
1 claim type. The faculty/department/programme tree holds only the three rows
the login fixture proves exist — the full `kstu.edu.gh` hierarchy still needs
scraping, and complete-profile onboarding can only offer what is in those
tables.

`seed.sql` has not been replayed against an empty database end to end; its
statements were applied individually to build the current state. Each one is
`ON CONFLICT DO NOTHING`, so re-running it is safe.
