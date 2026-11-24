# Cloudflare Workers (`workers/`)

Serverless edge workers for the **KsTU SRC Connect** platform:

1. **[`api-proxy`](./api-proxy/src/index.ts)** (`api.src-kstu.com/*`):
   - Reverse proxy decoupling mobile and web clients from raw `<project-ref>.supabase.co` hostnames.
   - Preserves WebSocket upgrade requests (`Upgrade: websocket`) for Supabase Realtime.
   - Rewrites upstream GoTrue `Location` redirects to `api.src-kstu.com` while leaving mobile deep links (`kstusrc://auth/callback`) untouched.
   - Edge-caches static public lookup tables (`faculties`, `departments`, `programs`, `campuses`, `categories`) for 300s after stripping `Cookie` and normalizing `Authorization` to the public `apikey` so user JWTs never pollute cache keys.
2. **[`share-router`](./share-router/src/index.ts)** (`src-kstu.com/a/*`, `src-kstu.com/.well-known/*`):
   - Serves `/.well-known/apple-app-site-association` (Apple Team `T6277BM4RJ`, Bundle ID `com.kstu.src`) for iOS Universal Links.
   - Serves `/.well-known/assetlinks.json` (`com.kstu.src`) for Android App Links.
   - Renders edge-cached WhatsApp / Telegram OpenGraph HTML preview cards at `/a/:id` via the public `get_announcement_share_preview` RPC using `<300 KB` `featured_image_min` thumbnails from Cloudflare R2.
3. **[`kstu-news-sync`](./kstu-news-sync/src/index.ts)**:
   - Scheduled 4-hour cron worker syncing official notices and articles from `kstu.edu.gh` into Supabase + Cloudflare R2.
4. **[`tiktok-clips-sync`](./tiktok-clips-sync/src/index.ts)**:
   - Powers the mobile **Campus Clips** feed for `@src.kstu` and `@kstu_gh`.
   - `POST /resolve` expands short TikTok links, fetches official public oEmbed metadata, and permanently mirrors cover thumbnails to Cloudflare R2 (`clip_thumbs/`).
   - Scheduled 4-hour cron + `POST /sync` supports TikTok Display API tokens, optional RSS/JSON feed bridge URLs, and automatic R2 thumbnail mirroring.

---

## Typechecking & Deployment

```bash
# Typecheck workers
npx tsc --noEmit -p workers/api-proxy/tsconfig.json
npx tsc --noEmit -p workers/share-router/tsconfig.json
npx tsc --noEmit -p workers/kstu-news-sync/tsconfig.json
npx tsc --noEmit -p workers/tiktok-clips-sync/tsconfig.json

# Deploy via Wrangler
cd workers/api-proxy && npx wrangler deploy
cd ../share-router && npx wrangler deploy
cd ../kstu-news-sync && npx wrangler deploy
cd ../tiktok-clips-sync && npx wrangler deploy
```

See [`docs/target-architecture/03-backend-edge-functions-and-workers.md`](../docs/target-architecture/03-backend-edge-functions-and-workers.md).
