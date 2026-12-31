-- =============================================================================
-- Migration: Program Types, Level-Scoped Channels (`program_level`), and
--            Multi-Level Program Executives (`exec_level`)
-- =============================================================================
-- 1. Adds `program_type` ('HND', 'DIPLOMA', 'B.TECH', 'B.ENG', 'PRE-ENGINEERING')
--    and `level_count` (1, 3, or 4) to `public.programs` with auto-sync trigger.
-- 2. Adds `exec_level` to `public.profiles` and `public.exec_role_requests`,
--    enabling multiple Program Executives per programme (e.g. Level 100..400).
-- 3. Adds the 5th channel scope `program_level` (+ `level` column) to
--    `public.chat_channels`, auto-provisioned per programme's `level_count`.
-- 4. Updates access control & RPCs so:
--    - All `program_exec` officers of a programme manage the main `program` group.
--    - Each `program_exec` also manages their assigned `program_level` group.
--    - Students automatically join both their main `program` group and their
--      matching `program_level` group.
-- =============================================================================

-- =========================================================
-- 1. PROGRAMS: ADD `program_type` & `level_count`
-- =========================================================
ALTER TABLE public.programs
  ADD COLUMN IF NOT EXISTS program_type TEXT NOT NULL DEFAULT 'B.TECH',
  ADD COLUMN IF NOT EXISTS level_count  SMALLINT NOT NULL DEFAULT 4;

ALTER TABLE public.programs
  DROP CONSTRAINT IF EXISTS programs_program_type_check;

ALTER TABLE public.programs
  ADD CONSTRAINT programs_program_type_check
  CHECK (program_type IN ('HND', 'DIPLOMA', 'B.TECH', 'B.ENG', 'PRE-ENGINEERING'));

ALTER TABLE public.programs
  DROP CONSTRAINT IF EXISTS programs_level_count_check;

ALTER TABLE public.programs
  ADD CONSTRAINT programs_level_count_check
  CHECK (level_count IN (1, 3, 4));

CREATE OR REPLACE FUNCTION public.program_type_level_count(p_type TEXT)
RETURNS SMALLINT
LANGUAGE SQL
IMMUTABLE
AS $$
  SELECT CASE UPPER(TRIM(COALESCE(p_type, 'B.TECH')))
    WHEN 'HND' THEN 3::SMALLINT
    WHEN 'DIPLOMA' THEN 1::SMALLINT
    WHEN 'PRE-ENGINEERING' THEN 1::SMALLINT
    WHEN 'B.ENG' THEN 4::SMALLINT
    ELSE 4::SMALLINT
  END;
$$;

-- Backfill existing programmes based on name heuristics
UPDATE public.programs
SET
  program_type = CASE
    WHEN name ~* '(^|\s)pre[-\s]?eng' THEN 'PRE-ENGINEERING'
    WHEN name ~* '(^|\s)diploma\b' THEN 'DIPLOMA'
    WHEN name ~* '(^|\s)hnd\b' THEN 'HND'
    WHEN name ~* '(^|\s)b\.?\s*eng\b' THEN 'B.ENG'
    ELSE 'B.TECH'
  END,
  level_count = CASE
    WHEN name ~* '(^|\s)pre[-\s]?eng' THEN 1
    WHEN name ~* '(^|\s)diploma\b' THEN 1
    WHEN name ~* '(^|\s)hnd\b' THEN 3
    WHEN name ~* '(^|\s)b\.?\s*eng\b' THEN 4
    ELSE 4
  END;

CREATE OR REPLACE FUNCTION public.enforce_program_type_level_count()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.program_type := UPPER(TRIM(COALESCE(NEW.program_type, 'B.TECH')));
  NEW.level_count := public.program_type_level_count(NEW.program_type);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_programs_enforce_level_count ON public.programs;
CREATE TRIGGER trg_programs_enforce_level_count
  BEFORE INSERT OR UPDATE OF program_type, level_count ON public.programs
  FOR EACH ROW EXECUTE FUNCTION public.enforce_program_type_level_count();

-- =========================================================
-- 2. PROFILES & EXEC ROLE REQUESTS: ADD `exec_level`
-- =========================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS exec_level VARCHAR(10);

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_exec_level_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_exec_level_check
  CHECK (exec_level IS NULL OR exec_level IN ('100', '200', '300', '400'));

UPDATE public.profiles
SET exec_level = current_level
WHERE role = 'program_exec'
  AND exec_level IS NULL
  AND current_level IN ('100', '200', '300', '400');

CREATE INDEX IF NOT EXISTS idx_profiles_program_level
  ON public.profiles (program_id, current_level)
  WHERE program_id IS NOT NULL AND current_level IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_profiles_program_exec_level
  ON public.profiles (program_id, exec_level)
  WHERE role = 'program_exec' AND status = 1;

-- Protect `exec_level` against non-admin self-modification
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
       OR NEW.academic_year IS DISTINCT FROM OLD.academic_year
       OR NEW.exec_level    IS DISTINCT FROM OLD.exec_level
       OR NEW.revoked_at    IS DISTINCT FROM OLD.revoked_at
       OR NEW.previous_role IS DISTINCT FROM OLD.previous_role
       OR NEW.microsoft_oid IS DISTINCT FROM OLD.microsoft_oid
       OR NEW.microsoft_tid IS DISTINCT FROM OLD.microsoft_tid
       OR NEW.email         IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Forbidden modification of protected profile fields';
    END IF;

    IF OLD.role IN ('program_exec', 'faculty_exec', 'dept_exec') THEN
      IF NEW.faculty_id IS DISTINCT FROM OLD.faculty_id
         OR NEW.dept_id IS DISTINCT FROM OLD.dept_id
         OR NEW.program_id IS DISTINCT FROM OLD.program_id THEN
        RAISE EXCEPTION 'Executives cannot modify their faculty, department, or program scope';
      END IF;
    END IF;

    IF OLD.profile_completed IS TRUE THEN
      IF NEW.index_no IS DISTINCT FROM OLD.index_no
         OR NEW.faculty_id IS DISTINCT FROM OLD.faculty_id
         OR NEW.dept_id IS DISTINCT FROM OLD.dept_id
         OR NEW.program_id IS DISTINCT FROM OLD.program_id THEN
        RAISE EXCEPTION 'Academic identity fields cannot be modified once profile is completed';
      END IF;
    END IF;
  END IF;

  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP POLICY IF EXISTS "read_own_or_staff_profiles" ON public.profiles;
CREATE POLICY "read_own_or_staff_profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.is_staff()
    OR (
      public.current_user_role() = 'faculty_exec'
      AND role IN ('student', 'dept_exec', 'program_exec')
      AND faculty_id = public.current_user_faculty_id()
    )
    OR (
      public.current_user_role() = 'dept_exec'
      AND role IN ('student', 'program_exec')
      AND dept_id = public.current_user_dept_id()
    )
    OR (
      public.current_user_role() = 'program_exec'
      AND role IN ('student', 'program_exec')
      AND program_id = public.current_user_program_id()
    )
  );

ALTER TABLE public.exec_role_requests
  ADD COLUMN IF NOT EXISTS exec_level VARCHAR(10);

ALTER TABLE public.exec_role_requests
  DROP CONSTRAINT IF EXISTS exec_role_requests_exec_level_check;

ALTER TABLE public.exec_role_requests
  ADD CONSTRAINT exec_role_requests_exec_level_check
  CHECK (exec_level IS NULL OR exec_level IN ('100', '200', '300', '400'));

-- =========================================================
-- 3. CHAT CHANNELS: ADD `program_level` SCOPE & `level` COL
-- =========================================================
ALTER TABLE public.chat_channels
  ADD COLUMN IF NOT EXISTS level VARCHAR(10);

ALTER TABLE public.chat_channels
  DROP CONSTRAINT IF EXISTS chat_channels_scope_check;

ALTER TABLE public.chat_channels
  ADD CONSTRAINT chat_channels_scope_check
  CHECK (scope IN ('general', 'faculty', 'department', 'program', 'program_level'));

ALTER TABLE public.chat_channels
  DROP CONSTRAINT IF EXISTS chat_channels_level_check;

ALTER TABLE public.chat_channels
  ADD CONSTRAINT chat_channels_level_check
  CHECK (level IS NULL OR level IN ('100', '200', '300', '400'));

ALTER TABLE public.chat_channels
  DROP CONSTRAINT IF EXISTS chat_channels_scope_refs_check;

ALTER TABLE public.chat_channels
  ADD CONSTRAINT chat_channels_scope_refs_check CHECK (
    (scope = 'general'          AND faculty_id IS NULL     AND dept_id IS NULL     AND program_id IS NULL     AND level IS NULL)
    OR (scope = 'faculty'       AND faculty_id IS NOT NULL AND dept_id IS NULL     AND program_id IS NULL     AND level IS NULL)
    OR (scope = 'department'    AND faculty_id IS NOT NULL AND dept_id IS NOT NULL AND program_id IS NULL     AND level IS NULL)
    OR (scope = 'program'       AND faculty_id IS NOT NULL AND dept_id IS NOT NULL AND program_id IS NOT NULL AND level IS NULL)
    OR (scope = 'program_level' AND faculty_id IS NOT NULL AND dept_id IS NOT NULL AND program_id IS NOT NULL AND level IS NOT NULL)
  );

CREATE UNIQUE INDEX IF NOT EXISTS idx_chat_channels_program_level_unique
  ON public.chat_channels (program_id, level)
  WHERE scope = 'program_level';

-- Backfill `program_level` channels for every existing programme based on `level_count`
INSERT INTO public.chat_channels (scope, faculty_id, dept_id, program_id, level, name, description, posting_mode)
SELECT
  'program_level',
  d.faculty_id,
  p.department_id,
  p.id,
  (gs * 100)::TEXT,
  p.name || ' · Level ' || (gs * 100)::TEXT,
  'Level ' || (gs * 100)::TEXT || ' class group chat for ' || p.name || '.',
  'open'
FROM public.programs p
JOIN public.departments d ON d.id = p.department_id
CROSS JOIN LATERAL generate_series(1, p.level_count) AS gs
ON CONFLICT DO NOTHING;

-- Keep `department` -> `program` & `program_level` faculty_id synced
CREATE OR REPLACE FUNCTION public.sync_department_chat_channel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.chat_channels (scope, faculty_id, dept_id, name, description, posting_mode)
    VALUES (
      'department',
      NEW.faculty_id,
      NEW.id,
      NEW.name,
      'Department group chat for ' || NEW.name || '.',
      'open'
    )
    ON CONFLICT DO NOTHING;
  ELSIF TG_OP = 'UPDATE' AND (NEW.name IS DISTINCT FROM OLD.name OR NEW.faculty_id IS DISTINCT FROM OLD.faculty_id) THEN
    UPDATE public.chat_channels
    SET name = NEW.name, faculty_id = NEW.faculty_id, updated_at = NOW()
    WHERE scope = 'department' AND dept_id = NEW.id;

    IF NEW.faculty_id IS DISTINCT FROM OLD.faculty_id THEN
      UPDATE public.chat_channels
      SET faculty_id = NEW.faculty_id, updated_at = NOW()
      WHERE scope IN ('program', 'program_level') AND dept_id = NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- Keep `program` + `program_level` channels synced on insert/update
CREATE OR REPLACE FUNCTION public.sync_program_chat_channel()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_faculty_id BIGINT;
  v_i          INTEGER;
  v_lvl        TEXT;
BEGIN
  SELECT faculty_id INTO v_faculty_id FROM public.departments WHERE id = NEW.department_id;
  IF v_faculty_id IS NULL THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.chat_channels (scope, faculty_id, dept_id, program_id, name, description, posting_mode)
    VALUES (
      'program',
      v_faculty_id,
      NEW.department_id,
      NEW.id,
      NEW.name,
      'Programme group chat for ' || NEW.name || '.',
      'open'
    )
    ON CONFLICT DO NOTHING;

    FOR v_i IN 1..NEW.level_count LOOP
      v_lvl := (v_i * 100)::TEXT;
      INSERT INTO public.chat_channels (scope, faculty_id, dept_id, program_id, level, name, description, posting_mode)
      VALUES (
        'program_level',
        v_faculty_id,
        NEW.department_id,
        NEW.id,
        v_lvl,
        NEW.name || ' · Level ' || v_lvl,
        'Level ' || v_lvl || ' class group chat for ' || NEW.name || '.',
        'open'
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
  ELSIF TG_OP = 'UPDATE' AND (
    NEW.name IS DISTINCT FROM OLD.name
    OR NEW.department_id IS DISTINCT FROM OLD.department_id
    OR NEW.level_count IS DISTINCT FROM OLD.level_count
  ) THEN
    UPDATE public.chat_channels
    SET name = NEW.name, dept_id = NEW.department_id, faculty_id = v_faculty_id, updated_at = NOW()
    WHERE scope = 'program' AND program_id = NEW.id;

    UPDATE public.chat_channels
    SET
      name = NEW.name || ' · Level ' || level,
      dept_id = NEW.department_id,
      faculty_id = v_faculty_id,
      is_archived = CASE WHEN level::INTEGER > NEW.level_count * 100 THEN TRUE ELSE FALSE END,
      updated_at = NOW()
    WHERE scope = 'program_level' AND program_id = NEW.id;

    FOR v_i IN 1..NEW.level_count LOOP
      v_lvl := (v_i * 100)::TEXT;
      INSERT INTO public.chat_channels (scope, faculty_id, dept_id, program_id, level, name, description, posting_mode)
      VALUES (
        'program_level',
        v_faculty_id,
        NEW.department_id,
        NEW.id,
        v_lvl,
        NEW.name || ' · Level ' || v_lvl,
        'Level ' || v_lvl || ' class group chat for ' || NEW.name || '.',
        'open'
      )
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_program_chat_channel ON public.programs;
CREATE TRIGGER trg_sync_program_chat_channel
  AFTER INSERT OR UPDATE OF name, department_id, program_type, level_count ON public.programs
  FOR EACH ROW EXECUTE FUNCTION public.sync_program_chat_channel();

-- =========================================================
-- 4. ACCESS CONTROL HELPERS FOR `program_level`
-- =========================================================
CREATE OR REPLACE FUNCTION public.is_native_channel_manager(
  p_channel_id UUID,
  p_user_id    UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_channels c
    JOIN public.profiles p ON p.id = p_user_id
    WHERE c.id = p_channel_id
      AND p.status = 1
      AND (
        p.role = 'admin'
        OR (c.scope = 'general'       AND p.role = 'exec')
        OR (c.scope = 'faculty'       AND p.role = 'faculty_exec' AND p.faculty_id = c.faculty_id)
        OR (c.scope = 'department'    AND p.role = 'dept_exec'    AND p.dept_id = c.dept_id)
        OR (c.scope = 'program'       AND p.role = 'program_exec' AND p.program_id = c.program_id)
        OR (
          c.scope = 'program_level'
          AND p.role = 'program_exec'
          AND p.program_id = c.program_id
          AND COALESCE(p.exec_level, p.current_level) = c.level
        )
      )
  );
$$;

CREATE OR REPLACE FUNCTION public.can_read_chat_channel(
  p_channel_id UUID,
  p_user_id    UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.chat_channels c
    JOIN public.profiles p ON p.id = p_user_id
    WHERE c.id = p_channel_id
      AND p.status = 1
      AND (
        p.role = 'admin'
        OR (
          p.profile_completed = TRUE
          AND (
            c.scope = 'general'
            OR (c.scope = 'faculty'       AND p.faculty_id = c.faculty_id)
            OR (c.scope = 'department'    AND p.dept_id = c.dept_id)
            OR (c.scope = 'program'       AND p.program_id = c.program_id)
            OR (c.scope = 'program_level' AND p.program_id = c.program_id AND p.current_level = c.level)
          )
        )
        OR public.is_native_channel_manager(p_channel_id, p_user_id)
        OR public.has_active_channel_invite(p_channel_id, p_user_id)
      )
  );
$$;

-- =========================================================
-- 5. UPDATED RPCs FOR `program_level` & `exec_level`
-- =========================================================

-- 5A. submit_program_exec_nomination (now accepts `p_exec_level`)
DROP FUNCTION IF EXISTS public.submit_program_exec_nomination(UUID, BIGINT, TEXT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.submit_program_exec_nomination(
  p_target_user_id UUID,
  p_program_id     BIGINT,
  p_portfolio      TEXT DEFAULT 'Program Executive',
  p_academic_year  TEXT DEFAULT '2025/2026',
  p_notes          TEXT DEFAULT NULL,
  p_exec_level     TEXT DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller    RECORD;
  v_target    RECORD;
  v_prog      RECORD;
  v_level     VARCHAR(10);
  v_portfolio TEXT;
  v_id        BIGINT;
BEGIN
  SELECT id, role, status, dept_id, program_id
  INTO v_caller
  FROM public.profiles
  WHERE id = auth.uid();

  IF v_caller.id IS NULL OR v_caller.status <> 1 THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  IF v_caller.role NOT IN ('dept_exec', 'program_exec', 'admin') THEN
    RAISE EXCEPTION 'Only Department Executives, Program Executives, or Admins can submit nominations';
  END IF;

  SELECT p.id, p.department_id, p.level_count, d.faculty_id
  INTO v_prog
  FROM public.programs p
  JOIN public.departments d ON d.id = p.department_id
  WHERE p.id = p_program_id;

  IF v_prog.id IS NULL THEN
    RAISE EXCEPTION 'Program not found';
  END IF;

  IF v_caller.role = 'dept_exec' AND v_caller.dept_id IS DISTINCT FROM v_prog.department_id THEN
    RAISE EXCEPTION 'You can only nominate Program Executives inside your own department';
  END IF;

  IF v_caller.role = 'program_exec' AND v_caller.program_id IS DISTINCT FROM v_prog.id THEN
    RAISE EXCEPTION 'You can only nominate a successor or co-rep for your own program';
  END IF;

  SELECT id, role, status, program_id, current_level
  INTO v_target
  FROM public.profiles
  WHERE id = p_target_user_id;

  IF v_target.id IS NULL OR v_target.status <> 1 THEN
    RAISE EXCEPTION 'Target student account must be active';
  END IF;

  IF v_target.role <> 'student' THEN
    RAISE EXCEPTION 'Target user already holds an executive or admin role (%)', v_target.role;
  END IF;

  IF v_target.program_id IS DISTINCT FROM v_prog.id THEN
    RAISE EXCEPTION 'Target student must belong to the selected program';
  END IF;

  v_level := COALESCE(NULLIF(TRIM(COALESCE(p_exec_level, '')), ''), v_target.current_level);
  IF v_level IS NULL OR v_level NOT IN ('100', '200', '300', '400') THEN
    RAISE EXCEPTION 'A valid academic level (100–400) is required for a Program Executive';
  END IF;

  IF v_level::INTEGER > v_prog.level_count * 100 THEN
    RAISE EXCEPTION 'Level % exceeds the maximum level (%) for this programme', v_level, v_prog.level_count * 100;
  END IF;

  v_portfolio := NULLIF(TRIM(COALESCE(p_portfolio, '')), '');
  IF v_portfolio IS NULL OR LOWER(v_portfolio) = 'program executive' THEN
    v_portfolio := 'Level ' || v_level || ' Program Executive';
  END IF;

  INSERT INTO public.exec_role_requests (
    target_user_id,
    requested_role,
    faculty_id,
    dept_id,
    program_id,
    exec_level,
    portfolio,
    academic_year,
    notes,
    requested_by
  )
  VALUES (
    p_target_user_id,
    'program_exec',
    v_prog.faculty_id,
    v_prog.department_id,
    v_prog.id,
    v_level,
    v_portfolio,
    COALESCE(NULLIF(TRIM(p_academic_year), ''), '2025/2026'),
    NULLIF(TRIM(COALESCE(p_notes, '')), ''),
    auth.uid()
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_program_exec_nomination(UUID, BIGINT, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.submit_program_exec_nomination(UUID, BIGINT, TEXT, TEXT, TEXT, TEXT) TO authenticated;

-- 5B. review_exec_role_request (writes `exec_level` on approval)
DROP FUNCTION IF EXISTS public.review_exec_role_request(BIGINT, TEXT, TEXT);

CREATE OR REPLACE FUNCTION public.review_exec_role_request(
  p_request_id       BIGINT,
  p_status           TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS TABLE (
  request_id     BIGINT,
  target_user_id UUID,
  requested_role TEXT,
  faculty_id     BIGINT,
  dept_id        BIGINT,
  program_id     BIGINT,
  exec_level     VARCHAR(10),
  portfolio      TEXT,
  academic_year  TEXT,
  status         TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req        RECORD;
  v_target     RECORD;
  v_exec_level VARCHAR(10);
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only active Super Admins can review executive nominations';
  END IF;

  IF p_status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid review status';
  END IF;

  SELECT * INTO v_req
  FROM public.exec_role_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Nomination request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Nomination request is already %', v_req.status;
  END IF;

  v_exec_level := v_req.exec_level;

  IF p_status = 'approved' THEN
    SELECT id, role, status, current_level INTO v_target
    FROM public.profiles
    WHERE id = v_req.target_user_id
    FOR UPDATE;

    IF v_target.id IS NULL OR v_target.status <> 1 THEN
      RAISE EXCEPTION 'Target student account is missing or inactive';
    END IF;

    IF v_target.role <> 'student' THEN
      RAISE EXCEPTION 'Target user already holds role % and cannot be promoted via nomination', v_target.role;
    END IF;

    v_exec_level := COALESCE(v_req.exec_level, v_target.current_level);

    UPDATE public.profiles
    SET
      role = v_req.requested_role,
      faculty_id = v_req.faculty_id,
      dept_id = v_req.dept_id,
      program_id = v_req.program_id,
      exec_level = v_exec_level,
      current_level = COALESCE(current_level, v_exec_level),
      portfolio = v_req.portfolio,
      academic_year = v_req.academic_year,
      status = 1,
      updated_at = NOW()
    WHERE id = v_req.target_user_id;
  END IF;

  UPDATE public.exec_role_requests
  SET
    status = p_status,
    reviewed_by = auth.uid(),
    reviewed_at = NOW(),
    rejection_reason = CASE
      WHEN p_status = 'rejected' THEN COALESCE(NULLIF(TRIM(COALESCE(p_rejection_reason, '')), ''), 'Rejected by Super Admin')
      ELSE NULL
    END,
    updated_at = NOW()
  WHERE id = p_request_id;

  RETURN QUERY
  SELECT
    v_req.id,
    v_req.target_user_id,
    v_req.requested_role,
    v_req.faculty_id,
    v_req.dept_id,
    v_req.program_id,
    v_exec_level,
    v_req.portfolio,
    v_req.academic_year,
    p_status;
END;
$$;

REVOKE ALL ON FUNCTION public.review_exec_role_request(BIGINT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_exec_role_request(BIGINT, TEXT, TEXT) TO authenticated;

-- 5C. get_exec_role_requests (returns `exec_level`)
DROP FUNCTION IF EXISTS public.get_exec_role_requests(TEXT);

CREATE OR REPLACE FUNCTION public.get_exec_role_requests(p_status TEXT DEFAULT 'all')
RETURNS TABLE (
  id                BIGINT,
  target_user_id    UUID,
  target_name       TEXT,
  target_email      TEXT,
  target_index_no   VARCHAR(20),
  requested_role    TEXT,
  faculty_id        BIGINT,
  faculty_name      TEXT,
  dept_id           BIGINT,
  dept_name         TEXT,
  program_id        BIGINT,
  program_name      TEXT,
  exec_level        VARCHAR(10),
  portfolio         TEXT,
  academic_year     TEXT,
  notes             TEXT,
  requested_by      UUID,
  requested_by_name TEXT,
  status            TEXT,
  reviewed_by       UUID,
  reviewed_by_name  TEXT,
  reviewed_at       TIMESTAMPTZ,
  rejection_reason  TEXT,
  created_at        TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.target_user_id,
    tp.name AS target_name,
    tp.email::TEXT AS target_email,
    tp.index_no AS target_index_no,
    r.requested_role,
    r.faculty_id,
    f.name AS faculty_name,
    r.dept_id,
    d.name AS dept_name,
    r.program_id,
    pr.name AS program_name,
    COALESCE(r.exec_level, tp.current_level) AS exec_level,
    r.portfolio,
    r.academic_year,
    r.notes,
    r.requested_by,
    rp.name AS requested_by_name,
    r.status,
    r.reviewed_by,
    rv.name AS reviewed_by_name,
    r.reviewed_at,
    r.rejection_reason,
    r.created_at
  FROM public.exec_role_requests r
  JOIN public.profiles tp ON tp.id = r.target_user_id
  JOIN public.faculties f ON f.id = r.faculty_id
  JOIN public.departments d ON d.id = r.dept_id
  JOIN public.programs pr ON pr.id = r.program_id
  JOIN public.profiles rp ON rp.id = r.requested_by
  LEFT JOIN public.profiles rv ON rv.id = r.reviewed_by
  WHERE public.is_active_user()
    AND (
      public.is_admin()
      OR r.requested_by = auth.uid()
      OR r.target_user_id = auth.uid()
      OR (public.current_user_role() = 'dept_exec' AND r.dept_id = public.current_user_dept_id())
      OR (public.current_user_role() = 'program_exec' AND r.program_id = public.current_user_program_id())
    )
    AND (p_status = 'all' OR r.status = p_status)
  ORDER BY
    CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
    r.created_at DESC
  LIMIT 100;
$$;

REVOKE ALL ON FUNCTION public.get_exec_role_requests(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_exec_role_requests(TEXT) TO authenticated;

-- 5D. get_my_chat_channels (includes `level` & `program_level` scope)
DROP FUNCTION IF EXISTS public.get_my_chat_channels();

CREATE OR REPLACE FUNCTION public.get_my_chat_channels()
RETURNS TABLE (
  id                   UUID,
  scope                TEXT,
  faculty_id           BIGINT,
  dept_id              BIGINT,
  program_id           BIGINT,
  level                VARCHAR(10),
  name                 TEXT,
  description          TEXT,
  posting_mode         TEXT,
  slow_mode_seconds    INTEGER,
  is_archived          BOOLEAN,
  last_message_at      TIMESTAMPTZ,
  last_message_preview TEXT,
  unread_count         BIGINT,
  notification_level   TEXT,
  is_manager           BOOLEAN,
  is_native_manager    BOOLEAN,
  my_invite_role       TEXT,
  is_muted             BOOLEAN,
  mute_expires_at      TIMESTAMPTZ,
  member_count         BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH caller AS (
    SELECT id, role, status, profile_completed, faculty_id, dept_id, program_id, current_level, exec_level
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 1
  )
  SELECT
    c.id,
    c.scope,
    c.faculty_id,
    c.dept_id,
    c.program_id,
    c.level,
    c.name,
    c.description,
    c.posting_mode,
    c.slow_mode_seconds,
    c.is_archived,
    c.last_message_at,
    c.last_message_preview,
    (
      SELECT COUNT(*)
      FROM public.chat_messages m
      WHERE m.channel_id = c.id
        AND m.deleted_at IS NULL
        AND m.sender_id <> auth.uid()
        AND m.id > COALESCE(ms.last_read_message_id, 0)
    ) AS unread_count,
    COALESCE(
      ms.notification_level,
      CASE
        WHEN c.scope IN ('general', 'faculty') THEN 'mentions_and_execs'
        ELSE 'all'
      END
    ) AS notification_level,
    public.is_channel_manager(c.id, auth.uid()) AS is_manager,
    public.is_native_channel_manager(c.id, auth.uid()) AS is_native_manager,
    (
      SELECT i.invite_role
      FROM public.chat_channel_invites i
      WHERE i.channel_id = c.id
        AND i.user_id = auth.uid()
        AND i.revoked_at IS NULL
        AND (i.expires_at IS NULL OR i.expires_at > NOW())
      LIMIT 1
    ) AS my_invite_role,
    public.is_user_muted_in_channel(c.id, auth.uid()) AS is_muted,
    (
      SELECT MAX(mu.expires_at)
      FROM public.chat_channel_mutes mu
      WHERE mu.channel_id = c.id
        AND mu.user_id = auth.uid()
        AND mu.lifted_at IS NULL
        AND (mu.expires_at IS NULL OR mu.expires_at > NOW())
    ) AS mute_expires_at,
    (
      SELECT COUNT(*)
      FROM public.profiles p
      WHERE p.status = 1
        AND p.profile_completed = TRUE
        AND (
          c.scope = 'general'
          OR (c.scope = 'faculty'       AND p.faculty_id = c.faculty_id)
          OR (c.scope = 'department'    AND p.dept_id = c.dept_id)
          OR (c.scope = 'program'       AND p.program_id = c.program_id)
          OR (c.scope = 'program_level' AND p.program_id = c.program_id AND p.current_level = c.level)
        )
    ) AS member_count
  FROM public.chat_channels c
  JOIN caller me ON TRUE
  LEFT JOIN public.chat_member_states ms
    ON ms.channel_id = c.id AND ms.user_id = auth.uid()
  WHERE c.is_archived = FALSE
    AND (
      (
        me.profile_completed = TRUE
        AND (
          c.scope = 'general'
          OR (c.scope = 'faculty'       AND me.faculty_id = c.faculty_id)
          OR (c.scope = 'department'    AND me.dept_id = c.dept_id)
          OR (c.scope = 'program'       AND me.program_id = c.program_id)
          OR (c.scope = 'program_level' AND me.program_id = c.program_id AND me.current_level = c.level)
        )
      )
      OR (c.scope = 'general'       AND me.role IN ('exec', 'admin'))
      OR (c.scope = 'faculty'       AND me.role = 'faculty_exec' AND me.faculty_id = c.faculty_id)
      OR (c.scope = 'department'    AND me.role = 'dept_exec'    AND me.dept_id = c.dept_id)
      OR (c.scope = 'program'       AND me.role = 'program_exec' AND me.program_id = c.program_id)
      OR (
        c.scope = 'program_level'
        AND me.role = 'program_exec'
        AND me.program_id = c.program_id
        AND COALESCE(me.exec_level, me.current_level) = c.level
      )
      OR public.has_active_channel_invite(c.id, auth.uid())
    )
  ORDER BY
    CASE c.scope
      WHEN 'general' THEN 1
      WHEN 'faculty' THEN 2
      WHEN 'department' THEN 3
      WHEN 'program' THEN 4
      WHEN 'program_level' THEN 5
      ELSE 6
    END,
    c.name ASC;
$$;

REVOKE ALL ON FUNCTION public.get_my_chat_channels() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_chat_channels() TO authenticated;

-- 5E. get_channel_members (supports `program_level` & returns `exec_level`)
DROP FUNCTION IF EXISTS public.get_channel_members(UUID, TEXT, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION public.get_channel_members(
  p_channel_id UUID,
  p_search     TEXT DEFAULT NULL,
  p_limit      INTEGER DEFAULT 50,
  p_offset     INTEGER DEFAULT 0
)
RETURNS TABLE (
  user_id           UUID,
  name              TEXT,
  user_img          TEXT,
  role              TEXT,
  portfolio         TEXT,
  current_level     VARCHAR(10),
  exec_level        VARCHAR(10),
  is_native_manager BOOLEAN,
  invite_role       TEXT,
  is_muted          BOOLEAN
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel RECORD;
  v_search  TEXT := NULLIF(TRIM(COALESCE(p_search, '')), '');
  v_limit   INTEGER := LEAST(GREATEST(COALESCE(p_limit, 50), 1), 100);
  v_offset  INTEGER := GREATEST(COALESCE(p_offset, 0), 0);
BEGIN
  IF NOT public.can_read_chat_channel(p_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  SELECT * INTO v_channel FROM public.chat_channels WHERE id = p_channel_id;

  RETURN QUERY
  SELECT
    p.id AS user_id,
    p.name,
    p.user_img,
    p.role,
    p.portfolio,
    p.current_level,
    p.exec_level,
    public.is_native_channel_manager(p_channel_id, p.id) AS is_native_manager,
    i.invite_role,
    public.is_user_muted_in_channel(p_channel_id, p.id) AS is_muted
  FROM public.profiles p
  LEFT JOIN public.chat_channel_invites i
    ON i.channel_id = p_channel_id
   AND i.user_id = p.id
   AND i.revoked_at IS NULL
   AND (i.expires_at IS NULL OR i.expires_at > NOW())
  WHERE p.status = 1
    AND (
      (
        p.profile_completed = TRUE
        AND (
          v_channel.scope = 'general'
          OR (v_channel.scope = 'faculty'       AND p.faculty_id = v_channel.faculty_id)
          OR (v_channel.scope = 'department'    AND p.dept_id = v_channel.dept_id)
          OR (v_channel.scope = 'program'       AND p.program_id = v_channel.program_id)
          OR (v_channel.scope = 'program_level' AND p.program_id = v_channel.program_id AND p.current_level = v_channel.level)
        )
      )
      OR public.is_native_channel_manager(p_channel_id, p.id)
      OR i.id IS NOT NULL
    )
    AND (v_search IS NULL OR p.name ILIKE '%' || v_search || '%' OR COALESCE(p.portfolio, '') ILIKE '%' || v_search || '%')
  ORDER BY
    public.is_native_channel_manager(p_channel_id, p.id) DESC,
    (i.id IS NOT NULL) DESC,
    p.name ASC
  LIMIT v_limit
  OFFSET v_offset;
END;
$$;

REVOKE ALL ON FUNCTION public.get_channel_members(UUID, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_channel_members(UUID, TEXT, INTEGER, INTEGER) TO authenticated;

-- 5F. get_moderation_channels (includes `level` & `program_level` scope)
DROP FUNCTION IF EXISTS public.get_moderation_channels();

CREATE OR REPLACE FUNCTION public.get_moderation_channels()
RETURNS TABLE (
  id                  UUID,
  scope               TEXT,
  faculty_id          BIGINT,
  dept_id             BIGINT,
  program_id          BIGINT,
  level               VARCHAR(10),
  name                TEXT,
  description         TEXT,
  posting_mode        TEXT,
  slow_mode_seconds   INTEGER,
  is_archived         BOOLEAN,
  last_message_at     TIMESTAMPTZ,
  member_count        BIGINT,
  pending_reports     BIGINT,
  active_mutes        BIGINT,
  active_invites      BIGINT,
  is_native_manager   BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    c.id,
    c.scope,
    c.faculty_id,
    c.dept_id,
    c.program_id,
    c.level,
    c.name,
    c.description,
    c.posting_mode,
    c.slow_mode_seconds,
    c.is_archived,
    c.last_message_at,
    (
      SELECT COUNT(*) FROM public.profiles p
      WHERE p.status = 1 AND p.profile_completed = TRUE
        AND (
          c.scope = 'general'
          OR (c.scope = 'faculty'       AND p.faculty_id = c.faculty_id)
          OR (c.scope = 'department'    AND p.dept_id = c.dept_id)
          OR (c.scope = 'program'       AND p.program_id = c.program_id)
          OR (c.scope = 'program_level' AND p.program_id = c.program_id AND p.current_level = c.level)
        )
    ) AS member_count,
    (
      SELECT COUNT(*) FROM public.chat_reports r
      WHERE r.channel_id = c.id AND r.status = 'pending'
    ) AS pending_reports,
    (
      SELECT COUNT(*) FROM public.chat_channel_mutes mu
      WHERE mu.channel_id = c.id AND mu.lifted_at IS NULL AND (mu.expires_at IS NULL OR mu.expires_at > NOW())
    ) AS active_mutes,
    (
      SELECT COUNT(*) FROM public.chat_channel_invites inv
      WHERE inv.channel_id = c.id AND inv.revoked_at IS NULL AND (inv.expires_at IS NULL OR inv.expires_at > NOW())
    ) AS active_invites,
    public.is_native_channel_manager(c.id, auth.uid()) AS is_native_manager
  FROM public.chat_channels c
  WHERE public.is_channel_manager(c.id, auth.uid()) OR public.is_admin()
  ORDER BY
    CASE c.scope
      WHEN 'general' THEN 1
      WHEN 'faculty' THEN 2
      WHEN 'department' THEN 3
      WHEN 'program' THEN 4
      WHEN 'program_level' THEN 5
      ELSE 6
    END,
    c.name ASC;
$$;

REVOKE ALL ON FUNCTION public.get_moderation_channels() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_moderation_channels() TO authenticated;

-- 5G. get_chat_push_recipients (supports `program_level`)
CREATE OR REPLACE FUNCTION public.get_chat_push_recipients(
  p_channel_id    UUID,
  p_sender_id     UUID,
  p_is_exec_post  BOOLEAN,
  p_direct_ids    UUID[]  DEFAULT '{}',
  p_allow_batch   BOOLEAN DEFAULT TRUE,
  p_after_user_id UUID    DEFAULT NULL,
  p_limit         INTEGER DEFAULT 1000
)
RETURNS TABLE (
  user_id   UUID,
  is_direct BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH chan AS (
    SELECT id, scope, faculty_id, dept_id, program_id, level
    FROM public.chat_channels
    WHERE id = p_channel_id
  ),
  eligible_pool AS (
    SELECT p.id AS uid
    FROM public.profiles p
    CROSS JOIN chan c
    WHERE p.status = 1
      AND p.id <> p_sender_id
      AND (p_after_user_id IS NULL OR p.id > p_after_user_id)
      AND (
        (
          p.profile_completed = TRUE
          AND (
            c.scope = 'general'
            OR (c.scope = 'faculty'       AND p.faculty_id = c.faculty_id)
            OR (c.scope = 'department'    AND p.dept_id = c.dept_id)
            OR (c.scope = 'program'       AND p.program_id = c.program_id)
            OR (c.scope = 'program_level' AND p.program_id = c.program_id AND p.current_level = c.level)
          )
        )
        OR public.is_native_channel_manager(c.id, p.id)
        OR EXISTS (
          SELECT 1
          FROM public.chat_channel_invites i
          WHERE i.channel_id = c.id
            AND i.user_id = p.id
            AND i.revoked_at IS NULL
            AND (i.expires_at IS NULL OR i.expires_at > NOW())
        )
      )
  )
  SELECT
    ep.uid AS user_id,
    (ep.uid = ANY(COALESCE(p_direct_ids, '{}'))) AS is_direct
  FROM eligible_pool ep
  CROSS JOIN chan c
  LEFT JOIN public.chat_member_states ms
    ON ms.channel_id = c.id AND ms.user_id = ep.uid
  WHERE COALESCE(
      ms.notification_level,
      CASE WHEN c.scope IN ('general', 'faculty') THEN 'mentions_and_execs' ELSE 'all' END
    ) <> 'muted'
    AND (
      ms.last_active_at IS NULL
      OR ms.last_active_at < NOW() - INTERVAL '30 seconds'
    )
    AND (
      ep.uid = ANY(COALESCE(p_direct_ids, '{}'))
      OR (
        p_allow_batch = TRUE
        AND (
          p_is_exec_post = TRUE
          OR COALESCE(
            ms.notification_level,
            CASE WHEN c.scope IN ('general', 'faculty') THEN 'mentions_and_execs' ELSE 'all' END
          ) = 'all'
        )
      )
    )
  ORDER BY ep.uid ASC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 1000), 1), 1000);
$$;

REVOKE ALL ON FUNCTION public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN, UUID, INTEGER) TO service_role;

-- 5H. invite_exec_to_channel (supports `program_level` upward hierarchy invites)
CREATE OR REPLACE FUNCTION public.invite_exec_to_channel(
  p_channel_id  UUID,
  p_user_id     UUID,
  p_invite_role TEXT DEFAULT 'speaker',
  p_expires_at  TIMESTAMPTZ DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel RECORD;
  v_target  RECORD;
  v_id      BIGINT;
  v_valid   BOOLEAN := FALSE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  IF p_invite_role NOT IN ('speaker', 'co_moderator') THEN
    RAISE EXCEPTION 'Invalid invite role';
  END IF;

  IF NOT public.is_native_channel_manager(p_channel_id, auth.uid()) AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only native channel managers can invite executives up the hierarchy';
  END IF;

  SELECT * INTO v_channel FROM public.chat_channels WHERE id = p_channel_id;
  IF v_channel.id IS NULL THEN
    RAISE EXCEPTION 'Channel not found';
  END IF;

  SELECT id, role, status, faculty_id, dept_id
  INTO v_target
  FROM public.profiles
  WHERE id = p_user_id;

  IF v_target.id IS NULL OR v_target.status <> 1 THEN
    RAISE EXCEPTION 'Target executive must be active';
  END IF;

  IF public.is_native_channel_manager(p_channel_id, p_user_id) THEN
    RAISE EXCEPTION 'User is already a native manager of this channel';
  END IF;

  IF v_target.role IN ('exec', 'admin') THEN
    v_valid := TRUE;
  ELSIF v_channel.scope IN ('program', 'program_level') THEN
    v_valid :=
      (v_target.role = 'dept_exec' AND v_target.dept_id = v_channel.dept_id)
      OR (v_target.role = 'faculty_exec' AND v_target.faculty_id = v_channel.faculty_id);
  ELSIF v_channel.scope = 'department' THEN
    v_valid := (v_target.role = 'faculty_exec' AND v_target.faculty_id = v_channel.faculty_id);
  ELSIF v_channel.scope = 'faculty' THEN
    v_valid := FALSE;
  ELSE
    v_valid := FALSE;
  END IF;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Only higher-tier executives in this channel''s hierarchy can be invited';
  END IF;

  INSERT INTO public.chat_channel_invites (channel_id, user_id, invite_role, invited_by, expires_at)
  VALUES (p_channel_id, p_user_id, p_invite_role, auth.uid(), p_expires_at)
  ON CONFLICT (channel_id, user_id) WHERE revoked_at IS NULL
  DO UPDATE SET
    invite_role = EXCLUDED.invite_role,
    invited_by = EXCLUDED.invited_by,
    expires_at = EXCLUDED.expires_at
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;
