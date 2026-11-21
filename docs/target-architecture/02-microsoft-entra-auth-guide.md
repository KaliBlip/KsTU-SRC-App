# 02 — Split Authentication Guide (Microsoft Entra Mobile + Supabase Email Admin)

> **Goal:**
> - **Mobile App (`apps/mobile`):** **Microsoft Entra ID (`kstu.edu.gh` single-tenant OAuth)** so only verified KsTU students & staff can sign in, with zero password management.
> - **Admin Dashboard (`admin.src-kstu.com`):** **Supabase Auth (invite-only Email/Password + optional TOTP MFA)** so SRC executives and admins can access the portal immediately without waiting on Azure AD config or sharing `kstu.edu.gh` student credentials.

---

## 1. End-to-End Authentication Architecture

```mermaid
sequenceDiagram
    participant MOB as Mobile App (apps/mobile)
    participant MS as Microsoft Entra ID<br/>(kstu.edu.gh tenant)
    participant ADM as Admin Web (admin.src-kstu.com)
    participant PX as api.src-kstu.com<br/>(CF Worker / Custom Domain)
    participant GT as Supabase GoTrue Auth
    participant PG as public.profiles (Postgres)

    rect rgb(235, 245, 255)
        Note over MOB,PG: Mobile Flow (Microsoft Entra SSO — Student)
        MOB->>PX: Initiate OAuth PKCE (azure)
        PX->>MS: Redirect /authorize?scope=openid+profile+email
        MS-->>MS: User authenticates with @kstu.edu.gh + MFA
        MS-->>PX: GET /auth/v1/callback?code=...
        PX->>GT: Exchange code -> verify id_token
        GT->>PG: Trigger checks provider='azure' & @kstu.edu.gh -> role='student'
        GT-->>MOB: Redirect kstusrc://auth/callback?code=...
        MOB->>PX: exchangeCodeForSession(code) -> App JWT + Refresh Token
    end

    rect rgb(245, 243, 255)
        Note over ADM,PG: Admin Flow (Supabase Invite-Only Email + Password + MFA)
        ADM->>PX: signInWithPassword({ email, password }) (+ TOTP verify if enabled)
        PX->>GT: Validate credentials (public email signups are OFF)
        GT-->>ADM: App JWT + Refresh Token
        ADM->>PG: Check profiles.role IN ('exec', 'admin')
    end
```

---

## 2. Microsoft Azure App Registration Setup (Coordinate with KsTU ICT)

Ask KsTU's Directorate of ICT (or an admin with `Cloud Application Administrator` role on `kstu.edu.gh`) to create **one** App Registration:

| Setting | Value |
|---|---|
| **Display Name** | `KsTU SRC Mobile App` |
| **Supported account types** | **Accounts in this organizational directory only (`kstu.edu.gh` — Single tenant)** |
| **Redirect URI (Platform: Web)** | `https://api.src-kstu.com/auth/v1/callback` |
| **API Permissions (Delegated)** | `User.Read`, `openid`, `profile`, `email` *(do NOT request Mail, Files, or Calendar — keeping scopes minimal makes ICT approval fast)* |
| **Admin Consent** | Grant tenant-wide admin consent for the above 4 basic scopes so students never hit **`AADSTS90094`** (*"Need admin approval"*) |
| **Credentials** | Generate Client Secret (24-month expiry; set calendar reminder for incoming SRC team to rotate) |

**Deliverables needed from ICT:**
1. **Application (Client) ID** (`AZURE_CLIENT_ID`)
2. **Client Secret Value** (`AZURE_CLIENT_SECRET`)
3. **Directory (Tenant) ID** (`KSTU_TENANT_ID` — GUID, verifiable via `https://login.microsoftonline.com/kstu.edu.gh/v2.0/.well-known/openid-configuration`)

> [!IMPORTANT]
> Confirm with KsTU ICT whether students also use any subdomain UPN (e.g. `@st.kstu.edu.gh`) in addition to `@kstu.edu.gh` before writing the domain regex below. In production fixture `01-post-login.json`, student email is `sd.kfrimpong620003@kstu.edu.gh`.

---

## 3. Supabase Auth Configuration

1. Under **Authentication → Providers → Azure** (Mobile SSO):
   - **Azure Enabled:** `ON`
   - **Client ID:** `<AZURE_CLIENT_ID>`
   - **Client Secret:** `<AZURE_CLIENT_SECRET>`
   - **Azure Tenant URL:** `https://login.microsoftonline.com/<KSTU_TENANT_ID>`
2. Under **Authentication → Providers → Email** (Admin Dashboard):
   - **Enable Email Provider:** `ON`
   - **Enable Email Signup:** **`OFF`** *(CRITICAL: blocks public self-registration while still letting invited admins sign in via `signInWithPassword`!)*
   - **Global `Allow new users to sign up`:** **`ON`** *(must stay ON so first-time `@kstu.edu.gh` students signing in with Microsoft Azure OAuth are auto-provisioned).*
   - Optional (recommended): Enable **App Authenticator (TOTP) MFA** under **Authentication → Multi-Factor** for executive accounts.
3. Under **Authentication → URL Configuration**:
   - **Site URL:** `https://src-kstu.com`
   - **Additional Redirect URLs:**
     - `kstusrc://auth/callback` (mobile OAuth redirect)
     - `https://admin.src-kstu.com/**` (admin invite acceptance & password reset links)
     - `http://localhost:3000/**` (local admin dev)

---

## 4. Database-Level Guardrails (`0004_auth_hooks_and_sync.sql`)

Enforce provider-aware validation and sync `auth.users` → `public.profiles` inside Postgres:

### 4.1 Provider-Aware Auto-Sync Trigger (`auth.users` → `public.profiles`)

```sql
CREATE OR REPLACE FUNCTION public.handle_auth_user_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_provider TEXT;
  v_email    TEXT;
  v_oid      UUID;
  v_tid      UUID;
  v_name     TEXT;
  v_role     TEXT;
BEGIN
  v_provider := LOWER(COALESCE(NEW.raw_app_meta_data->>'provider', ''));
  v_email    := LOWER(COALESCE(NEW.email, ''));
  v_name     := COALESCE(
    NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
    NULLIF(NEW.raw_user_meta_data->>'name', ''),
    SPLIT_PART(v_email, '@', 1)
  );

  IF v_provider = 'azure' THEN
    -- Mobile student SSO: strictly enforce @kstu.edu.gh and lock role to 'student'
    IF v_email !~ '^[^@]+@([a-z0-9-]+\.)?kstu\.edu\.gh$' THEN
      RAISE EXCEPTION 'Only kstu.edu.gh Microsoft accounts are permitted';
    END IF;

    v_oid := NULLIF(COALESCE(
      NEW.raw_user_meta_data->>'provider_id',
      NEW.raw_user_meta_data->>'oid',
      NEW.raw_user_meta_data->>'sub'
    ), '')::UUID;

    v_tid := NULLIF(NEW.raw_user_meta_data->>'tid', '')::UUID;

    INSERT INTO public.profiles (id, microsoft_oid, microsoft_tid, email, name, role)
    VALUES (NEW.id, v_oid, v_tid, v_email, v_name, 'student')
    ON CONFLICT (id) DO UPDATE
    SET email         = EXCLUDED.email,
        name          = COALESCE(NULLIF(EXCLUDED.name, ''), public.profiles.name),
        microsoft_oid = COALESCE(EXCLUDED.microsoft_oid, public.profiles.microsoft_oid),
        microsoft_tid = COALESCE(EXCLUDED.microsoft_tid, public.profiles.microsoft_tid),
        last_seen     = NOW();

  ELSIF v_provider = 'email' THEN
    -- Admin / Reviewer accounts (created invite-only via Dashboard or Service Role Edge Function)
    v_role := COALESCE(NEW.raw_app_meta_data->>'role', 'student');
    IF v_role NOT IN ('student', 'exec', 'admin') THEN
      v_role := 'student';
    END IF;

    INSERT INTO public.profiles (id, email, name, role, profile_completed)
    VALUES (NEW.id, v_email, v_name, v_role, TRUE)
    ON CONFLICT (id) DO UPDATE
    SET email     = EXCLUDED.email,
        last_seen = NOW();
  ELSE
    RAISE EXCEPTION 'Unsupported auth provider: %', v_provider;
  END IF;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created_or_updated
  AFTER INSERT OR UPDATE ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_auth_user_sync();
```

*(Optionally, attach a Supabase **Before User Created Auth Hook** Edge Function for the exact same `provider = 'azure'` domain check so blocked sign-in attempts fail before any row touches `auth.users`.)*

---

## 5. How Both Clients Handle Auth

### 5.1 Mobile App (`apps/mobile`)
1. User taps **"Sign in with KsTU Microsoft"** on [login.tsx](file:///Users/kaliblip/Developer/KsTU%20SRC/src_kstu_rn/apps/mobile/src/app/%28auth%29/login.tsx).
2. App invokes `supabase.auth.signInWithOAuth({ provider: 'azure', options: { redirectTo: 'kstusrc://auth/callback', scopes: 'openid profile email', skipBrowserRedirect: true } })`, opens the URL via `expo-web-browser`, and exchanges the returned `code` with `exchangeCodeForSession(code)`.
3. App queries `public.profiles` for `auth.uid()`.
4. **Routing gate:**
   - If `profile.profile_completed === false`: route to `/(auth)/complete-profile` to collect `index_no`, `faculty_id`, `dept_id`, `program_id`, `current_level`, `current_sem`, `yr_of_admission`, `yr_of_completion`, `phone`, `gender` (marking `profile_completed = true` on save).
   - If `profile.profile_completed === true`: route to `/(app)/(hub)`.
5. **Biometrics / Passkey:** Keep Face ID / Touch ID via `expo-local-authentication` as an app-lock check on cold start before unlocking the persisted Supabase session from `expo-secure-store` (zero password storage).

### 5.2 Admin Dashboard (`admin.src-kstu.com`)
1. Executive opens `https://admin.src-kstu.com/login` and enters their invited **Email + Password** (`supabase.auth.signInWithPassword({ email, password })`), plus optional **TOTP 2FA** code.
2. Dashboard fetches `profiles.role` for `auth.uid()`.
3. If `role === 'student'` (e.g. a store reviewer account or misconfigured account): immediately call `supabase.auth.signOut()` and display **"Access denied — SRC Executive or Admin role required"**. Postgres RLS also blocks all admin queries regardless of client state.
4. **Creating new admins / executives:** Handled strictly via the **Supabase Dashboard** (for initial bootstrap `admin`) or the `/handover` screen calling the `manage-exec-role` Edge Function (`inviteUserByEmail` with `app_metadata: { role: 'exec' }`), never via public self-signup.

---

## 6. App Store & Google Play Review Requirements

Apple and Google reviewers do **not** own `@kstu.edu.gh` Microsoft accounts. Because Email login is already enabled alongside Azure, provisioning a review account is trivial:

1. **Demo Reviewer Account:** Create one Email/Password test account in the Supabase Dashboard (`appreview@src-kstu.com`, `app_metadata: { role: 'student' }`), and put a hidden/subtle **"Reviewer Sign-In"** trigger (or test credentials drawer) on the mobile login screen. Include those credentials in **App Store Connect → App Review Information** and **Play Console → App Access**. *(Keep `Enable Email Signup = OFF` so only this pre-created account works via email.)*
2. **Apple Guideline 4.8 ("Sign in with Apple" Exemption):**
   Under **App Store Review Guideline 4.8**, third-party social login normally requires offering Sign in with Apple **except** when:
   > *"Your app is an education, enterprise, or business app that requires the user to sign in with an existing education or enterprise account."*
   Explicitly cite this education-account exemption (`kstu.edu.gh` student directory) in your App Store Connect review notes so the review is not rejected.
