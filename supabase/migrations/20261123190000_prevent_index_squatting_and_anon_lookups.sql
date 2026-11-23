-- 20261123190000_prevent_index_squatting_and_anon_lookups.sql
-- Security Audit Backlog Remediation (L2 & L3):
-- 1. L2: Prevent academic index number squatting during onboarding by verifying
--    in guard_profile_immutable_cols() that:
--    a) Once an index_no is set on a profile, non-admin users cannot change its digits
--       even before profile_completed is true.
--    b) For @kstu.edu.gh student accounts whose email username ends with 6 digits,
--       any assigned index_no must have at least 8 digits and match those trailing 6 digits.
-- 2. L3: Allow anonymous/cache-normalized SELECT on public lookup tables
--    (faculties, departments, programs, categories, campuses) so the Cloudflare
--    API proxy can strip user Authorization headers before caching public lookups.

-- =========================================================
-- 1. HARDEN PROFILE IMMUTABLE COLUMNS & INDEX SQUATTING GUARD
-- =========================================================
CREATE OR REPLACE FUNCTION public.guard_profile_immutable_cols()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email       TEXT;
  v_local_part  TEXT;
  v_email_last6 TEXT;
  v_old_digits  TEXT;
  v_new_digits  TEXT;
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

    -- Prevent index number squatting or tampering before profile_completed is true
    IF NEW.index_no IS DISTINCT FROM OLD.index_no THEN
      v_old_digits := REGEXP_REPLACE(COALESCE(OLD.index_no, ''), '\D', '', 'g');
      v_new_digits := REGEXP_REPLACE(COALESCE(NEW.index_no, ''), '\D', '', 'g');

      -- If an index number was already assigned, non-admins cannot switch to a different index number
      IF v_old_digits <> '' AND v_new_digits <> v_old_digits THEN
        RAISE EXCEPTION 'Student index number cannot be changed once assigned';
      END IF;

      -- Validate new index number against verified @kstu.edu.gh student email trailing 6 digits
      IF v_new_digits <> '' THEN
        v_email := LOWER(COALESCE(NEW.email, OLD.email, ''));
        IF v_email ~ '^[^@]+@([a-z0-9-]+\.)?kstu\.edu\.gh$' THEN
          v_local_part  := SPLIT_PART(v_email, '@', 1);
          v_email_last6 := SUBSTRING(v_local_part FROM '([0-9]{6})$');
          IF v_email_last6 IS NOT NULL THEN
            IF LENGTH(v_new_digits) < 8 OR RIGHT(v_new_digits, 6) <> v_email_last6 THEN
              RAISE EXCEPTION 'Index number does not match verified student email identity';
            END IF;
          END IF;
        END IF;
      END IF;
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- =========================================================
-- 2. ALLOW ANON + AUTHENTICATED READ ON PUBLIC LOOKUP TABLES
-- =========================================================
DROP POLICY IF EXISTS "read_faculties" ON public.faculties;
CREATE POLICY "read_faculties"
  ON public.faculties
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "read_departments" ON public.departments;
CREATE POLICY "read_departments"
  ON public.departments
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "read_programs" ON public.programs;
CREATE POLICY "read_programs"
  ON public.programs
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "read_categories" ON public.categories;
CREATE POLICY "read_categories"
  ON public.categories
  FOR SELECT TO anon, authenticated
  USING (TRUE);

DROP POLICY IF EXISTS "read_campuses" ON public.campuses;
CREATE POLICY "read_campuses"
  ON public.campuses
  FOR SELECT TO anon, authenticated
  USING (TRUE);
