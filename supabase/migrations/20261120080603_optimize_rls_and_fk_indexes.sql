-- 20261120080603_optimize_rls_and_fk_indexes.sql
-- Performance pass over the RLS policies, from the Supabase database linter.
--
-- Two problems, both of which get worse with every student who signs up:
--
-- 1. auth_rls_initplan — a bare `auth.uid()` inside a policy is re-evaluated
--    once per candidate row. Wrapping it as `(SELECT auth.uid())` makes the
--    planner hoist it into an InitPlan that runs once per query. Same for
--    `is_staff()` / `is_admin()`, which call auth.uid() internally; both are
--    STABLE and take no arguments, so the rewrite is semantically identical.
--    This is the fix that matters: it turns per-row function calls into one.
--
-- 2. multiple_permissive_policies — the staff policies were written
--    `FOR ALL`, so on every SELECT Postgres evaluated both the read policy
--    and the staff policy and OR'd them. The read policies already admit
--    staff via `OR is_staff()`, so the FOR ALL variants contributed nothing
--    on reads while doubling the work. They are replaced below with explicit
--    INSERT / UPDATE / DELETE policies.
--
-- Access semantics are unchanged throughout. Only when a policy is consulted,
-- and how often the function inside it runs, changes.
--
-- Also adds covering indexes for the ten foreign keys the linter flagged. The
-- important one is announcement_likes.user_id: without it, deleting a profile
-- (executive handover, account removal) sequentially scans every like row.

-- =========================================================
-- ACADEMIC LOOKUPS
-- =========================================================
DROP POLICY "read_faculties"  ON public.faculties;
DROP POLICY "write_faculties" ON public.faculties;
CREATE POLICY "read_faculties"   ON public.faculties FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "insert_faculties" ON public.faculties FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_faculties" ON public.faculties FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_faculties" ON public.faculties FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "read_departments"  ON public.departments;
DROP POLICY "write_departments" ON public.departments;
CREATE POLICY "read_departments"   ON public.departments FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "insert_departments" ON public.departments FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_departments" ON public.departments FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_departments" ON public.departments FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "read_programs"  ON public.programs;
DROP POLICY "write_programs" ON public.programs;
CREATE POLICY "read_programs"   ON public.programs FOR SELECT TO authenticated USING (TRUE);
CREATE POLICY "insert_programs" ON public.programs FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_programs" ON public.programs FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_programs" ON public.programs FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

-- =========================================================
-- PROFILES
-- The two UPDATE policies are merged into one: two permissive policies on the
-- same action meant both ran on every update.
-- =========================================================
DROP POLICY "read_own_or_staff_profiles" ON public.profiles;
DROP POLICY "update_own_profile"         ON public.profiles;
DROP POLICY "staff_update_profiles"      ON public.profiles;
CREATE POLICY "read_own_or_staff_profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_staff()));
CREATE POLICY "update_own_or_staff_profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (id = (SELECT auth.uid()) OR (SELECT public.is_staff()))
  WITH CHECK (id = (SELECT auth.uid()) OR (SELECT public.is_staff()));

-- =========================================================
-- ANNOUNCEMENTS & KEY MOMENTS
-- =========================================================
DROP POLICY "read_published_announcements" ON public.announcements;
DROP POLICY "staff_manage_announcements"   ON public.announcements;
CREATE POLICY "read_published_announcements" ON public.announcements
  FOR SELECT TO authenticated USING (status = 1 OR (SELECT public.is_staff()));
CREATE POLICY "insert_announcements" ON public.announcements FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_announcements" ON public.announcements FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_announcements" ON public.announcements FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "read_published_moments" ON public.announcement_key_moments;
DROP POLICY "staff_manage_moments"   ON public.announcement_key_moments;
CREATE POLICY "read_published_moments" ON public.announcement_key_moments
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.announcements a
      WHERE a.id = announcement_id AND (a.status = 1 OR (SELECT public.is_staff()))
    )
  );
CREATE POLICY "insert_moments" ON public.announcement_key_moments FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_moments" ON public.announcement_key_moments FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_moments" ON public.announcement_key_moments FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "read_own_likes"  ON public.announcement_likes;
DROP POLICY "insert_own_like" ON public.announcement_likes;
DROP POLICY "delete_own_like" ON public.announcement_likes;
CREATE POLICY "read_own_likes" ON public.announcement_likes
  FOR SELECT TO authenticated USING (user_id = (SELECT auth.uid()) OR (SELECT public.is_staff()));
CREATE POLICY "insert_own_like" ON public.announcement_likes
  FOR INSERT TO authenticated WITH CHECK (user_id = (SELECT auth.uid()));
CREATE POLICY "delete_own_like" ON public.announcement_likes
  FOR DELETE TO authenticated USING (user_id = (SELECT auth.uid()));

-- =========================================================
-- CAMPUS MAP
-- =========================================================
DROP POLICY "read_landmarks"         ON public.campus_landmarks;
DROP POLICY "staff_manage_landmarks" ON public.campus_landmarks;
CREATE POLICY "read_landmarks" ON public.campus_landmarks
  FOR SELECT TO authenticated USING (status = 1 OR (SELECT public.is_staff()));
CREATE POLICY "insert_landmarks" ON public.campus_landmarks FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_landmarks" ON public.campus_landmarks FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_landmarks" ON public.campus_landmarks FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "read_landmark_places" ON public.landmark_places;
DROP POLICY "staff_manage_places"  ON public.landmark_places;
CREATE POLICY "read_landmark_places" ON public.landmark_places
  FOR SELECT TO authenticated USING (status = 1 OR (SELECT public.is_staff()));
CREATE POLICY "insert_places" ON public.landmark_places FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_places" ON public.landmark_places FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_places" ON public.landmark_places FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

-- =========================================================
-- SCHOLARSHIPS
-- =========================================================
DROP POLICY "read_scholarship_types"          ON public.scholarship_types;
DROP POLICY "staff_manage_scholarship_types"  ON public.scholarship_types;
CREATE POLICY "read_scholarship_types" ON public.scholarship_types
  FOR SELECT TO authenticated USING (status = 1 OR (SELECT public.is_staff()));
CREATE POLICY "insert_scholarship_types" ON public.scholarship_types FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_scholarship_types" ON public.scholarship_types FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_scholarship_types" ON public.scholarship_types FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "student_read_own_scholarships"   ON public.scholarship_applications;
DROP POLICY "student_insert_own_scholarship"  ON public.scholarship_applications;
DROP POLICY "staff_manage_scholarships"       ON public.scholarship_applications;
CREATE POLICY "student_read_own_scholarships" ON public.scholarship_applications
  FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_staff()));
CREATE POLICY "student_insert_own_scholarship" ON public.scholarship_applications
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND application_status = 'pending'
    AND approved_by_id IS NULL
    AND approved_by_name IS NULL
    AND approved_at IS NULL
  );
CREATE POLICY "staff_manage_scholarships" ON public.scholarship_applications
  FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));

DROP POLICY "read_app_docs"       ON public.application_documents;
DROP POLICY "insert_own_app_docs" ON public.application_documents;
CREATE POLICY "read_app_docs" ON public.application_documents
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_staff()) OR EXISTS (
      SELECT 1 FROM public.scholarship_applications sa
      WHERE sa.id = application_id AND sa.student_id = (SELECT auth.uid())
    )
  );
CREATE POLICY "insert_own_app_docs" ON public.application_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.scholarship_applications sa
      WHERE sa.id = application_id AND sa.student_id = (SELECT auth.uid())
    )
  );

-- =========================================================
-- CLAIMS
-- =========================================================
DROP POLICY "read_claim_types"         ON public.claim_types;
DROP POLICY "staff_manage_claim_types" ON public.claim_types;
CREATE POLICY "read_claim_types" ON public.claim_types
  FOR SELECT TO authenticated USING (status = 1 OR (SELECT public.is_staff()));
CREATE POLICY "insert_claim_types" ON public.claim_types FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "update_claim_types" ON public.claim_types FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));
CREATE POLICY "delete_claim_types" ON public.claim_types FOR DELETE TO authenticated USING ((SELECT public.is_staff()));

DROP POLICY "student_read_own_claims"   ON public.claims;
DROP POLICY "student_insert_own_claim"  ON public.claims;
DROP POLICY "staff_manage_claims"       ON public.claims;
CREATE POLICY "student_read_own_claims" ON public.claims
  FOR SELECT TO authenticated
  USING (student_id = (SELECT auth.uid()) OR (SELECT public.is_staff()));
CREATE POLICY "student_insert_own_claim" ON public.claims
  FOR INSERT TO authenticated
  WITH CHECK (
    student_id = (SELECT auth.uid())
    AND application_status = 'pending'
    AND approved_by_id IS NULL
    AND approved_by_name IS NULL
    AND approved_at IS NULL
  );
CREATE POLICY "staff_manage_claims" ON public.claims
  FOR UPDATE TO authenticated USING ((SELECT public.is_staff())) WITH CHECK ((SELECT public.is_staff()));

DROP POLICY "read_claim_docs"        ON public.claim_documents;
DROP POLICY "insert_own_claim_docs"  ON public.claim_documents;
CREATE POLICY "read_claim_docs" ON public.claim_documents
  FOR SELECT TO authenticated
  USING (
    (SELECT public.is_staff()) OR EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id = claim_id AND c.student_id = (SELECT auth.uid())
    )
  );
CREATE POLICY "insert_own_claim_docs" ON public.claim_documents
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.id = claim_id AND c.student_id = (SELECT auth.uid())
    )
  );

-- =========================================================
-- AUDIT LOGS
-- =========================================================
DROP POLICY "admin_read_audit_logs" ON public.audit_logs;
CREATE POLICY "admin_read_audit_logs" ON public.audit_logs
  FOR SELECT TO authenticated USING ((SELECT public.is_admin()));

-- =========================================================
-- PRIVATE STORAGE BUCKETS
-- =========================================================
DROP POLICY "upload_own_private_docs"          ON storage.objects;
DROP POLICY "read_own_or_staff_private_docs"   ON storage.objects;
CREATE POLICY "upload_own_private_docs" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('scholarship_documents', 'claim_documents')
    AND (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
  );
CREATE POLICY "read_own_or_staff_private_docs" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id IN ('scholarship_documents', 'claim_documents')
    AND (
      (SELECT public.is_staff())
      OR (storage.foldername(name))[1] = (SELECT auth.uid())::TEXT
    )
  );

-- =========================================================
-- COVERING INDEXES FOR FOREIGN KEYS
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_likes_user              ON public.announcement_likes(user_id);
CREATE INDEX IF NOT EXISTS idx_announcements_author    ON public.announcements(author_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_actor        ON public.audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_profiles_faculty        ON public.profiles(faculty_id);
CREATE INDEX IF NOT EXISTS idx_profiles_dept           ON public.profiles(dept_id);
CREATE INDEX IF NOT EXISTS idx_profiles_program        ON public.profiles(program_id);
CREATE INDEX IF NOT EXISTS idx_claims_type            ON public.claims(claim_type_id);
CREATE INDEX IF NOT EXISTS idx_claims_approver        ON public.claims(approved_by_id);
CREATE INDEX IF NOT EXISTS idx_scholarship_apps_type  ON public.scholarship_applications(scholarship_type_id);
CREATE INDEX IF NOT EXISTS idx_scholarship_apps_approver ON public.scholarship_applications(approved_by_id);
