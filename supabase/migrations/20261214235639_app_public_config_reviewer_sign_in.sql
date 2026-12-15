-- Public runtime switch for the App Store reviewer sign-in affordance.
-- Mobile clients can read this single non-sensitive value; only database
-- administrators can change it.
CREATE TABLE public.app_public_config (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id IS TRUE),
  reviewer_sign_in_enabled BOOLEAN NOT NULL DEFAULT TRUE
);

INSERT INTO public.app_public_config (id, reviewer_sign_in_enabled)
VALUES (TRUE, TRUE);

ALTER TABLE public.app_public_config ENABLE ROW LEVEL SECURITY;

CREATE POLICY "read_reviewer_sign_in_config"
  ON public.app_public_config
  FOR SELECT TO anon, authenticated
  USING (id IS TRUE);

REVOKE ALL ON TABLE public.app_public_config FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON TABLE public.app_public_config TO anon, authenticated;
GRANT SELECT ON TABLE public.app_public_config TO service_role;

COMMENT ON TABLE public.app_public_config IS
  'Non-sensitive public runtime switches. Change values through the Supabase SQL editor.';

COMMENT ON COLUMN public.app_public_config.reviewer_sign_in_enabled IS
  'Show the footer-only App Store reviewer sign-in control. Keep true during App Review.';

-- After approval and release, hide reviewer sign-in from student users:
-- UPDATE public.app_public_config
-- SET reviewer_sign_in_enabled = FALSE
-- WHERE id IS TRUE;
--
-- Before submitting an update for review, restore reviewer access:
-- UPDATE public.app_public_config
-- SET reviewer_sign_in_enabled = TRUE
-- WHERE id IS TRUE;
