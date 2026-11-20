-- Grant schema, table, and sequence privileges required by PostgREST
-- alongside Row-Level Security (RLS) on Supabase Cloud (PostgreSQL 17).
-- RLS policies still enforce row-level authorization on every query.

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- Authenticated role: table privileges governed by RLS policies
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO authenticated;

-- Append-only security ledger: authenticated users may only SELECT (enforced by is_admin() RLS);
-- triggers (SECURITY DEFINER) handle INSERTs.
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated, anon;

-- Anonymous role: read-only access to public lookup tables only
GRANT SELECT ON
  public.categories,
  public.campuses,
  public.faculties,
  public.departments,
  public.programs,
  public.campus_landmarks,
  public.landmark_places
TO anon;

-- Service role: full access
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO service_role;
