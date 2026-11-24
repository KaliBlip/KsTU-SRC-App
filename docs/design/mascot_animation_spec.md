# KsTU Tech Companion — Animated Mascot Specification (Phase 1 & Phase 2 Rive Handoff)

This document defines the character identity, brand palette, component API, and state-machine contract for the **KsTU Tech Companion** (stylized owl-robot hybrid mascot) used across **KsTU SRC Connect**.

---

## 1. Character Identity & Brand Palette

- **Concept:** Friendly, compact stylized owl-robot hybrid ("KsTU Tech Companion").
- **Visual Style:** Clean flat modern vector (Duolingo / Headspace quality), smooth `#171717` dark-navy outlines, minimal cel-shading, rounded geometric proportions, expressive glowing digital visor eyes.
- **Brand Colors (from `apps/mobile/src/constants/theme.ts`):**
  - **Primary Navy Body:** `#1B2848`
  - **Ultramarine Blue Accents:** `#3670FF`
  - **Golden Yellow Trim / Ear Tufts / Beak / Chest Emblem:** `#F9D601`
  - **Outline / Chinese Black:** `#171717`
  - **Visor Screen Fill:** `#111827` with cyan (`#38BDF8`) & gold (`#F9D601`) glowing eyes.
- **Reference Art Assets (Phase 1):**
  - `apps/mobile/assets/images/mascot/mascot-idle.png` — Greeting / waving pose
  - `apps/mobile/assets/images/mascot/mascot-empty.png` — Curious searching pose with magnifying glass
  - `apps/mobile/assets/images/mascot/mascot-error.png` — Apologetic shrug holding unplugged power cord

---

## 2. Reusable Component API (Zero-Refactor Upgrade Path)

All mobile screens consume the mascot exclusively through:

```tsx
import { SrcMascot } from '@/components/ui/SrcMascot';
import { EmptyState } from '@/components/ui/EmptyState';

<SrcMascot state="empty" size="md" />
```

- **Phase 1 (Live Now):** `SrcMascot` renders transparent 512×512 PNG poses animated natively on the UI thread with `react-native-reanimated` (floating, curious searching tilt, celebratory hop, error wobble, and synchronized ground shadow).
- **Phase 2 (Rive / Lottie Drop-in):** Replace only the internal `<Animated.View>` inside `apps/mobile/src/components/ui/SrcMascot.tsx` with `<Rive resourceName="kstu_mascot" stateMachineName="MascotSM" />` (via `rive-react-native`). No calling screens need to change.

---

## 3. Phase 2 Rive State Machine Contract (For Motion Designer / Rive Rigging)

When commissioning or rigging `kstu_mascot.riv`:

- **Artboard Name:** `KsTU_Mascot`
- **Canvas Size:** `512 × 512` (transparent background, centered with 48px safe padding)
- **State Machine Name:** `MascotSM`
- **Inputs:**

| Input Name | Type | Values / Mapping | Expected Animation |
| :--- | :--- | :--- | :--- |
| `mode` | Number | `0` = `idle`<br>`1` = `empty`<br>`2` = `loading`<br>`3` = `success`<br>`4` = `error`<br>`5` = `guide` | Smooth 250ms blend between poses |
| `blink` | Trigger | Auto-fired every 3–5s (or driven by Rive timeline) | Natural visor eye blink |
| `tap` | Trigger | Fired when student taps the mascot | Friendly ear-tuft wiggle + happy chirp bounce |

### Required Timeline Loops & One-Shots
1. **`idle` (Loop, 2.8s):** Gentle hover/breathing, blinking glowing eyes, periodic friendly wing wave.
2. **`empty` (Loop, 3.2s):** Holds golden magnifying glass up to visor eye, tilts head left-to-right curiously.
3. **`loading` (Loop, 1.2s):** Rhythmic bobbing while chest gear emblem rotates smoothly.
4. **`success` (One-shot → Idle, 1.8s):** Joyful jump with both wing-arms raised, sparkling visor eyes, minimal gold/blue confetti burst.
5. **`error` (Loop, 2.6s):** Head-tilt shrug holding unplugged blue cable, tiny golden spark above head.
6. **`guide` (Loop, 2.8s):** Holding a small clipboard/scroll, subtle encouraging nod.

### Performance & File-Size Targets
- Single `.riv` file target size: **< 150 KB** (vector paths only, no embedded bitmaps).
- Frame rate: **60 FPS** on mid-range Android devices.
- Export format: Rive Runtime v7+ compatible with `rive-react-native` and `@rive-app/react-canvas`.
