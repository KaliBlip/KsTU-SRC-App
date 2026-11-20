-- 20261120075056_rls_and_security.sql
-- Row-Level Security across every public table, plus guard triggers that stop
-- privilege escalation and keep `updated_at` honest.

-- =========================================================
-- ROLE HELPERS
-- SECURITY DEFINER so a policy on `profiles` can read `profiles`
-- without recursing through its own RLS policy.
-- =========================================================
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('exec', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- =========================================================
-- GENERIC updated_at TOUCH TRIGGER
-- Without this the `updated_at` columns keep their insert-time
-- default forever and the admin dashboard sorts on stale values.
-- =========================================================
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_touch_faculties        BEFORE UPDATE ON public.faculties                FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_departments      BEFORE UPDATE ON public.departments              FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_programs         BEFORE UPDATE ON public.programs                 FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_announcements    BEFORE UPDATE ON public.announcements            FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_moments          BEFORE UPDATE ON public.announcement_key_moments FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_landmarks        BEFORE UPDATE ON public.campus_landmarks         FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_places           BEFORE UPDATE ON public.landmark_places          FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_scholarship_types BEFORE UPDATE ON public.scholarship_types       FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE TRIGGER trg_touch_claim_types      BEFORE UPDATE ON public.claim_types               FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- =========================================================
-- ENABLE RLS EVERYWHERE
-- =========================================================
ALTER TABLE public.faculties                ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.departments              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.programs                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_key_moments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcement_likes       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campuses                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campus_landmarks         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.landmark_places          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarship_types        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scholarship_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.application_documents    ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claim_types              ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claims                   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.claim_documents          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs               ENABLE ROW LEVEL SECURITY;

-- =========================================================
-- ACADEMIC LOOKUPS: authenticated read, staff write
-- =========================================================
CREATE POLICY "read_faculties"  ON public.faculties  FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "write_faculties" ON public.faculties  FOR ALL    TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_departments"  ON public.departments FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "write_departments" ON public.departments FOR ALL    TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_programs"  ON public.programs FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "write_programs" ON public.programs FOR ALL    TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_categories" ON public.categories FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "read_campuses"   ON public.campuses   FOR SELECT TO authenticated USING (TRUE);

-- =========================================================
-- PROFILES: own row only; staff see all
-- =========================================================
CREATE POLICY "read_own_or_staff_profiles" ON public.profiles
  FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_staff());

CREATE POLICY "update_own_profile" ON public.profiles
  FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());

CREATE POLICY "staff_update_profiles" ON public.profiles
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

-- Block privilege escalation: a student must not be able to flip their own
-- role, re-point their Entra identity, or change the email their account is
-- keyed on. Admins remain free to do so (handover, role management).
--
-- The auth.uid() IS NOT NULL condition matters: this guard only applies to
-- requests carrying a user JWT. Trusted server-side writers -- the
-- handle_auth_user_sync trigger on auth.users, the service role, and
-- migrations -- have no uid. Without that condition, a student whose
-- microsoft_oid arrives on a later sign-in than their first would trip the
-- NULL -> UUID check and be locked out of the app entirely.
CREATE OR REPLACE FUNCTION public.guard_profile_immutable_cols()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin() THEN
    IF NEW.role          IS DISTINCT FROM OLD.role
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

CREATE TRIGGER trg_guard_profile_cols
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.guard_profile_immutable_cols();

-- =========================================================
-- ANNOUNCEMENTS & KEY MOMENTS
-- =========================================================
CREATE POLICY "read_published_announcements" ON public.announcements
  FOR SELECT TO authenticated USING (status = 1 OR public.is_staff());
CREATE POLICY "staff_manage_announcements" ON public.announcements
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_published_moments" ON public.announcement_key_moments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.announcements a
      WHERE a.id = announcement_id AND (a.status = 1 OR public.is_staff())
    )
  );
CREATE POLICY "staff_manage_moments" ON public.announcement_key_moments
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

-- Likes are strictly per-user. The legacy Laravel API returned a `liked_users`
-- array carrying every liker's email, phone and index number to every client;
-- aggregate counts now come from get_announcements_feed() instead.
CREATE POLICY "read_own_likes" ON public.announcement_likes
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_staff());
CREATE POLICY "insert_own_like" ON public.announcement_likes
  FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
CREATE POLICY "delete_own_like" ON public.announcement_likes
  FOR DELETE TO authenticated USING (user_id = auth.uid());

-- =========================================================
-- CAMPUS MAP
-- =========================================================
CREATE POLICY "read_landmarks" ON public.campus_landmarks
  FOR SELECT TO authenticated USING (status = 1 OR public.is_staff());
CREATE POLICY "staff_manage_landmarks" ON public.campus_landmarks
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_landmark_places" ON public.landmark_places
  FOR SELECT TO authenticated USING (status = 1 OR public.is_staff());
CREATE POLICY "staff_manage_places" ON public.landmark_places
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

-- =========================================================
-- SCHOLARSHIPS
-- =========================================================
CREATE POLICY "read_scholarship_types" ON public.scholarship_types
  FOR SELECT TO authenticated USING (status = 1 OR public.is_staff());
CREATE POLICY "staff_manage_scholarship_types" ON public.scholarship_types
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "student_read_own_scholarships" ON public.scholarship_applications
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR public.is_staff());

-- A student may only file a pending application in their own name, and may not
-- pre-fill any of the approval columns. Status transitions go through
-- review_scholarship_application() which checks for staff role.
CREATE POLICY "student_insert_own_scholarship" ON public.scholarship_applications
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND application_status = 'pending'
    AND approved_by_id IS NULL
    AND approved_by_name IS NULL
    AND approved_at IS NULL
  );

CREATE POLICY "staff_manage_scholarships" ON public.scholarship_applications
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_app_docs" ON public.application_documents
  FOR SELECT TO authenticated
  USING (
    public.is_staff() OR EXISTS (
      SELECT 1 FROM public.scholarship_applications sa
      WHERE sa.id = application_id AND sa.student_id = auth.uid()
    )
  );
CREATE POLICY "insert_own_app_docs" ON public.application_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.scholarship_applications sa
      WHERE sa.id = application_id AND sa.student_id = auth.uid()
    )
  );

-- =========================================================
-- CLAIMS
-- =========================================================
CREATE POLICY "read_claim_types" ON public.claim_types
  FOR SELECT TO authenticated USING (status = 1 OR public.is_staff());
CREATE POLICY "staff_manage_claim_types" ON public.claim_types
  FOR ALL TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "student_read_own_claims" ON public.claims
  FOR SELECT TO authenticated USING (student_id = auth.uid() OR public.is_staff());
CREATE POLICY "student_insert_own_claim" ON public.claims
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = auth.uid()
    AND application_status = 'pending'
    AND approved_by_id IS NULL
    AND approved_by_name IS NULL
    AND approved_at IS NULL
  );

CREATE POLICY "staff_manage_claims" ON public.claims
  FOR UPDATE TO authenticated USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "read_claim_docs" ON public.claim_documents
  FOR SELECT TO authenticated
  USING (
    public.is_staff() OR EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id = claim_id AND c.student_id = auth.uid()
    )
  );
CREATE POLICY "insert_own_claim_docs" ON public.claim_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id = claim_id AND c.student_id = auth.uid()
    )
  );

-- =========================================================
-- AUDIT LOGS: written by trigger only, readable by admins
-- =========================================================
CREATE POLICY "admin_read_audit_logs" ON public.audit_logs
  FOR SELECT TO authenticated USING (public.is_admin());

-- =========================================================
-- PRIVATE STORAGE BUCKETS
-- Supporting documents for scholarships and claims hold national IDs, medical
-- letters and death certificates, so they never go to public R2.
-- Folder convention: <student_uuid>/<application_id>/<filename>
-- =========================================================
INSERT INTO storage.buckets (id, name, public)
VALUES ('scholarship_documents', 'scholarship_documents', FALSE),
       ('claim_documents',       'claim_documents',       FALSE)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "upload_own_private_docs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('scholarship_documents', 'claim_documents')
    AND (storage.foldername(name))[1] = auth.uid()::TEXT
  );

CREATE POLICY "read_own_or_staff_private_docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('scholarship_documents', 'claim_documents')
    AND (
      public.is_staff()
      OR (storage.foldername(name))[1] = auth.uid()::TEXT
    )
  );
