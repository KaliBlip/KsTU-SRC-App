# 006 — Animate mobile profile picker sheet scrim independently and add drag-to-dismiss

- **Status**: DONE
- **Commit**: dd60c46
- **Severity**: HIGH
- **Category**: Physicality & origin / Interruptibility
- **Estimated scope**: 1 file (`apps/mobile/src/app/(auth)/complete-profile.tsx`), ~75 lines added/edited
- **Depends on**: `001-shared-motion-tokens.md`

## Problem

The searchable picker modal on `complete-profile.tsx` uses `<Modal visible={Boolean(activePicker)} animationType="slide" transparent>`. Because `animationType="slide"` translates the entire modal root—including `styles.modalBackdrop` (`rgba(0, 0, 0, 0.52)`)—the dark backdrop scrim slides upward as a giant dark rectangle from the bottom of the screen instead of fading in place. Additionally, `styles.sheetHandle` renders an iOS-style drag pill with zero drag gesture handler.

```tsx
/* apps/mobile/src/app/(auth)/complete-profile.tsx:596-618 — current */
      {/* Searchable Bottom-Sheet Picker Modal */}
      <Modal
        visible={Boolean(activePicker)}
        animationType="slide"
        transparent
        onRequestClose={() => setActivePicker(null)}>
        <View style={styles.modalBackdrop}>
          <Pressable
            style={styles.modalScrim}
            onPress={() => setActivePicker(null)}
          />
          <View
            style={[
              styles.sheet,
              { backgroundColor: isDark ? '#1C1D21' : '#FFFFFF' },
            ]}>
            <View
              style={[
                styles.sheetHandle,
                { backgroundColor: isDark ? '#3F424D' : '#CBD5E1' },
              ]}
            />
```

## Target

1. Set `animationType="none"` on `<Modal>` and track an internal `modalVisible` boolean + `renderedPicker` state separately from `activePicker` so closing animations finish before unmounting.
2. Fade `modalScrim` independently (`0 -> 1` over `220ms` using `roofiMotion.easeOut`, closing `1 -> 0` over `180ms` using `roofiMotion.easeOut`).
3. Translate only `styles.sheet` (`translateY` from `sheetHeight`—measured via `onLayout`, initialized to `SCREEN_HEIGHT` fallback—to `0` over `280ms` using `roofiMotion.easeDrawer`).
4. Attach a `Gesture.Pan()` to a top drag zone wrapping `sheetHandle` + `sheetHeader`:
   - For `e.translationY >= 0`, track `sheetTranslateY.value = e.translationY` and dim `backdropOpacity.value = interpolate(e.translationY, [0, height], [1, 0], 'clamp')`.
   - For negative upward drag (`e.translationY < 0`), apply subtle rubber-band resistance (`sheetTranslateY.value = e.translationY * 0.2`) instead of a hard stop.
   - In `onEnd`: compute `velocityPxMs = e.velocityY / 1000`. Dismiss if `e.translationY > height * 0.25 || velocityPxMs > 0.11`, completing with `withSpring(height, { velocity: e.velocityY, duration: 280, dampingRatio: 1 }, (done) => { if (done) runOnJS(finalizeClose)(); })` and fading scrim to `0` (`180ms`, `roofiMotion.easeOut`); otherwise spring back `withSpring(0, roofiMotion.spring)` and `backdropOpacity.value = withTiming(1, { duration: 160, easing: roofiMotion.easeOut })`.

## Repo conventions to follow

- Gesture-handler + Reanimated worklets as used in `apps/mobile/src/components/ui/ImageGalleryModal.tsx:168-193`.
- Easing/duration/spring tokens from `roofiMotion` in `apps/mobile/src/constants/theme.ts` (plan `001`).

## Steps

1. Read `/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn/apps/mobile/src/app/(auth)/complete-profile.tsx:1-60` and `:855-915` to confirm existing imports and `modalBackdrop` / `modalScrim` / `sheet` / `sheetHandle` styles.
2. Import `Dimensions` from `'react-native'`, `Gesture`, `GestureDetector`, `GestureHandlerRootView` from `'react-native-gesture-handler'`, `Animated`, `interpolate`, `runOnJS`, `useAnimatedStyle`, `useSharedValue`, `withSpring`, `withTiming` from `'react-native-reanimated'`, and `roofiMotion` from `'@/constants/theme'`.
3. Add `const SCREEN_HEIGHT = Dimensions.get('window').height;`. Track `modalVisible` + `sheetHeight` (`useSharedValue(SCREEN_HEIGHT * 0.72)` updated in `onLayout` of `sheet`), `backdropOpacity = useSharedValue(0)`, and `sheetTranslateY = useSharedValue(SCREEN_HEIGHT)`.
4. When `activePicker` becomes non-null: set `modalVisible = true`, reset `backdropOpacity.value = 0`, `sheetTranslateY.value = sheetHeight.value`, and run `withTiming(1, { duration: roofiMotion.duration.modal, easing: roofiMotion.easeOut })` + `withTiming(0, { duration: roofiMotion.duration.drawer, easing: roofiMotion.easeDrawer })`.
5. Implement `requestClose()` helper that animates `backdropOpacity` to `0` (`180ms`, `roofiMotion.easeOut`) and `sheetTranslateY` to `sheetHeight.value` (`220ms`, `roofiMotion.easeOut`) with `(done) => { if (done) runOnJS(finalizeClose)(); }` where `finalizeClose` sets `modalVisible = false` and `activePicker = null`. Replace `onRequestClose`, scrim `onPress`, and `X` button `onPress` calls `() => setActivePicker(null)` with `requestClose`.
6. Wrap modal inner `<View style={styles.modalBackdrop}>` with `<GestureHandlerRootView style={{ flex: 1 }}>` (required for RNGH inside RN `<Modal>`!), convert `modalScrim` background to an animated overlay (`rgba(0, 0, 0, 0.52)` fading with `backdropOpacity`), remove `backgroundColor` from `styles.modalBackdrop`, wrap `sheet` in `<Animated.View>`, and wrap `sheetHandle` + `sheetHeader` in `<GestureDetector gesture={sheetPan}>`.

## Boundaries

- Do NOT alter form submission logic, faculty/department/program picker data loading, or validation inside `complete-profile.tsx`.
- Keep the inner `FlatList` scrollable when not dragging the top handle/header area.
- Do NOT add new dependencies.

## Verification

- **Mechanical**: Run `cd "/Users/kaliblip/Developer/KsTU SRC/src_kstu_rn" && npm run mobile:typecheck` — expect exit `0`.
- **Feel check**: Open `CompleteProfile` on iOS Simulator / device, tap Faculty / Department / Programme picker:
  - Backdrop darkens smoothly in place (`0 -> 0.52` opacity) while the white sheet rises from the bottom edge (`--ease-drawer`).
  - Drag the top handle downward slightly and release: springs back cleanly.
  - Flick downward quickly (> 0.11 px/ms): carries flick velocity seamlessly off-screen with no mid-air brake.
  - Drag slightly upward past 0: exhibits gentle rubber-band resistance instead of a hard stop.
- **Done when**: `animationType="none"`, scrim fades in place, sheet translates on `roofiMotion.easeDrawer`, and pan-to-dismiss works with velocity + rubber-banding.
