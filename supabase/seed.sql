-- seed.sql — development seed data for the KsTU SRC platform.
-- Generated from docs/api-fixtures/ by supabase/scripts/gen_seed.py.
--
-- Idempotent: every statement is ON CONFLICT DO NOTHING, so this file is
-- safe to re-run against an existing database.
--
-- Original Laravel primary keys are preserved so that fixture-derived IDs
-- (landmark 48 -> its three places) keep lining up during development.
-- Identity sequences are re-synced at the end of each section.

BEGIN;

-- =========================================================
-- ACADEMIC HIERARCHY (Complete KsTU Faculties, Departments & Programmes)
-- =========================================================
INSERT INTO public.faculties (id, name) VALUES
  (1, 'Applied Science(FAST)'),
  (2, 'Faculty of Engineering and Technology (FET)'),
  (3, 'Faculty of Built and Natural Environment (FBNE)'),
  (4, 'Business School (BS)'),
  (5, 'Faculty of Entrepreneurship and Enterprise Development (FEED)'),
  (6, 'Faculty of Creative Arts and Technology (FCAT)'),
  (7, 'Faculty of Health Sciences (FHS)'),
  (8, 'Graduate School (GS)')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.departments (id, faculty_id, name) VALUES
  (1, 1, 'Computer Science (COMPSSA)'),
  (2, 1, 'Statistical Sciences (SMSS)'),
  (3, 1, 'Hotel, Catering and Institutional Management (HCIM)'),
  (4, 1, 'Food Technology'),
  (5, 1, 'Information Science'),
  (6, 2, 'Electrical and Electronic Engineering (ELEESA)'),
  (7, 2, 'Mechanical and Manufacturing Engineering (MESA)'),
  (8, 2, 'Automotive and Agricultural Mechanisation Engineering'),
  (9, 2, 'Chemical Engineering'),
  (10, 2, 'Civil Engineering'),
  (11, 2, 'Oil and Gas Engineering'),
  (12, 3, 'Building Technology'),
  (13, 3, 'Estate Management'),
  (14, 3, 'Interior Design and Materials Technology'),
  (15, 4, 'Accountancy and Accounting Information Systems'),
  (16, 4, 'Banking Technology and Finance'),
  (17, 4, 'Marketing'),
  (18, 4, 'Procurement and Supply Chain Management'),
  (19, 4, 'Secretaryship and Management Studies'),
  (20, 5, 'Agribusiness Management'),
  (21, 5, 'Entrepreneurship and Finance'),
  (22, 6, 'Fashion Design and Textiles Studies'),
  (23, 6, 'Graphic Design and Multimedia Technology'),
  (24, 7, 'Laboratory Technology and Medical Sciences'),
  (25, 8, 'Postgraduate Engineering and Applied Sciences')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.programs (id, department_id, name) VALUES
  (88, 1, 'BTech Artificial Intelligence'),
  (89, 1, 'BTech Computer Technology'),
  (90, 1, 'BTech Cybersecurity and Digital Forensics'),
  (91, 1, 'HND Computer Science'),
  (92, 1, 'Diploma in Information Technology'),
  (93, 2, 'BTech Data Science and Analytics'),
  (94, 2, 'HND Statistics'),
  (95, 3, 'BTech Hospitality Management and Catering Technology'),
  (96, 3, 'HND Hotel, Catering and Institutional Management'),
  (97, 4, 'BTech Food Technology'),
  (98, 5, 'BTech Library and Information Science'),
  (99, 6, 'BTech Electrical and Electronic Engineering'),
  (100, 6, 'HND Electrical and Electronic Engineering'),
  (101, 7, 'BTech Mechanical Engineering'),
  (102, 7, 'HND Mechanical Engineering'),
  (103, 8, 'BTech Automotive Engineering'),
  (104, 8, 'HND Agricultural Mechanisation Engineering'),
  (105, 9, 'BTech Chemical Engineering'),
  (106, 9, 'HND Chemical Engineering'),
  (107, 10, 'BTech Civil Engineering'),
  (108, 10, 'HND Civil Engineering'),
  (109, 11, 'BTech Oil, Gas and Petrochemical Engineering'),
  (110, 12, 'BTech Building Technology'),
  (111, 12, 'HND Building Technology'),
  (112, 13, 'BTech Estate Management'),
  (113, 13, 'HND Estate Management'),
  (114, 14, 'BTech Interior Design and Technology'),
  (115, 14, 'HND Interior Design and Technology'),
  (116, 15, 'BTech Accounting with Computing'),
  (117, 15, 'HND Accountancy'),
  (118, 16, 'BTech Banking Technology and Finance'),
  (119, 16, 'HND Banking Technology and Finance'),
  (120, 17, 'BTech Marketing'),
  (121, 17, 'HND Marketing'),
  (122, 18, 'BTech Procurement and Supply Chain Management'),
  (123, 18, 'HND Purchasing and Supply'),
  (124, 19, 'BTech Secretaryship and Management Studies'),
  (125, 19, 'HND Secretaryship and Management Studies'),
  (126, 20, 'BTech Agribusiness with Entrepreneurship'),
  (127, 21, 'BTech Entrepreneurship and Enterprise Development'),
  (128, 22, 'BTech Fashion Design and Textiles'),
  (129, 22, 'HND Fashion Design and Textiles Studies'),
  (130, 23, 'BTech Graphic Design and Multimedia'),
  (131, 24, 'BTech Medical Laboratory Technology'),
  (132, 24, 'HND Science Laboratory Technology'),
  (133, 25, 'MTech Engineering and Applied Sciences')
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('public.faculties',   'id'), GREATEST((SELECT MAX(id) FROM public.faculties),   1));
SELECT setval(pg_get_serial_sequence('public.departments', 'id'), GREATEST((SELECT MAX(id) FROM public.departments), 1));
SELECT setval(pg_get_serial_sequence('public.programs',    'id'), GREATEST((SELECT MAX(id) FROM public.programs),    1));

-- =========================================================
-- CAMPUS LANDMARKS (31 main campus, 12 Adako Jachie)
--
-- Coordinates were whitespace-padded strings in the Laravel payloads
-- (e.g. " -1.610891"), which forced .trim() hacks in the mobile client.
-- They are parsed to DOUBLE PRECISION here so the client can drop them.
-- `img` holds the R2 object key under landmark_imgs/.
-- =========================================================
INSERT INTO public.campus_landmarks (id, campus_id, name, img, latitude, longitude, status) VALUES
  (5, 2, 'SRC HALL', 'landmark_img_joRM3-1722005060.938_.jpg', 6.728666, -1.492433, 1),
  (6, 2, 'LECTURE''S HOUSING1', 'landmark_img_V5VEA-1722006066.4569_.jpg', 6.729599, -1.492365, 1),
  (7, 2, 'LECTURE''S HOUSING 2', 'landmark_img_KsrCh-1722006327.3015_.jpg', 6.729359, -1.492189, 1),
  (8, 2, 'FCAT (Fashion And Creative Arts Block)', 'landmark_img_sjskh-1722007152.2206_.jpg', 6.7293, -1.490927, 1),
  (9, 2, 'FOOTBALL PITCH', 'landmark_img_KfDa2-1722007963.7057_.jpg', 6.727958, -1.491446, 1),
  (10, 2, 'FURNITURE WORKSHOP', 'landmark_img_FnXPP-1722008095.8264_.jpg', 6.728057, -1.491771, 1),
  (11, 2, 'FABNET BLOCK', 'landmark_img_cKGCs-1722008257.0262_.jpg', 6.728541, -1.491953, 1),
  (12, 2, 'CANTEEN', 'landmark_img_1vZHi-1722009045.1407_.jpg', 6.727594, -1.491943, 1),
  (13, 2, 'ENGINERING WORKSHOP', 'landmark_img_LxUJF-1722009636.2715_.jpg', 6.728021, -1.49137, 1),
  (14, 2, 'AGRIBUSINESS DEPT. VENTURE', 'landmark_img_0kYX3-1722011047.1792_.jpg', 6.73026, -1.491937, 1),
  (15, 2, 'POLICE POST', 'landmark_img_elE1V-1722011245.678_.jpg', 6.726807, -1.491108, 1),
  (16, 2, 'GETFUND HALL', 'landmark_img_SyCu5-1722011725.4355_.jpg', 6.728297, -1.492515, 1),
  (17, 1, 'MAIN SECURITY POST 1', 'landmark_img_KCtHa-1722527496.8087_.jpg', 6.69173, -1.609386, 1),
  (18, 1, 'BTECH BLOCK', 'landmark_img_r78ok-1722528420.2554_.jpg', 6.691059, -1.608829, 1),
  (19, 1, 'GUIDANCE & COUNSELING UNIT', 'landmark_img_BdhIT-1722530088.9447_.jpg', 6.690985, -1.608766, 1),
  (20, 1, 'PAT CARLESS HALL', 'landmark_img_E2wMC-1722529130.5978_.jpg', 6.691216, -1.608695, 1),
  (21, 1, 'ELEESA DEPT', 'landmark_img_epL9R-1722529341.3046_.jpg', 6.691573, -1.609013, 1),
  (22, 1, 'AUTOMOTIVE & MECHANISATION DEPT.', 'landmark_img_J9JAl-1722540002.5945_.jpg', 6.6912, -1.609263, 1),
  (24, 1, 'BUS TERMINAL', 'landmark_img_wqvHB-1722870271.2243_.jpg', 6.690801, -1.609344, 1),
  (25, 1, 'GATE 5', 'landmark_img_0orBT-1722871704.0787_.jpg', 6.690679, -1.609341, 1),
  (26, 1, 'BLOCK D', 'landmark_img_NY9uH-1722872171.5888_.jpg', 6.691089, -1.609399, 1),
  (27, 1, 'BLOCK C', 'landmark_img_Qbh9s-1722873089.1832_.jpg', 6.691132, -1.609523, 1),
  (28, 1, 'MESA ADMIN BLOCK', 'landmark_img_wwZFY-1722873449.1151_.jpg', 6.690778, -1.609605, 1),
  (29, 1, 'GUEST HOUSE', 'landmark_img_kzwDX-1722873526.6536_.jpg', 6.690627, -1.60957, 1),
  (30, 1, 'GATE 4', 'landmark_img_xpWey-1722873605.667_.jpg', 6.690636, -1.60977, 1),
  (31, 1, 'CREDIT UNION', 'landmark_img_6mPgm-1722874494.3883_.jpg', 6.690702, -1.610156, 1),
  (32, 1, 'BLOCK B', 'landmark_img_pjiJJ-1722874675.6419_.jpg', 6.69115, -1.609953, 1),
  (33, 1, 'BLOCK A', 'landmark_img_PDHC0-1722874778.8453_.jpg', 6.691452, -1.610054, 1),
  (34, 1, 'OLD LIBRARY', 'landmark_img_I0Ttk-1722875136.2287_.jpg', 6.691139, -1.610352, 1),
  (35, 1, 'SPORTS COMPLEX', 'landmark_img_gTb06-1722875569.8359_.jpg', 6.690982, -1.611039, 1),
  (36, 1, 'GATE 6(GNUTS)', 'landmark_img_X0Wor-1722875744.9816_.jpg', 6.690622, -1.610845, 1),
  (37, 1, 'MP BLOCK', 'landmark_img_kFZ6A-1722875961.6257_.jpg', 6.690791, -1.610803, 1),
  (38, 1, 'NEW GREAT HALL', 'landmark_img_l4xnO-1722876794.8347_.jpg', 6.69144, -1.610515, 1),
  (39, 1, 'CLINIC', 'landmark_img_iRadp-1722944821.7421_.jpg', 6.691298, -1.610664, 1),
  (40, 1, 'MEDI LAB', 'landmark_img_C3kJi-1722945277.0401_.jpg', 6.691298, -1.610649, 1),
  (41, 1, 'MOSQUE', 'landmark_img_G7D0i-1722947081.341_.jpg', 6.691391, -1.611712, 1),
  (42, 1, 'LIBERTY HALL', 'landmark_img_fPXN4-1722947216.7194_.jpg', 6.691549, -1.610948, 1),
  (43, 1, 'OLD GREAT HALL', 'landmark_img_3g7L9-1722947323.5866_.jpg', 6.691364, -1.611035, 1),
  (44, 1, 'THE PITCH', 'landmark_img_M5tjN-1722947406.1088_.jpg', 6.691088, -1.611073, 1),
  (45, 1, 'SRC BLOCK', 'landmark_img_H3aG9-1722947860.5763_.jpg', 6.691022, -1.611271, 1),
  (46, 1, 'GYM', 'landmark_img_17XCs-1722949028.7616_.jpg', 6.690925, -1.611453, 1),
  (47, 1, 'GATE 3', 'landmark_img_EUhjK-1722949573.8632_.jpg', 6.691704, -1.610891, 1),
  (48, 1, 'Ashanti Hall', 'landmark_img_FYKjq-1723568898.7117_.jpg', 6.691185, -1.610891, 1)
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('public.campus_landmarks', 'id'), GREATEST((SELECT MAX(id) FROM public.campus_landmarks), 1));

-- =========================================================
-- LANDMARK PLACES (3)
--
-- Only landmark 48 (Ashanti Hall) was captured in the fixtures; the other
-- landmarks have no places recorded yet and will be filled in from the
-- admin dashboard.
-- =========================================================
INSERT INTO public.landmark_places (id, landmark_id, name, status) VALUES
  (154, 48, 'Porter''s Lodge', 1),
  (155, 48, 'TV Room', 1),
  (156, 48, 'Store room', 1)
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('public.landmark_places', 'id'), GREATEST((SELECT MAX(id) FROM public.landmark_places), 1));

-- =========================================================
-- SCHOLARSHIP & CLAIM TYPES
--
-- `pdf_file` is rewritten to an R2 key under forms/. The blank PDFs
-- themselves still have to be uploaded to the kstu-src-media bucket —
-- until then these keys resolve to 404 on media.src-kstu.com.
-- =========================================================
INSERT INTO public.scholarship_types (id, name, description, pdf_file, required_document_types, optional_document_types, status) VALUES
  (2, 'SRC Needy Scholarship', 'This form should be completed, signed by the HOD and submit.', 'forms/media_stSddeTYS1ggRTfRVtCo5sW3Qgq1Bg5CQLtqTqUdeqlczvwAJvIwtKHPoJGGT5lP99WhyZyjEsI8SmUIuIXY7DpvrHAyxIRT91FjOSbbwxnueGMY7thaAvRdOyJb7-1765545750.5241_.pdf', ARRAY['COMPLETED_FORM', 'EXAM_RESULTS']::TEXT[], ARRAY['STUDENT_ID', 'OTHER']::TEXT[], 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.claim_types (id, name, description, pdf_file, required_document_types, optional_document_types, status) VALUES
  (2, 'SIC LIFE INSURANCE CLAIM APPLICATION', 'GROUP LIFE AND GROUP FUNERAL DEATH CLAIM FORM', 'forms/media_yqd97i0L2S0Hz65NU6KL7FrSRICOLn7LhnGEtFDqdI1Fv3DNnjkBzup5x8ugL6liGY8Gl2PdS1qO5QauU4xeNSX8FAJHiIDkPU2nhVsnFDdu6iNecOhXbtP5at3YK-1757443744.3817_.pdf', '{}', '{}', 1)
ON CONFLICT (id) DO NOTHING;

SELECT setval(pg_get_serial_sequence('public.scholarship_types', 'id'), GREATEST((SELECT MAX(id) FROM public.scholarship_types), 1));
SELECT setval(pg_get_serial_sequence('public.claim_types',       'id'), GREATEST((SELECT MAX(id) FROM public.claim_types),       1));

COMMIT;
