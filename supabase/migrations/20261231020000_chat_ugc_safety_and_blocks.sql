-- =============================================================================
-- Migration: Apple Guideline 1.2 UGC Safety — User-Level Blocking & Content Filter
-- =============================================================================
-- 1. Adds `public.chat_user_blocks` table with RLS & PostgreSQL 17 GRANTs.
-- 2. Adds `block_chat_user`, `unblock_chat_user`, and `get_my_blocked_users` RPCs.
-- 3. Enforces user-level blocks at the data layer in `chat_messages` RLS,
--    `get_channel_messages()`, and `get_chat_push_recipients()`.
-- 4. Adds server-side objectionable content filtering via `BEFORE INSERT`
--    triggers on `chat_messages` and `chat_polls`.
-- =============================================================================

-- =========================================================
-- 1. USER-LEVEL BLOCKS TABLE & RLS
-- =========================================================
CREATE TABLE IF NOT EXISTS public.chat_user_blocks (
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  reason     TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT chat_user_blocks_no_self CHECK (blocker_id <> blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_chat_user_blocks_blocker
  ON public.chat_user_blocks (blocker_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_chat_user_blocks_blocked
  ON public.chat_user_blocks (blocked_id);

ALTER TABLE public.chat_user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS active_account_required ON public.chat_user_blocks;
CREATE POLICY active_account_required
  ON public.chat_user_blocks
  AS RESTRICTIVE
  FOR ALL TO authenticated
  USING (public.is_active_user())
  WITH CHECK (public.is_active_user());

DROP POLICY IF EXISTS "manage_own_chat_user_blocks" ON public.chat_user_blocks;
CREATE POLICY "manage_own_chat_user_blocks"
  ON public.chat_user_blocks
  FOR ALL TO authenticated
  USING (blocker_id = auth.uid())
  WITH CHECK (blocker_id = auth.uid() AND blocker_id <> blocked_id);

GRANT SELECT, INSERT, DELETE ON public.chat_user_blocks TO authenticated;
GRANT ALL PRIVILEGES ON TABLE public.chat_user_blocks TO service_role;

-- =========================================================
-- 2. BLOCK / UNBLOCK / LIST RPCs
-- =========================================================
CREATE OR REPLACE FUNCTION public.block_chat_user(
  p_blocked_user_id UUID,
  p_reason          TEXT DEFAULT NULL
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  IF p_blocked_user_id IS NULL OR p_blocked_user_id = auth.uid() THEN
    RAISE EXCEPTION 'You cannot block yourself';
  END IF;

  INSERT INTO public.chat_user_blocks (blocker_id, blocked_id, reason)
  VALUES (
    auth.uid(),
    p_blocked_user_id,
    LEFT(TRIM(COALESCE(p_reason, '')), 240)
  )
  ON CONFLICT (blocker_id, blocked_id)
  DO UPDATE SET
    reason = CASE
      WHEN EXCLUDED.reason <> '' THEN EXCLUDED.reason
      ELSE public.chat_user_blocks.reason
    END;
END;
$$;

CREATE OR REPLACE FUNCTION public.unblock_chat_user(
  p_blocked_user_id UUID
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_active_user() THEN
    RAISE EXCEPTION 'Active account required';
  END IF;

  DELETE FROM public.chat_user_blocks
  WHERE blocker_id = auth.uid()
    AND blocked_id = p_blocked_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.get_my_blocked_users()
RETURNS TABLE (
  blocked_user_id UUID,
  name            TEXT,
  user_img        TEXT,
  role            TEXT,
  reason          TEXT,
  created_at      TIMESTAMPTZ
)
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    b.blocked_id AS blocked_user_id,
    p.name,
    p.user_img,
    p.role,
    b.reason,
    b.created_at
  FROM public.chat_user_blocks b
  JOIN public.profiles p ON p.id = b.blocked_id
  WHERE public.is_active_user()
    AND b.blocker_id = auth.uid()
  ORDER BY b.created_at DESC;
$$;

REVOKE ALL ON FUNCTION public.block_chat_user(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.unblock_chat_user(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_my_blocked_users() FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.block_chat_user(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unblock_chat_user(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_blocked_users() TO authenticated;

-- =========================================================
-- 3. ENFORCE BLOCKS AT DATA LAYER (RLS, FEED, PUSH)
-- =========================================================
DROP POLICY IF EXISTS "read_channel_messages" ON public.chat_messages;
CREATE POLICY "read_channel_messages" ON public.chat_messages
  FOR SELECT TO authenticated
  USING (
    public.can_read_chat_channel(channel_id)
    AND NOT EXISTS (
      SELECT 1
      FROM public.chat_user_blocks b
      WHERE b.blocker_id = auth.uid()
        AND b.blocked_id = sender_id
    )
  );

CREATE OR REPLACE FUNCTION public.get_channel_messages(
  p_channel_id UUID,
  p_before_id  BIGINT DEFAULT NULL,
  p_limit      INTEGER DEFAULT 40
)
RETURNS TABLE (
  id                     BIGINT,
  channel_id             UUID,
  sender_id              UUID,
  sender_name            TEXT,
  sender_avatar          TEXT,
  sender_role            TEXT,
  sender_portfolio       TEXT,
  sender_invite_role     TEXT,
  message_type           TEXT,
  body                   TEXT,
  reply_to_id            BIGINT,
  reply_to_preview       JSONB,
  mentioned_user_ids     UUID[],
  shared_announcement_id BIGINT,
  shared_announcement    JSONB,
  is_pinned              BOOLEAN,
  pinned_at              TIMESTAMPTZ,
  deleted_at             TIMESTAMPTZ,
  delete_reason          TEXT,
  created_at             TIMESTAMPTZ,
  attachments            JSONB,
  poll                   JSONB,
  reactions              JSONB
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limit INTEGER := LEAST(GREATEST(COALESCE(p_limit, 40), 1), 100);
BEGIN
  IF NOT public.can_read_chat_channel(p_channel_id, auth.uid()) THEN
    RAISE EXCEPTION 'Access denied to chat channel';
  END IF;

  RETURN QUERY
  SELECT
    m.id,
    m.channel_id,
    m.sender_id,
    sp.name AS sender_name,
    sp.user_img AS sender_avatar,
    sp.role AS sender_role,
    sp.portfolio AS sender_portfolio,
    (
      SELECT i.invite_role
      FROM public.chat_channel_invites i
      WHERE i.channel_id = m.channel_id
        AND i.user_id = m.sender_id
        AND i.revoked_at IS NULL
        AND (i.expires_at IS NULL OR i.expires_at > NOW())
      LIMIT 1
    ) AS sender_invite_role,
    m.message_type,
    CASE WHEN m.deleted_at IS NOT NULL THEN '' ELSE m.body END AS body,
    m.reply_to_id,
    CASE
      WHEN rm.id IS NOT NULL THEN jsonb_build_object(
        'id', rm.id,
        'sender_name', rp.name,
        'message_type', rm.message_type,
        'body', CASE WHEN rm.deleted_at IS NOT NULL THEN 'Message deleted' ELSE LEFT(rm.body, 120) END,
        'deleted', rm.deleted_at IS NOT NULL
      )
      ELSE NULL
    END AS reply_to_preview,
    m.mentioned_user_ids,
    m.shared_announcement_id,
    CASE
      WHEN a.id IS NOT NULL THEN jsonb_build_object(
        'id', a.id,
        'title', a.title,
        'category_id', a.category_id,
        'featured_image_min', a.featured_image_min,
        'created_at', a.created_at
      )
      ELSE NULL
    END AS shared_announcement,
    m.is_pinned,
    m.pinned_at,
    m.deleted_at,
    m.delete_reason,
    m.created_at,
    CASE
      WHEN m.deleted_at IS NOT NULL THEN '[]'::jsonb
      ELSE COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'id', att.id,
              'r2_key', att.r2_key,
              'mime_type', att.mime_type,
              'file_name', att.file_name,
              'file_size', att.file_size,
              'duration_ms', att.duration_ms,
              'width', att.width,
              'height', att.height,
              'thumbnail_r2_key', att.thumbnail_r2_key
            )
            ORDER BY att.id ASC
          )
          FROM public.chat_message_attachments att
          WHERE att.message_id = m.id
        ),
        '[]'::jsonb
      )
    END AS attachments,
    CASE
      WHEN m.deleted_at IS NOT NULL THEN NULL
      ELSE (
        SELECT jsonb_build_object(
          'id', pl.id,
          'question', pl.question,
          'options', pl.options,
          'allow_multiple', pl.allow_multiple,
          'is_anonymous', pl.is_anonymous,
          'closes_at', pl.closes_at,
          'total_votes', (
            SELECT COUNT(*) FROM public.chat_poll_votes v WHERE v.poll_id = pl.id
          ),
          'counts', COALESCE(
            (
              SELECT jsonb_object_agg(vc.option_id, vc.cnt)
              FROM (
                SELECT v.option_id, COUNT(*)::INTEGER AS cnt
                FROM public.chat_poll_votes v
                WHERE v.poll_id = pl.id
                GROUP BY v.option_id
              ) vc
            ),
            '{}'::jsonb
          ),
          'my_votes', COALESCE(
            (
              SELECT jsonb_agg(v.option_id)
              FROM public.chat_poll_votes v
              WHERE v.poll_id = pl.id AND v.user_id = auth.uid()
            ),
            '[]'::jsonb
          )
        )
        FROM public.chat_polls pl
        WHERE pl.message_id = m.id
      )
    END AS poll,
    CASE
      WHEN m.deleted_at IS NOT NULL THEN '[]'::jsonb
      ELSE COALESCE(
        (
          SELECT jsonb_agg(
            jsonb_build_object(
              'emoji', r.emoji,
              'count', r.cnt,
              'reacted_by_me', r.by_me
            )
            ORDER BY r.cnt DESC, r.emoji ASC
          )
          FROM (
            SELECT
              rx.emoji,
              COUNT(*)::INTEGER AS cnt,
              BOOL_OR(rx.user_id = auth.uid()) AS by_me
            FROM public.chat_message_reactions rx
            WHERE rx.message_id = m.id
            GROUP BY rx.emoji
          ) r
        ),
        '[]'::jsonb
      )
    END AS reactions
  FROM public.chat_messages m
  JOIN public.profiles sp ON sp.id = m.sender_id
  LEFT JOIN public.chat_messages rm ON rm.id = m.reply_to_id
  LEFT JOIN public.profiles rp ON rp.id = rm.sender_id
  LEFT JOIN public.announcements a ON a.id = m.shared_announcement_id AND a.status = 1
  WHERE m.channel_id = p_channel_id
    AND (p_before_id IS NULL OR m.id < p_before_id)
    AND NOT EXISTS (
      SELECT 1
      FROM public.chat_user_blocks b
      WHERE b.blocker_id = auth.uid()
        AND b.blocked_id = m.sender_id
    )
  ORDER BY m.id DESC
  LIMIT v_limit;
END;
$$;

-- Exclude users who blocked the sender from receiving push notifications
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
    SELECT id, scope, faculty_id, dept_id, program_id, level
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
      AND NOT EXISTS (
        SELECT 1
        FROM public.chat_user_blocks b
        WHERE b.blocker_id = p.id
          AND b.blocked_id = p_sender_id
      )
      AND (
        (
          p.profile_completed = TRUE
          AND (
            c.scope = 'general'
            OR (c.scope = 'faculty'       AND p.faculty_id = c.faculty_id)
            OR (c.scope = 'department'    AND p.dept_id = c.dept_id)
            OR (c.scope = 'program'       AND p.program_id = c.program_id)
            OR (c.scope = 'program_level' AND p.program_id = c.program_id AND p.current_level = c.level)
          )
        )
        OR public.is_native_channel_manager(c.id, p.id)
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
-- 4. SERVER-SIDE OBJECTIONABLE CONTENT FILTER (GUIDELINE 1.2)
-- =========================================================
CREATE OR REPLACE FUNCTION public.contains_objectionable_content(p_text TEXT)
RETURNS BOOLEAN
LANGUAGE SQL
IMMUTABLE
AS $$
  SELECT COALESCE(p_text, '') ~* '\m(nigger|nigga|faggot|kike|chink|spic|retard|motherfucker|cunt|kill\s+yourself|kys)\M';
$$;

CREATE OR REPLACE FUNCTION public.guard_chat_message_content()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.deleted_at IS NULL AND public.contains_objectionable_content(NEW.body) THEN
    RAISE EXCEPTION 'Message blocked: content violates KsTU SRC Community Guidelines.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_chat_message_content ON public.chat_messages;
CREATE TRIGGER trg_guard_chat_message_content
  BEFORE INSERT OR UPDATE OF body ON public.chat_messages
  FOR EACH ROW EXECUTE FUNCTION public.guard_chat_message_content();

CREATE OR REPLACE FUNCTION public.guard_chat_poll_content()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.contains_objectionable_content(NEW.question)
     OR public.contains_objectionable_content(NEW.options::TEXT) THEN
    RAISE EXCEPTION 'Poll blocked: content violates KsTU SRC Community Guidelines.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_chat_poll_content ON public.chat_polls;
CREATE TRIGGER trg_guard_chat_poll_content
  BEFORE INSERT OR UPDATE OF question, options ON public.chat_polls
  FOR EACH ROW EXECUTE FUNCTION public.guard_chat_poll_content();
