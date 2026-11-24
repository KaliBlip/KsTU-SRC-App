# KsTU SRC Connect — Platform Monorepo

Official digital platform for the **Kumasi Technical University Students' Representative Council (KsTU-SRC)**, engineered from the ground up with **100% institutional ownership by the KsTU SRC**.

This monorepo houses the **Expo / React Native mobile application** (`com.kstu.src`), the **Next.js Executive Admin Portal** (`admin.src-kstu.com`), the **Public Web & Legal Portal** (`src-kstu.com`), **Supabase PostgreSQL migrations, RLS policies & Deno Edge Functions**, **Cloudflare Workers & R2 integration**, and full technical & legal documentation.

---

## Architecture Overview

| Layer | Technology Stack | Purpose |
| :--- | :--- | :--- |
| **Mobile App** (`apps/mobile`) | Expo SDK 58 · React Native 0.88 · Expo Router · React Query · Zustand · MMKV / SecureStore | iOS & Android student app (`com.kstu.src`) with biometric app lock, notices, campus news, TikTok clips, academic resources, welfare claims, scholarships & campus map |
| **Admin Portal** (`apps/admin`) | Next.js App Router · TypeScript · Tailwind CSS · Supabase Auth (PKCE) | Role-based executive dashboard for Superadmins, SRC Executives, Faculty Officers (`faculty_exec`), and Department Officers (`dept_exec`) |
| **Public Web** (`apps/web`) | Next.js Static Export · Tailwind CSS | Public landing page, deep-link fallback pages, Privacy Policy & Terms of Service (`src-kstu.com`) |
| **Shared Package** (`packages/shared`) | TypeScript | Shared domain types, role constants, and validation contracts (`@kstu-src/shared`) |
| **Database & Auth** (`supabase/migrations`) | Supabase PostgreSQL 17 · Row-Level Security (RLS) · Security Definer RPCs · Immutable Audit Ledger | Multi-tier RBAC, scoped executive targeting, immutable profile column triggers, and append-only `audit_logs` |
| **Edge Functions** (`supabase/functions`) | Deno Runtime · Web Crypto API · AWS SigV4 | Student authentication, executive role handover/revocation, Cloudflare R2 presigned uploads/downloads, and OneSignal push broadcasts |
| **Edge Workers** (`workers/`) | Cloudflare Workers · Cloudflare R2 | Custom API reverse proxy (`api.src-kstu.com`), OpenGraph deep-link router (`src-kstu.com/a/:id`), KsTU news sync, and TikTok campus clips sync |

---

## Monorepo Layout

```text
.
├── apps/
│   ├── mobile/                       # Expo / React Native mobile client (@kstu-src/mobile)
│   │   ├── plugins/                  # Custom Expo Config Plugins (Android NDK/Gradle memory & ABI optimizations)
│   │   ├── src/
│   │   │   ├── api/                  # Supabase & Edge Function API clients
│   │   │   ├── app/                  # Expo Router screens: (auth), (app)/(hub), applications, resources, profile
│   │   │   ├── components/           # UI primitives, biometric lock overlay, cards & sheets
│   │   │   ├── hooks/                # React Query & domain hooks
│   │   │   ├── lib/                  # Supabase client, SecureStore/MMKV storage, haptics, toast & formatting
│   │   │   └── stores/               # Zustand auth & session stores
│   │   ├── app.json                  # Expo app configuration & native plugin declarations
│   │   └── eas.json                  # EAS Build profiles (development, preview APK/IPA, preview-simulator, production)
│   ├── admin/                        # Next.js Executive Admin Portal (@kstu-src/admin)
│   └── web/                          # Public landing & policy site (@kstu-src/web)
├── packages/
│   └── shared/                       # Shared TypeScript definitions (@kstu-src/shared)
├── supabase/
│   ├── functions/
│   │   ├── _shared/                  # Origin-scoped CORS headers & AWS SigV4 Cloudflare R2 signer
│   │   ├── manage-exec-role/         # Superadmin executive appointment, handover, revocation & restoration
│   │   ├── r2-presign-download/      # Authenticated time-limited presigned GET URLs for private claim/scholarship docs
│   │   ├── r2-presign-upload/        # Authenticated presigned PUT URLs for public media, resources & private buckets
│   │   ├── send-announcement-push/   # Audience-scoped OneSignal push notification dispatcher
│   │   ├── student-direct-login/     # Rate-limited, HMAC-peppered @kstu.edu.gh student direct sign-in
│   │   ├── deno.d.ts                 # Ambient TypeScript declarations for Deno & esm.sh imports
│   │   └── tsconfig.json             # TypeScript configuration for Edge Functions
│   └── migrations/                   # Declarative PostgreSQL schema, RLS policies, RPCs & security hardening
├── workers/
│   ├── api-proxy/                    # Cloudflare Worker reverse proxy (api.src-kstu.com -> Supabase)
│   ├── kstu-news-sync/               # Scheduled worker syncing official kstu.edu.gh news articles
│   ├── share-router/                 # Dynamic OpenGraph & Universal Link / App Link router (/a/:id)
│   └── tiktok-clips-sync/            # Scheduled worker syncing official @kstusrc & @kstu TikTok clips + R2 thumbnails
└── docs/
    ├── legal/                        # Clean-room IP analysis & Executive Briefing Note for SRC & University Legal Counsel
    ├── target-architecture/          # End-to-end Supabase + Microsoft Entra + Cloudflare technical specifications
    └── api-fixtures/                 # Historical schema reference & domain fixtures
```

---

## Core Platform Capabilities

### 1. Student Mobile Application (`apps/mobile`)
- **Institutional Authentication & Onboarding:**
  - **Student Direct Login:** Sign in with a verified `@kstu.edu.gh` institutional email and 10-digit KsTU index number (verifying the trailing 6 digits match and locking the index number against squatting).
  - **Microsoft Entra ID (`@kstu.edu.gh`) OAuth 2.0 PKCE:** Ready for seamless single sign-on linking to the same student profile.
  - **Biometric Session Protection:** Face ID / Touch ID / device passcode lock overlay via `expo-local-authentication` and `WHEN_UNLOCKED_THIS_DEVICE_ONLY` hardware keychain storage.
- **Hub & Campus Feeds:**
  - **SRC Notice Board & Trending News:** Audience-targeted announcements (`all`, `faculty`, `department`) with key moments, likes, read tracking, and deep-link sharing.
  - **Campus Clips (TikTok Reels):** Vertical full-screen video feed featuring official `@kstusrc` and `@kstu` TikTok clips with unmuted autoplay and instant Cloudflare R2 cover thumbnails.
- **Academic Resources & Past Questions:**
  - Searchable repository of past examination papers, course outlines, and lecture materials filtered by faculty, department, programme, and academic level, backed by Cloudflare R2.
- **Student Welfare Claims & Scholarships:**
  - Multi-step digital application flows for SRC scholarships and welfare/medical/bereavement claims with direct-to-R2 encrypted document uploads and real-time status tracking.
- **Interactive Campus Map:**
  - Dual-campus support (**Main Campus** and **Adako Jachie Campus**) with categorized landmarks, sub-places, search, and live walking directions.

### 2. Multi-Tier RBAC & Executive Admin Portal (`apps/admin`)
- **4 Administrative Tiers:**
  - `admin` (**Superadmin / Dean of Students / Electoral Handover Authority**): Full platform oversight, executive appointment/revocation, and immutable security audit log access.
  - `exec` (**Main SRC Executive Officer**): University-wide announcements, welfare claims review, scholarship adjudication, campus map, clips, and resources management.
  - `faculty_exec` (**Faculty Officer**): Scoped strictly to their assigned faculty (`target_faculty_id = current_user_faculty_id()`).
  - `dept_exec` (**Department Officer**): Scoped strictly to their assigned department (`target_dept_id = current_user_dept_id()`).
- **Instant Revocation & Handover:**
  - Revoking an officer sets `status = 0` and records `previous_role` and `revoked_at`. All database RLS helpers (`is_admin()`, `is_staff()`, `is_any_exec()`, `current_user_role()`) and all Edge Functions strictly enforce `status = 1`, immediately terminating access even before JWT expiry.

---

## Getting Started & Common Commands

### Prerequisites
- **Node.js** `>= 20.x` and **npm** `>= 10.x`
- **EAS CLI** (`npm install -g eas-cli`) for cloud iOS/Android builds
- **Supabase CLI** (`npx supabase`) for database migrations and Edge Function deployments

### Installation

```bash
# Install all monorepo workspace dependencies from the root
npm install
```

### Development & Typechecking

```bash
# Start the Expo mobile dev server
npm run mobile

# Run on iOS Simulator or Android Emulator
npm run mobile:ios
npm run mobile:android

# Start the Next.js Admin Portal locally (http://localhost:3000)
npm run admin

# Start the Public Web site locally
npm run web

# Run TypeScript typechecks across mobile, admin, and web workspaces
npm run typecheck

# Typecheck Supabase Edge Functions (Deno declarations)
npx tsc -p supabase/functions/tsconfig.json --noEmit
```

### Building Mobile Binaries (EAS Build)

```bash
# Build an installable Android APK (preview profile, arm64-v8a optimized)
npm run build:apk

# Build an internal iOS device IPA (preview profile)
npm run build:ipa

# Build a production iOS App Store IPA (production profile with autoIncrement)
npm run build:ipa:store

# Submit the latest production iOS build directly to App Store Connect / TestFlight
cd apps/mobile && npx eas-cli submit --platform ios --latest
```

### Deploying Supabase Edge Functions

```bash
# Deploy all 5 Edge Functions to a target Supabase project (<project-ref>)
npx supabase functions deploy --remote=<project-ref> \
  student-direct-login \
  manage-exec-role \
  r2-presign-upload \
  r2-presign-download \
  send-announcement-push
```

Required Edge Function secrets (`npx supabase secrets set --remote=<project-ref>`):
- `STUDENT_AUTH_PEPPER` (256-bit random hex secret for student direct login HMAC derivation)
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`
- `R2_BUCKET_NAME`, `R2_PUBLIC_URL`
- `R2_RESOURCES_BUCKET`, `R2_RESOURCES_PUBLIC_URL`
- `R2_CLAIMS_BUCKET`, `R2_SCHOLARSHIPS_BUCKET`
- `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_API_KEY`

---

## Documentation Index

- **Target Architecture & Migration Specs:** [`docs/target-architecture/README.md`](./docs/target-architecture/README.md)
- **Supabase + Microsoft Entra Auth & Hosting:** [`docs/10-supabase-microsoft-auth-and-hosting.md`](./docs/10-supabase-microsoft-auth-and-hosting.md)
- **Clean-Room IP & Contract Analysis Report:** [`docs/legal/ip_and_contract_analysis_report.md`](./docs/legal/ip_and_contract_analysis_report.md)
- **Executive Briefing Note (SRC President & University Legal Counsel):** [`docs/legal/briefing_note_src_president_and_legal_counsel.md`](./docs/legal/briefing_note_src_president_and_legal_counsel.md)
- **Clean-Room Commissioning, 100% SRC IP Assignment & Custodianship Agreement:** [`docs/legal/src_clean_room_commissioning_and_ip_assignment_agreement.md`](./docs/legal/src_clean_room_commissioning_and_ip_assignment_agreement.md)
- **Formal Notice of Legacy Decommissioning & Act 843 Data Handover (to NextBrain):** [`docs/legal/notice_of_legacy_decommissioning_and_data_handover_nextbrain.md`](./docs/legal/notice_of_legacy_decommissioning_and_data_handover_nextbrain.md)

---

## Ownership & License

Developed for and owned **100% by the Kumasi Technical University Students' Representative Council (KsTU-SRC)**. All rights to the source code, database schemas, and deployment infrastructure are vested in the KsTU SRC.
