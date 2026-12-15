import {
  Easing,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOP_HEADER_HEIGHT } from '@/components/ui/TopHeader';
import { roofiSpacing } from '@/constants/theme';

const HIDE_SCROLL_THRESHOLD = 18;
const SHOW_SCROLL_THRESHOLD = 12;

/** Shares the UI-thread scroll behavior used to hide and reveal floating headers. */
export function useScrollHeader() {
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 12;
  const headerHideOffset = topInset + 16;

  const lastScrollY = useSharedValue(0);
  const accumulatedDy = useSharedValue(0);
  const isHeaderHidden = useSharedValue(0);
  const headerProgress = useSharedValue(1);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (reduceMotion) {
        if (isHeaderHidden.value !== 0) {
          isHeaderHidden.value = 0;
          headerProgress.value = 1;
        }
        return;
      }

      const currentY = Math.max(0, event.contentOffset.y);
      const dy = currentY - lastScrollY.value;
      lastScrollY.value = currentY;

      if (currentY <= 20) {
        accumulatedDy.value = 0;
        if (isHeaderHidden.value !== 0) {
          isHeaderHidden.value = 0;
          headerProgress.value = 1;
        }
        return;
      }

      // Ignore bottom bounce so the header does not flicker at the end of a list.
      const maxScrollY = Math.max(
        0,
        event.contentSize.height - event.layoutMeasurement.height,
      );
      if (maxScrollY > 0 && currentY >= maxScrollY - 4) return;

      if (
        (dy > 0 && accumulatedDy.value < 0) ||
        (dy < 0 && accumulatedDy.value > 0)
      ) {
        accumulatedDy.value = dy;
      } else {
        accumulatedDy.value += dy;
      }

      if (
        accumulatedDy.value > HIDE_SCROLL_THRESHOLD &&
        isHeaderHidden.value === 0
      ) {
        isHeaderHidden.value = 1;
        accumulatedDy.value = 0;
        headerProgress.value = withTiming(0, {
          duration: 240,
          easing: Easing.out(Easing.cubic),
        });
      } else if (
        accumulatedDy.value < -SHOW_SCROLL_THRESHOLD &&
        isHeaderHidden.value === 1
      ) {
        isHeaderHidden.value = 0;
        accumulatedDy.value = 0;
        headerProgress.value = withTiming(1, {
          duration: 220,
          easing: Easing.out(Easing.cubic),
        });
      }
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY: interpolate(
          headerProgress.value,
          [0, 1],
          [-headerHideOffset, 0],
        ),
      },
    ],
    opacity: interpolate(headerProgress.value, [0, 0.35, 1], [0, 0.25, 1]),
  }));

  return { topInset, onScroll, animatedStyle };
}
