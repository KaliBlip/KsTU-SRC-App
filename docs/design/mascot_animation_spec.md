# KsTU Tech Companion — Hybrid Rive & Reanimated Mascot Specification

This document describes the hybrid mascot architecture used across **KsTU SRC Connect** (`apps/mobile`).

---

## 1. Hybrid Rendering Architecture (`SrcMascot.tsx`)

All screens render the mascot exclusively via `<SrcMascot state="..." size="..." />`:

```tsx
import { SrcMascot } from '@/components/ui/SrcMascot';
import { EmptyState } from '@/components/ui/EmptyState';

<SrcMascot state="guide" size="md" />
```

### State Routing Matrix

| `state` Prop | Active Renderer | Motion & Interactivity |
| :--- | :--- | :--- |
| `idle` | **Rive (`assistant-mascot.riv`)** | `State Machine 1` (`showHand = false`), natural face/tail motion, finger/cursor eye-tracking (`mouth and eyes follow`), tap-to-wave (`hello`) |
| `guide` | **Rive (`assistant-mascot.riv`)** | `State Machine 1` (`showHand = true` + `handShake` wave on mount), interactive tap-to-wave & eye-tracking (used in Onboarding & About) |
| `loading` | **Rive (`assistant-mascot.riv`)** | `State Machine 1` (`showHand = true` + periodic wave pulse) paired with Reanimated rhythmic float |
| `success` | **Rive (`assistant-mascot.riv`)** | `State Machine 1` (`showHand = true` + `handShake` wave) paired with Reanimated celebratory spring hop & golden dashed sparkle ring |
| `empty` | **Pose Illustration (`mascot-empty.png`)** | Magnifying-glass pose with UI-thread Reanimated curious left-right searching tilt |
| `error` | **Pose Illustration (`mascot-error.png`)** | Unplugged-cord pose with UI-thread Reanimated reassuring shrug wobble |

> **Automatic Offline Fallback:** If the device is offline before the Rive WebGL2 runtime is cached, `<SrcMascot />` automatically keeps the bundled `mascot-idle.png` + Reanimated float visible with zero error or blank box.

---

## 2. Source Rive File Details (`apps/mobile/assets/rive/assistant-mascot.riv`)

- **Rive Version:** `7.0` (`4,105 bytes`, uses **Vector Feathering** — requires `@rive-app/webgl2` rather than Canvas2D)
- **Artboard:** `Artboard` (`284 × 271`, transparent background)
- **State Machine:** `State Machine 1`
- **Timelines:** `face move`, `tail move`, `show hand`, `hide hand`, `handshake:`
- **Inputs & Listeners:**
  - `showHand` (`Boolean` input)
  - `handShake` (`Trigger` input)
  - `hello` (`Listener` — click/tap)
  - `mouth and eyes follow` (`Listener` — pointer move)
- **Inlined Memory Buffer:** `apps/mobile/src/components/ui/assistant-mascot-riv.ts` (`ASSISTANT_MASCOT_RIV_BASE64`) so the `.riv` binary loads instantaneously from JS memory without calling native `ExpoAsset` filesystem APIs.

---

## 3. Adding `empty` & `error` Directly Into `assistant-mascot.riv` Later

When you open `apps/mobile/assets/rive/assistant-mascot.riv` in the Rive Editor (`rive.app`):
1. Add two new timelines (`empty_search` with a magnifying glass, and `error_offline` with an unplugged cable) onto `Artboard`.
2. Wire a Number input `mode` (or Boolean inputs `isEmpty` / `isError`) into `State Machine 1`.
3. Re-export `apps/mobile/assets/rive/assistant-mascot.riv`, regenerate `ASSISTANT_MASCOT_RIV_BASE64` in `apps/mobile/src/components/ui/assistant-mascot-riv.ts`, and enable `'empty'` and `'error'` in `usesRiveForState()` inside `apps/mobile/src/components/ui/SrcMascot.tsx`.
