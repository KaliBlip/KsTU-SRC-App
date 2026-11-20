-- 20261120075138_auth_hooks_and_sync.sql
-- Provider-aware sync from auth.users into public.profiles.
--
-- Two providers are supported, deliberately:
--   azure -> mobile students signing in with their @kstu.edu.gh Microsoft
--            account. Domain is enforced here and role is pinned to 'student',
--            so OAuth auto-provisioning can never mint an exec or admin.
--   email -> invite-only SRC executives/admins and the store-review account.
--            Role is read from app_metadata, which only the service role can set.
-- Any other provider is rejected rather than silently provisioned.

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
BEGIN
  v_provider := LOWER(COALESCE(NEW.raw_app_meta_data->>'provider', ''));
  v_email    := LOWER(COALESCE(NEW.email, ''));
  v_name     := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    NULLIF(NEW.raw_user_meta_data->>'name', ''),
    SPLIT_PART(v_email, '@', 1)
  );

  IF v_provider = 'azure' THEN
    -- Accepts kstu.edu.gh and any single subdomain of it (e.g. st.kstu.edu.gh).
    -- Confirm the exact student UPN format with KsTU ICT before launch.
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
    IF v_role NOT IN ('student', 'exec', 'admin') THEN
      v_role := 'student';
    END IF;

    INSERT INTO public.profiles (id, email, name, role, profile_completed)
    VALUES (NEW.id, v_email, v_name, v_role, TRUE)
    ON CONFLICT (id) DO UPDATE
    SET email     = EXCLUDED.email,
        last_seen = NOW();
  ELSE
    RAISE EXCEPTION 'Unsupported auth provider: %', v_provider;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_or_updated
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_sync();
