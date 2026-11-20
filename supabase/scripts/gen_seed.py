#!/usr/bin/env python3
"""Generate supabase/seed.sql from the captured Laravel API fixtures."""
import json
import os

FIX = "/home/barimah/ects/KsTU-SRC-App/docs/api-fixtures"
OUT = "/home/barimah/ects/KsTU-SRC-App/supabase/seed.sql"


def load(name):
    with open(os.path.join(FIX, name)) as fh:
        return json.load(fh)


def q(value):
    """Quote a value as a SQL literal."""
    if value is None:
        return "NULL"
    return "'" + str(value).replace("'", "''") + "'"


def arr(values):
    if not values:
        return "'{}'"
    return "ARRAY[" + ", ".join(q(v) for v in values) + "]::TEXT[]"


def coord(raw):
    # Fixtures carry whitespace-padded coordinate strings (e.g. " -1.610891").
    return float(str(raw).strip())


def basename(path):
    return str(path).rsplit("/", 1)[-1] if path else None


lines = []
w = lines.append

w("-- seed.sql — development seed data for the KsTU SRC platform.")
w("-- Generated from docs/api-fixtures/ by supabase/scripts/gen_seed.py.")
w("--")
w("-- Idempotent: every statement is ON CONFLICT DO NOTHING, so this file is")
w("-- safe to re-run against an existing database.")
w("--")
w("-- Original Laravel primary keys are preserved so that fixture-derived IDs")
w("-- (landmark 48 -> its three places) keep lining up during development.")
w("-- Identity sequences are re-synced at the end of each section.")
w("")
w("BEGIN;")
w("")

# ----------------------------------------------------------------- academics
w("-- =========================================================")
w("-- ACADEMIC HIERARCHY")
w("--")
w("-- Only the three rows the login fixture actually proves exist are seeded")
w("-- here (faculty 1, department 1, program 88 — the account in")
w("-- 01-post-login.json). The full kstu.edu.gh faculty/department/programme")
w("-- tree still has to be scraped and appended; complete-profile onboarding")
w("-- will only offer what this table contains.")
w("-- =========================================================")
w("INSERT INTO public.faculties (id, name) VALUES")
w("  (1, 'Applied Science(FAST)')")
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("INSERT INTO public.departments (id, faculty_id, name) VALUES")
w("  (1, 1, 'Computer Science (COMPSSA)')")
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("INSERT INTO public.programs (id, department_id, name) VALUES")
w("  (88, 1, 'BTech Artificial Intelligence')")
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("SELECT setval(pg_get_serial_sequence('public.faculties',   'id'), GREATEST((SELECT MAX(id) FROM public.faculties),   1));")
w("SELECT setval(pg_get_serial_sequence('public.departments', 'id'), GREATEST((SELECT MAX(id) FROM public.departments), 1));")
w("SELECT setval(pg_get_serial_sequence('public.programs',    'id'), GREATEST((SELECT MAX(id) FROM public.programs),    1));")
w("")

# ---------------------------------------------------------------- landmarks
main = load("07-get-main-campus-landmarks.json")["response"]["campus_landmarks"]["data"]
adako = load("08-get-adako-landmarks.json")["response"]["campus_landmarks"]["data"]
landmarks = sorted(main + adako, key=lambda r: r["id"])

w("-- =========================================================")
w(f"-- CAMPUS LANDMARKS ({len(main)} main campus, {len(adako)} Adako Jachie)")
w("--")
w("-- Coordinates were whitespace-padded strings in the Laravel payloads")
w("-- (e.g. \" -1.610891\"), which forced .trim() hacks in the mobile client.")
w("-- They are parsed to DOUBLE PRECISION here so the client can drop them.")
w("-- `img` holds the R2 object key under landmark_imgs/.")
w("-- =========================================================")
w("INSERT INTO public.campus_landmarks (id, campus_id, name, img, latitude, longitude, status) VALUES")
rows = [
    "  ({}, {}, {}, {}, {}, {}, {})".format(
        r["id"], r["campus_id"], q(r["name"]), q(r.get("img")),
        coord(r["latitude"]), coord(r["longitude"]), r.get("status", 1),
    )
    for r in landmarks
]
w(",\n".join(rows))
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("SELECT setval(pg_get_serial_sequence('public.campus_landmarks', 'id'), GREATEST((SELECT MAX(id) FROM public.campus_landmarks), 1));")
w("")

# ------------------------------------------------------------------- places
places = load("10-get-landmark-places.json")["response"]["data"]
w("-- =========================================================")
w(f"-- LANDMARK PLACES ({len(places)})")
w("--")
w("-- Only landmark 48 (Ashanti Hall) was captured in the fixtures; the other")
w("-- landmarks have no places recorded yet and will be filled in from the")
w("-- admin dashboard.")
w("-- =========================================================")
w("INSERT INTO public.landmark_places (id, landmark_id, name, status) VALUES")
rows = [
    "  ({}, {}, {}, {})".format(
        r["id"], int(r["landmark_id"]), q(r["name"]), r.get("status", 1)
    )
    for r in sorted(places, key=lambda r: r["id"])
]
w(",\n".join(rows))
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("SELECT setval(pg_get_serial_sequence('public.landmark_places', 'id'), GREATEST((SELECT MAX(id) FROM public.landmark_places), 1));")
w("")

# --------------------------------------------------------- application types
sch = load("11-get-scholarship-types.json")["response"]["data"]["data"]
clm = load("13-get-claims-types.json")["response"]["data"]["data"]

w("-- =========================================================")
w("-- SCHOLARSHIP & CLAIM TYPES")
w("--")
w("-- `pdf_file` is rewritten to an R2 key under forms/. The blank PDFs")
w("-- themselves still have to be uploaded to the kstu-src-media bucket —")
w("-- until then these keys resolve to 404 on media.src-kstu.com.")
w("-- =========================================================")
w("INSERT INTO public.scholarship_types (id, name, description, pdf_file, required_document_types, optional_document_types, status) VALUES")
rows = [
    "  ({}, {}, {}, {}, {}, {}, {})".format(
        r["id"], q(r["name"]), q(r.get("description")),
        q("forms/" + basename(r["pdf_file"])) if r.get("pdf_file") else "NULL",
        arr(r.get("required_document_types")), arr(r.get("optional_document_types")),
        r.get("status", 1),
    )
    for r in sch
]
w(",\n".join(rows))
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("INSERT INTO public.claim_types (id, name, description, pdf_file, required_document_types, optional_document_types, status) VALUES")
rows = [
    "  ({}, {}, {}, {}, {}, {}, {})".format(
        r["id"], q(r["name"]), q(r.get("description")),
        q("forms/" + basename(r["pdf_file"])) if r.get("pdf_file") else "NULL",
        arr(r.get("required_document_types")), arr(r.get("optional_document_types")),
        r.get("status", 1),
    )
    for r in clm
]
w(",\n".join(rows))
w("ON CONFLICT (id) DO NOTHING;")
w("")
w("SELECT setval(pg_get_serial_sequence('public.scholarship_types', 'id'), GREATEST((SELECT MAX(id) FROM public.scholarship_types), 1));")
w("SELECT setval(pg_get_serial_sequence('public.claim_types',       'id'), GREATEST((SELECT MAX(id) FROM public.claim_types),       1));")
w("")
w("COMMIT;")
w("")

with open(OUT, "w") as fh:
    fh.write("\n".join(lines))

print(f"wrote {OUT}")
print(f"  faculties/departments/programs: 1/1/1 (incomplete - needs scrape)")
print(f"  campus_landmarks: {len(landmarks)}")
print(f"  landmark_places:  {len(places)}")
print(f"  scholarship_types: {len(sch)}")
print(f"  claim_types:       {len(clm)}")
