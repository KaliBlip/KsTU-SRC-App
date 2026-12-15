-- SECURITY DEFINER RPCs bypass table RLS, so explicitly enforce the account
-- status gate that is otherwise applied by active_account_required policies.
CREATE OR REPLACE FUNCTION public.get_announcements_feed(
  p_category_id SMALLINT,
  p_page INTEGER DEFAULT 1,
  p_page_size INTEGER DEFAULT 10
)
RETURNS TABLE (
  id BIGINT,
  category_id SMALLINT,
  title TEXT,
  featured_image TEXT,
  featured_image_min TEXT,
  views INTEGER,
  likes_count BIGINT,
  liked_by_auth_user BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ,
  total_count BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH caller AS (
    SELECT role, faculty_id, dept_id
    FROM public.profiles
    WHERE id = auth.uid()
  )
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
  LEFT JOIN caller c ON TRUE
  WHERE public.is_active_user()
    AND a.category_id = p_category_id
    AND a.status = 1
    AND (
      a.target_audience = 'all'
      OR c.role IN ('exec', 'admin')
      OR (a.target_audience = 'faculty' AND a.target_faculty_id = c.faculty_id)
      OR (a.target_audience = 'department' AND a.target_dept_id = c.dept_id)
    )
  GROUP BY a.id
  ORDER BY a.created_at DESC
  LIMIT p_page_size
  OFFSET (GREATEST(p_page, 1) - 1) * p_page_size;
$$;

REVOKE ALL ON FUNCTION public.get_announcements_feed(SMALLINT, INTEGER, INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_announcements_feed(SMALLINT, INTEGER, INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_announcement_detail(p_id BIGINT)
RETURNS TABLE (
  id BIGINT,
  category_id SMALLINT,
  title TEXT,
  featured_image TEXT,
  featured_image_min TEXT,
  views INTEGER,
  likes_count BIGINT,
  liked_by_auth_user BOOLEAN,
  created_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH caller AS (
    SELECT role, faculty_id, dept_id
    FROM public.profiles
    WHERE id = auth.uid()
  )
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
  LEFT JOIN caller c ON TRUE
  WHERE public.is_active_user()
    AND a.id = p_id
    AND a.status = 1
    AND (
      a.target_audience = 'all'
      OR c.role IN ('exec', 'admin')
      OR (a.target_audience = 'faculty' AND a.target_faculty_id = c.faculty_id)
      OR (a.target_audience = 'department' AND a.target_dept_id = c.dept_id)
    )
  GROUP BY a.id;
$$;

REVOKE ALL ON FUNCTION public.get_announcement_detail(BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_announcement_detail(BIGINT) TO authenticated;
