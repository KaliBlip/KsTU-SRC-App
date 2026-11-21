-- 20261121141500_student_direct_auth_sync.sql
-- Updates handle_auth_user_sync so:
-- 1. All 4 staff roles (`dept_exec`, `faculty_exec`, `exec`, `admin`) are supported.
-- 2. Email-provisioned students start with `profile_completed = FALSE` so they
--    complete their Full Name, Faculty, Department, and Programme onboarding
--    (while staff and store-reviewer accounts keep `profile_completed = TRUE`).

CREATE OR REPLACE FUNCTION public.handle_auth_user_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider TEXT;
  v_email    TEXT;
  v_oid      UUID;
  v_tid      UUID;
  v_name     TEXT;
  v_role     TEXT;
  v_completed BOOLEAN;
BEGIN
  v_provider := LOWER(COALESCE(NEW.raw_app_meta_data->>'provider', ''));
  v_email    := LOWER(COALESCE(NEW.email, ''));
  v_name     := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    NULLIF(NEW.raw_user_meta_data->>'name', ''),
    SPLIT_PART(v_email, '@', 1)
  );

  IF v_provider = 'azure' THEN
    IF v_email !~ '^[^@]+@([a-z0-9-]+\.)?kstu\.edu\.gh$' THEN
      RAISE EXCEPTION 'Only kstu.edu.gh Microsoft accounts are permitted';
    END IF;

    v_oid := NULLIF(COALESCE(
      NEW.raw_user_meta_data->>'provider_id',
      NEW.raw_user_meta_data->>'oid',
      NEW.raw_user_meta_data->>'sub'
    ), '')::UUID;

    v_tid := NULLIF(NEW.raw_user_meta_data->>'tid', '')::UUID;

    INSERT INTO public.profiles (id, microsoft_oid, microsoft_tid, email, name, role)
    VALUES (NEW.id, v_oid, v_tid, v_email, v_name, 'student')
    ON CONFLICT (id) DO UPDATE
    SET email         = EXCLUDED.email,
        name          = COALESCE(NULLIF(EXCLUDED.name, ''), public.profiles.name),
        microsoft_oid = COALESCE(EXCLUDED.microsoft_oid, public.profiles.microsoft_oid),
        microsoft_tid = COALESCE(EXCLUDED.microsoft_tid, public.profiles.microsoft_tid),
        last_seen     = NOW();

  ELSIF v_provider = 'email' THEN
    v_role := COALESCE(NEW.raw_app_meta_data->>'role', 'student');
    IF v_role NOT IN ('student', 'dept_exec', 'faculty_exec', 'exec', 'admin') THEN
      v_role := 'student';
    END IF;

    -- Staff accounts and explicit app-reviewer accounts are marked completed;
    -- students created via direct login start with profile_completed = FALSE.
    v_completed := (v_role <> 'student') OR (v_email = 'appreview@src-kstu.com');

    INSERT INTO public.profiles (id, email, name, role, profile_completed)
    VALUES (NEW.id, v_email, v_name, v_role, v_completed)
    ON CONFLICT (id) DO UPDATE
    SET email     = EXCLUDED.email,
        last_seen = NOW();
  ELSE
    RAISE EXCEPTION 'Unsupported auth provider: %', v_provider;
  END IF;

  RETURN NEW;
END;
$$;
