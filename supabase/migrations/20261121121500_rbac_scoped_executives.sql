-- 20261121121500_rbac_scoped_executives.sql
-- Adds Faculty Executive (`faculty_exec`) and Department Executive (`dept_exec`)
-- roles, per-executive module permissions, persisted executive metadata
-- (portfolio, academic_year, revoked_at, previous_role), and strict
-- audience-targeted announcements (all | faculty | department).

-- =========================================================
-- 1. PROFILES: EXPAND ROLES & EXECUTIVE METADATA
-- =========================================================
ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('student', 'dept_exec', 'faculty_exec', 'exec', 'admin'));

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS portfolio TEXT,
  ADD COLUMN IF NOT EXISTS academic_year TEXT,
  ADD COLUMN IF NOT EXISTS permissions JSONB,
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS previous_role TEXT
    CHECK (previous_role IS NULL OR previous_role IN ('dept_exec', 'faculty_exec', 'exec', 'admin'));

CREATE INDEX IF NOT EXISTS idx_profiles_revoked_staff
  ON public.profiles (revoked_at DESC)
  WHERE revoked_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_faculty_dept
  ON public.profiles (faculty_id, dept_id);

-- Protect new privilege columns from non-admin mutation
CREATE OR REPLACE FUNCTION public.guard_profile_immutable_cols()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role          IS DISTINCT FROM OLD.role
       OR NEW.status        IS DISTINCT FROM OLD.status
       OR NEW.permissions   IS DISTINCT FROM OLD.permissions
       OR NEW.portfolio     IS DISTINCT FROM OLD.portfolio
       OR NEW.revoked_at    IS DISTINCT FROM OLD.revoked_at
       OR NEW.previous_role IS DISTINCT FROM OLD.previous_role
       OR NEW.microsoft_oid IS DISTINCT FROM OLD.microsoft_oid
       OR NEW.microsoft_tid IS DISTINCT FROM OLD.microsoft_tid
       OR NEW.email         IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Forbidden modification of protected profile fields';
    END IF;
  END IF;
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =========================================================
-- 2. ROLE HELPER FUNCTIONS
-- =========================================================
-- Campus-wide SRC staff (`exec`, `admin`)
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('exec', 'admin')
      AND status = 1
  );
$$;

-- Any active Admin Portal executive (including Faculty & Dept execs)
CREATE OR REPLACE FUNCTION public.is_any_exec()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role IN ('dept_exec', 'faculty_exec', 'exec', 'admin')
      AND status = 1
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_faculty_id()
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT faculty_id FROM public.profiles WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.current_user_dept_id()
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT dept_id FROM public.profiles WHERE id = auth.uid();
$$;

-- =========================================================
-- 3. ANNOUNCEMENTS: STRICT AUDIENCE TARGETING
-- =========================================================
ALTER TABLE public.announcements
  ADD COLUMN IF NOT EXISTS target_audience TEXT NOT NULL DEFAULT 'all'
    CHECK (target_audience IN ('all', 'faculty', 'department')),
  ADD COLUMN IF NOT EXISTS target_faculty_id BIGINT REFERENCES public.faculties(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS target_dept_id BIGINT REFERENCES public.departments(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_announcements_targeting
  ON public.announcements (target_audience, target_faculty_id, target_dept_id, status, created_at DESC);

-- =========================================================
-- 4. SCOPED RLS POLICIES FOR FACULTY & DEPT EXECUTIVES
-- =========================================================

-- PROFILES: faculty_exec sees students in their faculty; dept_exec sees students in their dept
DROP POLICY IF EXISTS "read_own_or_staff_profiles" ON public.profiles;
CREATE POLICY "read_own_or_staff_profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.is_staff()
    OR (
      public.current_user_role() = 'faculty_exec'
      AND role = 'student'
      AND faculty_id = public.current_user_faculty_id()
    )
    OR (
      public.current_user_role() = 'dept_exec'
      AND role = 'student'
      AND dept_id = public.current_user_dept_id()
    )
  );

-- ANNOUNCEMENTS: scoped read & write for faculty_exec and dept_exec
DROP POLICY IF EXISTS "scoped_exec_manage_announcements" ON public.announcements;
CREATE POLICY "scoped_exec_manage_announcements" ON public.announcements
  FOR ALL TO authenticated
  USING (
    (
      public.current_user_role() = 'faculty_exec'
      AND target_audience IN ('faculty', 'department')
      AND target_faculty_id = public.current_user_faculty_id()
    )
    OR (
      public.current_user_role() = 'dept_exec'
      AND target_audience = 'department'
      AND target_dept_id = public.current_user_dept_id()
    )
  )
  WITH CHECK (
    (
      public.current_user_role() = 'faculty_exec'
      AND target_audience IN ('faculty', 'department')
      AND target_faculty_id = public.current_user_faculty_id()
    )
    OR (
      public.current_user_role() = 'dept_exec'
      AND target_audience = 'department'
      AND target_dept_id = public.current_user_dept_id()
    )
  );

-- ANNOUNCEMENT KEY MOMENTS: allow scoped execs to manage moments of their scoped announcements
DROP POLICY IF EXISTS "scoped_exec_manage_moments" ON public.announcement_key_moments;
CREATE POLICY "scoped_exec_manage_moments" ON public.announcement_key_moments
  FOR ALL TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.announcements a
      WHERE a.id = announcement_id
        AND (
          (
            public.current_user_role() = 'faculty_exec'
            AND a.target_audience IN ('faculty', 'department')
            AND a.target_faculty_id = public.current_user_faculty_id()
          )
          OR (
            public.current_user_role() = 'dept_exec'
            AND a.target_audience = 'department'
            AND a.target_dept_id = public.current_user_dept_id()
          )
        )
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.announcements a
      WHERE a.id = announcement_id
        AND (
          (
            public.current_user_role() = 'faculty_exec'
            AND a.target_audience IN ('faculty', 'department')
            AND a.target_faculty_id = public.current_user_faculty_id()
          )
          OR (
            public.current_user_role() = 'dept_exec'
            AND a.target_audience = 'department'
            AND a.target_dept_id = public.current_user_dept_id()
          )
        )
    )
  );

-- CAMPUS RESOURCES: scoped manage for faculty_exec and dept_exec
DROP POLICY IF EXISTS "scoped_exec_manage_campus_resources" ON public.campus_resources;
CREATE POLICY "scoped_exec_manage_campus_resources" ON public.campus_resources
  FOR ALL TO authenticated
  USING (
    (
      public.current_user_role() = 'faculty_exec'
      AND faculty_id = public.current_user_faculty_id()
    )
    OR (
      public.current_user_role() = 'dept_exec'
      AND department_id = public.current_user_dept_id()
    )
  )
  WITH CHECK (
    (
      public.current_user_role() = 'faculty_exec'
      AND faculty_id = public.current_user_faculty_id()
    )
    OR (
      public.current_user_role() = 'dept_exec'
      AND department_id = public.current_user_dept_id()
    )
  );

-- =========================================================
-- 5. STRICT TARGETING IN ANNOUNCEMENT FEED & DETAIL RPCS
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
  WHERE a.category_id = p_category_id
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
  WHERE a.id = p_id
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
