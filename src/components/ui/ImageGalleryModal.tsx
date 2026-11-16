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
  useAnimatedStyle,
  useSharedValue,
  withTiming,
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

function ZoomableSlide({ uri }: { uri: string }) {
  const scale = useSharedValue(1);
  const savedScale = useSharedValue(1);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      const next = savedScale.value * e.scale;
      scale.value = Math.max(1, Math.min(next, 3.5));
    })
    .onEnd(() => {
      if (scale.value < 1.08) {
        scale.value = withTiming(1);
        savedScale.value = 1;
      } else {
        savedScale.value = scale.value;
      }
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      const target = savedScale.value > 1.2 ? 1 : 2.2;
      scale.value = withTiming(target);
      savedScale.value = target;
    });

  const composed = Gesture.Simultaneous(pinch, doubleTap);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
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

  useEffect(() => {
    if (!visible) return;
    const clamped = Math.max(0, Math.min(initialIndex, images.length - 1));
    setActiveIndex(clamped);
    const timer = setTimeout(() => {
      listRef.current?.scrollToIndex({ index: clamped, animated: false });
    }, 0);
    return () => clearTimeout(timer);
  }, [visible, initialIndex, images.length]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      const idx = viewableItems[0]?.index;
      if (idx !== null && idx !== undefined) {
        setActiveIndex(idx);
      }
    },
  ).current;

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
      transparent={false}
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.root}>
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
          showsHorizontalScrollIndicator={false}
          onViewableItemsChanged={onViewableItemsChanged}
          viewabilityConfig={{ itemVisiblePercentThreshold: 60 }}
          getItemLayout={(_, index) => ({
            length: SCREEN_WIDTH,
            offset: SCREEN_WIDTH * index,
            index,
          })}
          renderItem={({ item }) => <ZoomableSlide uri={item.uri} />}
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
    backgroundColor: '#000000',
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
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT * 0.82,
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
