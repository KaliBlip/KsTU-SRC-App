-- 20261120075812_harden_function_surface.sql
-- Follow-up to the Supabase database linter after the first four migrations.
--
-- Three findings addressed:
--   1. touch_updated_at had a mutable search_path.
--   2. The trigger functions and role helpers were reachable as PostgREST RPC
--      endpoints, which nothing needs.
--   3. citext was installed into the public schema.
--
-- A fourth finding — every RPC being callable by `anon` — is handled in the
-- following migration, revoke_anon_from_rpcs.
--
-- The remaining linter warnings cover the client RPCs being SECURITY DEFINER
-- and API-exposed, which is intentional; see the note at the bottom.

-- =========================================================
-- 1. Pin search_path on the one function that lacked it
-- =========================================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =========================================================
-- 2. Close off functions that no client should call
--
-- PostgREST publishes every function in `public` that the requesting role
-- holds EXECUTE on. Trigger functions never need that grant — Postgres fires
-- them as the table owner without checking EXECUTE against the querying user
-- — so revoking it removes four RPC endpoints at zero cost.
-- =========================================================
REVOKE ALL ON FUNCTION public.touch_updated_at()             FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.guard_profile_immutable_cols() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.record_audit_log()             FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.handle_auth_user_sync()        FROM PUBLIC, anon, authenticated;

-- is_staff() and is_admin() are a different case: RLS policy expressions are
-- evaluated with the privileges of the querying role, and 24 policies call
-- is_staff() (1 calls is_admin()), so `authenticated` must keep EXECUTE or
-- every one of those policies fails with "permission denied for function".
-- `anon` is never subject to those policies (all are TO authenticated), so it
-- loses the grant. An authenticated caller invoking is_staff() directly only
-- learns its own role, which read_own_or_staff_profiles already exposes.
REVOKE ALL ON FUNCTION public.is_staff() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- =========================================================
-- 3. Move citext out of the public schema
--
-- Safe to do here because profiles.email already holds the type: a schema
-- move keeps the type OID, so the column follows the extension. Doing this
-- later, with data in place, is the same operation but with more to lose.
-- =========================================================
ALTER EXTENSION citext SET SCHEMA extensions;

-- =========================================================
-- Deliberately left as SECURITY DEFINER and API-exposed
--
--   get_announcements_feed, get_announcement_detail
--     Must read all of announcement_likes to produce a true likes_count,
--     which RLS forbids the caller from doing directly. Both pin the query
--     to status = 1, so drafts cannot leak, and both return aggregates only.
--
--   increment_announcement_views
--     Lets a student bump a counter without holding UPDATE on announcements.
--
--   get_announcement_share_preview
--     Intentionally anon-callable: the share-router Worker has no user JWT.
--     Returns four fields of published rows only.
--
--   review_scholarship_application, review_claim
--     Must write approval columns that RLS denies the caller. Each one calls
--     is_staff() first and takes the reviewer from auth.uid() rather than a
--     parameter, so a student cannot reach them or forge an attribution.
-- =========================================================
