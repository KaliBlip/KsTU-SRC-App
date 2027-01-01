import NetInfo from '@react-native-community/netinfo';
import { WifiOff } from '@/components/ui/icons';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, Text, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { TOP_HEADER_HEIGHT } from '@/components/ui/TopHeader';
import {
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';
import { useTheme } from '@/theme/useTheme';

const EASE_OUT = roofiMotion.easeOut;

export function OfflineBanner() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const [isOffline, setIsOffline] = useState(false);
  const progress = useSharedValue(0);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline =
        state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    progress.value = withTiming(isOffline ? 1 : 0, {
      duration: isOffline ? 220 : 180,
      easing: EASE_OUT,
    });
    if (isOffline) {
      AccessibilityInfo.announceForAccessibility('No internet connection');
    }
  }, [isOffline, progress]);

  const bannerAnimStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      {
        translateY: reduceMotion
          ? 0
          : interpolate(progress.value, [0, 1], [-60, 0]),
      },
    ],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden={!isOffline}
      importantForAccessibility={isOffline ? 'yes' : 'no-hide-descendants'}
      style={[
        styles.wrapper,
        { top: insets.top + TOP_HEADER_HEIGHT + 8 },
        bannerAnimStyle,
      ]}>
      <View
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[
          styles.pill,
          {
            backgroundColor: theme.errorSurface,
            borderColor: theme.error,
          },
        ]}>
        <WifiOff size={14} color={theme.error} strokeWidth={2} />
        <Text
          style={[
            styles.text,
            {
              color: theme.error,
              fontFamily: roofiTypography.fontFamily.body,
            },
          ]}>
          No internet connection
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    zIndex: 800,
    alignItems: 'center',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
    borderWidth: StyleSheet.hairlineWidth,
  },
  text: {
    fontSize: 12,
    lineHeight: 16,
  },
});
