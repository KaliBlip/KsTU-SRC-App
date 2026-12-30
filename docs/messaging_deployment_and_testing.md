# Scoped Group Messaging — Deployment & Testing Guide

This guide covers deploying and verifying the 4-tier scoped messaging system (`General`, `Faculty`, `Department`, `Program`), the `program_exec` role + admin approval workflow, R2 media uploads/cleanup, OneSignal chat push notifications, mobile UI (`apps/mobile`), and the web moderation console (`apps/admin`).

---

## 1. Apply the Database Migration

Apply [20261230160000_scoped_group_messaging.sql](../supabase/migrations/20261230160000_scoped_group_messaging.sql), [20261230170000_chat_security_and_scale_hardening.sql](../supabase/migrations/20261230170000_chat_security_and_scale_hardening.sql), and [20261230180000_chat_review_fixes.sql](../supabase/migrations/20261230180000_chat_review_fixes.sql) to your Supabase project:

```bash
supabase db push
```

*(If running SQL manually in the Supabase SQL Editor, execute `20261230160000_scoped_group_messaging.sql`, then `20261230170000_chat_security_and_scale_hardening.sql`, then `20261230180000_chat_review_fixes.sql` in order.)*

### Verify Database State
Run these quick sanity checks in the Supabase SQL Editor:

1. **Auto-provisioned channels exist:**
   ```sql
   SELECT scope, COUNT(*), MIN(posting_mode) AS sample_mode
   FROM public.chat_channels
   GROUP BY scope
   ORDER BY scope;
   ```
   - `general` should have `1` row with `posting_mode = 'executives_only'`.
   - `faculty`, `department`, and `program` should match the row counts in `faculties`, `departments`, and `programs`.

2. **Realtime publication includes chat tables:**
   ```sql
   SELECT tablename
   FROM pg_publication_tables
   WHERE pubname = 'supabase_realtime'
     AND tablename LIKE 'chat_%';
   ```

3. **Restrictive `active_account_required` policy is attached:**
   ```sql
   SELECT tablename, policyname, permissive
   FROM pg_policies
   WHERE schemaname = 'public'
     AND policyname = 'active_account_required'
     AND tablename IN ('chat_channels', 'chat_messages', 'exec_role_requests');
   ```

---

## 2. Deploy Supabase Edge Functions & Secrets

Deploy the updated and newly added Edge Functions:

```bash
supabase functions deploy manage-exec-role
supabase functions deploy r2-presign-upload
supabase functions deploy delete-chat-media
supabase functions deploy send-chat-push
```

### Verify Edge Function Secrets
Confirm these secrets are configured in Supabase Dashboard → Edge Functions → Secrets (or via `supabase secrets list`):

| Secret | Used By | Purpose |
| :--- | :--- | :--- |
| `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | All 4 functions | Auth & privileged DB operations |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME` | `r2-presign-upload`, `delete-chat-media` | Presigned `chat_media/` uploads & cleanup on message delete |
| `R2_PUBLIC_URL` | `r2-presign-upload` | Public media base URL (`https://media.src-kstu.com`) |
| `ONESIGNAL_APP_ID`, `ONESIGNAL_REST_API_KEY` | `send-chat-push` | Targeted, thread-grouped push notifications |
| `ADMIN_PORTAL_URL` | `manage-exec-role` | Invite & password-reset redirect base URL |

---

## 3. Build & Deploy Web Admin Portal (`apps/admin`)

Run typecheck and production static export build from the monorepo root:

```bash
npm run admin:typecheck
npm run admin:build
```

Deploy the static export output (`apps/admin/out/`) to Cloudflare Pages (`admin.src-kstu.com`) via your CI/CD PR workflow targeting `main` (per `AGENTS.md`, open a PR from `feat/scoped-group-messaging` rather than pushing directly to `main`).

---

## 4. Rebuild & Test Mobile Client (`apps/mobile`)

Because `expo-audio` and `expo-video` add native modules and updated permission entries in `apps/mobile/app.json`, **Expo Go cannot run voice notes or video playback**—build a fresh native development or preview build from `apps/mobile/`:

```bash
cd apps/mobile
npx expo-doctor
npx eas-cli@latest build --platform android --profile preview
# or for iOS / development client:
npx eas-cli@latest build --platform ios --profile development
```

---

## 5. End-to-End QA & Verification Checklist

### A. Navigation & Auto-Scoping
- [ ] Sign in as a student with a completed profile (`faculty_id`, `dept_id`, `program_id`).
- [ ] Confirm the bottom pill tab bar shows **Home · Clips · Trending · Chats** (with unread count badge on **Chats**).
- [ ] Confirm **Campus Map** opens cleanly from both the Home Quick Actions card and the Navigation Drawer (`Group Chats` + `Campus Map`).
- [ ] Open **Chats** and confirm the 4 auto-joined rooms appear: **KsTU SRC General**, your **Faculty**, your **Department**, and your **Programme**.

### B. Channel Modes, Slow Mode, & `executives_only` Default
- [ ] Confirm **KsTU SRC General** defaults to `Executives only` (`posting_mode = 'executives_only'`): a regular student sees the read-only notice, while an SRC Exec (`exec`) or Super Admin (`admin`) can post.
- [ ] As an `exec` or `admin`, flip **General** to `Open` with `30s` slow mode (in mobile **Group Settings** or web `/moderation`), then confirm a student can send 1 message and receives a slow-mode wait error if sending again within 30s.
- [ ] Flip **General** to `Locked` and confirm nobody can post.

### C. `program_exec` Nomination, Admin Approval, & Web Moderation Login
- [ ] As a `dept_exec` in `apps/admin` → **Student Directory** (`/academics`), click **Nominate rep** on a student in your department (or submit from mobile Program Group Settings as a `program_exec` / `dept_exec`).
- [ ] Confirm the student does **not** gain `program_exec` privileges until approved.
- [ ] Sign in as `admin` → **Users & roles** (`/handover`), verify the nomination appears under **Pending Program Executive nominations**, and click **Approve**.
- [ ] Sign in to `apps/admin` as that newly approved `program_exec`:
  - [ ] Confirm they automatically redirect to `/moderation`.
  - [ ] Confirm the sidebar only displays **Chat moderation** and accessing other routes (e.g. `/handover`, `/scholarships`, `/announcements`) shows **Access Restricted**.
  - [ ] Confirm they cannot send messages from the web portal (moderation controls only).

### D. Controlled Hierarchy Invites
- [ ] As a `dept_exec` (native manager of a Department chat) or `program_exec`, open **Group Settings → Invite Up** (mobile or `/moderation` → **Invites & mutes**) and invite a `faculty_exec` or `exec` as `Speaker` or `Co-moderator`.
- [ ] Confirm the invited executive now sees and can post in that lower-tier channel with an **Invited Speaker** / **Invited Co-Mod** badge.
- [ ] Remove the invite and confirm the invited executive immediately loses access to that channel.

### E. Content Types, R2 Storage, & Cleanup
- [ ] Send each content type in a test group:
  - [ ] Text message with `@mention` autocomplete and reply quote.
  - [ ] Emoji reaction toggle.
  - [ ] Camera photo & gallery photo (tap to open full-screen zoom).
  - [ ] Short video clip (tap to play inside `VideoView`).
  - [ ] Voice note recorded via `VoiceNoteRecorder` and played inline.
  - [ ] Document (PDF/DOCX) downloaded & opened via native share sheet.
  - [ ] Poll (single/multi-choice) voted on from a second account with live percentage updates.
  - [ ] Shared SRC Announcement card tapping through to `/announcement/[id]`.
- [ ] Delete a media message and verify the R2 object under `chat_media/<channel_id>/` is removed via `delete-chat-media`.

### F. Moderation Reports, Mutes, & Push Notifications
- [ ] Report a test message from a student account.
- [ ] Open `/moderation` → **Flagged reports** as the channel manager (or `admin`) and test **Delete & mute 24h**.
- [ ] Confirm the muted student cannot post and appears under **Muted members**, then click **Unmute** and verify posting resumes.
- [ ] On physical devices (not Expo Go), test OneSignal pushes:
  - [ ] Executive posts & `@mentions` / replies deliver immediately and group under `chat_<channel_id>`.
  - [ ] Tapping the notification opens `/chat/<channel_id>` directly.
  - [ ] Muting notifications in **Group Settings** suppresses pushes for that channel.
