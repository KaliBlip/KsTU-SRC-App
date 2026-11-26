import { Image, type ImageSource } from 'expo-image';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { RiveMascotCanvas } from '@/components/ui/RiveMascotCanvas';
import { roofiMotion } from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

export type MascotState =
  | 'idle'
  | 'empty'
  | 'loading'
  | 'success'
  | 'error'
  | 'guide';

export type MascotSize = 'sm' | 'md' | 'lg';

const SIZE_MAP: Record<MascotSize, number> = {
  sm: 84,
  md: 128,
  lg: 172,
};

const MASCOT_ASSETS: Record<MascotState, ImageSource | number> = {
  idle: require('../../../assets/images/mascot/mascot-idle.png'),
  empty: require('../../../assets/images/mascot/mascot-empty.png'),
  loading: require('../../../assets/images/mascot/mascot-empty.png'),
  success: require('../../../assets/images/mascot/mascot-idle.png'),
  error: require('../../../assets/images/mascot/mascot-error.png'),
  guide: require('../../../assets/images/mascot/mascot-idle.png'),
};

/**
 * Hybrid mode routing:
 * - `idle`, `guide`, `loading`, `success` use the interactive Rive character
 *   (`apps/mobile/assets/rive/assistant-mascot.riv` -> `State Machine 1` with
 *   eye/mouth pointer tracking, tap-to-wave, and `showHand`/`handShake` inputs),
 *   with automatic offline fallback to the static PNG + Reanimated pose.
 * - `empty` & `error` use the dedicated magnifying-glass and unplugged-cord
 *   pose illustrations until those timelines are added to the `.riv` file.
 */
function usesRiveForState(state: MascotState): boolean {
  return (
    state === 'idle' ||
    state === 'guide' ||
    state === 'loading' ||
    state === 'success'
  );
}

export interface SrcMascotProps {
  /** Semantic state driving both the character pose/state-machine and motion profile. */
  state?: MascotState;
  /** Preset size or explicit pixel width/height. */
  size?: MascotSize | number;
  /** Disable continuous motion (e.g. for reduced-motion or static thumbnails). */
  animated?: boolean;
  /** Hide the soft circular backdrop halo (useful on colored onboarding slides). */
  hideHalo?: boolean;
}

export function SrcMascot({
  state = 'idle',
  size = 'md',
  animated = true,
  hideHalo = false,
}: SrcMascotProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const effectiveAnimated = animated && !reduceMotion;
  const px = typeof size === 'number' ? size : SIZE_MAP[size];

  const shouldMountRive = usesRiveForState(state);
  const [riveReady, setRiveReady] = useState(false);
  const [riveFailed, setRiveFailed] = useState(false);

  useEffect(() => {
    if (!shouldMountRive) {
      setRiveReady(false);
    }
  }, [shouldMountRive]);

  const showLiveRive = shouldMountRive && riveReady && !riveFailed;

  const translateY = useSharedValue(0);
  const rotateDeg = useSharedValue(0);
  const scale = useSharedValue(1);
  const shadowScale = useSharedValue(1);
  const sparkleOpacity = useSharedValue(0);

  useEffect(() => {
    cancelAnimation(translateY);
    cancelAnimation(rotateDeg);
    cancelAnimation(scale);
    cancelAnimation(shadowScale);
    cancelAnimation(sparkleOpacity);

    translateY.value = 0;
    rotateDeg.value = 0;
    scale.value = 1;
    shadowScale.value = 1;
    sparkleOpacity.value = 0;

    if (!effectiveAnimated) return;

    if (state === 'idle' || state === 'guide') {
      // When live Rive is active, Rive handles internal face/tail/hand motion;
      // keep a subtle float so the character feels alive without interfering with touch tracking.
      translateY.value = withRepeat(
        withSequence(
          withTiming(showLiveRive ? -3 : -6, {
            duration: 1500,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      if (!showLiveRive) {
        rotateDeg.value = withRepeat(
          withSequence(
            withTiming(2.2, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
            withTiming(-2.2, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          ),
          -1,
          false,
        );
      }
      shadowScale.value = withRepeat(
        withSequence(
          withTiming(0.88, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    } else if (state === 'empty') {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      rotateDeg.value = withRepeat(
        withSequence(
          withTiming(-4.5, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
          withDelay(
            350,
            withTiming(4.5, { duration: 1300, easing: Easing.inOut(Easing.quad) }),
          ),
          withDelay(
            350,
            withTiming(0, { duration: 900, easing: Easing.inOut(Easing.quad) }),
          ),
        ),
        -1,
        false,
      );
      shadowScale.value = withRepeat(
        withSequence(
          withTiming(0.88, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1500, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    } else if (state === 'loading') {
      translateY.value = withRepeat(
        withSequence(
          withTiming(-8, { duration: 550, easing: roofiMotion.easeOut }),
          withTiming(0, { duration: 550, easing: roofiMotion.easeInOut }),
        ),
        -1,
        false,
      );
      scale.value = withRepeat(
        withSequence(
          withTiming(1.03, { duration: 550, easing: roofiMotion.easeInOut }),
          withTiming(0.98, { duration: 550, easing: roofiMotion.easeInOut }),
        ),
        -1,
        false,
      );
      shadowScale.value = withRepeat(
        withSequence(
          withTiming(0.78, { duration: 550, easing: roofiMotion.easeOut }),
          withTiming(1.04, { duration: 550, easing: roofiMotion.easeInOut }),
        ),
        -1,
        false,
      );
    } else if (state === 'success') {
      scale.value = withSequence(
        withSpring(1.1, { duration: 280, dampingRatio: 0.65 }),
        withSpring(1, roofiMotion.spring),
      );
      translateY.value = withRepeat(
        withSequence(
          withTiming(-9, { duration: 500, easing: roofiMotion.easeOut }),
          withTiming(0, { duration: 500, easing: Easing.out(Easing.bounce) }),
          withDelay(1100, withTiming(0, { duration: 100 })),
        ),
        -1,
        false,
      );
      sparkleOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 450, easing: roofiMotion.easeInOut }),
          withTiming(0.25, { duration: 650, easing: roofiMotion.easeInOut }),
        ),
        -1,
        false,
      );
    } else if (state === 'error') {
      rotateDeg.value = withRepeat(
        withSequence(
          withTiming(-5, { duration: 280, easing: Easing.inOut(Easing.sin) }),
          withTiming(5, { duration: 280, easing: Easing.inOut(Easing.sin) }),
          withTiming(-3, { duration: 240, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 240, easing: Easing.inOut(Easing.sin) }),
          withDelay(1800, withTiming(0, { duration: 100 })),
        ),
        -1,
        false,
      );
      translateY.value = withRepeat(
        withSequence(
          withTiming(-3, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    }

    return () => {
      cancelAnimation(translateY);
      cancelAnimation(rotateDeg);
      cancelAnimation(scale);
      cancelAnimation(shadowScale);
      cancelAnimation(sparkleOpacity);
    };
  }, [
    effectiveAnimated,
    rotateDeg,
    scale,
    shadowScale,
    showLiveRive,
    sparkleOpacity,
    state,
    translateY,
  ]);

  const characterStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotateDeg.value}deg` },
      { scale: scale.value },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: shadowScale.value }],
    opacity: 0.14 * shadowScale.value,
  }));

  const sparkleStyle = useAnimatedStyle(() => ({
    opacity: sparkleOpacity.value,
  }));

  const haloColor =
    state === 'error'
      ? theme.errorSurface
      : state === 'success'
        ? theme.successSurface
        : theme.personal.surface;

  return (
    <View
      style={[
        styles.container,
        { width: px, height: hideHalo ? px : px + 12 },
      ]}>
      {!hideHalo ? (
        <View
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: px * 0.84,
              height: px * 0.84,
              borderRadius: (px * 0.84) / 2,
              backgroundColor: haloColor,
            },
          ]}
        />
      ) : null}

      {state === 'success' ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.sparkleRing,
            {
              width: px * 0.96,
              height: px * 0.96,
              borderRadius: (px * 0.96) / 2,
              borderColor: theme.accent,
            },
            sparkleStyle,
          ]}
        />
      ) : null}

      <Animated.View
        style={[styles.characterWrap, { width: px, height: px }, characterStyle]}>
        {/* Fallback / pre-hydration pose (stays visible for empty/error or when offline) */}
        {!showLiveRive ? (
          <Image
            source={MASCOT_ASSETS[state]}
            style={{ width: px, height: px }}
            contentFit="contain"
            transition={150}
            accessibilityRole="image"
            accessibilityLabel={`KsTU SRC mascot ${state}`}
          />
        ) : null}

        {/* Interactive Rive mascot for idle, guide, loading, and success */}
        {shouldMountRive && !riveFailed ? (
          <View
            style={[
              styles.riveLayer,
              {
                width: px,
                height: px,
                opacity: riveReady ? 1 : 0,
              },
            ]}>
            <RiveMascotCanvas
              state={state}
              size={px}
              animated={effectiveAnimated}
              onReady={() => setRiveReady(true)}
              onError={() => setRiveFailed(true)}
            />
          </View>
        ) : null}
      </Animated.View>

      {!hideHalo ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.groundShadow,
            {
              width: px * 0.54,
              height: Math.max(6, px * 0.07),
              backgroundColor: theme.foreground,
            },
            shadowStyle,
          ]}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  halo: {
    position: 'absolute',
    top: 8,
  },
  sparkleRing: {
    position: 'absolute',
    top: 2,
    borderWidth: 2,
    borderStyle: 'dashed',
  },
  characterWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  riveLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  groundShadow: {
    marginTop: -4,
    borderRadius: 999,
  },
});
