-- =========================================================
-- Seed the remaining announcement categories
-- =========================================================
-- The initial schema only seeded categories 1 (Notice Board) and
-- 2 (Trending News). The admin editor (ANNOUNCEMENT_CATEGORIES in
-- packages/shared) and the send-announcement-push Edge Function also use
-- ids 3, 4 and 5. Choosing any of those in the editor failed with:
--   insert or update on table "announcements" violates foreign key
--   constraint "announcements_category_id_fkey"
--
-- Ids and names match ANNOUNCEMENT_CATEGORIES exactly. Re-running this is
-- safe: existing rows keep their names.
-- =========================================================

INSERT INTO public.categories (id, name) VALUES
  (1, 'Notice Board'),
  (2, 'Trending News'),
  (3, 'Academic & Exams'),
  (4, 'SRC Welfare'),
  (5, 'Events & Sports')
ON CONFLICT (id) DO NOTHING;
