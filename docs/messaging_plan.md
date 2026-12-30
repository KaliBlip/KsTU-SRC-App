# KsTU SRC 4-Tier Messaging Implementation Plan

This plan covers the end-to-end design and phased rollout of the scoped group messaging system across **Supabase**, **Cloudflare R2**, **OneSignal**, **Expo Mobile (`apps/mobile`)**, **Admin Portal (`apps/admin`)**, and **Shared Types (`packages/shared`)**.

---

## 1. Confirmed Product & Governance Decisions

| Area | Decision |
| :--- | :--- |
| **4 Group Tiers** | **General** (all active users), **Faculty** (`faculty_id`), **Department** (`dept_id`), **Program** (`program_id`). |
| **New Role (`program_exec`)** | Added to `profiles.role` alongside `student`, `dept_exec`, `faculty_exec`, `exec`, `admin`. Scoped to `program_id` (plus parent `dept_id` & `faculty_id`). |
| **Appointing `program_exec`** | **Direct** by `admin` in `/handover`, OR **nominated** by `dept_exec` (or `program_exec` handover) via a pending approval request that requires **`admin` approval** before taking effect. |
| **Hierarchy Invites** | Higher-tier execs do **not** automatically have access to lower-tier chats. A channel's manager can **invite** upper-tier execs into the channel (as `speaker` or `co_moderator`) and **remove** them at any time. |
| **Default Launch Modes** | **General** starts in `executives_only` until flipped open by SRC execs/admins. Channel managers can toggle `open`, `executives_only`, `locked`, and `slow_mode_seconds`. |
| **Mobile Navigation** | Replace `Map` in the 4-tab `FloatingPillTabBar` (`Home`, `Clips`, `Trending`, `Chats`); keep `Campus Map` in Home `QUICK_ACTIONS` and the `DrawerContent`; keep the user's Profile Avatar in the Home header. |
| **Admin Web Portal** | **Moderation & governance only** (no message sending from web). `program_exec` gets web login restricted strictly to the **Chat Moderation** module scoped to their program. |
| **Content Types** | Text (with `@mentions` & replies), images, short videos, voice notes, documents/files, polls, announcement shares, emoji reactions, and pinned messages. |

---

## 2. Database Schema & Security (`supabase/migrations/`)

All new `public` tables will enable RLS, include the restrictive `active_account_required` policy (`public.is_active_user()`), and include explicit `GRANT` statements for `authenticated` per `AGENTS.md`.

### A. Role & Profile Hardening
1. Expand `profiles_role_check` to `('student', 'program_exec', 'dept_exec', 'faculty_exec', 'exec', 'admin')`.
2. Add `program_id BIGINT REFERENCES public.programs(id) ON DELETE SET NULL` enforcement in:
   - `public.guard_profile_immutable_cols()`: Lock `program_id` once `profile_completed = TRUE` (for students) and lock `program_id` for `program_exec` (just like `faculty_id` and `dept_id` for `faculty_exec`/`dept_exec`).
   - Add helper `public.current_user_program_id()`.
3. **Nomination Table (`public.exec_role_requests`):**
   - Stores `target_user_id`, `requested_role` (`'program_exec'`), `program_id`, `dept_id`, `faculty_id`, `portfolio`, `academic_year`, `requested_by`, `status` (`'pending' | 'approved' | 'rejected'`), `reviewed_by`, `reviewed_at`, `rejection_reason`.
   - `dept_exec` (for programs in their `dept_id`) and `program_exec` (for their own `program_id`) can insert `pending` requests; only `admin` can approve/reject (via `manage-exec-role` Edge Function, which updates `profiles.role` and logs to `audit_logs`).

### B. Core Messaging Tables
1. **`public.chat_channels`**
   - `id` (`UUID` PK), `scope` (`'general' | 'faculty' | 'department' | 'program'`), `faculty_id`, `dept_id`, `program_id`, `name`, `description`, `posting_mode` (`'open' | 'executives_only' | 'locked'`), `slow_mode_seconds` (`INTEGER DEFAULT 0`), `is_archived` (`BOOLEAN DEFAULT FALSE`), `last_message_at`, `last_message_preview`, `created_at`, `updated_at`.
   - Unique partial indexes on `(scope)` for `general`, `(faculty_id)` for `faculty`, `(dept_id)` for `department`, `(program_id)` for `program`.
   - **Auto-provisioning triggers:** Seed the `'general'` channel + backfill existing faculties/departments/programs, plus `AFTER INSERT` triggers on `faculties`, `departments`, and `programs` so new academic units automatically get a chat channel (with `general` defaulting to `posting_mode = 'executives_only'`).

2. **`public.chat_channel_invites`** (Controlled Hierarchy Override)
   - `id`, `channel_id`, `user_id` (must be an active higher-tier exec: `dept_exec`, `faculty_exec`, `exec`, or `admin`), `invite_role` (`'speaker' | 'co_moderator'`), `invited_by`, `expires_at` (`TIMESTAMPTZ NULL`), `revoked_at` (`TIMESTAMPTZ NULL`), `created_at`.
   - Active invites grant read/write (and `co_moderator` moderation if assigned) until revoked by a native channel manager or expired.

3. **`public.chat_messages`**
   - `id` (`BIGINT` identity PK), `channel_id`, `sender_id`, `message_type` (`'text' | 'image' | 'video' | 'audio' | 'file' | 'poll' | 'announcement_share'`), `body` (`TEXT`), `reply_to_id` (`BIGINT REFERENCES chat_messages(id)`), `mentioned_user_ids` (`UUID[]`), `shared_announcement_id` (`BIGINT REFERENCES announcements(id)`), `is_pinned` (`BOOLEAN DEFAULT FALSE`), `pinned_by`, `pinned_at`, `deleted_at`, `deleted_by`, `delete_reason`, `created_at`, `updated_at`.
   - Indexes on `(channel_id, created_at DESC, id DESC)` and `(channel_id) WHERE is_pinned = TRUE AND deleted_at IS NULL`.

4. **`public.chat_message_attachments`**
   - `id`, `message_id`, `r2_key`, `mime_type`, `file_name`, `file_size`, `duration_ms` (audio/video), `width`, `height`, `thumbnail_r2_key`.

5. **`public.chat_polls` & `public.chat_poll_votes`**
   - `chat_polls`: `message_id`, `question`, `options` (`JSONB` array of `{ id, label }`), `allow_multiple` (`BOOLEAN`), `is_anonymous` (`BOOLEAN`), `closes_at`.
   - `chat_poll_votes`: `(poll_id, user_id, option_id)` PK/unique constraints.

6. **`public.chat_message_reactions`**
   - `(message_id, user_id, emoji)` PK.

7. **`public.chat_member_states`** (Lazy — only created when a user interacts)
   - `(channel_id, user_id)` PK, `last_read_message_id`, `last_read_at`, `notification_level` (`'all' | 'mentions_and_execs' | 'muted'`), `last_active_at` (for active-screen push suppression).

8. **`public.chat_channel_mutes`** (Per-channel moderation sanctions)
   - `id`, `channel_id`, `user_id`, `muted_by`, `reason`, `expires_at` (`NULL` = permanent ban from posting in that channel), `lifted_at`, `lifted_by`, `created_at`.

9. **`public.chat_reports`** (Moderation Queue)
   - `id`, `channel_id`, `message_id`, `reporter_id`, `reason`, `details`, `status` (`'pending' | 'actioned' | 'dismissed'`), `reviewed_by`, `reviewed_at`, `resolution_note`, `created_at`.

### C. SQL Access Control Helpers & Triggers
- `public.can_read_chat_channel(p_channel_id UUID)`: Returns `TRUE` if caller is active (`status = 1 AND profile_completed = TRUE`) and either:
  - Channel is `general`, OR matches caller's `faculty_id` / `dept_id` / `program_id`, OR caller has an active entry in `chat_channel_invites`, OR (for `chat_reports` review) caller is `admin` inspecting a reported message via moderation RPC.
- `public.is_channel_manager(p_channel_id UUID)`: Returns `TRUE` if caller is:
  - `general` -> `exec` or `admin`
  - `faculty` -> `faculty_exec` matching `channel.faculty_id`
  - `department` -> `dept_exec` matching `channel.dept_id`
  - `program` -> `program_exec` matching `channel.program_id`
  - OR has an active `co_moderator` invite in `chat_channel_invites`.
- `public.can_post_in_channel(p_channel_id UUID)`: Checks `can_read_chat_channel`, verifies not actively muted in `chat_channel_mutes`, checks `posting_mode` (`open` vs `executives_only` vs `locked`), and enforces `slow_mode_seconds` for non-managers/non-invited execs.
- **Audit triggers:** Log channel mode/slow-mode changes, hierarchy invites/removals, message moderator deletions, and user mutes/unmutes to `public.audit_logs`.

---

## 3. Realtime, Media (R2), & Professional Push Architecture

### A. Realtime Strategy (15,000+ Students Scale)
- **History & Pagination:** Cursor-based RPC (`get_channel_messages`) and unread-count RPC (`get_my_chat_channels`) so opening the Chats tab loads all 4 user channels + unread counts + latest previews in a single query.
- **Live Messaging:** Use **Supabase Realtime Broadcast** on private/authorized topics (`chat:<channel_id>`) combined with `realtime.send(...)` from a Postgres trigger on `chat_messages` / `chat_message_reactions` / `chat_polls` (or Supabase Realtime Authorization via `realtime.messages` RLS tied to `can_read_chat_channel`). This avoids running per-subscriber Postgres RLS fan-out on 15,000 sockets when a message hits General.
- **Presence / Typing Indicators:** Ephemeral Realtime Broadcast/Presence on `chat:<channel_id>` (throttled typing indicator; disabled or capped on `executives_only` channels).

### B. Media Uploads (`r2-presign-upload` & Cleanup)
- Extend [r2-presign-upload](file:///c:/Users/Admin/Github/KsTU-SRC-App/supabase/functions/r2-presign-upload/index.ts) to allow authenticated students/execs to request presigned URLs for folder `chat_media`:
  - Require `channelId`, verify `can_post_in_channel(channelId)` before issuing URL.
  - Force object key: `chat_media/<channel_id>/<user_id>_<timestamp>_<sanitized_name>`.
  - Validate allowed MIME types (images: `webp/jpeg/png/gif`, video: `mp4/mov`, audio: `m4a/aac/mp3/ogg`, docs: `pdf/doc/docx/xls/xlsx/ppt/pptx/txt/zip`) and max sizes.
- Delete associated R2 objects via `_shared/aws-r2-delete.ts` inside a moderation/delete Edge Function when a message is deleted.

### C. Professional Push Notifications (`send-chat-push`)
1. **Default Notification Preferences:**
   - `general`: defaults to `mentions_and_execs`
   - `faculty`: defaults to `mentions_and_execs`
   - `department` & `program`: default to `all` (user can switch any channel to `all`, `mentions_and_execs`, or `muted`).
2. **Delivery & Cooldown Logic:**
   - **Immediate Push:** Executive broadcasts, pinned messages, exec polls, and direct `@mentions` / replies (`reply_to_id` author).
   - **Batched/Cooldown Push:** Regular student messages in `all`-enabled channels are debounced per channel (e.g., max 1 summary push every 60–90 seconds if multiple messages arrive quickly).
   - **Active-Screen Suppression:** Exclude users whose `chat_member_states.last_active_at` on that channel is within the last 30 seconds.
3. **OneSignal Threading & Deep Linking:**
   - Send with `thread_id: "chat_<channel_id>"` (iOS), `android_group: "chat_<channel_id>"` (Android), and `collapse_id` for bursty student chatter.
   - Extend [push.ts](file:///c:/Users/Admin/Github/KsTU-SRC-App/apps/mobile/src/services/push.ts) to handle `chat_channel_id` + `message_id` and navigate directly to `/(app)/chat/[channelId]`.

---

## 4. Mobile App (`apps/mobile`)

> **Expo SDK 58 Verification:** Before installing audio/video dependencies, inspect `https://docs.expo.dev/versions/v58.0.0/` and install SDK-compatible packages (such as `expo-audio` / `expo-video`) using `npx expo install`.

### Navigation Updates
- Update [(hub)/_layout.tsx](file:///c:/Users/Admin/Github/KsTU-SRC-App/apps/mobile/src/app/(app)/(hub)/_layout.tsx):
  - Replace `map` in the 4-tab `FloatingPillTabBar` with `chats` (`MessageCircle` icon + unread count badge).
  - Keep `map` registered with `href: null` so `/(app)/(hub)/map` continues working seamlessly from Home's `QUICK_ACTIONS` and the Drawer.
- Update [DrawerContent.tsx](file:///c:/Users/Admin/Github/KsTU-SRC-App/apps/mobile/src/components/DrawerContent.tsx):
  - Add `Chats` and `Campus Map` to `CAMPUS_ITEMS`.
- Add stack routes under `(app)/chat/`:
  - `apps/mobile/src/app/(app)/(hub)/chats.tsx` — Channel list showing the student's 4 auto-joined groups (`General`, `Faculty`, `Department`, `Program`) + any groups they are invited to as an executive, with unread badges, posting mode pills (`Execs Only`, `Slow Mode`), and last message previews.
  - `apps/mobile/src/app/(app)/chat/[channelId].tsx` — Chat room (inverted `FlashList`/`FlatList`, pinned messages banner, date dividers, message bubbles with role/invite badges, reply swipe/tap, reactions bar, `@mention` autocomplete, attachment tray for Camera/Gallery/Video/File/Poll, hold-to-record Voice Note bar, real-time typing/connection indicator, and mute/report actions).
  - `apps/mobile/src/app/(app)/chat/[channelId]/settings.tsx` — Channel info, notification preference toggle (`All` / `Mentions & Execs` / `Muted`), members directory, and **Manager Controls** (toggle `open` / `executives_only` / `locked`, slow-mode selector, invite/remove upper-tier execs, view muted users, and `dept_exec` -> nominate `program_exec`).

---

## 5. Admin Portal (`apps/admin`) & Shared Types (`packages/shared`)

1. **`packages/shared/src/index.ts`:**
   - Add `'program_exec'` to `UserRole`, `STAFF_ROLES`, `ROLE_LABELS`.
   - Add `'chat_moderation'` to `AdminModuleKey` & `EXEC_TOGGLEABLE_MODULES`.
   - Update `canAccessModule`: `program_exec` returns `true` **only** for `'overview'` (or straight redirect to `/moderation`) and `'chat_moderation'`.
   - Add `'chat_media'` to `MEDIA_FOLDERS` and export shared chat & moderation interfaces.
2. **Moderation Console (`apps/admin/src/app/(dashboard)/moderation/page.tsx`):**
   - Light-only calm design matching `packages/shared/styles/theme.css` (header, tabs with counts, borderless `shadow-card` surfaces, plain tables, quiet actions).
   - **No message sending UI** on web.
   - Tabs:
     1. **Channels & Modes:** Scoped list of channels managed by (or accessible to) the signed-in executive; toggle `posting_mode`, `slow_mode_seconds`, manage hierarchy invites/removals, view/unpin pinned messages.
     2. **Flagged Reports:** Queue of student-reported messages with actions to *Delete Message & Warn/Mute User* or *Dismiss Report*.
     3. **Muted Users:** Active channel mutes/bans with lift/unmute action.
3. **Users & Roles (`/handover`) + `manage-exec-role` Edge Function:**
   - Support assigning/revoking `program_exec` (with `program_id` selector filtered by faculty -> department -> program).
   - Add a **Pending Program Exec Nominations** tab/section in `/handover` so `admin` can approve or reject `program_exec` nominations submitted by `dept_exec` (or `program_exec` handovers).

---

## 6. Phased Delivery Roadmap

1. **Phase 1 — Foundation & Governance:** Migrations (`program_exec`, `exec_role_requests`, chat schema, auto-provisioning triggers, RLS, RPCs, `GRANT`s), `packages/shared` updates, and `manage-exec-role` updates.
2. **Phase 2 — Media & Push Backend:** Extend `r2-presign-upload` for `chat_media`, add R2 cleanup on delete, build `send-chat-push` Edge Function, and wire `apps/mobile/src/services/push.ts` deep linking.
3. **Phase 3 — Mobile Chat Core:** Replace `Map` tab with `Chats`, add `Chats` + `Campus Map` to Drawer, build `chats.tsx`, `[channelId].tsx` (Realtime Broadcast + text/replies/reactions/pins/mentions/polls), and channel settings/management + hierarchy invite modal.
4. **Phase 4 — Rich Media & Voice Notes:** Verify Expo v58 docs, integrate image/video compression & preview, document picker/viewer, and voice note recording/playback.
5. **Phase 5 — Admin Moderation & Nominations:** Build `/moderation` in `apps/admin`, restrict `program_exec` web login to moderation only, and add the `program_exec` nomination & admin approval flow in `/handover` and mobile.
