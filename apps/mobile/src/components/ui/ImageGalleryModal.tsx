/* eslint react-hooks/immutability: off -- Reanimated SharedValue writes in event handlers and worklets are intentional animation state. */
import { Image } from 'expo-image';
import { StatusBar } from 'expo-status-bar';
import { Share2, X } from '@/components/ui/icons';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LiquidGlassSurface } from '@/components/ui/LiquidGlassSurface';
import {
  roofiMotion,
  roofiSpacing,
  roofiTypography,
} from '@/constants/theme';

export type GalleryImageItem = {
  uri: string;
  caption?: string | null;
};

type Props = {
  visible: boolean;
  images: GalleryImageItem[];
  initialIndex: number;
  onClose: () => void;
};

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');
const CONTAINER_WIDTH = SCREEN_WIDTH;
const CONTAINER_HEIGHT = SCREEN_HEIGHT * 0.84;
const MAX_SCALE = 3.5;
const EASE_OUT = roofiMotion.easeOut;
const SPRING_CONFIG = roofiMotion.spring;

function clamp(val: number, min: number, max: number) {
  'worklet';
  return Math.min(Math.max(val, min), max);
}

function rubberBand(value: number, min: number, max: number, factor = 0.25) {
  'worklet';
  if (value < min) {
    return min + (value - min) * factor;
  }
  if (value > max) {
    return max + (value - max) * factor;
  }
  return value;
}

function ZoomableSlide({
  uri,
  isActive,
  onZoomChange,
  onToggleChrome,
  onDismiss,
  dismissProgress,
}: {
  uri: string;
  isActive: boolean;
  onZoomChange: (zoomed: boolean) => void;
  onToggleChrome: () => void;
  onDismiss: () => void;
  dismissProgress: SharedValue<number>;
}) {
  const reduceMotion = useReducedMotion();
  const [zoomed, setZoomed] = useState(false);

  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const dismissY = useSharedValue(0);

  const updateZoomState = useCallback(
    (nextZoomed: boolean) => {
      setZoomed(nextZoomed);
      onZoomChange(nextZoomed);
    },
    [onZoomChange],
  );

  useEffect(() => {
    if (!isActive) {
      scale.value = 1;
      savedScale.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
      dismissY.value = 0;
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset local zoom when the parent deactivates this gallery page.
      setZoomed(false);
    }
  }, [
    isActive,
    scale,
    savedScale,
    translateX,
    translateY,
    savedTranslateX,
    savedTranslateY,
    dismissY,
  ]);

  const clampPan = (tx: number, ty: number, s: number) => {
    'worklet';
    const maxX = Math.max(0, (CONTAINER_WIDTH * s - CONTAINER_WIDTH) / 2);
    const maxY = Math.max(0, (CONTAINER_HEIGHT * s - CONTAINER_HEIGHT) / 2);
    return {
      x: clamp(tx, -maxX, maxX),
      y: clamp(ty, -maxY, maxY),
    };
  };

  // Two-finger pinch zoom (works from both 1x and zoomed states)
  const pinch = Gesture.Pinch()
    .onBegin(() => {
      cancelAnimation(scale);
      cancelAnimation(translateX);
      cancelAnimation(translateY);
      savedScale.value = scale.value;
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    })
    .onUpdate((e) => {
      const nextScale = clamp(
        rubberBand(savedScale.value * e.scale, 1, MAX_SCALE, 0.25),
        0.85,
        MAX_SCALE + 0.8,
      );
      scale.value = nextScale;
      const clamped = clampPan(
        savedTranslateX.value,
        savedTranslateY.value,
        nextScale,
      );
      translateX.value = clamped.x;
      translateY.value = clamped.y;
    })
    .onEnd(() => {
      if (scale.value <= 1.06) {
        if (reduceMotion) {
          scale.value = 1;
          translateX.value = 0;
          translateY.value = 0;
        } else {
          scale.value = withTiming(1, { duration: 180, easing: EASE_OUT });
          translateX.value = withTiming(0, { duration: 180, easing: EASE_OUT });
          translateY.value = withTiming(0, { duration: 180, easing: EASE_OUT });
        }
        savedScale.value = 1;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(updateZoomState)(false);
      } else if (scale.value > MAX_SCALE) {
        const clamped = clampPan(
          translateX.value,
          translateY.value,
          MAX_SCALE,
        );
        if (reduceMotion) {
          scale.value = MAX_SCALE;
          translateX.value = clamped.x;
          translateY.value = clamped.y;
        } else {
          scale.value = withSpring(MAX_SCALE, { duration: 280, dampingRatio: 1 });
          translateX.value = withSpring(clamped.x, {
            duration: 280,
            dampingRatio: 1,
          });
          translateY.value = withSpring(clamped.y, {
            duration: 280,
            dampingRatio: 1,
          });
        }
        savedScale.value = MAX_SCALE;
        savedTranslateX.value = clamped.x;
        savedTranslateY.value = clamped.y;
        runOnJS(updateZoomState)(true);
      } else {
        savedScale.value = scale.value;
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
        runOnJS(updateZoomState)(true);
      }
    });

  // 1-finger pan ONLY enabled while zoomed in — never steals horizontal swipes at 1x!
  const zoomedPan = Gesture.Pan()
    .enabled(zoomed)
    .maxPointers(1)
    .onBegin(() => {
      cancelAnimation(scale);
      cancelAnimation(translateX);
      cancelAnimation(translateY);
      savedScale.value = scale.value;
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    })
    .onUpdate((e) => {
      const maxX = Math.max(
        0,
        (CONTAINER_WIDTH * scale.value - CONTAINER_WIDTH) / 2,
      );
      const maxY = Math.max(
        0,
        (CONTAINER_HEIGHT * scale.value - CONTAINER_HEIGHT) / 2,
      );
      translateX.value = rubberBand(
        savedTranslateX.value + e.translationX,
        -maxX,
        maxX,
      );
      translateY.value = rubberBand(
        savedTranslateY.value + e.translationY,
        -maxY,
        maxY,
      );
    })
    .onEnd(() => {
      const clamped = clampPan(
        translateX.value,
        translateY.value,
        scale.value,
      );
      if (clamped.x !== translateX.value) {
        translateX.value = reduceMotion
          ? clamped.x
          : withSpring(clamped.x, {
              duration: 240,
              dampingRatio: 1,
            });
      }
      if (clamped.y !== translateY.value) {
        translateY.value = reduceMotion
          ? clamped.y
          : withSpring(clamped.y, {
              duration: 240,
              dampingRatio: 1,
            });
      }
      savedTranslateX.value = clamped.x;
      savedTranslateY.value = clamped.y;
    });

  // 1-finger vertical swipe-down dismiss ONLY enabled at 1x scale; fails immediately on horizontal drag so FlatList pages cleanly
  const dismissPan = Gesture.Pan()
    .enabled(!zoomed)
    .maxPointers(1)
    .activeOffsetY(18)
    .failOffsetX([-12, 12])
    .onUpdate((e) => {
      const dy =
        e.translationY < 0 ? e.translationY * 0.25 : e.translationY;
      dismissY.value = dy;
      dismissProgress.value = clamp(dy / 220, 0, 1);
    })
    .onEnd((e) => {
      if (
        e.translationY > 105 ||
        (e.translationY > 24 && e.velocityY / 1000 > 0.11)
      ) {
        if (reduceMotion) {
          dismissProgress.value = withTiming(
            1,
            { duration: 160, easing: EASE_OUT },
            (done) => {
              if (done) {
                runOnJS(onDismiss)();
              }
            },
          );
        } else {
          dismissProgress.value = withTiming(1, {
            duration: 180,
            easing: EASE_OUT,
          });
          dismissY.value = withSpring(
            SCREEN_HEIGHT * 0.45,
            { velocity: e.velocityY, duration: 280, dampingRatio: 1 },
            (done) => {
              if (done) {
                runOnJS(onDismiss)();
              }
            },
          );
        }
      } else {
        dismissY.value = reduceMotion ? 0 : withSpring(0, SPRING_CONFIG);
        dismissProgress.value = withTiming(0, {
          duration: 160,
          easing: EASE_OUT,
        });
      }
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .maxDuration(260)
    .onEnd((e) => {
      if (savedScale.value > 1.06) {
        if (reduceMotion) {
          scale.value = 1;
          translateX.value = 0;
          translateY.value = 0;
        } else {
          scale.value = withTiming(1, { duration: 200, easing: EASE_OUT });
          translateX.value = withTiming(0, { duration: 200, easing: EASE_OUT });
          translateY.value = withTiming(0, { duration: 200, easing: EASE_OUT });
        }
        savedScale.value = 1;
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(updateZoomState)(false);
      } else {
        const targetScale = 2.4;
        const tapOffsetX = e.x - CONTAINER_WIDTH / 2;
        const tapOffsetY = e.y - CONTAINER_HEIGHT / 2;
        const clamped = clampPan(
          -tapOffsetX * (targetScale - 1),
          -tapOffsetY * (targetScale - 1),
          targetScale,
        );
        if (reduceMotion) {
          scale.value = targetScale;
          translateX.value = clamped.x;
          translateY.value = clamped.y;
        } else {
          scale.value = withTiming(targetScale, {
            duration: 200,
            easing: EASE_OUT,
          });
          translateX.value = withTiming(clamped.x, {
            duration: 200,
            easing: EASE_OUT,
          });
          translateY.value = withTiming(clamped.y, {
            duration: 200,
            easing: EASE_OUT,
          });
        }
        savedScale.value = targetScale;
        savedTranslateX.value = clamped.x;
        savedTranslateY.value = clamped.y;
        runOnJS(updateZoomState)(true);
      }
    });

  const singleTap = Gesture.Tap()
    .numberOfTaps(1)
    .maxDuration(250)
    .requireExternalGestureToFail(doubleTap)
    .onEnd(() => {
      runOnJS(onToggleChrome)();
    });

  const taps = Gesture.Exclusive(doubleTap, singleTap);
  const composed = Gesture.Simultaneous(pinch, zoomedPan, dismissPan, taps);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value + dismissY.value },
      { scale: scale.value },
    ],
  }));

  return (
    <View style={styles.slide}>
      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.fullImageWrap, animatedStyle]}>
          <Image
            source={{ uri }}
            style={styles.fullImage}
            contentFit="contain"
          />
        </Animated.View>
      </GestureDetector>
    </View>
  );
}

const GALLERY_VIEWABILITY_CONFIG = { itemVisiblePercentThreshold: 60 };

export function ImageGalleryModal({
  visible,
  images,
  initialIndex,
  onClose,
}: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<GalleryImageItem>>(null);
  const [activeIndex, setActiveIndex] = useState(initialIndex);
  const [isZoomed, setIsZoomed] = useState(false);
  const [showChrome, setShowChrome] = useState(true);
  const dismissProgress = useSharedValue(0);
  const chromeOpacity = useSharedValue(1);

  useEffect(() => {
    if (!visible) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- Reset modal-local state when visibility is opened externally.
    setIsZoomed(false);
    setShowChrome(true);
    dismissProgress.value = 0;
    chromeOpacity.value = 1;
    if (images.length === 0) return;
    const clamped = Math.max(0, Math.min(initialIndex, images.length - 1));
    setActiveIndex(clamped);
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({ index: clamped, animated: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, initialIndex, images.length, dismissProgress, chromeOpacity]);

  const handleToggleChrome = useCallback(() => {
    setShowChrome((prev) => {
      const next = !prev;
      chromeOpacity.value = withTiming(next ? 1 : 0, {
        duration: 180,
        easing: EASE_OUT,
      });
      return next;
    });
  }, [chromeOpacity]);

  const onViewableItemsChanged = useCallback(
    ({ viewableItems }: { viewableItems: { index?: number | null }[] }) => {
      const idx = viewableItems[0]?.index;
      if (idx !== null && idx !== undefined) {
        setActiveIndex(idx);
        setIsZoomed(false);
      }
    },
    [],
  );

  const backdropStyle = useAnimatedStyle(() => ({
    backgroundColor: `rgba(0, 0, 0, ${interpolate(
      dismissProgress.value,
      [0, 1],
      [1, 0.15],
    )})`,
  }));

  const chromeStyle = useAnimatedStyle(() => ({
    opacity:
      chromeOpacity.value *
      interpolate(dismissProgress.value, [0, 0.35], [1, 0], 'clamp'),
  }));

  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const currentItem = images[activeIndex];
  const currentCaption = currentItem?.caption;

  const handleShare = async () => {
    if (!currentItem) return;
    try {
      await Share.share({
        title: currentCaption || 'KsTU SRC',
        message: currentCaption
          ? `${currentCaption}\n${currentItem.uri}`
          : currentItem.uri,
        url: currentItem.uri,
      });
    } catch {
      // User dismissed share sheet
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <StatusBar style="light" />
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]} />

        {/* Horizontal Swipeable Gallery */}
        <FlatList
          ref={listRef}
          data={images}
          keyExtractor={(item, idx) => `${item.uri}-${idx}`}
          horizontal
          pagingEnabled
          scrollEnabled={!isZoomed}
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={GALLERY_VIEWABILITY_CONFIG}
          getItemLayout={(_, index) => ({
            length: winWidth,
            offset: winWidth * index,
            index,
          })}
          renderItem={({ item, index }) => (
            <View style={{ width: winWidth, height: winHeight }}>
              <ZoomableSlide
                uri={item.uri}
                isActive={index === activeIndex}
                onZoomChange={setIsZoomed}
                onToggleChrome={handleToggleChrome}
                onDismiss={onClose}
                dismissProgress={dismissProgress}
              />
            </View>
          )}
        />

        {/* iOS 26 Liquid Glass Top Overlay */}
        <Animated.View
          pointerEvents={showChrome ? 'box-none' : 'none'}
          style={[
            styles.topBar,
            chromeStyle,
            { paddingTop: Math.max(insets.top, 16) + 8 },
          ]}>
          <LiquidGlassSurface
            borderRadius={22}
            intensity={72}
            tint="dark"
            glassStyle="regular"
            interactive
            style={styles.glassOrb}>
            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close full screen image"
              style={({ pressed }) => [
                styles.glassOrbInner,
                pressed && styles.pressed,
              ]}>
              <X size={20} color="#FFFFFF" strokeWidth={2.1} />
            </Pressable>
          </LiquidGlassSurface>

          {images.length > 1 ? (
            <LiquidGlassSurface
              borderRadius={18}
              intensity={72}
              tint="dark"
              glassStyle="regular"
              interactive={false}
              style={styles.counterGlass}>
              <View
                accessibilityLiveRegion="polite"
                style={styles.counterPill}>
                <Text style={styles.counterText}>
                  {activeIndex + 1} / {images.length}
                </Text>
              </View>
            </LiquidGlassSurface>
          ) : (
            <View />
          )}

          <LiquidGlassSurface
            borderRadius={22}
            intensity={72}
            tint="dark"
            glassStyle="regular"
            interactive
            style={styles.glassOrb}>
            <Pressable
              onPress={() => void handleShare()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Share image"
              style={({ pressed }) => [
                styles.glassOrbInner,
                pressed && styles.pressed,
              ]}>
              <Share2 size={18} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
          </LiquidGlassSurface>
        </Animated.View>

        {/* Minimal Bottom Caption + Pagination Dots */}
        {currentCaption || images.length > 1 ? (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.bottomArea,
              chromeStyle,
              { paddingBottom: Math.max(insets.bottom, 16) + 12 },
            ]}>
            {currentCaption ? (
              <View style={styles.captionPill}>
                <Text numberOfLines={2} style={styles.captionText}>
                  {currentCaption}
                </Text>
              </View>
            ) : null}

            {images.length > 1 && images.length <= 8 ? (
              <View style={styles.dotsRow}>
                {images.map((_, idx) => {
                  const active = idx === activeIndex;
                  return (
                    <View
                      key={idx}
                      style={[
                        styles.dot,
                        {
                          width: active ? 18 : 6,
                          backgroundColor: active
                            ? '#FFFFFF'
                            : 'rgba(255,255,255,0.35)',
                        },
                      ]}
                    />
                  );
                })}
              </View>
            ) : null}
          </Animated.View>
        ) : null}
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: roofiSpacing[5],
  },
  glassOrb: {
    width: 44,
    height: 44,
  },
  glassOrbInner: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterGlass: {
    height: 32,
  },
  counterPill: {
    flex: 1,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontVariant: ['tabular-nums'],
    fontFamily: roofiTypography.fontFamily.bodyBold,
  },
  slide: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  fullImageWrap: {
    width: CONTAINER_WIDTH,
    height: CONTAINER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  bottomArea: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: roofiSpacing[5],
    alignItems: 'center',
    gap: 12,
  },
  captionPill: {
    backgroundColor: 'rgba(24, 24, 27, 0.74)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 18,
    borderCurve: 'continuous',
    maxWidth: '100%',
  },
  captionText: {
    color: 'rgba(255, 255, 255, 0.92)',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    fontFamily: roofiTypography.fontFamily.body,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    height: 6,
    borderRadius: 999,
  },
  pressed: { opacity: 0.75 },
});
