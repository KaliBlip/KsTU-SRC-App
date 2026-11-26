# 010 — Fix SrcMascot easing curves and prevent RiveMascotCanvas HTML rebuild on swipe

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: MEDIUM
- **Category**: Easing & duration / Performance
- **Estimated scope**: 2 files (`apps/mobile/src/components/ui/SrcMascot.tsx`, `apps/mobile/src/components/ui/RiveMascotCanvas.tsx`), ~35 lines edited
- **Depends on**: `001-shared-motion-tokens.md`

## Problem

1. **`SrcMascot.tsx:180-222`**: `loading` fall (`line 183`) uses `Easing.in(Easing.quad)`, and `success` jump landing (`line 212`) uses `Easing.in(Easing.bounce)`, which mathematically inverts `Easing.bounce`—causing the mascot to bounce/chatter at the apex in mid-air (`y = -9`) before slamming into `y = 0` instead of bouncing on impact. `sparkleOpacity` (`lines 219-222`) also omits an `easing` key.
2. **`RiveMascotCanvas.tsx:167-170`**: Despite the comment `"Build HTML once per mount"`, `useMemo` includes `[animated]` in its dependency array. On Onboarding (`(auth)/index.tsx:185`), swiping between slides flips `animated={index === activeIndex}` on two mounted slides, regenerating the entire `source={{ html }}` string (forcing two `WebView`s to tear down and reload WebGL2 + `@rive-app/webgl2@2.35.0` mid-swipe).

```tsx
/* apps/mobile/src/components/ui/SrcMascot.tsx:180-222 — current excerpts */
      translateY.value = withRepeat(
        withSequence(
          withTiming(-8, { duration: 550, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 550, easing: Easing.in(Easing.quad) }),
        ),
...
      translateY.value = withRepeat(
        withSequence(
          withTiming(-9, { duration: 500, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 500, easing: Easing.in(Easing.bounce) }),
          withDelay(1100, withTiming(0, { duration: 100 })),
        ),
...
      sparkleOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 450 }),
          withTiming(0.25, { duration: 650 }),
        ),
```

```tsx
/* apps/mobile/src/components/ui/RiveMascotCanvas.tsx:167-170 — current */
  // Build HTML once per mount; subsequent state changes are pushed via JS injection/postMessage
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => buildRiveHtml(state, animated), [animated]);
```

## Target

1. **`SrcMascot.tsx`**:
   - Use `roofiMotion.easeInOut` for the `loading` descent and `sparkleOpacity` pulse (`lines 183, 219-222`) so continuous oscillation flows cleanly instead of starting sluggishly and accelerating abruptly into the floor.
   - Use `Easing.out(Easing.bounce)` on the `success` landing (`line 212`) so the bounce settles physically upon reaching `y = 0`, paired with `roofiMotion.easeOut` on the takeoff (`line 211`). Replace other weak `Easing.inOut(Easing.sin)`/`quad` where appropriate with `roofiMotion.easeInOut` for ambient bobbing and `roofiMotion.easeOut` for single entrances/springs (`roofiMotion.spring` for celebratory jump landing).
2. **`RiveMascotCanvas.tsx`**:
   - Freeze `html` once per mount using a `useRef` (e.g. `const initialHtmlRef = useRef<string | null>(null); if (!initialHtmlRef.current) initialHtmlRef.current = buildRiveHtml(state, animated);`) or `useState(() => buildRiveHtml(state, animated))` so `WebView.source.html` **never** regenerates when `animated` or `state` updates.
   - Add `window.__setMascotAnimated = function(isAnim) { ... }` (calling `riveInstance.play()` / `riveInstance.pause()` plus pausing/resuming `pulseTimer`) inside `buildRiveHtml`, and also handle `data.type === 'set_animated'` in the `window.addEventListener('message', ...)` handler for `Platform.OS === 'web'`.
   - Push `animated` changes in a `useEffect([animated])` via `iframeRef.current?.contentWindow?.postMessage(...)` on web and `webViewRef.current?.injectJavaScript(...)` on native.

## Repo conventions to follow

- Existing `window.__setMascotState` + `postMessage` / `injectJavaScript` bridge pattern in `apps/mobile/src/components/ui/RiveMascotCanvas.tsx:78-87, 171-187`.
- `roofiMotion` tokens from `apps/mobile/src/constants/theme.ts` (plan `001`).

## Steps

1. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/SrcMascot.tsx`:
   - Import `roofiMotion` from `'@/constants/theme'`.
   - Update `loading` (`line 183`) to `roofiMotion.easeInOut` (and `line 182` to `roofiMotion.easeOut`), `success` takeoff (`line 211`) to `roofiMotion.easeOut`, `success` landing (`line 212`) from `Easing.in(Easing.bounce)` to `Easing.out(Easing.bounce)`, and `sparkleOpacity` (`lines 219-222`) to include `easing: roofiMotion.easeInOut`. Also replace `withSpring(1, { damping: 12, stiffness: 180 })` on line 207 with `withSpring(1, roofiMotion.spring)`.
2. Open `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/components/ui/RiveMascotCanvas.tsx`:
   - Inside `buildRiveHtml`, add `applyMascotAnimated(isAnim)` calling `if (isAnim) { riveInstance.play(); } else { riveInstance.pause(); }`, expose `window.__setMascotAnimated = applyMascotAnimated;`, and handle `data.type === 'set_animated'` inside the `'message'` listener (lines 80–87).
   - Replace `const html = useMemo(() => buildRiveHtml(state, animated), [animated]);` (line 169) with `const [html] = useState(() => buildRiveHtml(state, animated));` so the HTML buffer never rebuilds after mount.
   - Add a `useEffect(() => { ... }, [animated])` alongside the existing `[state]` effect (lines 171–187) to push `set_animated` updates via `postMessage` (web) and `injectJavaScript` (native).

## Boundaries

- Do NOT modify `assistant-mascot-riv.ts`, `.riv` binaries, or `usesRiveForState()`.
- Do NOT break initial `autoplay` on mount when `animated` starts `false` (`onLoad` checks `riveInstance`).
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run mobile:typecheck` — expect exit `0`.
- **Feel check**:
  - Trigger `SrcMascot state="success"`: mascot jumps cleanly and bounces on **ground impact** (`y = 0`), never mid-air.
  - Swipe across all 3 Onboarding slides (`(auth)/index.tsx`): the Rive mascot pill stays rock-solid without blinking, blanking, or reloading WebGL2 during or after slide transitions.
- **Done when**: `Easing.in(Easing.bounce)` is replaced with `Easing.out(Easing.bounce)`, `sparkleOpacity` specifies easing, and `RiveMascotCanvas` freezes initial HTML via `useState` + toggles playback via JS bridge.
