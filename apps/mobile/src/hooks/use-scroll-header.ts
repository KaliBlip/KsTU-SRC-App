import {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOP_HEADER_HEIGHT } from '@/components/ui/TopHeader';
import { roofiSpacing } from '@/constants/theme';

/**
 * Keeps the floating iOS 26 header fixed above scrolling content so items
 * pass smoothly underneath the progressive top blur instead of hiding the header.
 */
export function useScrollHeader() {
  const insets = useSafeAreaInsets();
  const topInset = Math.max(insets.top, roofiSpacing[2]) + TOP_HEADER_HEIGHT + 16;
  const scrollY = useSharedValue(0);

  const onScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      scrollY.value = Math.max(0, event.contentOffset.y);
    },
  });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: 0 }],
    opacity: 1,
  }));

  return { topInset, onScroll, animatedStyle };
}
