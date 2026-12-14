-- Microsoft Entra's provider_id/sub can be opaque strings rather than UUIDs.
-- Only persist UUID-shaped object/tenant IDs so first-time OAuth provisioning
-- cannot fail while creating the matching public profile.
CREATE OR REPLACE FUNCTION public.handle_auth_user_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider  TEXT;
  v_email     TEXT;
  v_oid       UUID;
  v_tid       UUID;
  v_name      TEXT;
  v_role      TEXT;
  v_completed BOOLEAN;
  v_provider_id TEXT;
  v_oid_claim TEXT;
  v_sub       TEXT;
  v_tid_text  TEXT;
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

    -- `oid` is the Entra object ID. Some Supabase provider metadata uses
    -- `provider_id` or `sub` for an opaque, non-UUID subject, so validate each
    -- candidate before casting and prefer the explicit `oid` claim.
    v_oid_claim := NULLIF(NEW.raw_user_meta_data->>'oid', '');
    v_provider_id := NULLIF(NEW.raw_user_meta_data->>'provider_id', '');
    v_sub := NULLIF(NEW.raw_user_meta_data->>'sub', '');
    IF v_oid_claim ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_oid := v_oid_claim::UUID;
    ELSIF v_provider_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_oid := v_provider_id::UUID;
    ELSIF v_sub ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_oid := v_sub::UUID;
    END IF;

    v_tid_text := NULLIF(NEW.raw_user_meta_data->>'tid', '');
    IF v_tid_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
      v_tid := v_tid_text::UUID;
    END IF;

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
