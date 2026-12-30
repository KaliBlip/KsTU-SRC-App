-- =============================================================================
-- Migration: Scoped Group Messaging — Review Hardening & Fixes
-- =============================================================================
-- Addresses security, scale, and correctness findings from code review:
--   1. Explicit service_role GRANTs on all 12 new tables & sequences (PG 17).
--   2. Atomic review_exec_role_request() RPC (fixes Migration 2 REVOKE break).
--   3. Anonymous poll voter privacy in read_chat_poll_votes RLS policy.
--   4. Restore SELECT policy on chat_member_states.
--   5. Scope audit_chat_channels trigger to governance columns only.
--   6. Composite (channel_id, id DESC) indexes on chat_messages.
--   7. Atomic push dispatch claim & throttle RPCs + keyset-paginated
--      get_chat_push_recipients() (eliminates PostgREST 1,000-row cap).
--   8. Harden send_chat_message() (owner prefix on r2_key & thumbnail_r2_key,
--      size/count bounds, shared_announcement_id gated on announcement_share).
--   9. Refresh chat_channels.last_message_preview on delete_chat_message() +
--      active-account checks on delete_chat_message & get_exec_role_requests.
--  10. Validate poll option IDs before deleting votes + mute/archive guards on
--      vote_chat_poll & toggle_message_reaction + hierarchy scope validation on
--      invite_exec_to_channel.
-- =============================================================================

-- =========================================================
-- 1. EXPLICIT service_role GRANTS (PostgreSQL 17 / Supabase Cloud)
-- =========================================================
GRANT ALL PRIVILEGES ON TABLE
  public.exec_role_requests,
  public.chat_channels,
  public.chat_channel_invites,
  public.chat_messages,
  public.chat_message_attachments,
  public.chat_polls,
  public.chat_poll_votes,
  public.chat_message_reactions,
  public.chat_member_states,
  public.chat_channel_mutes,
  public.chat_reports,
  public.chat_push_throttle
TO service_role;

GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;

-- =========================================================
-- 2. ATOMIC review_exec_role_request() RPC (ADMIN-ONLY)
-- =========================================================
DROP POLICY IF EXISTS "admin_manage_exec_role_requests" ON public.exec_role_requests;

CREATE OR REPLACE FUNCTION public.review_exec_role_request(
  p_request_id       BIGINT,
  p_status           TEXT,
  p_rejection_reason TEXT DEFAULT NULL
)
RETURNS TABLE (
  request_id     BIGINT,
  target_user_id UUID,
  requested_role TEXT,
  faculty_id     BIGINT,
  dept_id        BIGINT,
  program_id     BIGINT,
  portfolio      TEXT,
  academic_year  TEXT,
  status         TEXT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req    RECORD;
  v_target RECORD;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only active Super Admins can review executive nominations';
  END IF;

  IF p_status NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid review status';
  END IF;

  SELECT * INTO v_req
  FROM public.exec_role_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF v_req.id IS NULL THEN
    RAISE EXCEPTION 'Nomination request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Nomination request is already %', v_req.status;
  END IF;

  IF p_status = 'approved' THEN
    SELECT id, role, status INTO v_target
    FROM public.profiles
    WHERE id = v_req.target_user_id
    FOR UPDATE;

    IF v_target.id IS NULL OR v_target.status <> 1 THEN
      RAISE EXCEPTION 'Target student account is missing or inactive';
    END IF;

    IF v_target.role <> 'student' THEN
      RAISE EXCEPTION 'Target user already holds role % and cannot be promoted via nomination', v_target.role;
    END IF;

    UPDATE public.profiles
    SET
      role = v_req.requested_role,
      faculty_id = v_req.faculty_id,
      dept_id = v_req.dept_id,
      program_id = v_req.program_id,
      portfolio = v_req.portfolio,
      academic_year = v_req.academic_year,
      status = 1,
      updated_at = NOW()
    WHERE id = v_req.target_user_id;
  END IF;

  UPDATE public.exec_role_requests
  SET
    status = p_status,
    reviewed_by = auth.uid(),
    reviewed_at = NOW(),
    rejection_reason = CASE
      WHEN p_status = 'rejected' THEN COALESCE(NULLIF(TRIM(COALESCE(p_rejection_reason, '')), ''), 'Rejected by Super Admin')
      ELSE NULL
    END,
    updated_at = NOW()
  WHERE id = p_request_id;

  RETURN QUERY
  SELECT
    v_req.id,
    v_req.target_user_id,
    v_req.requested_role,
    v_req.faculty_id,
    v_req.dept_id,
    v_req.program_id,
    v_req.portfolio,
    v_req.academic_year,
    p_status;
END;
$$;

REVOKE ALL ON FUNCTION public.review_exec_role_request(BIGINT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_exec_role_request(BIGINT, TEXT, TEXT) TO authenticated;

-- =========================================================
-- 3. ANONYMOUS POLL PRIVACY + RESTORE chat_member_states SELECT
-- =========================================================
DROP POLICY IF EXISTS "read_chat_poll_votes" ON public.chat_poll_votes;
CREATE POLICY "read_chat_poll_votes"
  ON public.chat_poll_votes
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.chat_polls p
      JOIN public.chat_messages m ON m.id = p.message_id
      WHERE p.id = poll_id
        AND public.can_read_chat_channel(m.channel_id)
        AND (p.is_anonymous = FALSE OR user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "read_own_member_states" ON public.chat_member_states;
CREATE POLICY "read_own_member_states"
  ON public.chat_member_states
  FOR SELECT TO authenticated
  USING (user_id = auth.uid());

-- =========================================================
-- 4. SCOPE audit_chat_channels TRIGGER TO GOVERNANCE COLUMNS
-- =========================================================
DROP TRIGGER IF EXISTS audit_chat_channels ON public.chat_channels;
CREATE TRIGGER audit_chat_channels
  AFTER UPDATE OF name, description, posting_mode, slow_mode_seconds, is_archived
  ON public.chat_channels
  FOR EACH ROW
  WHEN (
    OLD.name IS DISTINCT FROM NEW.name
    OR OLD.description IS DISTINCT FROM NEW.description
    OR OLD.posting_mode IS DISTINCT FROM NEW.posting_mode
    OR OLD.slow_mode_seconds IS DISTINCT FROM NEW.slow_mode_seconds
    OR OLD.is_archived IS DISTINCT FROM NEW.is_archived
  )
  EXECUTE FUNCTION public.record_audit_log();

-- =========================================================
-- 5. COMPOSITE (channel_id, id DESC) INDEXES ON chat_messages
-- =========================================================
CREATE INDEX IF NOT EXISTS idx_chat_messages_channel_id_desc
  ON public.chat_messages (channel_id, id DESC);

CREATE INDEX IF NOT EXISTS idx_chat_messages_channel_id_active_desc
  ON public.chat_messages (channel_id, id DESC)
  WHERE deleted_at IS NULL;

-- =========================================================
-- 6. ATOMIC PUSH DISPATCH CLAIM, THROTTLE & PAGINATED RECIPIENTS
-- =========================================================
ALTER TABLE public.chat_messages
  ADD COLUMN IF NOT EXISTS push_dispatched_at TIMESTAMPTZ;

CREATE OR REPLACE FUNCTION public.claim_chat_push_dispatch(p_message_id BIGINT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_claimed BOOLEAN;
BEGIN
  UPDATE public.chat_messages
  SET push_dispatched_at = NOW()
  WHERE id = p_message_id
    AND deleted_at IS NULL
    AND push_dispatched_at IS NULL
    AND created_at > NOW() - INTERVAL '5 minutes';

  GET DIAGNOSTICS v_claimed = ROW_COUNT;
  RETURN v_claimed;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_chat_push_dispatch(BIGINT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_chat_push_dispatch(BIGINT) TO service_role;

CREATE OR REPLACE FUNCTION public.check_and_update_chat_push_throttle(
  p_channel_id       UUID,
  p_cooldown_seconds INTEGER DEFAULT 120
)
RETURNS TABLE (
  allow_batch   BOOLEAN,
  pending_count INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row      RECORD;
  v_inserted UUID;
  v_allow    BOOLEAN := TRUE;
  v_pending  INTEGER := 0;
BEGIN
  -- Attempt atomic first-time insert for this channel
  INSERT INTO public.chat_push_throttle (channel_id, last_batch_push_at, pending_count)
  VALUES (p_channel_id, NOW(), 0)
  ON CONFLICT (channel_id) DO NOTHING
  RETURNING channel_id INTO v_inserted;

  IF v_inserted IS NOT NULL THEN
    RETURN QUERY SELECT TRUE, 0;
    RETURN;
  END IF;

  SELECT * INTO v_row
  FROM public.chat_push_throttle
  WHERE channel_id = p_channel_id
  FOR UPDATE;

  IF EXTRACT(EPOCH FROM (NOW() - v_row.last_batch_push_at)) < p_cooldown_seconds THEN
    v_allow := FALSE;
    v_pending := COALESCE(v_row.pending_count, 0) + 1;

    UPDATE public.chat_push_throttle
    SET pending_count = v_pending
    WHERE channel_id = p_channel_id;
  ELSE
    v_allow := TRUE;
    v_pending := COALESCE(v_row.pending_count, 0);

    UPDATE public.chat_push_throttle
    SET
      last_batch_push_at = NOW(),
      pending_count = 0
    WHERE channel_id = p_channel_id;
  END IF;

  RETURN QUERY SELECT v_allow, v_pending;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_update_chat_push_throttle(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_update_chat_push_throttle(UUID, INTEGER) TO service_role;

-- Replace 5-arg get_chat_push_recipients with keyset-paginated 7-arg version
DROP FUNCTION IF EXISTS public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN);

CREATE OR REPLACE FUNCTION public.get_chat_push_recipients(
  p_channel_id    UUID,
  p_sender_id     UUID,
  p_is_exec_post  BOOLEAN,
  p_direct_ids    UUID[]  DEFAULT '{}',
  p_allow_batch   BOOLEAN DEFAULT TRUE,
  p_after_user_id UUID    DEFAULT NULL,
  p_limit         INTEGER DEFAULT 1000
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
      AND (p_after_user_id IS NULL OR p.id > p_after_user_id)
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
    )
  ORDER BY ep.uid ASC
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 1000), 1), 1000);
$$;

REVOKE ALL ON FUNCTION public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_chat_push_recipients(UUID, UUID, BOOLEAN, UUID[], BOOLEAN, UUID, INTEGER) TO service_role;

-- =========================================================
-- 7. HARDEN send_chat_message()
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
  v_att_key        TEXT;
  v_thumb_key      TEXT;
  v_owner_prefix   TEXT;
  v_poll_question  TEXT;
  v_poll_options   JSONB;
  v_opt_elem       JSONB;
  v_shared_ann_id  BIGINT := NULL;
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

  IF char_length(v_clean_body) > 4000 THEN
    RAISE EXCEPTION 'Message body exceeds maximum length of 4,000 characters';
  END IF;

  IF COALESCE(array_length(p_mentioned_user_ids, 1), 0) > 50 THEN
    RAISE EXCEPTION 'Too many mentions in a single message (max 50)';
  END IF;

  IF p_message_type = 'text' AND v_clean_body = '' THEN
    RAISE EXCEPTION 'Message body cannot be empty';
  END IF;

  IF p_message_type IN ('image', 'video', 'audio', 'file') THEN
    IF p_attachments IS NULL OR jsonb_typeof(p_attachments) <> 'array' OR jsonb_array_length(p_attachments) = 0 THEN
      RAISE EXCEPTION 'Media message requires at least one attachment';
    END IF;
    IF jsonb_array_length(p_attachments) > 10 THEN
      RAISE EXCEPTION 'Maximum of 10 attachments per message';
    END IF;
  END IF;

  IF p_message_type = 'poll' THEN
    IF p_poll IS NULL THEN
      RAISE EXCEPTION 'Poll message requires poll definition';
    END IF;
    v_poll_question := TRIM(COALESCE(p_poll->>'question', ''));
    v_poll_options := p_poll->'options';
    IF v_poll_question = '' OR char_length(v_poll_question) > 200
       OR v_poll_options IS NULL OR jsonb_typeof(v_poll_options) <> 'array'
       OR jsonb_array_length(v_poll_options) < 2 OR jsonb_array_length(v_poll_options) > 12 THEN
      RAISE EXCEPTION 'Poll requires a question (max 200 chars) and between 2 and 12 options';
    END IF;

    FOR v_opt_elem IN SELECT * FROM jsonb_array_elements(v_poll_options)
    LOOP
      IF TRIM(COALESCE(v_opt_elem->>'id', '')) = '' OR TRIM(COALESCE(v_opt_elem->>'label', '')) = '' THEN
        RAISE EXCEPTION 'Each poll option requires a non-empty id and label';
      END IF;
    END LOOP;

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
    v_shared_ann_id := p_shared_announcement_id;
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
    v_shared_ann_id
  )
  RETURNING id, chat_messages.created_at INTO v_msg_id, v_created_at;

  IF p_message_type IN ('image', 'video', 'audio', 'file')
     AND p_attachments IS NOT NULL AND jsonb_typeof(p_attachments) = 'array' THEN
    v_owner_prefix := 'chat_media/' || p_channel_id::TEXT || '/' || auth.uid()::TEXT || '_';

    FOR v_att IN SELECT * FROM jsonb_array_elements(p_attachments)
    LOOP
      v_att_key := COALESCE(v_att->>'r2_key', '');
      v_thumb_key := NULLIF(TRIM(COALESCE(v_att->>'thumbnail_r2_key', '')), '');

      IF NOT starts_with(v_att_key, v_owner_prefix) OR position('..' IN v_att_key) > 0 THEN
        RAISE EXCEPTION 'Invalid attachment storage key for sender/channel';
      END IF;

      IF v_thumb_key IS NOT NULL
         AND (NOT starts_with(v_thumb_key, v_owner_prefix) OR position('..' IN v_thumb_key) > 0) THEN
        RAISE EXCEPTION 'Invalid thumbnail storage key for sender/channel';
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
        v_att_key,
        COALESCE(v_att->>'mime_type', 'application/octet-stream'),
        COALESCE(v_att->>'file_name', 'attachment'),
        COALESCE((v_att->>'file_size')::BIGINT, 0),
        NULLIF(v_att->>'duration_ms', '')::INTEGER,
        NULLIF(v_att->>'width', '')::INTEGER,
        NULLIF(v_att->>'height', '')::INTEGER,
        v_thumb_key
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
-- 8. REFRESH CHANNEL PREVIEW ON DELETE + ACTIVE-USER GUARDS
-- =========================================================
CREATE OR REPLACE FUNCTION public.delete_chat_message(
  p_message_id BIGINT,
  p_reason     TEXT DEFAULT NULL
)
RETURNS TEXT[]
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_msg     RECORD;
  v_latest  RECORD;
  v_preview TEXT;
  v_r2_keys TEXT[];
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  SELECT * INTO v_msg FROM public.chat_messages WHERE id = p_message_id;
  IF v_msg.id IS NULL THEN
    RAISE EXCEPTION 'Message not found';
  END IF;

  IF v_msg.sender_id <> auth.uid()
     AND NOT public.is_channel_manager(v_msg.channel_id, auth.uid())
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'You do not have permission to delete this message';
  END IF;

  SELECT COALESCE(
    array_agg(k) FILTER (WHERE k IS NOT NULL),
    '{}'::TEXT[]
  )
  INTO v_r2_keys
  FROM (
    SELECT r2_key AS k FROM public.chat_message_attachments WHERE message_id = p_message_id
    UNION ALL
    SELECT thumbnail_r2_key AS k FROM public.chat_message_attachments WHERE message_id = p_message_id
  ) keys;

  UPDATE public.chat_messages
  SET
    deleted_at = COALESCE(deleted_at, NOW()),
    deleted_by = COALESCE(deleted_by, auth.uid()),
    delete_reason = CASE
      WHEN v_msg.sender_id = auth.uid() AND p_reason IS NULL THEN 'Deleted by sender'
      ELSE COALESCE(NULLIF(TRIM(COALESCE(p_reason, '')), ''), 'Removed by moderator')
    END,
    is_pinned = FALSE,
    pinned_at = NULL,
    pinned_by = NULL,
    updated_at = NOW()
  WHERE id = p_message_id;

  -- Recompute channel last_message_at / last_message_preview so deleted text
  -- does not linger in the channel list.
  SELECT m.created_at, m.message_type, m.body
  INTO v_latest
  FROM public.chat_messages m
  WHERE m.channel_id = v_msg.channel_id
    AND m.deleted_at IS NULL
  ORDER BY m.id DESC
  LIMIT 1;

  IF FOUND THEN
    v_preview := CASE v_latest.message_type
      WHEN 'image' THEN COALESCE(NULLIF(TRIM(v_latest.body), ''), 'Photo')
      WHEN 'video' THEN COALESCE(NULLIF(TRIM(v_latest.body), ''), 'Video')
      WHEN 'audio' THEN 'Voice note'
      WHEN 'file' THEN COALESCE(NULLIF(TRIM(v_latest.body), ''), 'Document')
      WHEN 'poll' THEN 'Poll: ' || LEFT(COALESCE(v_latest.body, ''), 90)
      WHEN 'announcement_share' THEN COALESCE(NULLIF(TRIM(v_latest.body), ''), 'Shared an announcement')
      ELSE LEFT(TRIM(v_latest.body), 120)
    END;

    UPDATE public.chat_channels
    SET
      last_message_at = v_latest.created_at,
      last_message_preview = v_preview,
      updated_at = NOW()
    WHERE id = v_msg.channel_id;
  ELSE
    UPDATE public.chat_channels
    SET
      last_message_at = NULL,
      last_message_preview = NULL,
      updated_at = NOW()
    WHERE id = v_msg.channel_id;
  END IF;

  IF v_msg.sender_id <> auth.uid() THEN
    INSERT INTO public.audit_logs (actor_id, table_name, record_id, action, new_data)
    VALUES (
      auth.uid(),
      'chat_messages',
      p_message_id::TEXT,
      'DELETE',
      jsonb_build_object(
        'channel_id', v_msg.channel_id,
        'sender_id', v_msg.sender_id,
        'reason', p_reason
      )
    );
  END IF;

  RETURN v_r2_keys;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_exec_role_requests(p_status TEXT DEFAULT 'all')
RETURNS TABLE (
  id                BIGINT,
  target_user_id    UUID,
  target_name       TEXT,
  target_email      TEXT,
  target_index_no   VARCHAR(20),
  requested_role    TEXT,
  faculty_id        BIGINT,
  faculty_name      TEXT,
  dept_id           BIGINT,
  dept_name         TEXT,
  program_id        BIGINT,
  program_name      TEXT,
  portfolio         TEXT,
  academic_year     TEXT,
  notes             TEXT,
  requested_by      UUID,
  requested_by_name TEXT,
  status            TEXT,
  reviewed_by       UUID,
  reviewed_by_name  TEXT,
  reviewed_at       TIMESTAMPTZ,
  rejection_reason  TEXT,
  created_at        TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    r.id,
    r.target_user_id,
    tp.name AS target_name,
    tp.email::TEXT AS target_email,
    tp.index_no AS target_index_no,
    r.requested_role,
    r.faculty_id,
    f.name AS faculty_name,
    r.dept_id,
    d.name AS dept_name,
    r.program_id,
    pr.name AS program_name,
    r.portfolio,
    r.academic_year,
    r.notes,
    r.requested_by,
    rp.name AS requested_by_name,
    r.status,
    r.reviewed_by,
    rv.name AS reviewed_by_name,
    r.reviewed_at,
    r.rejection_reason,
    r.created_at
  FROM public.exec_role_requests r
  JOIN public.profiles tp ON tp.id = r.target_user_id
  JOIN public.faculties f ON f.id = r.faculty_id
  JOIN public.departments d ON d.id = r.dept_id
  JOIN public.programs pr ON pr.id = r.program_id
  JOIN public.profiles rp ON rp.id = r.requested_by
  LEFT JOIN public.profiles rv ON rv.id = r.reviewed_by
  WHERE public.is_active_user()
    AND (
      public.is_admin()
      OR r.requested_by = auth.uid()
      OR r.target_user_id = auth.uid()
      OR (public.current_user_role() = 'dept_exec' AND r.dept_id = public.current_user_dept_id())
      OR (public.current_user_role() = 'program_exec' AND r.program_id = public.current_user_program_id())
    )
    AND (p_status = 'all' OR r.status = p_status)
  ORDER BY
    CASE WHEN r.status = 'pending' THEN 0 ELSE 1 END,
    r.created_at DESC
  LIMIT 100;
$$;

-- =========================================================
-- 9. HARDEN vote_chat_poll, toggle_message_reaction & invite_exec_to_channel
-- =========================================================
CREATE OR REPLACE FUNCTION public.toggle_message_reaction(
  p_message_id BIGINT,
  p_emoji      TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel_id  UUID;
  v_is_archived BOOLEAN;
  v_existed     BOOLEAN;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  SELECT m.channel_id, c.is_archived
  INTO v_channel_id, v_is_archived
  FROM public.chat_messages m
  JOIN public.chat_channels c ON c.id = m.channel_id
  WHERE m.id = p_message_id AND m.deleted_at IS NULL;

  IF v_channel_id IS NULL OR NOT public.can_read_chat_channel(v_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'Message not accessible';
  END IF;

  IF v_is_archived THEN
    RAISE EXCEPTION 'This channel is archived';
  END IF;

  IF public.is_user_muted_in_channel(v_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'You are currently muted in this channel';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.chat_message_reactions
    WHERE message_id = p_message_id AND user_id = auth.uid() AND emoji = p_emoji
  ) INTO v_existed;

  IF v_existed THEN
    DELETE FROM public.chat_message_reactions
    WHERE message_id = p_message_id AND user_id = auth.uid() AND emoji = p_emoji;
    RETURN FALSE;
  ELSE
    INSERT INTO public.chat_message_reactions (message_id, user_id, emoji)
    VALUES (p_message_id, auth.uid(), p_emoji)
    ON CONFLICT DO NOTHING;
    RETURN TRUE;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.vote_chat_poll(
  p_poll_id    BIGINT,
  p_option_ids TEXT[]
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_poll        RECORD;
  v_channel_id  UUID;
  v_is_archived BOOLEAN;
  v_opt         TEXT;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  SELECT pl.*, m.channel_id, c.is_archived
  INTO v_poll
  FROM public.chat_polls pl
  JOIN public.chat_messages m ON m.id = pl.message_id
  JOIN public.chat_channels c ON c.id = m.channel_id
  WHERE pl.id = p_poll_id AND m.deleted_at IS NULL;

  IF v_poll.id IS NULL THEN
    RAISE EXCEPTION 'Poll not found';
  END IF;

  v_channel_id := v_poll.channel_id;
  v_is_archived := v_poll.is_archived;

  IF NOT public.can_read_chat_channel(v_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'Access denied';
  END IF;

  IF v_is_archived THEN
    RAISE EXCEPTION 'This channel is archived';
  END IF;

  IF public.is_user_muted_in_channel(v_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'You are currently muted in this channel';
  END IF;

  IF v_poll.closes_at IS NOT NULL AND v_poll.closes_at <= NOW() THEN
    RAISE EXCEPTION 'This poll has closed';
  END IF;

  IF NOT v_poll.allow_multiple AND COALESCE(array_length(p_option_ids, 1), 0) > 1 THEN
    RAISE EXCEPTION 'Multiple options are not allowed on this poll';
  END IF;

  -- Validate every supplied option ID BEFORE deleting existing votes
  IF p_option_ids IS NOT NULL THEN
    FOREACH v_opt IN ARRAY p_option_ids
    LOOP
      IF NOT EXISTS (
        SELECT 1
        FROM jsonb_array_elements(v_poll.options) elem
        WHERE elem->>'id' = v_opt
      ) THEN
        RAISE EXCEPTION 'Invalid poll option: %', v_opt;
      END IF;
    END LOOP;
  END IF;

  DELETE FROM public.chat_poll_votes
  WHERE poll_id = p_poll_id AND user_id = auth.uid();

  IF p_option_ids IS NOT NULL THEN
    FOREACH v_opt IN ARRAY p_option_ids
    LOOP
      INSERT INTO public.chat_poll_votes (poll_id, user_id, option_id)
      VALUES (p_poll_id, auth.uid(), v_opt)
      ON CONFLICT DO NOTHING;
    END LOOP;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.invite_exec_to_channel(
  p_channel_id  UUID,
  p_user_id     UUID,
  p_invite_role TEXT DEFAULT 'speaker',
  p_expires_at  TIMESTAMPTZ DEFAULT NULL
)
RETURNS BIGINT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_channel RECORD;
  v_target  RECORD;
  v_id      BIGINT;
  v_valid   BOOLEAN := FALSE;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  IF p_invite_role NOT IN ('speaker', 'co_moderator') THEN
    RAISE EXCEPTION 'Invalid invite role';
  END IF;

  IF NOT public.is_native_channel_manager(p_channel_id, auth.uid()) AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only native channel managers can invite executives up the hierarchy';
  END IF;

  SELECT * INTO v_channel FROM public.chat_channels WHERE id = p_channel_id;
  IF v_channel.id IS NULL THEN
    RAISE EXCEPTION 'Channel not found';
  END IF;

  SELECT id, role, status, faculty_id, dept_id
  INTO v_target
  FROM public.profiles
  WHERE id = p_user_id;

  IF v_target.id IS NULL OR v_target.status <> 1 THEN
    RAISE EXCEPTION 'Target executive must be active';
  END IF;

  IF public.is_native_channel_manager(p_channel_id, p_user_id) THEN
    RAISE EXCEPTION 'User is already a native manager of this channel';
  END IF;

  -- Enforce upward/same-hierarchy scope matching
  IF v_target.role IN ('exec', 'admin') THEN
    v_valid := TRUE;
  ELSIF v_channel.scope = 'program' THEN
    v_valid :=
      (v_target.role = 'dept_exec' AND v_target.dept_id = v_channel.dept_id)
      OR (v_target.role = 'faculty_exec' AND v_target.faculty_id = v_channel.faculty_id);
  ELSIF v_channel.scope = 'department' THEN
    v_valid := (v_target.role = 'faculty_exec' AND v_target.faculty_id = v_channel.faculty_id);
  ELSIF v_channel.scope = 'faculty' THEN
    v_valid := FALSE; -- Only SRC exec / admin can be invited up from faculty
  ELSE
    v_valid := FALSE; -- General channel is top of hierarchy
  END IF;

  IF NOT v_valid THEN
    RAISE EXCEPTION 'Only higher-tier executives in this channel''s hierarchy can be invited';
  END IF;

  INSERT INTO public.chat_channel_invites (channel_id, user_id, invite_role, invited_by, expires_at)
  VALUES (p_channel_id, p_user_id, p_invite_role, auth.uid(), p_expires_at)
  ON CONFLICT (channel_id, user_id) WHERE revoked_at IS NULL
  DO UPDATE SET
    invite_role = EXCLUDED.invite_role,
    invited_by = EXCLUDED.invited_by,
    expires_at = EXCLUDED.expires_at
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;
