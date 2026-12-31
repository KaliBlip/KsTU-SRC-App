/**
 * Supabase Edge Function: `manage-exec-role`
 *
 * Role & Executive Handover management restricted strictly to `role = 'admin'`:
 * - `invite_exec`: Invites a new executive (or promotes an existing student account)
 *   to `admin`, `exec`, `faculty_exec`, or `dept_exec`, persisting `portfolio`,
 *   `academic_year`, `faculty_id`, `dept_id`, and `permissions` on `public.profiles`.
 * - `update_exec` / `update_role`: Updates an executive's role, scope, portfolio,
 *   academic year, and per-module permissions.
 * - `revoke_exec`: Demotes an executive to `'student'` (`status = 0`), stamping
 *   `revoked_at` and `previous_role` so they remain visible & restorable in `/handover`.
 * - `restore_exec`: Restores a revoked executive to their previous (or specified) role.
 * - `send_password_reset`: Sends a password recovery email to an executive.
 *
 * Enforces Last-Admin Lockout Protection so the final active Super Admin
 * cannot demote or revoke themselves.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { jsonResponse as baseJsonResponse, getCorsHeaders } from '../_shared/cors.ts';

type StaffRole = 'program_exec' | 'dept_exec' | 'faculty_exec' | 'exec' | 'admin';

type HandoverAction =
  | 'invite_exec'
  | 'update_exec'
  | 'update_role'
  | 'revoke_exec'
  | 'restore_exec'
  | 'send_password_reset'
  | 'approve_program_exec_request'
  | 'reject_program_exec_request';

interface ManageExecRequestBody {
  action?: HandoverAction;
  user_id?: string;
  request_id?: number;
  rejection_reason?: string;
  email?: string;
  full_name?: string;
  portfolio?: string;
  academic_year?: string;
  role?: StaffRole;
  faculty_id?: number | null;
  dept_id?: number | null;
  program_id?: number | null;
  exec_level?: string | null;
  permissions?: string[] | null;
  redirect_to?: string;
}

const VALID_EXEC_LEVELS = new Set(['100', '200', '300', '400']);

function normalizeExecLevel(raw?: string | null): string | null {
  const trimmed = (raw || '').trim();
  return VALID_EXEC_LEVELS.has(trimmed) ? trimmed : null;
}

const VALID_STAFF_ROLES = new Set<StaffRole>([
  'program_exec',
  'dept_exec',
  'faculty_exec',
  'exec',
  'admin',
]);

function normalizeStaffRole(raw?: string | null): StaffRole {
  if (raw && VALID_STAFF_ROLES.has(raw as StaffRole)) {
    return raw as StaffRole;
  }
  return 'exec';
}

function defaultPortfolioForRole(role: StaffRole): string {
  switch (role) {
    case 'admin':
      return 'System Super Admin';
    case 'faculty_exec':
      return 'Faculty Executive';
    case 'dept_exec':
      return 'Department Executive';
    case 'program_exec':
      return 'Program Executive';
    case 'exec':
    default:
      return 'SRC Executive Officer';
  }
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  const jsonResponse = (
    body: unknown,
    status = 200,
    extraHeaders: Record<string, string> = {},
  ) => baseJsonResponse(body, status, extraHeaders, req);

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const adminPortalOrigin = (
    Deno.env.get('ADMIN_PORTAL_URL') || 'https://kstu-src-admin.pages.dev'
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
  const { data: callerProfile, error: callerProfileError } = await adminClient
    .from('profiles')
    .select('id, role, status')
    .eq('id', caller.id)
    .single();

  if (
    callerProfileError ||
    !callerProfile ||
    callerProfile.status !== 1 ||
    callerProfile.role !== 'admin'
  ) {
    return jsonResponse(
      { error: 'Super Admin (role = admin) privileges required for Role Management' },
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

  async function countActiveAdmins(): Promise<number> {
    const { count } = await adminClient
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('role', 'admin')
      .eq('status', 1);
    return count ?? 0;
  }

  async function validateScope(
    role: StaffRole,
    facultyId?: number | null,
    deptId?: number | null,
    programId?: number | null,
    execLevel?: string | null,
  ): Promise<string | null> {
    if (role === 'faculty_exec' && !facultyId) {
      return 'Faculty Executive requires a faculty_id assignment.';
    }
    if (role === 'dept_exec' && (!facultyId || !deptId)) {
      return 'Department Executive requires both faculty_id and dept_id assignments.';
    }
    if (role === 'program_exec') {
      if (!facultyId || !deptId || !programId) {
        return 'Program Executive requires faculty_id, dept_id, and program_id assignments.';
      }
      if (!execLevel || !VALID_EXEC_LEVELS.has(execLevel)) {
        return 'Program Executive requires a valid academic level (100, 200, 300, or 400).';
      }
      const { data: prog } = await adminClient
        .from('programs')
        .select('id, level_count')
        .eq('id', programId)
        .maybeSingle();
      if (!prog) {
        return 'Selected programme was not found.';
      }
      const maxLevel = Number(prog.level_count ?? 4) * 100;
      if (Number(execLevel) > maxLevel) {
        return `Level ${execLevel} exceeds the maximum level (${maxLevel}) for this programme.`;
      }
    }
    return null;
  }

  if (action === 'approve_program_exec_request' || action === 'reject_program_exec_request') {
    const requestId = Number(body.request_id);
    if (!Number.isFinite(requestId) || requestId <= 0) {
      return jsonResponse({ error: 'Valid request_id is required' }, 400);
    }

    const { data: reqRow, error: reqErr } = await adminClient
      .from('exec_role_requests')
      .select('*')
      .eq('id', requestId)
      .single();

    if (reqErr || !reqRow) {
      return jsonResponse({ error: 'Nomination request not found' }, 404);
    }

    if (reqRow.status !== 'pending') {
      return jsonResponse({ error: `Nomination is already ${reqRow.status}` }, 409);
    }

    const nowIso = new Date().toISOString();

    if (action === 'reject_program_exec_request') {
      const { error: rejectErr } = await callerClient.rpc(
        'review_exec_role_request',
        {
          p_request_id: requestId,
          p_status: 'rejected',
          p_rejection_reason:
            (body.rejection_reason || '').trim() || 'Declined by administrator',
        },
      );

      if (rejectErr) {
        return jsonResponse({ error: rejectErr.message }, 400);
      }

      return jsonResponse({
        success: true,
        request_id: requestId,
        status: 'rejected',
        message: 'Program Executive nomination rejected.',
      });
    }

    // Approve & promote target student to program_exec atomically via RPC
    const { data: reviewRows, error: approveErr } = await callerClient.rpc(
      'review_exec_role_request',
      {
        p_request_id: requestId,
        p_status: 'approved',
        p_rejection_reason: null,
      },
    );

    if (approveErr) {
      return jsonResponse({ error: approveErr.message }, 400);
    }

    const reviewed = Array.isArray(reviewRows) ? reviewRows[0] : reviewRows;
    const permissions = ['chat_moderation'];
    const resolvedExecLevel = reviewed?.exec_level ?? reqRow.exec_level ?? null;

    const { error: authPromoteErr } = await adminClient.auth.admin.updateUserById(
      reqRow.target_user_id,
      {
        app_metadata: {
          role: 'program_exec',
          portfolio: reviewed?.portfolio ?? reqRow.portfolio,
          academic_year: reviewed?.academic_year ?? reqRow.academic_year,
          faculty_id: reviewed?.faculty_id ?? reqRow.faculty_id,
          dept_id: reviewed?.dept_id ?? reqRow.dept_id,
          program_id: reviewed?.program_id ?? reqRow.program_id,
          exec_level: resolvedExecLevel,
          permissions,
          revoked_exec: false,
        },
      },
    );

    if (authPromoteErr) {
      console.error('[manage-exec-role] Failed to sync auth metadata after approval:', authPromoteErr);
      return jsonResponse({ error: authPromoteErr.message }, 500);
    }

    // Sync permissions & reset any prior revocation flags on profile
    await adminClient
      .from('profiles')
      .update({
        permissions,
        revoked_at: null,
        previous_role: null,
        profile_completed: true,
      })
      .eq('id', reqRow.target_user_id);

    const { data: promotedProfile } = await adminClient
      .from('profiles')
      .select('name')
      .eq('id', reqRow.target_user_id)
      .maybeSingle();

    return jsonResponse({
      success: true,
      request_id: requestId,
      user_id: reqRow.target_user_id,
      status: 'approved',
      message: `Approved ${promotedProfile?.name || 'student'} as ${resolvedExecLevel ? `Level ${resolvedExecLevel} ` : ''}Program Executive.`,
    });
  }

  if (action === 'invite_exec') {
    const email = (body.email || '').trim().toLowerCase();
    const fullName = (body.full_name || '').trim();
    const targetRole = normalizeStaffRole(body.role);
    const facultyId =
      targetRole === 'faculty_exec' || targetRole === 'dept_exec' || targetRole === 'program_exec'
        ? body.faculty_id ?? null
        : null;
    const deptId =
      targetRole === 'dept_exec' || targetRole === 'program_exec'
        ? body.dept_id ?? null
        : null;
    const programId =
      targetRole === 'program_exec' ? body.program_id ?? null : null;
    const execLevel =
      targetRole === 'program_exec' ? normalizeExecLevel(body.exec_level) : null;
    const permissions =
      targetRole === 'exec' && Array.isArray(body.permissions)
        ? body.permissions
        : targetRole === 'program_exec'
          ? ['chat_moderation']
          : null;
    const defaultPort =
      targetRole === 'program_exec' && execLevel
        ? `Level ${execLevel} Program Executive`
        : defaultPortfolioForRole(targetRole);
    const portfolio = (body.portfolio || '').trim() || defaultPort;
    const academicYear = (body.academic_year || '').trim() || '2025/2026';

    if (!email || !fullName) {
      return jsonResponse(
        { error: 'Both email and full_name are required.' },
        400,
      );
    }

    const scopeErr = await validateScope(targetRole, facultyId, deptId, programId, execLevel);
    if (scopeErr) return jsonResponse({ error: scopeErr }, 400);

    const nowIso = new Date().toISOString();

    // Check if a profile with this email already exists (e.g. existing student)
    const { data: existingProfile } = await adminClient
      .from('profiles')
      .select('id, email, name, role, current_level')
      .ilike('email', email)
      .maybeSingle();

    if (existingProfile?.id) {
      await adminClient.auth.admin.updateUserById(existingProfile.id, {
        app_metadata: {
          role: targetRole,
          portfolio,
          academic_year: academicYear,
          faculty_id: facultyId,
          dept_id: deptId,
          program_id: programId,
          exec_level: execLevel,
          permissions,
          revoked_exec: false,
        },
      });

      const { error: promoteErr } = await adminClient
        .from('profiles')
        .update({
          name: fullName || existingProfile.name,
          role: targetRole,
          portfolio,
          academic_year: academicYear,
          faculty_id: facultyId,
          dept_id: deptId,
          program_id: programId,
          exec_level: execLevel,
          current_level: existingProfile.current_level || execLevel,
          permissions,
          status: 1,
          revoked_at: null,
          previous_role: null,
          profile_completed: true,
          updated_at: nowIso,
        })
        .eq('id', existingProfile.id);

      if (promoteErr) {
        return jsonResponse({ error: promoteErr.message }, 500);
      }

      return jsonResponse({
        success: true,
        id: existingProfile.id,
        promoted: true,
        message: `Promoted existing account ${email} to ${targetRole.toUpperCase()}.`,
      });
    }

    // Otherwise send a brand-new Supabase Auth invitation email
    const redirectTo = body.redirect_to || `${adminPortalOrigin}/auth/callback`;
    const { data: inviteData, error: inviteError } =
      await adminClient.auth.admin.inviteUserByEmail(email, {
        data: {
          full_name: fullName,
          name: fullName,
          portfolio,
          academic_year: academicYear,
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

    await adminClient.auth.admin.updateUserById(invitedUserId, {
      app_metadata: {
        role: targetRole,
        portfolio,
        academic_year: academicYear,
        faculty_id: facultyId,
        dept_id: deptId,
        program_id: programId,
        exec_level: execLevel,
        permissions,
        revoked_exec: false,
      },
    });

    await adminClient.from('profiles').upsert(
      {
        id: invitedUserId,
        email,
        name: fullName,
        role: targetRole,
        portfolio,
        academic_year: academicYear,
        faculty_id: facultyId,
        dept_id: deptId,
        program_id: programId,
        exec_level: execLevel,
        current_level: execLevel,
        permissions,
        profile_completed: true,
        status: 1,
        revoked_at: null,
        previous_role: null,
        updated_at: nowIso,
      },
      { onConflict: 'id' },
    );

    return jsonResponse({
      success: true,
      id: invitedUserId,
      message: `Invitation dispatched to ${email} (${targetRole.toUpperCase()}).`,
    });
  }

  // Remaining actions require `user_id`
  const targetUserId = (body.user_id || '').trim();
  if (!targetUserId) {
    return jsonResponse({ error: 'user_id is required for this action' }, 400);
  }

  const { data: targetProfile, error: targetError } = await adminClient
    .from('profiles')
    .select('id, email, name, role, status, previous_role, faculty_id, dept_id, program_id, exec_level, current_level, portfolio, academic_year, permissions')
    .eq('id', targetUserId)
    .single();

  if (targetError || !targetProfile) {
    return jsonResponse({ error: 'Target profile not found' }, 404);
  }

  if (targetUserId === caller.id && action !== 'send_password_reset') {
    return jsonResponse(
      { error: 'You cannot change your own role or access. Ask another Super Admin.' },
      409,
    );
  }

  if (action === 'update_exec' || action === 'update_role') {
    const newRole = normalizeStaffRole(body.role ?? targetProfile.role);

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

    const facultyId =
      newRole === 'faculty_exec' || newRole === 'dept_exec' || newRole === 'program_exec'
        ? (body.faculty_id !== undefined ? body.faculty_id : targetProfile.faculty_id)
        : null;
    const deptId =
      newRole === 'dept_exec' || newRole === 'program_exec'
        ? (body.dept_id !== undefined ? body.dept_id : targetProfile.dept_id)
        : null;
    const programId =
      newRole === 'program_exec'
        ? (body.program_id !== undefined ? body.program_id : targetProfile.program_id)
        : null;
    const execLevel =
      newRole === 'program_exec'
        ? normalizeExecLevel(
            body.exec_level !== undefined
              ? body.exec_level
              : (targetProfile.exec_level ?? targetProfile.current_level),
          )
        : null;

    const scopeErr = await validateScope(newRole, facultyId, deptId, programId, execLevel);
    if (scopeErr) return jsonResponse({ error: scopeErr }, 400);

    const permissions =
      newRole === 'exec'
        ? (body.permissions !== undefined ? body.permissions : targetProfile.permissions)
        : newRole === 'program_exec'
          ? ['chat_moderation']
          : null;
    const defaultPort =
      newRole === 'program_exec' && execLevel
        ? `Level ${execLevel} Program Executive`
        : defaultPortfolioForRole(newRole);
    const portfolio =
      body.portfolio !== undefined
        ? body.portfolio.trim() || defaultPort
        : targetProfile.portfolio || defaultPort;
    const academicYear =
      body.academic_year !== undefined
        ? body.academic_year.trim() || '2025/2026'
        : targetProfile.academic_year || '2025/2026';

    // Caller-scoped so the audit trigger records auth.uid() as the acting admin.
    const { error: updateErr } = await callerClient
      .from('profiles')
      .update({
        name: body.full_name?.trim() || targetProfile.name,
        role: newRole,
        portfolio,
        academic_year: academicYear,
        faculty_id: facultyId,
        dept_id: deptId,
        program_id: programId,
        exec_level: execLevel,
        permissions,
        updated_at: new Date().toISOString(),
      })
      .eq('id', targetUserId);

    if (updateErr) {
      return jsonResponse({ error: updateErr.message }, 500);
    }

    await adminClient.auth.admin.updateUserById(targetUserId, {
      app_metadata: {
        role: newRole,
        portfolio,
        academic_year: academicYear,
        faculty_id: facultyId,
        dept_id: deptId,
        program_id: programId,
        exec_level: execLevel,
        permissions,
      },
    });

    return jsonResponse({
      success: true,
      user_id: targetUserId,
      role: newRole,
      message: `Updated ${targetProfile.name} (${newRole.toUpperCase()}).`,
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

    const priorRole = VALID_STAFF_ROLES.has(targetProfile.role as StaffRole)
      ? targetProfile.role
      : 'exec';
    const isProgramExec = priorRole === 'program_exec';
    const nowIso = new Date().toISOString();

    const { error: revokeErr } = await callerClient
      .from('profiles')
      .update({
        role: 'student',
        previous_role: priorRole,
        revoked_at: nowIso,
        // Keep program_exec student accounts active in the mobile app when
        // stepping down from their representative role.
        status: isProgramExec ? 1 : 0,
        updated_at: nowIso,
      })
      .eq('id', targetUserId);

    if (revokeErr) {
      return jsonResponse({ error: revokeErr.message }, 500);
    }

    const { error: authRevokeErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
      app_metadata: { role: 'student', revoked_exec: true, previous_role: priorRole },
    });

    if (authRevokeErr) {
      return jsonResponse({ error: authRevokeErr.message }, 500);
    }

    return jsonResponse({
      success: true,
      user_id: targetUserId,
      status: 'revoked',
      message: isProgramExec
        ? `Stepped down ${targetProfile.name} from Program Executive back to Student.`
        : `Revoked dashboard access for ${targetProfile.name}.`,
    });
  }

  if (action === 'restore_exec') {
    const restoredRole = normalizeStaffRole(
      body.role ?? targetProfile.previous_role ?? 'exec',
    );
    const nowIso = new Date().toISOString();

    const { error: restoreErr } = await callerClient
      .from('profiles')
      .update({
        role: restoredRole,
        status: 1,
        revoked_at: null,
        updated_at: nowIso,
      })
      .eq('id', targetUserId);

    if (restoreErr) {
      return jsonResponse({ error: restoreErr.message }, 500);
    }

    const { error: authRestoreErr } = await adminClient.auth.admin.updateUserById(targetUserId, {
      app_metadata: { role: restoredRole, revoked_exec: false },
    });

    if (authRestoreErr) {
      return jsonResponse({ error: authRestoreErr.message }, 500);
    }

    return jsonResponse({
      success: true,
      user_id: targetUserId,
      role: restoredRole,
      status: 'active',
      message: `Restored ${targetProfile.name} as ${restoredRole.toUpperCase()}.`,
    });
  }

  if (action === 'send_password_reset') {
    const redirectTo = `${adminPortalOrigin}/reset-password`;
    const { error: resetErr } = await adminClient.auth.resetPasswordForEmail(
      targetProfile.email,
      { redirectTo },
    );
    if (resetErr) {
      return jsonResponse({ error: resetErr.message }, 400);
    }
    return jsonResponse({
      success: true,
      message: `Password reset email dispatched to ${targetProfile.email}.`,
    });
  }

  return jsonResponse({ error: `Unsupported action: ${action}` }, 400);
});
