-- 20261230170000_chat_security_and_scale_hardening.sql
-- Audit hardening for 4-tier scoped group messaging:
-- 1. Revoke direct PostgREST INSERT/UPDATE/DELETE on RPC-managed chat tables so
--    callers cannot bypass slow-mode, pinning rules, poll close checks, or
--    published-announcement validation.
-- 2. Validate shared_announcement_id visibility inside send_chat_message().
-- 3. Add partial indexes on profiles for 15k+ student member_count / push fan-out.
-- 4. Add get_chat_push_recipients() (service_role only) to eliminate PostgREST's
--    1,000-row query cap when pushing to General or large Faculties.
-- 5. Keep get_my_chat_channels() scoped to General + user's academic units +
--    active invites (even for admins), while apps/admin moderation RPCs retain
--    governance access.

-- =========================================================
-- 1. PARTIAL INDEXES FOR 15K+ STUDENT SCOPE LOOKUPS
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_profiles_active_completed_faculty
  ON public.profiles (faculty_id)
  WHERE status = 1 AND profile_completed = TRUE;

CREATE INDEX IF NOT EXISTS idx_profiles_active_completed_dept
  ON public.profiles (dept_id)
  WHERE status = 1 AND profile_completed = TRUE;

CREATE INDEX IF NOT EXISTS idx_profiles_active_completed_program
  ON public.profiles (program_id)
  WHERE status = 1 AND profile_completed = TRUE;

-- =========================================================
-- 2. LOCK DOWN DIRECT TABLE MUTATIONS (ALL WRITES VIA RPCS)
-- =========================================================
REVOKE INSERT, UPDATE, DELETE ON public.exec_role_requests FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_channels FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_channel_invites FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_messages FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_poll_votes FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_message_reactions FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_member_states FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_channel_mutes FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.chat_reports FROM authenticated;

DROP POLICY IF EXISTS "cancel_own_pending_exec_role_requests" ON public.exec_role_requests;
DROP POLICY IF EXISTS "manage_chat_channels" ON public.chat_channels;
DROP POLICY IF EXISTS "manage_channel_invites" ON public.chat_channel_invites;
DROP POLICY IF EXISTS "insert_channel_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "update_own_or_managed_messages" ON public.chat_messages;
DROP POLICY IF EXISTS "manage_own_poll_votes" ON public.chat_poll_votes;
DROP POLICY IF EXISTS "manage_own_reactions" ON public.chat_message_reactions;
DROP POLICY IF EXISTS "manage_own_member_states" ON public.chat_member_states;
DROP POLICY IF EXISTS "manage_channel_mutes" ON public.chat_channel_mutes;
DROP POLICY IF EXISTS "insert_own_chat_reports" ON public.chat_reports;
DROP POLICY IF EXISTS "manage_chat_reports" ON public.chat_reports;

-- Safe RPC for cancelling own pending nomination
CREATE OR REPLACE FUNCTION public.cancel_exec_role_request(p_request_id BIGINT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE public.exec_role_requests
  SET status = 'cancelled', updated_at = NOW()
  WHERE id = p_request_id
    AND requested_by = auth.uid()
    AND status = 'pending';

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pending nomination not found or not owned by caller';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_exec_role_request(BIGINT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_exec_role_request(BIGINT) TO authenticated;

-- =========================================================
-- 3. HARDEN send_chat_message(): VALIDATE SHARED ANNOUNCEMENTS
-- =========================================================
CREATE OR REPLACE FUNCTION public.send_chat_message(
  p_channel_id             UUID,
  p_message_type           TEXT DEFAULT 'text',
  p_body                   TEXT DEFAULT '',
  p_reply_to_id            BIGINT DEFAULT NULL,
  p_mentioned_user_ids     UUID[] DEFAULT '{}',
  p_shared_announcement_id BIGINT DEFAULT NULL,
  p_attachments            JSONB DEFAULT '[]'::jsonb,
  p_poll                   JSONB DEFAULT NULL
)
RETURNS TABLE (
  message_id BIGINT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel        RECORD;
  v_caller         RECORD;
  v_is_privileged  BOOLEAN;
  v_last_sent_at   TIMESTAMPTZ;
  v_wait_seconds   INTEGER;
  v_clean_body     TEXT := TRIM(COALESCE(p_body, ''));
  v_msg_id         BIGINT;
  v_created_at     TIMESTAMPTZ;
  v_att            JSONB;
  v_poll_question  TEXT;
  v_poll_options   JSONB;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id, role, status, faculty_id, dept_id
  INTO v_caller
  FROM public.profiles
  WHERE id = auth.uid();

  IF v_caller.id IS NULL OR v_caller.status <> 1 THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  SELECT * INTO v_channel FROM public.chat_channels WHERE id = p_channel_id;
  IF v_channel.id IS NULL THEN
    RAISE EXCEPTION 'Channel not found';
  END IF;

  IF NOT public.can_read_chat_channel(p_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'You do not belong to this channel';
  END IF;

  IF public.is_user_muted_in_channel(p_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'You are currently muted in this channel';
  END IF;

  v_is_privileged :=
    public.is_channel_manager(p_channel_id, auth.uid())
    OR public.has_active_channel_invite(p_channel_id, auth.uid());

  IF v_channel.is_archived OR v_channel.posting_mode = 'locked' THEN
    RAISE EXCEPTION 'This channel is currently locked';
  END IF;

  IF v_channel.posting_mode = 'executives_only' AND NOT v_is_privileged THEN
    RAISE EXCEPTION 'Only channel executives can post in this channel right now';
  END IF;

  IF v_channel.slow_mode_seconds > 0 AND NOT v_is_privileged THEN
    SELECT MAX(m.created_at)
    INTO v_last_sent_at
    FROM public.chat_messages m
    WHERE m.channel_id = p_channel_id
      AND m.sender_id = auth.uid()
      AND m.deleted_at IS NULL;

    IF v_last_sent_at IS NOT NULL THEN
      v_wait_seconds := CEIL(
        v_channel.slow_mode_seconds - EXTRACT(EPOCH FROM (NOW() - v_last_sent_at))
      )::INTEGER;
      IF v_wait_seconds > 0 THEN
        RAISE EXCEPTION 'Slow mode active: please wait % seconds before sending another message', v_wait_seconds;
      END IF;
    END IF;
  END IF;

  IF p_message_type NOT IN ('text', 'image', 'video', 'audio', 'file', 'poll', 'announcement_share') THEN
    RAISE EXCEPTION 'Unsupported message_type';
  END IF;

  IF p_message_type = 'text' AND v_clean_body = '' THEN
    RAISE EXCEPTION 'Message body cannot be empty';
  END IF;

  IF p_message_type IN ('image', 'video', 'audio', 'file')
     AND (p_attachments IS NULL OR jsonb_typeof(p_attachments) <> 'array' OR jsonb_array_length(p_attachments) = 0) THEN
    RAISE EXCEPTION 'Media message requires at least one attachment';
  END IF;

  IF p_message_type = 'poll' THEN
    IF p_poll IS NULL THEN
      RAISE EXCEPTION 'Poll message requires poll definition';
    END IF;
    v_poll_question := TRIM(COALESCE(p_poll->>'question', ''));
    v_poll_options := p_poll->'options';
    IF v_poll_question = '' OR v_poll_options IS NULL OR jsonb_typeof(v_poll_options) <> 'array' OR jsonb_array_length(v_poll_options) < 2 THEN
      RAISE EXCEPTION 'Poll requires a question and at least 2 options';
    END IF;
    IF v_clean_body = '' THEN
      v_clean_body := v_poll_question;
    END IF;
  END IF;

  IF p_message_type = 'announcement_share' THEN
    IF p_shared_announcement_id IS NULL THEN
      RAISE EXCEPTION 'Shared announcement ID is required';
    END IF;
    IF NOT EXISTS (
      SELECT 1
      FROM public.announcements a
      WHERE a.id = p_shared_announcement_id
        AND a.status = 1
        AND (
          a.target_audience = 'all'
          OR v_caller.role IN ('exec', 'admin')
          OR (a.target_audience = 'faculty' AND a.target_faculty_id = v_caller.faculty_id)
          OR (a.target_audience = 'department' AND a.target_dept_id = v_caller.dept_id)
        )
    ) THEN
      RAISE EXCEPTION 'Announcement not found or not accessible';
    END IF;
  END IF;

  IF p_reply_to_id IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.chat_messages rm
      WHERE rm.id = p_reply_to_id AND rm.channel_id = p_channel_id
    ) THEN
      RAISE EXCEPTION 'Reply target does not exist in this channel';
    END IF;
  END IF;

  INSERT INTO public.chat_messages (
    channel_id,
    sender_id,
    message_type,
    body,
    reply_to_id,
    mentioned_user_ids,
    shared_announcement_id
  )
  VALUES (
    p_channel_id,
    auth.uid(),
    p_message_type,
    v_clean_body,
    p_reply_to_id,
    COALESCE(p_mentioned_user_ids, '{}'),
    p_shared_announcement_id
  )
  RETURNING id, chat_messages.created_at INTO v_msg_id, v_created_at;

  IF p_attachments IS NOT NULL AND jsonb_typeof(p_attachments) = 'array' THEN
    FOR v_att IN SELECT * FROM jsonb_array_elements(p_attachments)
    LOOP
      IF COALESCE(v_att->>'r2_key', '') NOT LIKE 'chat_media/' || p_channel_id::TEXT || '/%' THEN
        RAISE EXCEPTION 'Invalid attachment storage key for channel';
      END IF;

      INSERT INTO public.chat_message_attachments (
        message_id,
        r2_key,
        mime_type,
        file_name,
        file_size,
        duration_ms,
        width,
        height,
        thumbnail_r2_key
      )
      VALUES (
        v_msg_id,
        v_att->>'r2_key',
        COALESCE(v_att->>'mime_type', 'application/octet-stream'),
        COALESCE(v_att->>'file_name', 'attachment'),
        COALESCE((v_att->>'file_size')::BIGINT, 0),
        NULLIF(v_att->>'duration_ms', '')::INTEGER,
        NULLIF(v_att->>'width', '')::INTEGER,
        NULLIF(v_att->>'height', '')::INTEGER,
        NULLIF(v_att->>'thumbnail_r2_key', '')
      );
    END LOOP;
  END IF;

  IF p_message_type = 'poll' THEN
    INSERT INTO public.chat_polls (
      message_id,
      question,
      options,
      allow_multiple,
      is_anonymous,
      closes_at
    )
    VALUES (
      v_msg_id,
      v_poll_question,
      v_poll_options,
      COALESCE((p_poll->>'allow_multiple')::BOOLEAN, FALSE),
      COALESCE((p_poll->>'is_anonymous')::BOOLEAN, FALSE),
      NULLIF(p_poll->>'closes_at', '')::TIMESTAMPTZ
    );
  END IF;

  INSERT INTO public.chat_member_states (channel_id, user_id, last_read_message_id, last_read_at, last_active_at)
  VALUES (p_channel_id, auth.uid(), v_msg_id, NOW(), NOW())
  ON CONFLICT (channel_id, user_id)
  DO UPDATE SET
    last_read_message_id = GREATEST(COALESCE(public.chat_member_states.last_read_message_id, 0), EXCLUDED.last_read_message_id),
    last_read_at = NOW(),
    last_active_at = NOW(),
    updated_at = NOW();

  RETURN QUERY SELECT v_msg_id, v_created_at;
END;
$$;

-- =========================================================
-- 4. SCOPE get_my_chat_channels() CLEANLY FOR MOBILE
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_my_chat_channels()
RETURNS TABLE (
  id                   UUID,
  scope                TEXT,
  faculty_id           BIGINT,
  dept_id              BIGINT,
  program_id           BIGINT,
  name                 TEXT,
  description          TEXT,
  posting_mode         TEXT,
  slow_mode_seconds    INTEGER,
  is_archived          BOOLEAN,
  last_message_at      TIMESTAMPTZ,
  last_message_preview TEXT,
  unread_count         BIGINT,
  notification_level   TEXT,
  is_manager           BOOLEAN,
  is_native_manager    BOOLEAN,
  my_invite_role       TEXT,
  is_muted             BOOLEAN,
  mute_expires_at      TIMESTAMPTZ,
  member_count         BIGINT
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH caller AS (
    SELECT id, role, status, profile_completed, faculty_id, dept_id, program_id
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 1
  )
  SELECT
    c.id,
    c.scope,
    c.faculty_id,
    c.dept_id,
    c.program_id,
    c.name,
    c.description,
    c.posting_mode,
    c.slow_mode_seconds,
    c.is_archived,
    c.last_message_at,
    c.last_message_preview,
    (
      SELECT COUNT(*)
      FROM public.chat_messages m
      WHERE m.channel_id = c.id
        AND m.deleted_at IS NULL
        AND m.sender_id <> auth.uid()
        AND m.id > COALESCE(ms.last_read_message_id, 0)
    ) AS unread_count,
    COALESCE(
      ms.notification_level,
      CASE
        WHEN c.scope IN ('general', 'faculty') THEN 'mentions_and_execs'
        ELSE 'all'
      END
    ) AS notification_level,
    public.is_channel_manager(c.id, auth.uid()) AS is_manager,
    public.is_native_channel_manager(c.id, auth.uid()) AS is_native_manager,
    (
      SELECT i.invite_role
      FROM public.chat_channel_invites i
      WHERE i.channel_id = c.id
        AND i.user_id = auth.uid()
        AND i.revoked_at IS NULL
        AND (i.expires_at IS NULL OR i.expires_at > NOW())
      LIMIT 1
    ) AS my_invite_role,
    public.is_user_muted_in_channel(c.id, auth.uid()) AS is_muted,
    (
      SELECT MAX(mu.expires_at)
      FROM public.chat_channel_mutes mu
      WHERE mu.channel_id = c.id
        AND mu.user_id = auth.uid()
        AND mu.lifted_at IS NULL
        AND (mu.expires_at IS NULL OR mu.expires_at > NOW())
    ) AS mute_expires_at,
    (
      SELECT COUNT(*)
      FROM public.profiles p
      WHERE p.status = 1
        AND p.profile_completed = TRUE
        AND (
          c.scope = 'general'
          OR (c.scope = 'faculty'    AND p.faculty_id = c.faculty_id)
          OR (c.scope = 'department' AND p.dept_id = c.dept_id)
          OR (c.scope = 'program'    AND p.program_id = c.program_id)
        )
    ) AS member_count
  FROM public.chat_channels c
  JOIN caller me ON TRUE
  LEFT JOIN public.chat_member_states ms
    ON ms.channel_id = c.id AND ms.user_id = auth.uid()
  WHERE (
    (
      me.profile_completed = TRUE
      AND (
        c.scope = 'general'
        OR (c.scope = 'faculty'    AND me.faculty_id = c.faculty_id)
        OR (c.scope = 'department' AND me.dept_id = c.dept_id)
        OR (c.scope = 'program'    AND me.program_id = c.program_id)
      )
    )
    OR (c.scope = 'general'    AND me.role IN ('exec', 'admin'))
    OR (c.scope = 'faculty'    AND me.role = 'faculty_exec' AND me.faculty_id = c.faculty_id)
    OR (c.scope = 'department' AND me.role = 'dept_exec'    AND me.dept_id = c.dept_id)
    OR (c.scope = 'program'    AND me.role = 'program_exec' AND me.program_id = c.program_id)
    OR public.has_active_channel_invite(c.id, auth.uid())
  )
  ORDER BY
    CASE c.scope
      WHEN 'general' THEN 1
      WHEN 'faculty' THEN 2
      WHEN 'department' THEN 3
      WHEN 'program' THEN 4
      ELSE 5
    END,
    c.name ASC;
$$;

-- =========================================================
-- 5. PUSH RECIPIENT RESOLVER (NO 1,000-ROW CAP, SERVICE_ROLE ONLY)
-- =========================================================
CREATE OR REPLACE FUNCTION public.get_chat_push_recipients(
  p_channel_id   UUID,
  p_sender_id    UUID,
  p_is_exec_post BOOLEAN,
  p_direct_ids   UUID[] DEFAULT '{}',
  p_allow_batch  BOOLEAN DEFAULT TRUE
)
RETURNS TABLE (
  user_id   UUID,
  is_direct BOOLEAN
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH chan AS (
    SELECT id, scope, faculty_id, dept_id, program_id
    FROM public.chat_channels
    WHERE id = p_channel_id
  ),
  eligible_pool AS (
    SELECT p.id AS uid
    FROM public.profiles p
    CROSS JOIN chan c
    WHERE p.status = 1
      AND p.id <> p_sender_id
      AND (
        (
          p.profile_completed = TRUE
          AND (
            c.scope = 'general'
            OR (c.scope = 'faculty'    AND p.faculty_id = c.faculty_id)
            OR (c.scope = 'department' AND p.dept_id = c.dept_id)
            OR (c.scope = 'program'    AND p.program_id = c.program_id)
          )
        )
        OR EXISTS (
          SELECT 1
          FROM public.chat_channel_invites i
          WHERE i.channel_id = c.id
            AND i.user_id = p.id
            AND i.revoked_at IS NULL
            AND (i.expires_at IS NULL OR i.expires_at > NOW())
        )
      )
  )
  SELECT
    ep.uid AS user_id,
    (ep.uid = ANY(COALESCE(p_direct_ids, '{}'))) AS is_direct
  FROM eligible_pool ep
  CROSS JOIN chan c
  LEFT JOIN public.chat_member_states ms
    ON ms.channel_id = c.id AND ms.user_id = ep.uid
  WHERE COALESCE(
      ms.notification_level,
      CASE WHEN c.scope IN ('general', 'faculty') THEN 'mentions_and_execs' ELSE 'all' END
    ) <> 'muted'
    AND (
      ms.last_active_at IS NULL
      OR ms.last_active_at < NOW() - INTERVAL '30 seconds'
    )
    AND (
      ep.uid = ANY(COALESCE(p_direct_ids, '{}'))
      OR (
        p_allow_batch = TRUE
        AND (
          p_is_exec_post = TRUE
          OR COALESCE(
            ms.notification_level,
            CASE WHEN c.scope IN ('general', 'faculty') THEN 'mentions_and_execs' ELSE 'all' END
          ) = 'all'
        )
      )
    );
$$;

REVOKE ALL ON FUNCTION public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN) TO service_role;
