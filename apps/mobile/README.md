# KsTU SRC Connect — Mobile App (`@kstu-src/mobile`)

Official iOS & Android student mobile application (`com.kstu.src`) for the **Kumasi Technical University Students' Representative Council (KsTU-SRC)**.

Built with **Expo SDK 58**, **React Native 0.88**, **Expo Router**, **TanStack React Query v5**, **Zustand**, **Supabase**, and **Cloudflare R2**.

---

## 📱 Features & Screens

| Area / Route | Description |
| :--- | :--- |
| **`(auth)/index`** | Editorial onboarding carousel with custom illustrations (`onboarding-notices.jpg`, `onboarding-resources.jpg`, `onboarding-map.jpg`) |
| **`(auth)/login`** | Student Direct Sign-In (`@kstu.edu.gh` email + 10-digit KsTU index number), Microsoft Entra ID OAuth 2.0 PKCE, and App Store Reviewer / Biometric sign-in |
| **`(auth)/complete-profile`** | Academic onboarding (Full Name, Faculty, Department, Programme, Academic Level) with index number anti-squatting validation |
| **`(app)/(hub)/index`** | **Hub Overview:** Latest SRC notices, trending campus news, quick actions, and welfare/scholarship shortcuts |
| **`(app)/(hub)/notices`** | **SRC Notice Board:** Audience-targeted announcements (`all`, `faculty`, `department`) with search, category filters, key moments, likes & sharing |
| **`(app)/(hub)/trending`** | **Trending Campus News:** Official KsTU & SRC news feed with read counts and rich formatting |
| **`(app)/(hub)/clips`** | **Campus Clips:** Full-screen vertical TikTok reels player (`@src.kstu` & `@kstu_gh`) with unmuted autoplay, R2 cover backdrops, and external TikTok links |
| **`(app)/(hub)/map`** | **Campus Map:** Dual-campus interactive map (**Main Campus** & **Adako Jachie Campus**) with categorized landmarks, sub-places, search, and live walking directions |
| **`(app)/resources`** | **Academic Resources:** Past examination questions, course outlines, and study materials filtered by faculty, department, programme, and level |
| **`(app)/applications`** | **Scholarships & Welfare Claims:** Multi-step application wizard with direct-to-R2 private document uploads (`r2-presign-upload`) and real-time status tracking |
| **`(app)/profile` & `settings`** | Student profile card, avatar upload, academic details, appearance mode, and **Biometric App Lock** toggle |

---

## 🔒 Security & Native Architecture

- **Biometric Session Lock (`BiometricLockOverlay.tsx`):** Uses `expo-local-authentication` (Face ID / Touch ID / device passcode). Fails closed if biometrics are unenrolled from device settings until re-enabled or the user signs out.
- **Hardware-Backed Credential Storage (`lib/storage.ts`):** Session tokens and biometric credentials use `expo-secure-store` with `WHEN_UNLOCKED_THIS_DEVICE_ONLY`, never falling back to unencrypted storage for sensitive secrets.
- **Session Hydration Verification (`stores/auth-store.ts`):** Validates cached sessions against Supabase GoTrue (`refreshSession()`) on startup and automatically clears revoked or expired sessions.
- **Android NDK / CMake Optimization (`plugins/withAndroidBuildOptimizations.js`):** Custom Expo Config Plugin that scopes `reactNativeArchitectures` to `arm64-v8a` and caps Gradle/CMake concurrency (`org.gradle.parallel=false`, `org.gradle.workers.max=2`) so heavy C++20/JSI modules (`@shopify/react-native-skia`, `react-native-reanimated`, `react-native-mmkv`, `react-native-nitro-modules`) compile cleanly on EAS Build workers without OOM errors.

---

## 🛠️ Development & Build Commands

Run from the monorepo root (or inside `apps/mobile`):

```bash
# Start Expo development server
npm run mobile

# Run on iOS Simulator / Android Emulator
npm run mobile:ios
npm run mobile:android

# Run TypeScript typecheck & ESLint
npm run mobile:typecheck
npm run mobile:lint

# EAS Cloud Builds
npm run build:apk          # Android installable APK (preview profile)
npm run build:ipa          # iOS internal device IPA (preview profile)
npm run build:ipa:store    # iOS App Store production IPA (autoIncrement enabled)

# Submit latest production iOS build to App Store Connect / TestFlight
cd apps/mobile && npx eas-cli submit --platform ios --latest
```

---

## 🔐 Environment Variables

Configured in `apps/mobile/eas.json` for cloud builds or `apps/mobile/.env.local` for local development:

```env
EXPO_PUBLIC_SUPABASE_URL=https://api.src-kstu.com
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
EXPO_PUBLIC_MEDIA_BASE_URL=https://pub-65427695b0e5424880c56569c6cf0692.r2.dev
EXPO_PUBLIC_RESOURCES_BASE_URL=https://pub-beb19c364f1b40aa883a00bf36d5ccbc.r2.dev
EXPO_PUBLIC_SHARE_BASE_URL=https://src-kstu.com
```
