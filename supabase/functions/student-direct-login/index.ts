/**
 * Supabase Edge Function: `student-direct-login`
 *
 * Passwordless, OTP-free student sign-in using KsTU institutional email
 * (`<prefix>@kstu.edu.gh`) + Student Index Number.
 *
 * Verification rule:
 * - Email must end with `@kstu.edu.gh`.
 * - The last 6 digits of the email prefix (before `@`) must match the
 *   last 6 digits of the student's index number (e.g.
 *   `sd.dotitiku620003@kstu.edu.gh` <-> `051234567890` -> `620003`).
 *
 * Designed for seamless future replacement by Microsoft Entra SSO:
 * accounts are real `auth.users` + `public.profiles` rows keyed on the
 * student's `@kstu.edu.gh` email, so when Entra SSO is enabled later,
 * Supabase automatically links the `azure` identity to the same profile.
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.48.1';
import { getCorsHeaders, jsonResponse } from '../_shared/cors.ts';

interface DirectLoginBody {
  email?: string;
  index_no?: string;
}

const KSTU_EMAIL_REGEX = /^([a-z0-9._-]+)@kstu\.edu\.gh$/i;

async function deriveDeterministicPassword(
  pepper: string,
  email: string,
  indexNo: string,
): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(pepper),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    enc.encode(`kstu-direct-v1:${email}:${indexNo}`),
  );
  const hex = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `KsTU!${hex.slice(0, 32)}`;
}

const RATE_LIMIT_WINDOW_MS = 60_000;
const MAX_ATTEMPTS_PER_WINDOW = 6;
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = rateLimitMap.get(key);
  if (!entry || now > entry.resetAt) {
    rateLimitMap.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= MAX_ATTEMPTS_PER_WINDOW) {
    return false;
  }
  entry.count += 1;
  return true;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: getCorsHeaders(req) });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405, {}, req);
  }

  const clientIp =
    req.headers.get('cf-connecting-ip') ||
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'anonymous';

  if (!checkRateLimit(`ip:${clientIp}`)) {
    return jsonResponse(
      { error: 'Too many sign-in attempts. Please wait a minute before trying again.' },
      429,
      {},
      req,
    );
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY');
  const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const pepper = Deno.env.get('STUDENT_AUTH_PEPPER')?.trim();

  if (!supabaseUrl || !supabaseAnonKey || !supabaseServiceKey || !pepper) {
    return jsonResponse(
      { error: 'Authentication service not configured' },
      500,
      {},
      req,
    );
  }

  let body: DirectLoginBody;
  try {
    body = (await req.json()) as DirectLoginBody;
  } catch {
    return jsonResponse({ error: 'Invalid JSON request body' }, 400, {}, req);
  }

  const rawEmail = (body.email || '').trim().toLowerCase();
  const email = rawEmail.includes('@') ? rawEmail : `${rawEmail}@kstu.edu.gh`;
  const indexNo = (body.index_no || '').replace(/\s+/g, '').trim();

  const emailMatch = email.match(KSTU_EMAIL_REGEX);
  if (!emailMatch) {
    return jsonResponse(
      { error: 'Please enter a valid @kstu.edu.gh student email address.' },
      400,
      {},
      req,
    );
  }

  if (!checkRateLimit(`email:${email}`)) {
    return jsonResponse(
      { error: 'Too many sign-in attempts. Please wait a minute before trying again.' },
      429,
      {},
      req,
    );
  }

  const emailPrefix = emailMatch[1];
  const emailDigits = emailPrefix.match(/(\d{6})$/)?.[1] || '';
  const indexDigits = indexNo.replace(/\D/g, '');

  if (indexDigits.length < 8) {
    return jsonResponse(
      { error: 'Please enter your complete KsTU student index number.' },
      400,
      {},
      req,
    );
  }

  const indexLast6 = indexDigits.slice(-6);
  if (!emailDigits || emailDigits !== indexLast6) {
    return jsonResponse(
      {
        error: 'Invalid student email or index number.',
      },
      401,
      {},
      req,
    );
  }

  const adminClient = createClient(supabaseUrl, supabaseServiceKey);
  const anonClient = createClient(supabaseUrl, supabaseAnonKey);
  const derivedPassword = await deriveDeterministicPassword(
    pepper,
    email,
    indexDigits,
  );

  // Check if a profile already exists for this email or index number
  const { data: existingProfile } = await adminClient
    .from('profiles')
    .select('id, email, role, index_no, status')
    .ilike('email', email)
    .maybeSingle();

  if (existingProfile) {
    if (existingProfile.role !== 'student') {
      return jsonResponse(
        {
          error:
            'This email belongs to a staff account. Please sign in via the Admin Portal.',
        },
        403,
        {},
        req,
      );
    }

    if (existingProfile.status !== 1) {
      return jsonResponse(
        {
          error:
            'Your student account is currently inactive. Please contact the SRC Office.',
        },
        403,
        {},
        req,
      );
    }

    if (
      existingProfile.index_no &&
      existingProfile.index_no.replace(/\D/g, '') !== indexDigits
    ) {
      return jsonResponse(
        {
          error: 'Invalid student email or index number.',
        },
        401,
        {},
        req,
      );
    }

    // Ensure auth user password matches derived credential (supports accounts created earlier)
    await adminClient.auth.admin.updateUserById(existingProfile.id, {
      password: derivedPassword,
      email_confirm: true,
    });

    if (!existingProfile.index_no) {
      await adminClient
        .from('profiles')
        .update({ index_no: indexDigits, updated_at: new Date().toISOString() })
        .eq('id', existingProfile.id);
    }
  } else {
    // Check if another student already claimed this index number
    const { data: dupIndex } = await adminClient
      .from('profiles')
      .select('id')
      .eq('index_no', indexDigits)
      .maybeSingle();

    if (dupIndex) {
      return jsonResponse(
        {
          error: 'Invalid student email or index number.',
        },
        401,
        {},
        req,
      );
    }

    // Create brand-new student auth user
    const { data: created, error: createErr } =
      await adminClient.auth.admin.createUser({
        email,
        password: derivedPassword,
        email_confirm: true,
        app_metadata: {
          provider: 'email',
          role: 'student',
        },
        user_metadata: {
          full_name: '',
          index_no: indexDigits,
        },
      });

    if (createErr || !created.user) {
      return jsonResponse(
        { error: 'Could not verify student credentials.' },
        400,
        {},
        req,
      );
    }

    const nowIso = new Date().toISOString();
    await adminClient.from('profiles').upsert(
      {
        id: created.user.id,
        email,
        name: '',
        role: 'student',
        index_no: indexDigits,
        profile_completed: false,
        status: 1,
        updated_at: nowIso,
      },
      { onConflict: 'id' },
    );
  }

  // Mint a real Supabase JWT session for the student
  const { data: sessionData, error: signInErr } =
    await anonClient.auth.signInWithPassword({
      email,
      password: derivedPassword,
    });

  if (signInErr || !sessionData.session) {
    return jsonResponse(
      { error: 'Could not start student session.' },
      500,
      {},
      req,
    );
  }

  return jsonResponse(
    {
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
    },
    200,
    {},
    req,
  );
});
