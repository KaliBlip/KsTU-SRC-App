# KsTU SRC Executive Admin Dashboard (`@kstu-src/admin`)

Official web administration portal for the **Kumasi Technical University Students' Representative Council (KsTU SRC)**.

Deployed statically to [admin.src-kstu.com](https://admin.src-kstu.com) on **Cloudflare Pages**.

---

## 🏛️ Architecture Overview

- **Framework**: Next.js 16 (App Router) + TypeScript
- **Styling**: Tailwind CSS (Dark/Stone theme with KsTU Gold accents)
- **Deployment**: Static HTML Export (`output: 'export'`, `images: { unoptimized: true }`)
- **Authentication**: **Supabase Auth** (Invite-only Email + Password, `Enable Email Signup = OFF`)
  - Gated by `AdminGuard` component requiring `profiles.role IN ('exec', 'admin')`.
  - Regular students attempting login are blocked with an explicit access-denied state and directed to the mobile app.
- **Shared Types**: `@kstu-src/shared` workspace package

---

## 🚀 Routes

| Route | Description | Access |
|---|---|---|
| `/` | Executive Overview Dashboard (KPI stats, PR & Welfare quick actions, service health) | Protected (`exec`, `admin`) |
| `/login` | Executive Sign-In Form (Accessible, autocomplete, show/hide password) | Public |
| `/reset-password` | Password Recovery & New Password Setup for invited executives | Public / Authenticated Recovery |
| `/auth/callback` | OAuth & Email confirmation hash handler for Supabase redirects | Public |

---

## 🛠️ Development & Build Commands

From monorepo root:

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
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```
