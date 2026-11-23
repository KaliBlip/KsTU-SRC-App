-- 20261123180000_auth_and_rbac_hardening.sql
-- Security Hardening for Database Role Helpers and Profile Mutability:
-- 1. Enforce status = 1 in public.is_admin(), public.current_user_role(),
--    public.current_user_faculty_id(), and public.current_user_dept_id().
-- 2. Prevent revoked admins/staff from bypassing guards or querying audit logs.
-- 3. Protect faculty_id and dept_id against privilege escalation by scoped execs.
-- 4. Protect index_no, faculty_id, and dept_id against post-onboarding tampering.
-- 5. Protect academic_year from non-admin mutation.

-- =========================================================
-- 1. HARDEN ROLE & SCOPE HELPERS (REQUIRE status = 1)
-- =========================================================
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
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
  SELECT role FROM public.profiles
  WHERE id = auth.uid()
    AND status = 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_faculty_id()
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT faculty_id FROM public.profiles
  WHERE id = auth.uid()
    AND status = 1;
$$;

CREATE OR REPLACE FUNCTION public.current_user_dept_id()
RETURNS BIGINT
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT dept_id FROM public.profiles
  WHERE id = auth.uid()
    AND status = 1;
$$;

-- Ensure grants remain tight
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_faculty_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_faculty_id() TO authenticated;

REVOKE ALL ON FUNCTION public.current_user_dept_id() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_dept_id() TO authenticated;

-- =========================================================
-- 2. HARDEN PROFILE IMMUTABLE COLUMNS TRIGGER
-- =========================================================
CREATE OR REPLACE FUNCTION public.guard_profile_immutable_cols()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    -- Core identity, administrative role, and executive metadata cannot be mutated
    IF NEW.role          IS DISTINCT FROM OLD.role
       OR NEW.status        IS DISTINCT FROM OLD.status
       OR NEW.permissions   IS DISTINCT FROM OLD.permissions
       OR NEW.portfolio     IS DISTINCT FROM OLD.portfolio
       OR NEW.academic_year IS DISTINCT FROM OLD.academic_year
       OR NEW.revoked_at    IS DISTINCT FROM OLD.revoked_at
       OR NEW.previous_role IS DISTINCT FROM OLD.previous_role
       OR NEW.microsoft_oid IS DISTINCT FROM OLD.microsoft_oid
       OR NEW.microsoft_tid IS DISTINCT FROM OLD.microsoft_tid
       OR NEW.email         IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Forbidden modification of protected profile fields';
    END IF;

    -- Scoped executives must never change their assigned faculty or department
    IF OLD.role IN ('faculty_exec', 'dept_exec') THEN
      IF NEW.faculty_id IS DISTINCT FROM OLD.faculty_id
         OR NEW.dept_id IS DISTINCT FROM OLD.dept_id THEN
        RAISE EXCEPTION 'Executives cannot modify their faculty or department scope';
      END IF;
    END IF;

    -- Once profile onboarding is completed, student index number and academic hierarchy are locked
    IF OLD.profile_completed IS TRUE THEN
      IF NEW.index_no IS DISTINCT FROM OLD.index_no
         OR NEW.faculty_id IS DISTINCT FROM OLD.faculty_id
         OR NEW.dept_id IS DISTINCT FROM OLD.dept_id THEN
        RAISE EXCEPTION 'Academic identity fields cannot be modified once profile is completed';
      END IF;
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
