-- 20261120075126_rpcs_and_audit.sql
-- Feed/approval RPCs plus automatic audit logging.

-- =========================================================
-- ANNOUNCEMENT FEED
-- SECURITY DEFINER is required, not incidental: `announcement_likes` is
-- locked down to the caller's own rows, so a SECURITY INVOKER version of this
-- aggregate would report likes_count as 0 or 1 for every student. Running as
-- owner lets the aggregate see all like rows while still exposing only a
-- count. The WHERE clause is pinned to status = 1 so this can never surface a
-- draft, and auth.uid() still resolves from the caller's JWT, keeping
-- liked_by_auth_user per-user correct.
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_announcements_feed(
  p_category_id SMALLINT,
  p_page        INTEGER DEFAULT 1,
  p_page_size   INTEGER DEFAULT 10
)
RETURNS TABLE (
  id                 BIGINT,
  category_id        SMALLINT,
  title              TEXT,
  featured_image     TEXT,
  featured_image_min TEXT,
  views              INTEGER,
  likes_count        BIGINT,
  liked_by_auth_user BOOLEAN,
  created_at         TIMESTAMPTZ,
  updated_at         TIMESTAMPTZ,
  total_count        BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.category_id,
    a.title,
    a.featured_image,
    a.featured_image_min,
    a.views,
    COUNT(l.user_id) AS likes_count,
    BOOL_OR(l.user_id = auth.uid()) IS TRUE AS liked_by_auth_user,
    a.created_at,
    a.updated_at,
    COUNT(*) OVER() AS total_count
  FROM public.announcements a
  LEFT JOIN public.announcement_likes l ON l.announcement_id = a.id
  WHERE a.category_id = p_category_id AND a.status = 1
  GROUP BY a.id
  ORDER BY a.created_at DESC
  LIMIT p_page_size
  OFFSET (GREATEST(p_page, 1) - 1) * p_page_size;
$$;

REVOKE ALL ON FUNCTION public.get_announcements_feed(SMALLINT, INTEGER, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_announcements_feed(SMALLINT, INTEGER, INTEGER) TO authenticated;

-- =========================================================
-- SINGLE ANNOUNCEMENT + AGGREGATE LIKE STATE
-- Same reasoning as the feed: the count has to be taken as owner.
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_announcement_detail(p_id BIGINT)
RETURNS TABLE (
  id                 BIGINT,
  category_id        SMALLINT,
  title              TEXT,
  featured_image     TEXT,
  featured_image_min TEXT,
  views              INTEGER,
  likes_count        BIGINT,
  liked_by_auth_user BOOLEAN,
  created_at         TIMESTAMPTZ,
  updated_at         TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    a.id,
    a.category_id,
    a.title,
    a.featured_image,
    a.featured_image_min,
    a.views,
    COUNT(l.user_id) AS likes_count,
    BOOL_OR(l.user_id = auth.uid()) IS TRUE AS liked_by_auth_user,
    a.created_at,
    a.updated_at
  FROM public.announcements a
  LEFT JOIN public.announcement_likes l ON l.announcement_id = a.id
  WHERE a.id = p_id AND a.status = 1
  GROUP BY a.id;
$$;

REVOKE ALL ON FUNCTION public.get_announcement_detail(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_announcement_detail(BIGINT) TO authenticated;

-- =========================================================
-- VIEW COUNTER
-- Lets a student bump `views` without holding UPDATE on announcements.
-- =========================================================
CREATE OR REPLACE FUNCTION public.increment_announcement_views(p_id BIGINT)
RETURNS VOID
LANGUAGE SQL
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.announcements SET views = views + 1 WHERE id = p_id AND status = 1;
$$;

REVOKE ALL ON FUNCTION public.increment_announcement_views(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.increment_announcement_views(BIGINT) TO authenticated;

-- =========================================================
-- SHARE PREVIEW (anon-callable)
-- Consumed by the share-router Worker to build WhatsApp OG cards. Returns
-- only the four fields a link preview needs, for published rows only.
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_announcement_share_preview(p_id BIGINT)
RETURNS TABLE (
  id                 BIGINT,
  title              TEXT,
  featured_image_min TEXT,
  created_at         TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT a.id, a.title, a.featured_image_min, a.created_at
  FROM public.announcements a
  WHERE a.id = p_id AND a.status = 1
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_announcement_share_preview(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_announcement_share_preview(BIGINT) TO anon, authenticated;

-- =========================================================
-- APPROVAL RPCs
-- The reviewer's identity is taken from auth.uid() rather than a parameter, so
-- a client cannot attribute a decision to someone else.
-- =========================================================
CREATE OR REPLACE FUNCTION public.review_scholarship_application(
  p_id     BIGINT,
  p_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reviewer TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: executive or admin role required';
  END IF;
  IF p_status NOT IN ('approved', 'rejected', 'pending') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  SELECT name INTO v_reviewer FROM public.profiles WHERE id = auth.uid();

  UPDATE public.scholarship_applications
  SET application_status = p_status,
      approved_by_id     = CASE WHEN p_status = 'pending' THEN NULL ELSE auth.uid() END,
      approved_by_name   = CASE WHEN p_status = 'pending' THEN NULL ELSE v_reviewer END,
      approved_at        = CASE WHEN p_status = 'pending' THEN NULL ELSE NOW() END,
      rejection_reason   = CASE WHEN p_status = 'rejected' THEN p_reason ELSE NULL END,
      updated_at         = NOW()
  WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_scholarship_application(BIGINT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_scholarship_application(BIGINT, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_claim(
  p_id     BIGINT,
  p_status TEXT,
  p_reason TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_reviewer TEXT;
BEGIN
  IF NOT public.is_staff() THEN
    RAISE EXCEPTION 'Unauthorized: executive or admin role required';
  END IF;
  IF p_status NOT IN ('approved', 'rejected', 'pending') THEN
    RAISE EXCEPTION 'Invalid status';
  END IF;

  SELECT name INTO v_reviewer FROM public.profiles WHERE id = auth.uid();

  UPDATE public.claims
  SET application_status = p_status,
      approved_by_id     = CASE WHEN p_status = 'pending' THEN NULL ELSE auth.uid() END,
      approved_by_name   = CASE WHEN p_status = 'pending' THEN NULL ELSE v_reviewer END,
      approved_at        = CASE WHEN p_status = 'pending' THEN NULL ELSE NOW() END,
      rejection_reason   = CASE WHEN p_status = 'rejected' THEN p_reason ELSE NULL END,
      updated_at         = NOW()
  WHERE id = p_id;
END;
$$;

REVOKE ALL ON FUNCTION public.review_claim(BIGINT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_claim(BIGINT, TEXT, TEXT) TO authenticated;

-- =========================================================
-- AUDIT LOGGING
-- =========================================================
CREATE OR REPLACE FUNCTION public.record_audit_log()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.audit_logs (actor_id, table_name, record_id, action, old_data, new_data)
  VALUES (
    auth.uid(),
    TG_TABLE_NAME,
    COALESCE(NEW.id::TEXT, OLD.id::TEXT),
    TG_OP,
    CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END,
    CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER audit_announcements
  AFTER INSERT OR UPDATE OR DELETE ON public.announcements
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

CREATE TRIGGER audit_scholarships
  AFTER UPDATE OR DELETE ON public.scholarship_applications
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

CREATE TRIGGER audit_claims
  AFTER UPDATE OR DELETE ON public.claims
  FOR EACH ROW EXECUTE FUNCTION public.record_audit_log();

CREATE TRIGGER audit_profile_roles
  AFTER UPDATE OF role ON public.profiles
  FOR EACH ROW
  WHEN (OLD.role IS DISTINCT FROM NEW.role)
  EXECUTE FUNCTION public.record_audit_log();
