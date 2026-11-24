-- 20261124103000_pdf_template_mapping_and_generated_pdfs.sql
-- Adds PDF template field mapping (`pdf_template_schema` JSONB) to
-- `public.scholarship_types` and `public.claim_types`, and adds
-- `generated_pdf_path` TEXT to `public.scholarship_applications` and `public.claims`
-- so every submitted application stores a print-ready filled PDF alongside the DB record.

ALTER TABLE public.scholarship_types
  ADD COLUMN IF NOT EXISTS pdf_template_schema JSONB;

ALTER TABLE public.claim_types
  ADD COLUMN IF NOT EXISTS pdf_template_schema JSONB;

ALTER TABLE public.scholarship_applications
  ADD COLUMN IF NOT EXISTS generated_pdf_path TEXT;

ALTER TABLE public.claims
  ADD COLUMN IF NOT EXISTS generated_pdf_path TEXT;
