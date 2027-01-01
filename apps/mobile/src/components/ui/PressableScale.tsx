/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { useCallback } from 'react';
import {
  Pressable,
  type GestureResponderEvent,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { roofiMotion } from '@/constants/theme';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const EASE_OUT = roofiMotion.easeOut;

export type PressableScaleProps = PressableProps & {
  pressedScale?: number;
  activeOpacity?: number;
};

export function PressableScale({
  pressedScale = 0.97,
  activeOpacity = 0.92,
  disabled,
  onPressIn,
  onPressOut,
  style,
  children,
  ...rest
}: PressableScaleProps) {
  const reduceMotion = useReducedMotion();
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const handlePressIn = useCallback(
    (e: GestureResponderEvent) => {
      if (!disabled) {
        if (!reduceMotion) {
          scale.value = withTiming(pressedScale, {
            duration: 100,
            easing: EASE_OUT,
          });
        }
        opacity.value = withTiming(reduceMotion ? 0.8 : activeOpacity, {
          duration: 100,
          easing: EASE_OUT,
        });
      }
      onPressIn?.(e);
    },
    [disabled, reduceMotion, pressedScale, activeOpacity, scale, opacity, onPressIn],
  );

  const handlePressOut = useCallback(
    (e: GestureResponderEvent) => {
      if (!reduceMotion) {
        scale.value = withSpring(1, {
          duration: 240,
          dampingRatio: 0.85,
        });
      }
      opacity.value = withTiming(1, {
        duration: roofiMotion.duration.press,
        easing: EASE_OUT,
      });
      onPressOut?.(e);
    },
    [reduceMotion, scale, opacity, onPressOut],
  );

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: disabled ? 0.48 : opacity.value,
  }));

  if (typeof style === 'function') {
    return (
      <Pressable
        {...rest}
        disabled={disabled}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={style}>
        {(state) => (
          <Animated.View style={animStyle}>
            {typeof children === 'function' ? children(state) : children}
          </Animated.View>
        )}
      </Pressable>
    );
  }

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[style, animStyle as StyleProp<ViewStyle>]}>
      {children}
    </AnimatedPressable>
  );
}
