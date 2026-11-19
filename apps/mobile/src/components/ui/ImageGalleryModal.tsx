import { Image } from 'expo-image';
import { Share2, X } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  Modal,
  Pressable,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler';
import Animated, {
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { roofiRadii, roofiSpacing, roofiTypography } from '@/constants/theme';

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
const CONTAINER_HEIGHT = SCREEN_HEIGHT * 0.82;
const MAX_SCALE = 3.5;

function clamp(val: number, min: number, max: number) {
  'worklet';
  return Math.min(Math.max(val, min), max);
}

function ZoomableSlide({
  uri,
  isActive,
  onZoomChange,
  onDismiss,
  dismissProgress,
}: {
  uri: string;
  isActive: boolean;
  onZoomChange: (zoomed: boolean) => void;
  onDismiss: () => void;
  dismissProgress: SharedValue<number>;
}) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);
  const focalOffsetX = useSharedValue(0);
  const focalOffsetY = useSharedValue(0);
  const dismissY = useSharedValue(0);

  useEffect(() => {
    if (!isActive) {
      scale.value = 1;
      savedScale.value = 1;
      translateX.value = 0;
      translateY.value = 0;
      savedTranslateX.value = 0;
      savedTranslateY.value = 0;
      dismissY.value = 0;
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

  const pinch = Gesture.Pinch()
    .onStart((e) => {
      focalOffsetX.value = e.focalX - CONTAINER_WIDTH / 2;
      focalOffsetY.value = e.focalY - CONTAINER_HEIGHT / 2;
    })
    .onUpdate((e) => {
      const nextScale = clamp(savedScale.value * e.scale, 1, MAX_SCALE);
      const scaleRatio = nextScale / savedScale.value;
      const rawX =
        savedTranslateX.value + focalOffsetX.value * (1 - scaleRatio);
      const rawY =
        savedTranslateY.value + focalOffsetY.value * (1 - scaleRatio);
      const clamped = clampPan(rawX, rawY, nextScale);
      scale.value = nextScale;
      translateX.value = clamped.x;
      translateY.value = clamped.y;
    })
    .onEnd(() => {
      if (scale.value < 1.08) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(onZoomChange)(false);
      } else {
        savedScale.value = scale.value;
        savedTranslateX.value = translateX.value;
        savedTranslateY.value = translateY.value;
        runOnJS(onZoomChange)(true);
      }
    });

  // 1-finger pan when zoomed in (moves freely across all edges)
  const zoomedPan = Gesture.Pan()
    .maxPointers(1)
    .onUpdate((e) => {
      if (savedScale.value <= 1.05) return;
      const clamped = clampPan(
        savedTranslateX.value + e.translationX,
        savedTranslateY.value + e.translationY,
        scale.value,
      );
      translateX.value = clamped.x;
      translateY.value = clamped.y;
    })
    .onEnd(() => {
      if (savedScale.value <= 1.05) return;
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  // 1-finger swipe down to dismiss when at 1x scale; horizontal swipes fail so FlatList pages
  const dismissPan = Gesture.Pan()
    .maxPointers(1)
    .activeOffsetY([16, 9999])
    .failOffsetX([-18, 18])
    .onUpdate((e) => {
      if (savedScale.value > 1.05) return;
      const dy = Math.max(0, e.translationY);
      dismissY.value = dy;
      dismissProgress.value = clamp(dy / 220, 0, 1);
    })
    .onEnd((e) => {
      if (savedScale.value > 1.05) return;
      if (e.translationY > 110 || e.velocityY > 750) {
        dismissProgress.value = withTiming(1, { duration: 140 });
        dismissY.value = withTiming(SCREEN_HEIGHT * 0.45, { duration: 140 }, () => {
          runOnJS(onDismiss)();
        });
      } else {
        dismissY.value = withSpring(0, { damping: 18, stiffness: 220 });
        dismissProgress.value = withTiming(0, { duration: 160 });
      }
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd((e) => {
      if (savedScale.value > 1.08) {
        scale.value = withTiming(1);
        savedScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        savedTranslateX.value = 0;
        savedTranslateY.value = 0;
        runOnJS(onZoomChange)(false);
      } else {
        const targetScale = 2.5;
        const tapOffsetX = e.x - CONTAINER_WIDTH / 2;
        const tapOffsetY = e.y - CONTAINER_HEIGHT / 2;
        const clamped = clampPan(
          -tapOffsetX * (targetScale - 1),
          -tapOffsetY * (targetScale - 1),
          targetScale,
        );
        scale.value = withTiming(targetScale);
        savedScale.value = targetScale;
        translateX.value = withTiming(clamped.x);
        translateY.value = withTiming(clamped.y);
        savedTranslateX.value = clamped.x;
        savedTranslateY.value = clamped.y;
        runOnJS(onZoomChange)(true);
      }
    });

  const panCombined = Gesture.Race(zoomedPan, dismissPan);
  const composed = Gesture.Simultaneous(pinch, panCombined, doubleTap);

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
  const dismissProgress = useSharedValue(0);

  useEffect(() => {
    if (!visible) return;
    setIsZoomed(false);
    dismissProgress.value = 0;
    const clamped = Math.max(0, Math.min(initialIndex, images.length - 1));
    setActiveIndex(clamped);
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({ index: clamped, animated: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, initialIndex, images.length, dismissProgress]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      const idx = viewableItems[0]?.index;
      if (idx !== null && idx !== undefined) {
        setActiveIndex(idx);
        setIsZoomed(false);
      }
    },
  ).current;

  const backdropStyle = useAnimatedStyle(() => ({
    backgroundColor: `rgba(0,0,0,${interpolate(
      dismissProgress.value,
      [0, 1],
      [1, 0.25],
    )})`,
  }));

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
      <GestureHandlerRootView style={styles.root}>
        <Animated.View style={[StyleSheet.absoluteFill, backdropStyle]} />

        {/* Top Overlay Controls */}
        <View
          style={[
            styles.topBar,
            { paddingTop: Math.max(insets.top, roofiSpacing[4]) + 6 },
          ]}>
          <View style={styles.counterPill}>
            <Text
              style={[
                styles.counterText,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {images.length > 0 ? `${activeIndex + 1} / ${images.length}` : ''}
            </Text>
          </View>

          <View style={styles.topRight}>
            <Pressable
              onPress={() => void handleShare()}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Share image"
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}>
              <Share2 size={18} color="#FFFFFF" strokeWidth={2} />
            </Pressable>

            <Pressable
              onPress={onClose}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel="Close full screen image"
              style={({ pressed }) => [
                styles.iconBtn,
                pressed && styles.pressed,
              ]}>
              <X size={20} color="#FFFFFF" strokeWidth={2} />
            </Pressable>
          </View>
        </View>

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
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          renderItem={({ item, index }) => (
            <ZoomableSlide
              uri={item.uri}
              isActive={index === activeIndex}
              onZoomChange={setIsZoomed}
              onDismiss={onClose}
              dismissProgress={dismissProgress}
            />
          )}
        />

        {/* Optional Bottom Caption */}
        {currentCaption ? (
          <View
            style={[
              styles.captionBar,
              { paddingBottom: Math.max(insets.bottom, roofiSpacing[4]) + 8 },
            ]}>
            <Text
              numberOfLines={2}
              style={[
                styles.captionText,
                { fontFamily: roofiTypography.fontFamily.body },
              ]}>
              {currentCaption}
            </Text>
          </View>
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
  counterPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: roofiRadii.pill,
  },
  counterText: {
    color: '#FFFFFF',
    fontSize: 13,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: roofiSpacing[2],
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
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
  captionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: roofiSpacing[5],
    paddingTop: roofiSpacing[3],
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  captionText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 13,
    textAlign: 'center',
  },
  pressed: { opacity: 0.72 },
});
