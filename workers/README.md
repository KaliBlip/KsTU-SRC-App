# Cloudflare Workers

Serverless edge workers for the KsTU SRC platform (`GH₵ 0/mo` within Cloudflare's 100k req/day free tier):

1. **[`api-proxy`](./api-proxy/src/index.ts)** (`api.src-kstu.com/*`):
   - Reverse proxy to the upstream Supabase origin (`SUPABASE_ORIGIN`).
   - Preserves WebSocket upgrade requests (`Upgrade: websocket`) for Supabase Realtime.
   - Rewrites upstream GoTrue `Location` redirects to `api.src-kstu.com` while preserving mobile deep links (`kstusrc://auth/callback`) untouched.
   - Edge-caches public read-only lookups (`faculties`, `departments`, `programs`, `campuses`, `categories`, `campus_landmarks`, `landmark_places`) for 300s.
2. **[`share-router`](./share-router/src/index.ts)** (`src-kstu.com/a/*`, `src-kstu.com/.well-known/*`):
   - Serves `/.well-known/apple-app-site-association` (Apple Team `T6277BM4RJ`, Bundle ID `com.kstu.src`) for iOS Universal Links.
   - Serves `/.well-known/assetlinks.json` (`com.kstu.src`) for Android App Links.
   - Renders edge-cached WhatsApp / Telegram OpenGraph HTML preview cards at `/a/:id` via the public `get_announcement_share_preview` RPC using the `<300 KB` `featured_image_min` thumbnail from Cloudflare R2 (`media.src-kstu.com`).
3. **[`kstu-news-sync`](./kstu-news-sync/src/index.ts)**:
   - Scheduled 4-hour cron worker syncing official notices and articles from `kstu.edu.gh` into Supabase + Cloudflare R2.
4. **[`tiktok-clips-sync`](./tiktok-clips-sync/src/index.ts)**:
   - Powers the mobile **Clips** feed for `@src.kstu` and `@kstu_gh`.
   - `POST /resolve` expands short TikTok links, fetches official public oEmbed metadata, and permanently mirrors cover thumbnails to Cloudflare R2 (`clip_thumbs/`).
   - Scheduled 4-hour cron + `POST /sync` supports TikTok Display API tokens (`TIKTOK_SRC_ACCESS_TOKEN` / `TIKTOK_KSTU_ACCESS_TOKEN`), optional RSS/JSON feed bridge URLs (`FEED_URL_SRC` / `FEED_URL_KSTU`), and automatic R2 thumbnail mirroring.

## Typechecking & Deployment

```bash
# Typecheck both workers
npx tsc --noEmit -p workers/api-proxy/tsconfig.json
npx tsc --noEmit -p workers/share-router/tsconfig.json

# Deploy via Wrangler
cd workers/api-proxy && npx wrangler deploy
cd ../share-router && npx wrangler deploy
```

See [`docs/target-architecture/03-backend-edge-functions-and-workers.md`](../docs/target-architecture/03-backend-edge-functions-and-workers.md).
