/**
 * Supabase Edge Function: `manage-exec-role`
 *
 * Annual SRC Executive Handover & RBAC management tool restricted strictly
 * to `role = 'admin'`:
 * - `invite_exec`: Invites incoming executive or admin via
 *   `supabaseAdmin.auth.admin.inviteUserByEmail` (setting `app_metadata.role`)
 *   and upserts `public.profiles`.
 * - `update_role`: Promotes or demotes a staff member between `'exec'` and `'admin'`.
 * - `revoke_exec`: Demotes an outgoing executive to `'student'` (`status = 0`),
 *   revoking Executive Portal access while preserving historical audit attribution.
 * - `restore_exec`: Re-activates a previously revoked executive account.
 *
 * Enforces the Last-Admin Lockout Protection Guard so the final active Super Admin
 * cannot demote or revoke themselves.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { corsHeaders, jsonResponse } from '../_shared/cors.ts';

type HandoverAction =
  | 'invite_exec'
  | 'update_role'
  | 'revoke_exec'
  | 'restore_exec';

interface ManageExecRequestBody {
  action?: HandoverAction;
  user_id?: string;
  email?: string;
  full_name?: string;
  portfolio?: string;
  academic_year?: string;
  role?: 'exec' | 'admin';
  redirect_to?: string;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const adminPortalOrigin = (
    Deno.env.get('ADMIN_PORTAL_URL') || 'https://admin.src-kstu.com'
  ).replace(/\/+$/, '');

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey) {
    return jsonResponse({ error: 'Supabase environment not configured' }, 500);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return jsonResponse({ error: 'Missing Authorization header' }, 401);
  }

  const callerClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user: caller },
    error: callerError,
  } = await callerClient.auth.getUser();

  if (callerError || !caller) {
    return jsonResponse({ error: 'Invalid or expired session token' }, 401);
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);

  // Verify caller is strictly `role = 'admin'`
  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('id, role, status')
    .eq('id', caller.id)
    .single();

  const callerRole = callerProfile?.role || caller.app_metadata?.role;
  if (callerRole !== 'admin') {
    return jsonResponse(
      { error: 'Super Admin (role = admin) privileges required for Executive Handover' },
      403,
    );
  }

  let body: ManageExecRequestBody;
  try {
    body = (await req.json()) as ManageExecRequestBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400);
  }

  const action = body.action;
  if (!action) {
    return jsonResponse({ error: 'Missing required action field' }, 400);
  }

  // Helper: Count active Super Admins (`role = 'admin' AND status = 1`)
  async function countActiveAdmins(): Promise<number> {
    const { count } = await adminClient
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin')
      .eq('status', 1);
    return count ?? 0;
  }

  if (action === 'invite_exec') {
    const email = (body.email || '').trim().toLowerCase();
    const fullName = (body.full_name || '').trim();
    const targetRole: 'exec' | 'admin' =
      body.role === 'admin' ? 'admin' : 'exec';

    if (!email || !fullName) {
      return jsonResponse(
        { error: 'Both email and full_name are required for invite_exec' },
        400,
      );
    }

    const redirectTo =
      body.redirect_to || `${adminPortalOrigin}/auth/callback`;

    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, {
        data: {
          full_name: fullName,
          name: fullName,
          portfolio: body.portfolio || 'SRC Executive Officer',
          academic_year: body.academic_year || '2025/2026',
        },
        redirectTo,
      });

    if (inviteError || !inviteData.user) {
      return jsonResponse(
        {
          error:
            inviteError?.message ||
            'Failed to send Supabase Auth invitation email',
        },
        400,
      );
    }

    const invitedUserId = inviteData.user.id;

    // Stamp role in app_metadata so handle_auth_user_sync trigger and JWT claims reflect it
    await adminClient.auth.admin.updateUserById(invitedUserId, {
      app_metadata: {
        role: targetRole,
        portfolio: body.portfolio || 'SRC Executive Officer',
        academic_year: body.academic_year || '2025/2026',
      },
    });

    const nowIso = new Date().toISOString();
    await adminClient.from('profiles').upsert(
      {
        id: invitedUserId,
        email,
        name: fullName,
        role: targetRole,
        profile_completed: true,
        status: 1,
        updated_at: nowIso,
      },
      { onConflict: 'id' },
    );

    return jsonResponse({
      id: invitedUserId,
      full_name: fullName,
      email,
      portfolio: body.portfolio || 'SRC Executive Officer',
      academic_year: body.academic_year || '2025/2026',
      role: targetRole,
      status: 'invited',
      last_sign_in_at: null,
      created_at: inviteData.user.created_at || nowIso,
    });
  }

  // Remaining actions require `user_id`
  const targetUserId = (body.user_id || '').trim();
  if (!targetUserId) {
    return jsonResponse({ error: 'user_id is required for this action' }, 400);
  }

  const { data: targetProfile, error: targetError } = await adminClient
    .from('profiles')
    .select('id, email, name, role, status')
    .eq('id', targetUserId)
    .single();

  if (targetError || !targetProfile) {
    return jsonResponse({ error: 'Target profile not found' }, 404);
  }

  if (targetUserId === caller.id) {
    return jsonResponse(
      { error: 'You cannot change your own role or access. Ask another Super Admin.' },
      409,
    );
  }

  if (action === 'update_role') {
    const newRole: 'exec' | 'admin' =
      body.role === 'admin' ? 'admin' : 'exec';

    if (targetProfile.role === 'admin' && newRole !== 'admin') {
      const activeAdmins = await countActiveAdmins();
      if (activeAdmins <= 1) {
        return jsonResponse(
          {
            error:
              'Lockout Protection: Cannot downgrade the last active Super Admin.',
          },
          409,
        );
      }
    }

    // Caller-scoped so the audit trigger records auth.uid() as the acting admin.
    const { error: updateErr } = await callerClient
      .from('profiles')
      .update({ role: newRole, updated_at: new Date().toISOString() })
      .eq('id', targetUserId);

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500);
    }

    await adminClient.auth.admin.updateUserById(targetUserId, {
      app_metadata: { role: newRole },
    });

    return jsonResponse({
      success: true,
      user_id: targetUserId,
      role: newRole,
    });
  }

  if (action === 'revoke_exec') {
    if (targetProfile.role === 'admin' && targetProfile.status === 1) {
      const activeAdmins = await countActiveAdmins();
      if (activeAdmins <= 1) {
        return jsonResponse(
          {
            error:
              'Lockout Protection: Cannot revoke the last active Super Admin. Promote another executive to Admin first.',
          },
          409,
        );
      }
    }

    const { error: revokeErr } = await callerClient
      .from('profiles')
      .update({
        role: 'student',
        status: 0,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId);

    if (revokeErr) {
      return jsonResponse({ error: revokeErr.message }, 500);
    }

    await adminClient.auth.admin.updateUserById(targetUserId, {
      app_metadata: { role: 'student', revoked_exec: true },
    });

    return jsonResponse({
      success: true,
      user_id: targetUserId,
      status: 'revoked',
    });
  }

  if (action === 'restore_exec') {
    const restoredRole: 'exec' | 'admin' =
      body.role === 'admin' ? 'admin' : 'exec';

    const { error: restoreErr } = await callerClient
      .from('profiles')
      .update({
        role: restoredRole,
        status: 1,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId);

    if (restoreErr) {
      return jsonResponse({ error: restoreErr.message }, 500);
    }

    await adminClient.auth.admin.updateUserById(targetUserId, {
      app_metadata: { role: restoredRole, revoked_exec: false },
    });

    return jsonResponse({
      success: true,
      user_id: targetUserId,
      role: restoredRole,
      status: 'active',
    });
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
});
