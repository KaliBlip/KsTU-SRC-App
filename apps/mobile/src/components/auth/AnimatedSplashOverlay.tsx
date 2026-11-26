import { Image } from 'expo-image';
import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import {
  brandPalette,
  roofiMotion,
  roofiRadii,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';

const SRC_CRESTS = require('@/assets/images/kstu-src-crests.png');

type Props = {
  ready: boolean;
  onFinish: () => void;
};

export function AnimatedSplashOverlay({ ready, onFinish }: Props) {
  const reduceMotion = useReducedMotion();
  const containerOpacity = useSharedValue(1);
  const logoScale = useSharedValue(reduceMotion ? 1 : 0.96);
  const logoOpacity = useSharedValue(0);

  useEffect(() => {
    logoOpacity.value = withTiming(1, {
      duration: 200,
      easing: roofiMotion.easeOut,
    });
    if (reduceMotion) {
      logoScale.value = 1;
    } else {
      logoScale.value = withTiming(1, {
        duration: 240,
        easing: roofiMotion.easeOut,
      });
    }
  }, [logoOpacity, logoScale, reduceMotion]);

  useEffect(() => {
    if (!ready) return;
    containerOpacity.value = withTiming(
      0,
      { duration: 220, easing: roofiMotion.easeOut },
      (done) => {
        if (done) runOnJS(onFinish)();
      },
    );
  }, [ready, containerOpacity, onFinish]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const cardStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: logoScale.value }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.overlay, containerStyle]}>
      <Animated.View style={[styles.center, cardStyle]}>
        <View style={styles.crestPill}>
          <Image
            source={SRC_CRESTS}
            style={styles.crestImg}
            contentFit="contain"
          />
        </View>

        <View style={styles.tagPill}>
          <Text
            style={[
              styles.tagText,
              { fontFamily: roofiTypography.fontFamily.bodyBold },
            ]}>
            KSTU SRC
          </Text>
        </View>

        <Text
          style={[
            styles.headline,
            { fontFamily: roofiTypography.fontFamily.display },
          ]}>
          Students First
        </Text>
        <Text
          style={[
            styles.sub,
            { fontFamily: roofiTypography.fontFamily.body },
          ]}>
          Kumasi Technical University · Campus Social
        </Text>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    zIndex: 999,
    backgroundColor: '#002147',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: roofiSpacing[6],
  },
  center: {
    alignItems: 'center',
    gap: roofiSpacing[3],
  },
  crestPill: {
    width: 248,
    height: 120,
    borderRadius: roofiRadii['2xl'],
    backgroundColor: 'rgba(255,255,255,0.96)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: roofiSpacing[2],
  },
  crestImg: {
    width: '100%',
    height: '100%',
  },
  tagPill: {
    backgroundColor: brandPalette.golden,
    paddingHorizontal: roofiSpacing[3],
    paddingVertical: 5,
    borderRadius: roofiRadii.pill,
  },
  tagText: {
    color: brandPalette.chineseBlack,
    fontSize: 11,
    letterSpacing: 1.1,
  },
  headline: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 34,
    marginTop: 2,
  },
  sub: {
    color: 'rgba(255,255,255,0.78)',
    fontSize: 13,
    textAlign: 'center',
  },
});
