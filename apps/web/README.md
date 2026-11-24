# KsTU SRC Public Landing & Policy Portal (`@kstu-src/web`)

Official public web presence and App Store / Google Play compliance portal for **KsTU SRC Connect**, deployed statically to [src-kstu.com](https://src-kstu.com) on **Cloudflare Pages**.

---

## 🌐 Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Public landing page showcasing KsTU SRC Connect features, download links for iOS App Store & Google Play, and student onboarding overview |
| `/privacy` | Official Privacy Policy compliant with **Ghana's Data Protection Act, 2012 (Act 843)**, Apple App Store, and Google Play data disclosure requirements |
| `/terms` | Official Terms of Use governing student and executive use of KsTU SRC Connect |
| `/support` | Student & Executive Support portal, FAQs, account deletion/deactivation contact channel, and SRC Helpdesk details |

> **Deep Links (`/a/:id`):** Shared announcement links (`https://src-kstu.com/a/:id`) and `/.well-known/*` Universal Link / App Link manifests are served at the edge by the [`workers/share-router`](../../workers/share-router) Cloudflare Worker in front of this site.

---

## 🛠️ Development & Build Commands

Run from the monorepo root:

```bash
# Start local development server
npm run web

# Typecheck TypeScript files
npm run web:typecheck

# Run ESLint
npm run web:lint

# Build static export for Cloudflare Pages
npm run web:build
```
