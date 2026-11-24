import { Image, type ImageSource } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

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

export interface SrcMascotProps {
  /** Semantic state driving both the character pose and Reanimated motion profile. */
  state?: MascotState;
  /** Preset size or explicit pixel width/height. */
  size?: MascotSize | number;
  /** Disable continuous motion (e.g. for reduced-motion or static thumbnails). */
  animated?: boolean;
}

/**
 * KsTU Tech Companion ("K-Bot" / SRC Owl-Bot) mascot renderer.
 *
 * Phase 1 uses transparent pose illustrations animated natively on the UI thread
 * with `react-native-reanimated`. Because every screen interacts only through
 * `<SrcMascot state="..." />`, Phase 2 can swap the internal renderer to a
 * single Rive State Machine (`.riv`) or Lottie asset with zero screen changes.
 */
export function SrcMascot({
  state = 'idle',
  size = 'md',
  animated = true,
}: SrcMascotProps) {
  const theme = useTheme();
  const px = typeof size === 'number' ? size : SIZE_MAP[size];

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

    if (!animated) return;

    if (state === 'idle' || state === 'guide') {
      // Gentle breathing float + subtle friendly wave tilt
      translateY.value = withRepeat(
        withSequence(
          withTiming(-6, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(0, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      rotateDeg.value = withRepeat(
        withSequence(
          withTiming(2.2, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
          withTiming(-2.2, { duration: 1800, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
      shadowScale.value = withRepeat(
        withSequence(
          withTiming(0.86, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
          withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.sin) }),
        ),
        -1,
        false,
      );
    } else if (state === 'empty') {
      // Curious searching tilt left-to-right with soft hover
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
      // Rhythmic energetic bob + subtle pulse
      translateY.value = withRepeat(
        withSequence(
          withTiming(-9, { duration: 550, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 550, easing: Easing.in(Easing.quad) }),
        ),
        -1,
        false,
      );
      scale.value = withRepeat(
        withSequence(
          withTiming(1.04, { duration: 550, easing: Easing.inOut(Easing.quad) }),
          withTiming(0.97, { duration: 550, easing: Easing.inOut(Easing.quad) }),
        ),
        -1,
        false,
      );
      shadowScale.value = withRepeat(
        withSequence(
          withTiming(0.78, { duration: 550, easing: Easing.out(Easing.quad) }),
          withTiming(1.04, { duration: 550, easing: Easing.in(Easing.quad) }),
        ),
        -1,
        false,
      );
    } else if (state === 'success') {
      // Celebratory spring hop + joyful glow
      scale.value = withSequence(
        withSpring(1.12, { damping: 8, stiffness: 220 }),
        withSpring(1, { damping: 12, stiffness: 180 }),
      );
      translateY.value = withRepeat(
        withSequence(
          withTiming(-11, { duration: 500, easing: Easing.out(Easing.quad) }),
          withTiming(0, { duration: 500, easing: Easing.in(Easing.bounce) }),
          withDelay(900, withTiming(0, { duration: 100 })),
        ),
        -1,
        false,
      );
      sparkleOpacity.value = withRepeat(
        withSequence(
          withTiming(1, { duration: 450 }),
          withTiming(0.25, { duration: 650 }),
        ),
        -1,
        false,
      );
    } else if (state === 'error') {
      // Reassuring little head-wobble / shrug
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
  }, [animated, rotateDeg, scale, shadowScale, sparkleOpacity, state, translateY]);

  const characterStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: translateY.value },
      { rotate: `${rotateDeg.value}deg` },
      { scale: scale.value },
    ],
  }));

  const shadowStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: shadowScale.value }],
    opacity: 0.16 * shadowScale.value,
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
    <View style={[styles.container, { width: px, height: px + 14 }]}>
      <View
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

      <Animated.View style={[styles.characterWrap, characterStyle]}>
        <Image
          source={MASCOT_ASSETS[state]}
          style={{ width: px, height: px }}
          contentFit="contain"
          transition={180}
          accessibilityRole="image"
          accessibilityLabel={`KsTU SRC mascot ${state}`}
        />
      </Animated.View>

      <Animated.View
        style={[
          styles.groundShadow,
          {
            width: px * 0.56,
            height: Math.max(8, px * 0.08),
            backgroundColor: theme.foreground,
          },
          shadowStyle,
        ]}
      />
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
  groundShadow: {
    marginTop: -6,
    borderRadius: 999,
  },
});
