-- 20261120080009_revoke_anon_from_rpcs.sql
-- Take the `anon` role off every RPC except the share preview.
--
-- Why the earlier REVOKEs missed this: Supabase ships
-- `ALTER DEFAULT PRIVILEGES ... GRANT EXECUTE ON FUNCTIONS TO anon,
-- authenticated, service_role`. That is a direct grant to `anon`, not a grant
-- to PUBLIC, so the `REVOKE ALL ... FROM PUBLIC` lines in rpcs_and_audit left
-- it in place and every RPC stayed reachable with no JWT at all. The anon key
-- is embedded in the shipped mobile binary, so in practice `anon` is anyone
-- on the internet.
--
-- increment_announcement_views was the sharp edge: SECURITY DEFINER with no
-- authorization check of its own, which made it an unauthenticated write
-- primitive for inflating the view count on any published announcement.
--
-- The review_* RPCs were already safe in practice — their first statement is
-- an is_staff() check, FALSE when auth.uid() is NULL — but they have no
-- business being reachable without a session.
--
-- The feed RPCs would otherwise let anyone holding the public anon key
-- enumerate the entire notice board, while the schema specifies
-- authenticated-only reads for announcements.
--
-- get_announcement_share_preview deliberately KEEPS its anon grant: the
-- share-router Worker renders WhatsApp OG cards with no user session, and the
-- function exposes four fields of published rows only.

REVOKE ALL ON FUNCTION public.get_announcements_feed(SMALLINT, INTEGER, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.get_announcement_detail(BIGINT)                    FROM anon;
REVOKE ALL ON FUNCTION public.increment_announcement_views(BIGINT)               FROM anon;
REVOKE ALL ON FUNCTION public.review_scholarship_application(BIGINT, TEXT, TEXT) FROM anon;
REVOKE ALL ON FUNCTION public.review_claim(BIGINT, TEXT, TEXT)                   FROM anon;
