# KsTU SRC Executive Admin Dashboard (`@kstu-src/admin`)

Official web administration portal for the **Kumasi Technical University Students' Representative Council (KsTU-SRC)**.

Deployed statically to [admin.src-kstu.com](https://admin.src-kstu.com) on **Cloudflare Pages**.

---

## 🏛️ Architecture & RBAC Overview

- **Framework:** Next.js 16 (App Router) + TypeScript
- **Styling:** Tailwind CSS (Editorial Dark/Stone theme with KsTU Navy & Gold accents)
- **Deployment:** Static HTML Export (`output: 'export'`, `images: { unoptimized: true }`)
- **Authentication:** **Supabase Auth** (Invite-only Email + Password & PKCE code exchange at `/auth/callback`)
  - Enforces `profiles.status === 1` and a 4-tier executive role hierarchy via `AdminGuard` and `ModuleGuard`:
    - `admin` (**Superadmin / Electoral & Dean Oversight**): Full access to all modules, Executive Handover (`/handover`), and Security Audit Logs (`/audit-logs`).
    - `exec` (**Main SRC Executive**): University-wide management of announcements, welfare claims, scholarships, academic hierarchy, resources, campus clips, and campus map.
    - `faculty_exec` (**Faculty Executive Officer**): Scoped strictly to their assigned faculty (`announcements` and `resources` within `target_faculty_id`).
    - `dept_exec` (**Department Executive Officer**): Scoped strictly to their assigned department (`announcements` and `resources` within `target_dept_id`).
  - Regular students (`role = 'student'`) and deactivated/revoked accounts (`status = 0`) are blocked immediately.
- **Shared Types:** `@kstu-src/shared` workspace package

---

## 🚀 Routes & Modules

| Route | Module | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `/` | **Executive Overview** | `admin`, `exec`, `faculty_exec`, `dept_exec` | Scoped KPI metrics, recent activity feed, and quick actions |
| `/announcements` | **Announcements & Push** | `admin`, `exec`, `faculty_exec`, `dept_exec` | Publish university, faculty, or department notices, manage key moments, and dispatch audience-scoped OneSignal push notifications |
| `/resources` | **Academic Resources** | `admin`, `exec`, `faculty_exec`, `dept_exec` | Upload and manage past examination papers and study materials on Cloudflare R2 |
| `/claims` | **Welfare Claims** | `admin`, `exec` | Review student medical/bereavement welfare claims, inspect presigned R2 supporting documents (`r2-presign-download`), and adjudicate status |
| `/scholarships` | **Scholarships** | `admin`, `exec` | Manage scholarship windows/types, inspect applicant documents, and approve/decline applications |
| `/clips` | **Campus Clips (TikTok)** | `admin`, `exec` | Curate `@src.kstu` and `@kstu_gh` TikTok clips, resolve short links, pin featured reels, and sync metadata |
| `/campus-map` | **Campus Map** | `admin`, `exec` | Manage Main Campus & Adako Jachie landmarks, GPS coordinates, categories, and sub-places |
| `/academics` | **Academic Hierarchy** | `admin`, `exec` | Manage KsTU faculties, departments, and academic programmes |
| `/handover` | **Executive Handover & Roles** | `admin` (Superadmin only) | Appoint, update, revoke, and restore SRC, Faculty, and Department executives via `manage-exec-role` |
| `/audit-logs` | **Security Audit Ledger** | `admin` (Superadmin only) | Read-only inspection of the append-only `public.audit_logs` table |
| `/login` | **Executive Sign-In** | Public | Role-verified executive sign-in form |
| `/reset-password` | **Password Recovery** | Public / Recovery | Password reset & initial password setup for invited executives |
| `/auth/callback` | **Auth Callback** | Public | PKCE authorization code (`?code=`) and hash token handler |

---

## 🛠️ Development & Build Commands

Run from the monorepo root:

```bash
# Run local dev server (http://localhost:3000)
npm run admin

# Typecheck TypeScript files
npm run admin:typecheck

# Run ESLint linter
npm run admin:lint

# Build static export for Cloudflare Pages (outputs to apps/admin/out/)
npm run admin:build
```

---

## 🔐 Environment Variables

Create `.env.local` inside `apps/admin/`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://api.src-kstu.com
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
# Optional (local development only; keep unset/false in staging & production):
# NEXT_PUBLIC_ENABLE_DEMO_AUTH=false
```
