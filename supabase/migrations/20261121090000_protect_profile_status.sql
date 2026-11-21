-- Staff may update any profile (update_own_or_staff_profiles), so without this an exec could
-- set status = 0 on another officer (including an admin) and lock them out of the portal.
-- Account status is now admin-only, like role, email and the Microsoft identifiers.

CREATE OR REPLACE FUNCTION public.guard_profile_immutable_cols()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role          IS DISTINCT FROM OLD.role
       OR NEW.status        IS DISTINCT FROM OLD.status
       OR NEW.microsoft_oid IS DISTINCT FROM OLD.microsoft_oid
       OR NEW.microsoft_tid IS DISTINCT FROM OLD.microsoft_tid
       OR NEW.email         IS DISTINCT FROM OLD.email THEN
      RAISE EXCEPTION 'Forbidden modification of protected profile fields';
    END IF;
  END IF;
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$function$;
