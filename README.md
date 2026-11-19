# KsTU SRC Platform Monorepo

Monorepo housing the KsTU SRC mobile application, admin dashboard, public landing site, shared types, Supabase backend definitions, Cloudflare Workers, and architecture documentation.

## Workspace Layout

```
.
├── apps/
│   ├── mobile/          # Expo / React Native mobile app (@kstu-src/mobile)
│   ├── admin/           # Next.js static Admin Dashboard -> admin.src-kstu.com
│   └── web/             # Public landing page & policy routes -> src-kstu.com
├── packages/
│   └── shared/          # Shared TypeScript types & domain constants (@kstu-src/shared)
├── supabase/            # PostgreSQL migrations, RLS policies, triggers & Edge Functions
├── workers/             # Cloudflare Workers (api.src-kstu.com proxy & src-kstu.com/a/:id share router)
└── docs/                # Architecture specs, migration guides, & API fixtures
```

## Common Commands

```bash
# Install all workspace dependencies from the repo root
npm install

# Run the Expo mobile app
npm run mobile

# Typecheck & lint the mobile app
npm run mobile:typecheck
npm run mobile:lint

# Run EAS builds from inside the mobile workspace
cd apps/mobile && eas build --platform all
```

## Documentation

Start with [`docs/target-architecture/README.md`](./docs/target-architecture/README.md) for the Supabase + Microsoft Entra (`kstu.edu.gh`) + Cloudflare architecture and implementation guides.
